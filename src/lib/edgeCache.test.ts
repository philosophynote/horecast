import { describe, expect, it } from "vitest"
import {
  EDGE_CACHE_HEADER,
  PAGE_MAX_SECONDS,
  edgeCacheKey,
  edgeCacheTtlSeconds,
  fromStoredResponse,
  isEdgeCacheableRequest,
  toStoredResponse,
} from "./edgeCache"

const BASE = "https://www.horecast.net"

const response = (headers: Record<string, string>, status = 200) => new Response("body", { status, headers })

describe("isEdgeCacheableRequest", () => {
  it("GET のページと API は引く", () => {
    expect(isEdgeCacheableRequest(new Request(`${BASE}/races/1`))).toBe(true)
    expect(isEdgeCacheableRequest(new Request(`${BASE}/api/races?date=2026-11-29`))).toBe(true)
  })

  it("GET 以外、認証付き、静的ファイル、cron は引かない", () => {
    expect(isEdgeCacheableRequest(new Request(`${BASE}/api/races`, { method: "POST" }))).toBe(false)
    expect(isEdgeCacheableRequest(new Request(`${BASE}/api/races`, { method: "HEAD" }))).toBe(false)
    expect(
      isEdgeCacheableRequest(new Request(`${BASE}/api/races`, { headers: { authorization: "Bearer x" } })),
    ).toBe(false)
    expect(isEdgeCacheableRequest(new Request(`${BASE}/_next/static/chunks/a.js`))).toBe(false)
    expect(isEdgeCacheableRequest(new Request(`${BASE}/api/cron/delete-old-entries`))).toBe(false)
  })
})

describe("edgeCacheKey", () => {
  it("クエリとデプロイの版をキーに含める", () => {
    const a = edgeCacheKey(new Request(`${BASE}/api/races?date=2026-11-29`), "v1")
    const b = edgeCacheKey(new Request(`${BASE}/api/races?date=2026-11-28`), "v1")
    const c = edgeCacheKey(new Request(`${BASE}/api/races?date=2026-11-29`), "v2")
    expect(new Set([a, b, c]).size).toBe(3)
    expect(a.startsWith(`${BASE}/api/races?date=2026-11-29&`)).toBe(true)
  })

  it("RSC の応答と HTML を別のキーにする", () => {
    const html = edgeCacheKey(new Request(`${BASE}/races/1`), "v1")
    const rsc = edgeCacheKey(new Request(`${BASE}/races/1`, { headers: { RSC: "1" } }), "v1")
    const prefetch = edgeCacheKey(
      new Request(`${BASE}/races/1`, { headers: { RSC: "1", "Next-Router-Prefetch": "1" } }),
      "v1",
    )
    expect(new Set([html, rsc, prefetch]).size).toBe(3)
  })

  it("RSC に関係しないヘッダーはキーを変えない", () => {
    const plain = edgeCacheKey(new Request(`${BASE}/races/1`), "v1")
    const withUa = edgeCacheKey(new Request(`${BASE}/races/1`, { headers: { "user-agent": "x" } }), "v1")
    expect(withUa).toBe(plain)
  })
})

describe("edgeCacheTtlSeconds", () => {
  it("API は CDN-Cache-Control の max-age だけ持つ", () => {
    const res = response({
      "cache-control": "public, max-age=0, must-revalidate",
      "cdn-cache-control": "public, max-age=300, stale-while-revalidate=300",
    })
    expect(edgeCacheTtlSeconds(res)).toBe(300)
  })

  it("ISR のページは s-maxage を上限で頭打ちにする", () => {
    expect(edgeCacheTtlSeconds(response({ "cache-control": "s-maxage=300, stale-while-revalidate=31535700" }))).toBe(
      PAGE_MAX_SECONDS,
    )
    expect(edgeCacheTtlSeconds(response({ "cache-control": "s-maxage=30" }))).toBe(30)
  })

  it("ISR が古いページを返したときは持たない", () => {
    const res = response({ "cache-control": "s-maxage=300", "x-opennext-cache": "STALE" })
    expect(edgeCacheTtlSeconds(res)).toBeNull()
  })

  it("動的なページ、200 以外、Set-Cookie 付きは持たない", () => {
    expect(
      edgeCacheTtlSeconds(response({ "cache-control": "private, no-cache, no-store, max-age=0, must-revalidate" })),
    ).toBeNull()
    expect(edgeCacheTtlSeconds(response({ "cache-control": "s-maxage=300" }, 404))).toBeNull()
    expect(edgeCacheTtlSeconds(response({ "cache-control": "s-maxage=300", "set-cookie": "a=b" }))).toBeNull()
    expect(edgeCacheTtlSeconds(response({ "cdn-cache-control": "private" }))).toBeNull()
    expect(edgeCacheTtlSeconds(response({}))).toBeNull()
  })
})

describe("toStoredResponse / fromStoredResponse", () => {
  it("保存中は期限を max-age にし、取り出すとブラウザ向けの Cache-Control に戻す", async () => {
    const original = response({
      "cache-control": "public, max-age=0, must-revalidate",
      "cdn-cache-control": "public, max-age=60",
      "content-type": "application/json",
    })
    const stored = toStoredResponse(original, 60)
    expect(stored.headers.get("cache-control")).toBe("public, max-age=60")

    const served = fromStoredResponse(stored)
    expect(served.headers.get("cache-control")).toBe("public, max-age=0, must-revalidate")
    expect(served.headers.get("content-type")).toBe("application/json")
    expect(served.headers.get(EDGE_CACHE_HEADER)).toBe("HIT")
    expect(served.headers.has("x-edge-original-cache-control")).toBe(false)
    expect(await served.text()).toBe("body")
  })

  it("Vary は保存中だけ外し、取り出すと戻す", () => {
    const original = response({ "cache-control": "s-maxage=300", vary: "rsc, next-router-state-tree" })
    const stored = toStoredResponse(original, 60)
    expect(stored.headers.has("vary")).toBe(false)
    expect(fromStoredResponse(stored).headers.get("vary")).toBe("rsc, next-router-state-tree")
  })
})
