import { describe, expect, test } from "vitest"
import { type OpenAiPickSource, parseOpenAiPicks, toOpenAiPredictionRanks } from "./openAiPicks"

const comment = (picks: unknown, generatedAt: string, provider = "openai"): OpenAiPickSource => ({
  provider,
  picks: picks as OpenAiPickSource["picks"],
  generated_at: new Date(generatedAt),
})

describe("parseOpenAiPicks", () => {
  test("◎○▲△ を 1〜4 位にし、順位順に並べる", () => {
    const picks = [
      { horse_number: 3, mark: "▲" },
      { horse_number: 7, mark: "◎" },
      { horse_number: 1, mark: "△" },
      { horse_number: 12, mark: "○" },
    ]
    expect(parseOpenAiPicks(picks)).toEqual([
      { horseNumber: 7, rank: 1 },
      { horseNumber: 12, rank: 2 },
      { horseNumber: 3, rank: 3 },
      { horseNumber: 1, rank: 4 },
    ])
  })

  test("配列でなければ空", () => {
    expect(parseOpenAiPicks(null)).toEqual([])
    expect(parseOpenAiPicks({ horse_number: 1, mark: "◎" })).toEqual([])
  })

  test("知らない印や型の崩れた要素は捨てる", () => {
    const picks = [
      { horse_number: 2, mark: "☆" },
      { horse_number: "5", mark: "◎" },
      { horse_number: 0, mark: "○" },
      { horse_number: 1.5, mark: "▲" },
      null,
      "◎",
      { horse_number: 4, mark: "○" },
    ]
    expect(parseOpenAiPicks(picks)).toEqual([{ horseNumber: 4, rank: 2 }])
  })

  test("同じ馬に印が2つあれば強い方を残す", () => {
    const picks = [
      { horse_number: 5, mark: "▲" },
      { horse_number: 5, mark: "◎" },
    ]
    expect(parseOpenAiPicks(picks)).toEqual([{ horseNumber: 5, rank: 1 }])
  })
})

describe("toOpenAiPredictionRanks", () => {
  test("印のある最新の openai 行を使う", () => {
    const rows = [
      comment([{ horse_number: 1, mark: "◎" }], "2026-12-19T00:00:00Z"),
      comment([{ horse_number: 2, mark: "◎" }], "2026-12-19T01:00:00Z"),
    ]
    expect(toOpenAiPredictionRanks(rows)).toEqual([{ horseNumber: 2, rank: 1 }])
  })

  test("印の無い旧版の行は、新しくても飛ばす", () => {
    const rows = [
      comment([{ horse_number: 1, mark: "◎" }], "2026-12-19T00:00:00Z"),
      comment([], "2026-12-19T02:00:00Z"),
    ]
    expect(toOpenAiPredictionRanks(rows)).toEqual([{ horseNumber: 1, rank: 1 }])
  })

  test("openai 以外のプロバイダーは使わない", () => {
    const rows = [comment([{ horse_number: 1, mark: "◎" }], "2026-12-19T00:00:00Z", "anthropic")]
    expect(toOpenAiPredictionRanks(rows)).toEqual([])
  })

  test("行が無ければ空", () => {
    expect(toOpenAiPredictionRanks([])).toEqual([])
  })
})
