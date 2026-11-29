/**
 * Worker の入口（`worker.ts`）で使う、Cloudflare のキャッシュ（Cache API）の決まり。
 *
 * Workers ではキャッシュより先に Worker が動くので、応答に `CDN-Cache-Control` や `s-maxage` を
 * 付けただけでは CDN に残らず、毎回 Next.js のサーバーまで届いて CPU 時間を使う。
 * そこで Worker の入口で Cache API を引き、当たれば Next.js（OpenNext）を通さずに返す。
 *
 * - API は `CDN-Cache-Control` の max-age の秒数だけ持つ（`src/app/lib/cdnCache.ts` の値）
 * - ISR や静的なページは `s-maxage` を見て、最大 `PAGE_MAX_SECONDS` 秒だけ持つ。
 *   R2 のキャッシュより手前にもう1段置くので、古さが積み重ならないよう短くする
 * - キーにはデプロイの版を入れ、デプロイしたら前の版のキャッシュを使わない
 *   （古い HTML が消えた静的ファイルを指さないように）
 * - Cache API はデータセンターごとに持たれる。workers.dev（プレビュー）では何もしない
 */

/** ページを持つ上限の秒数 */
export const PAGE_MAX_SECONDS = 60

/** キャッシュから返した応答に付ける目印 */
export const EDGE_CACHE_HEADER = "x-edge-cache"

/** 保存するときに、ブラウザへ返す本来の Cache-Control を退避しておくヘッダー */
const ORIGINAL_CACHE_CONTROL_HEADER = "x-edge-original-cache-control"

/** 保存するときに Vary を退避しておくヘッダー。違いはキーに入れてあるので、キャッシュには Vary を見せない */
const ORIGINAL_VARY_HEADER = "x-edge-original-vary"

/** RSC（クライアント遷移・先読み）の応答はこれらのヘッダーで中身が変わるので、キーに含める */
const RSC_VARY_HEADERS = [
  "rsc",
  "next-router-prefetch",
  "next-router-segment-prefetch",
  "next-router-state-tree",
  "next-url",
] as const

/** Cache API を引いてよいリクエストか */
export function isEdgeCacheableRequest(request: Request): boolean {
  if (request.method !== "GET") return false
  if (request.headers.has("authorization")) return false
  const { pathname } = new URL(request.url)
  // 静的ファイルは Worker を通らずに配信される。cron は GET でも持たない
  if (pathname.startsWith("/_next/") || pathname.startsWith("/api/cron/")) return false
  return true
}

/**
 * キャッシュのキー。URL（クエリを含む）、デプロイの版、RSC で中身が変わるヘッダーから作る
 * @param request 受けたリクエスト
 * @param version デプロイの版（`CF_VERSION_METADATA.id`）
 */
export function edgeCacheKey(request: Request, version: string): string {
  const url = new URL(request.url)
  const key = new URL(url.pathname, url.origin)
  url.searchParams.forEach((value, name) => key.searchParams.append(name, value))
  key.searchParams.set("__edge_version", version)
  for (const name of RSC_VARY_HEADERS) {
    const value = request.headers.get(name)
    if (value !== null) key.searchParams.set(`__edge_${name}`, value)
  }
  return key.toString()
}

/** Cache-Control などの値から `name=秒数` を取り出す。無ければ null */
function directiveSeconds(value: string, name: string): number | null {
  const match = value.match(new RegExp(`(?:^|[,\\s])${name}=(\\d+)`, "i"))
  return match ? Number(match[1]) : null
}

/**
 * 応答をキャッシュに持つ秒数。持たない応答は null
 * - 200 以外、Set-Cookie 付き、`private` / `no-store` は持たない
 * - `CDN-Cache-Control` があればその max-age（API）
 * - 無ければ Cache-Control の s-maxage を `PAGE_MAX_SECONDS` で頭打ちにする（ページ）。
 *   ISR が期限切れの古いページを返したとき（`x-opennext-cache: STALE`）は持たない
 */
export function edgeCacheTtlSeconds(response: Response): number | null {
  if (response.status !== 200 || response.headers.has("set-cookie")) return null

  const cdnCacheControl = response.headers.get("cdn-cache-control")
  if (cdnCacheControl !== null) {
    if (/private|no-store/i.test(cdnCacheControl)) return null
    const maxAge = directiveSeconds(cdnCacheControl, "max-age")
    return maxAge && maxAge > 0 ? maxAge : null
  }

  const cacheControl = response.headers.get("cache-control") ?? ""
  if (/private|no-store|no-cache/i.test(cacheControl)) return null
  if (response.headers.get("x-opennext-cache")?.toUpperCase() === "STALE") return null
  const sMaxAge = directiveSeconds(cacheControl, "s-maxage")
  return sMaxAge && sMaxAge > 0 ? Math.min(sMaxAge, PAGE_MAX_SECONDS) : null
}

/**
 * キャッシュへ入れる形にする。Cache API は Cache-Control の max-age で期限を決めるので書き換え、
 * ブラウザへ返す本来の値は別のヘッダーに退避する。RSC の応答が付ける Vary も退避する
 * （RSC のヘッダーはキーに入れてあり、キーだけで引けるようにする）
 */
export function toStoredResponse(response: Response, ttlSeconds: number): Response {
  const headers = new Headers(response.headers)
  headers.set(ORIGINAL_CACHE_CONTROL_HEADER, response.headers.get("cache-control") ?? "")
  headers.set("cache-control", `public, max-age=${ttlSeconds}`)
  const vary = headers.get("vary")
  if (vary !== null) {
    headers.set(ORIGINAL_VARY_HEADER, vary)
    headers.delete("vary")
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}

/** キャッシュから取り出した応答を、ブラウザへ返す形に戻す */
export function fromStoredResponse(cached: Response): Response {
  const headers = new Headers(cached.headers)
  const original = headers.get(ORIGINAL_CACHE_CONTROL_HEADER)
  headers.delete(ORIGINAL_CACHE_CONTROL_HEADER)
  if (original) headers.set("cache-control", original)
  else headers.delete("cache-control")
  const vary = headers.get(ORIGINAL_VARY_HEADER)
  headers.delete(ORIGINAL_VARY_HEADER)
  if (vary) headers.set("vary", vary)
  // Cache API が付けるヘッダー。利用者には不要
  headers.delete("cf-cache-status")
  headers.set(EDGE_CACHE_HEADER, "HIT")
  return new Response(cached.body, { status: cached.status, statusText: cached.statusText, headers })
}
