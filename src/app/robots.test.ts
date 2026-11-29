import { describe, expect, it } from "vitest"
import robots from "./robots"

describe("robots", () => {
  it("すべてのクローラーにサイト全体を辿らせない", () => {
    const { rules } = robots()
    const ruleList = Array.isArray(rules) ? rules : [rules]
    expect(ruleList).toEqual([{ userAgent: "*", disallow: "/" }])
  })
})
