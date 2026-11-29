// Worker の入口。OpenNext が作る `.open-next/worker.js` の手前で Cloudflare のキャッシュ（Cache API）を引き、
// 当たれば Next.js を通さずに返す。決まりと理由は src/lib/edgeCache.ts
import {
  edgeCacheKey,
  edgeCacheTtlSeconds,
  fromStoredResponse,
  isEdgeCacheableRequest,
  toStoredResponse,
} from "./src/lib/edgeCache"
// `npm run cf:build` が作るファイルで、ビルド前（CI の型検査など）には無い。wrangler がまとめるときに解決される
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import openNextWorker from "./.open-next/worker.js"

type ExecutionContext = { waitUntil(promise: Promise<unknown>): void }
type Env = { CF_VERSION_METADATA?: { id: string } }
type FetchHandler = { fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> }

const handler = openNextWorker as FetchHandler

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (!isEdgeCacheableRequest(request)) return handler.fetch(request, env, ctx)

    const cache = (caches as unknown as { default: Cache }).default
    const key = edgeCacheKey(request, env.CF_VERSION_METADATA?.id ?? "local")
    const cached = await cache.match(key)
    if (cached) return fromStoredResponse(cached)

    const response = await handler.fetch(request, env, ctx)
    const ttlSeconds = edgeCacheTtlSeconds(response)
    if (ttlSeconds !== null) {
      ctx.waitUntil(cache.put(key, toStoredResponse(response.clone(), ttlSeconds)))
    }
    return response
  },
}

export default worker

// wrangler.jsonc の Durable Object（ISR の再生成キュー）はこのファイルから出す
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore 上と同じく、ビルド後に解決される
export { DOQueueHandler } from "./.open-next/worker.js"
