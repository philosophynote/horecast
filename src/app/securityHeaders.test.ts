import { readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, test } from "vitest"
import nextConfig, { securityHeaders } from "../../next.config"

test("全ページと API にセキュリティヘッダを付ける", async () => {
  const rules = await nextConfig.headers!()
  expect(rules).toEqual([{ source: "/:path*", headers: securityHeaders }])
  const keys = securityHeaders.map((header) => header.key)
  expect(keys).toEqual(expect.arrayContaining([
    "Strict-Transport-Security",
    "X-Content-Type-Options",
    "X-Frame-Options",
    "Content-Security-Policy",
  ]))
})

test("静的アセットにも同じセキュリティヘッダを付け、ハッシュ付きファイルは1年持たせる", () => {
  const file = readFileSync(join(__dirname, "../../public/_headers"), "utf8")
  for (const { key, value } of securityHeaders) {
    expect(file).toContain(`  ${key}: ${value}`)
  }
  expect(file).toMatch(/\/_next\/static\/\*\n {2}Cache-Control: public, max-age=31536000, immutable/)
})
