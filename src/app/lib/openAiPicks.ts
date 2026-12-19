import type { RacePredictionComment } from "@prisma/client"
import type { HorsePredictionRank } from "@/app/lib/horsePredictionRanks"

/**
 * RacePredictionComment.picks（OpenAI 自身の印）を、ルールベースと同じ順位の形へ変える純粋なヘルパー。
 * ◎○▲△ を 1〜4 位とみなし、推奨馬券も同じ規則で組み立てられるようにする
 */

export const OPENAI_PROVIDER = "openai"

const PICK_MARKS = ["◎", "○", "▲", "△"] as const

export type OpenAiPickSource = Pick<RacePredictionComment, "provider" | "picks" | "generated_at">

/** picks の JSON を順位に変える。形の崩れた要素は捨て、同じ馬は強い方の印だけ残す */
export function parseOpenAiPicks(picks: unknown): HorsePredictionRank[] {
  if (!Array.isArray(picks)) return []
  const rankByHorse = new Map<number, number>()
  for (const item of picks) {
    if (typeof item !== "object" || item === null) continue
    const { horse_number: horseNumber, mark } = item as { horse_number?: unknown; mark?: unknown }
    if (typeof horseNumber !== "number" || !Number.isInteger(horseNumber) || horseNumber <= 0) continue
    const rank = PICK_MARKS.indexOf(mark as (typeof PICK_MARKS)[number]) + 1
    if (rank === 0) continue
    const current = rankByHorse.get(horseNumber)
    if (current === undefined || rank < current) rankByHorse.set(horseNumber, rank)
  }
  return [...rankByHorse.entries()]
    .map(([horseNumber, rank]) => ({ horseNumber, rank }))
    .sort((a, b) => a.rank - b.rank || a.horseNumber - b.horseNumber)
}

/**
 * provider が openai の行のうち、印が入っている最新の生成結果の順位。
 * 印の無い旧版（race-comment-v2 まで）の行は飛ばす
 */
export function toOpenAiPredictionRanks(comments: OpenAiPickSource[]): HorsePredictionRank[] {
  const candidates = comments
    .filter((comment) => comment.provider === OPENAI_PROVIDER)
    .map((comment) => ({ time: comment.generated_at.getTime(), ranks: parseOpenAiPicks(comment.picks) }))
    .filter((candidate) => candidate.ranks.length > 0)
  if (candidates.length === 0) return []
  return candidates.reduce((newest, candidate) => (candidate.time > newest.time ? candidate : newest)).ranks
}
