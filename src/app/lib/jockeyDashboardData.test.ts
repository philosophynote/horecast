import { beforeEach, expect, test, vi } from "vitest"
import { filterJockeys, getJockeyDashboardData, searchJockeys } from "./jockeyDashboardData"
import { getPrisma } from "@/lib/prisma"

vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }))
vi.mock("@/lib/prisma", () => {
  const prisma = {
    jockeyMaster: { findMany: vi.fn(), findUnique: vi.fn() },
    jockeyRacecourseRecord: { groupBy: vi.fn() },
  }
  return { getPrisma: () => prisma }
})

const prisma = getPrisma()

beforeEach(() => vi.resetAllMocks())

test("空の検索ではデータベースへ問い合わせない", async () => {
  expect(await searchJockeys("")).toEqual({ jockeys: [], hasMore: false })
  expect(prisma.jockeyMaster.findMany).not.toHaveBeenCalled()
  expect(prisma.jockeyRacecourseRecord.groupBy).not.toHaveBeenCalled()
})

test("騎手名を部分一致で探し、表示件数に上限を設ける", async () => {
  const masters = Array.from({ length: 22 }, (_, i) => ({ id: i + 1, name: i === 21 ? "川田将雅" : `武${String(i + 1).padStart(2, "0")}` }))
  vi.mocked(prisma.jockeyMaster.findMany).mockResolvedValue(masters as never)
  vi.mocked(prisma.jockeyRacecourseRecord.groupBy).mockResolvedValue([] as never)
  const result = await searchJockeys("武")
  expect(result.jockeys).toHaveLength(20)
  expect(result.jockeys[0]).toEqual({ id: 1, name: "武01" })
  expect(result.hasMore).toBe(true)
  // 成績表の全行をなめる部分一致の問い合わせは投げない
  expect(prisma.jockeyMaster.findMany).toHaveBeenCalledWith({ select: { id: true, name: true } })
})

test("成績表上の表記でも見つけ、大文字小文字を区別しない", () => {
  const entries = [
    { id: 2, name: "ルメール", aliases: ["C.ルメール"] },
    { id: 1, name: "デムーロ", aliases: ["M.デムーロ"] },
    { id: 3, name: "武豊", aliases: [] },
  ]
  expect(filterJockeys(entries, "c.ルメ")).toEqual([{ id: 2, name: "ルメール" }])
  expect(filterJockeys(entries, "ー")).toEqual([{ id: 1, name: "デムーロ" }, { id: 2, name: "ルメール" }])
})

test("成績表の表記は騎手IDごとにまとめる", async () => {
  vi.mocked(prisma.jockeyMaster.findMany).mockResolvedValue([{ id: 7, name: "ルメール" }] as never)
  vi.mocked(prisma.jockeyRacecourseRecord.groupBy).mockResolvedValue([{ jockey_master_id: 7, jockey_name: "C.ルメール" }] as never)
  expect(await searchJockeys("C.")).toEqual({ jockeys: [{ id: 7, name: "ルメール" }], hasMore: false })
})

test("成績は選択した騎手の関連行だけを取得する", async () => {
  vi.mocked(prisma.jockeyMaster.findUnique).mockResolvedValue(null)
  expect(await getJockeyDashboardData(12)).toBeNull()
  expect(prisma.jockeyMaster.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 12 } }))
})
