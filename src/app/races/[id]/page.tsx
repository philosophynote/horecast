import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense, cache } from "react"
import { getPrisma } from "@/lib/prisma"
import { AiVerdict } from "@/app/components/AiVerdict"
import { EntryTable } from "@/app/components/EntryTable"
import { PayoutTable } from "@/app/components/PayoutTable"
import { RaceHeader } from "@/app/components/RaceHeader"
import { type AdjacentRace, RaceNavigation } from "@/app/components/RaceNavigation"
import {
  RacePredictionComments,
  RacePredictionCommentsSkeleton,
} from "@/app/components/RacePredictionComments"
import { RaceResultTable } from "@/app/components/RaceResultTable"
import { StaleRefresher } from "@/app/components/StaleRefresher"
import { RecommendedBets, type RecommendedBetSection } from "@/app/components/RecommendedBets"
import { getHorseIndicatorLabelsByRaceId } from "@/app/lib/horseIndicators"
import { getJockeyRecordSummary } from "@/app/lib/jockeyRecords"
import { OPENAI_PROVIDER, toOpenAiPredictionRanks } from "@/app/lib/openAiPicks"
import {
  applyPayoutsToRecommendedBets,
  buildRecommendedBetsFromRanks,
} from "@/app/lib/predictionRecommendations"
import {
  type BetModel,
  type RecommendedBetDisplay,
  buildBetSummary,
  buildIndicatorMarks,
  buildOriginalMarks,
  buildVerdictRows,
  groupBetsForDisplay,
  resolveSettlement,
  topPickAgreement,
} from "@/app/lib/raceDetail"
import { nowAsStoredClock } from "@/app/lib/raceList"
import { RACE_PAGE_REVALIDATE_SECONDS } from "@/app/lib/staleRender"

type PageProps = { params: Promise<{ id: string }> }

// ISR にしてキャッシュ（R2）から返す。毎回の描画（約360KB）は配信先の無料枠を食う。
// 発走前の状態表示や払戻の反映は最大5分遅れる。値は RACE_PAGE_REVALIDATE_SECONDS と揃える
export const revalidate = 300

// ビルド時には作らず、初回アクセスで生成してキャッシュする
export async function generateStaticParams(): Promise<{ id: string }[]> {
  return []
}

// generateMetadata とページで同じ取得を共有する（同一リクエスト内で1回だけ実行される）
const getRaceWithEntries = cache(async (id: number) =>
  getPrisma().race.findUnique({
    where: { id },
    include: {
      entries: { include: { HorseMaster: true, JockeyMaster: true } },
      predicts: true,
      results: true,
      payouts: true,
      recommended_bets: true,
      // OpenAI の印。コメント本文は RacePredictionComments が後から流すので、ここでは印だけ取る
      prediction_comments: {
        where: { provider: OPENAI_PROVIDER },
        select: { provider: true, picks: true, generated_at: true },
      },
    },
  }),
)

/** 前後のレース。race_time の前後で探すので競馬場をまたぐ */
async function getNavigation(raceTime: Date | null): Promise<{ prev: AdjacentRace | null; next: AdjacentRace | null }> {
  if (!raceTime) return { prev: null, next: null }
  const select = { id: true, track: true, number: true, name: true } as const
  const prisma = getPrisma()
  const [prev, next] = await Promise.all([
    prisma.race.findFirst({ where: { race_time: { lt: raceTime } }, orderBy: { race_time: "desc" }, select }),
    prisma.race.findFirst({ where: { race_time: { gt: raceTime } }, orderBy: { race_time: "asc" }, select }),
  ])
  return { prev, next }
}

const MAX_INT4 = 2147483647

/** 数字だけで Postgres の Int に収まる id だけを通す。それ以外は Prisma に渡さず 404 にする */
function parseRaceId(idParam: string): number | null {
  if (!/^\d+$/.test(idParam)) return null
  const id = Number(idParam)
  return Number.isSafeInteger(id) && id <= MAX_INT4 ? id : null
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id: idParam } = await params
  const id = parseRaceId(idParam)
  const race = id === null ? null : await getRaceWithEntries(id)
  if (!race) return { title: "レースが見つかりません - Horecast" }
  return { title: `${race.track}${race.number}R ${race.name} - Horecast` }
}

export default async function RacePage({ params }: PageProps) {
  const { id: idParam } = await params
  const id = parseRaceId(idParam)
  if (id === null) notFound()

  const race = await getRaceWithEntries(id)
  if (!race) notFound()

  // 騎手成績は出走馬の騎手IDが要るのでレース取得の後、前後レース・指標と並列に1クエリで取る
  const [navigation, indicatorResult, jockeyRecords] = await Promise.all([
    getNavigation(race.race_time),
    getHorseIndicatorLabelsByRaceId(id),
    getJockeyRecordSummary(
      race,
      race.entries.map((entry) => entry.jockey_master_id),
    ),
  ])
  const { indicators, predictionRanks, expectedPace } = indicatorResult

  // ISR ではこの時刻が「描画した時点」になる。状態の判定と、古い描画の取り直しの両方に使う
  const renderedAt = new Date()
  const isSettled = race.payouts.length > 0
  const settlement = resolveSettlement(
    { race_time: race.race_time, payoutCount: race.payouts.length },
    nowAsStoredClock(renderedAt),
  )

  const originalMarks = buildOriginalMarks(race.predicts)
  const indicatorMarks = buildIndicatorMarks(predictionRanks)
  const openAiRanks = toOpenAiPredictionRanks(race.prediction_comments)
  const openAiMarks = buildIndicatorMarks(openAiRanks)
  const marks = { original: originalMarks, indicator: indicatorMarks, openai: openAiMarks }

  // 払戻は保存値ではなく Payout 行から再計算し、統計・一覧と同じ値にする
  const betsByModel: Record<BetModel, RecommendedBetDisplay[]> = {
    original: applyPayoutsToRecommendedBets(race.recommended_bets, race.payouts),
    indicator: applyPayoutsToRecommendedBets(buildRecommendedBetsFromRanks(predictionRanks), race.payouts),
    openai: applyPayoutsToRecommendedBets(buildRecommendedBetsFromRanks(openAiRanks), race.payouts),
  }

  const betSection = (key: BetModel, title: string, emptyMessage: string): RecommendedBetSection => ({
    key,
    title,
    summary: betsByModel[key].length > 0 ? buildBetSummary(betsByModel[key], isSettled) : null,
    groups: groupBetsForDisplay(betsByModel[key]),
    emptyMessage,
  })
  const betSections: RecommendedBetSection[] = [
    betSection("original", "独自予想", "独自予想の推奨馬券はまだ登録されていません"),
    betSection("indicator", "ルールベース", "ルールベースのデータはまだ登録されていません"),
    betSection("openai", "OpenAI", "OpenAIの印はまだありません"),
  ]

  return (
    <main className="container mx-auto flex min-h-screen flex-col gap-7 bg-background px-4 py-6">
      <StaleRefresher renderedAt={renderedAt.toISOString()} maxAgeSeconds={RACE_PAGE_REVALIDATE_SECONDS} />
      <RaceHeader
        race={race}
        entryCount={race.entries.length}
        expectedPace={expectedPace}
        settlement={settlement}
        prev={navigation.prev}
        next={navigation.next}
      />

      <AiVerdict
        agreement={topPickAgreement(marks)}
        cards={[
          { title: "独自予想", engine: "独自予想モデル", rows: buildVerdictRows(originalMarks, race.entries, indicators) },
          { title: "ルールベース", engine: "地力・条件・展開の配点", rows: buildVerdictRows(indicatorMarks, race.entries, indicators) },
          { title: "OpenAI", engine: "LLMの見立て", rows: buildVerdictRows(openAiMarks, race.entries, indicators) },
        ]}
      />

      <EntryTable
        entries={race.entries}
        predicts={race.predicts}
        indicators={indicators}
        indicatorPredictionRanks={predictionRanks}
        openAiPredictionRanks={openAiRanks}
        results={isSettled ? race.results : undefined}
        jockeyRecords={jockeyRecords}
      />

      <Suspense fallback={<RacePredictionCommentsSkeleton />}>
        <RacePredictionComments netkeibaRaceId={race.netkeiba_race_id} />
      </Suspense>

      <RecommendedBets
        isSettled={isSettled}
        sections={betSections}
        brackets={race.entries.map((entry) => ({ horseNumber: entry.horse_number, bracketNumber: entry.bracket_number }))}
      />

      {isSettled ? (
        <section
          aria-label="レース結果と払戻"
          className="grid grid-cols-[repeat(auto-fit,minmax(min(380px,100%),1fr))] gap-4"
        >
          {race.results.length > 0 && (
            <RaceResultTable results={race.results} marks={marks} />
          )}
          <PayoutTable payouts={race.payouts} betsByModel={betsByModel} />
        </section>
      ) : (
        <section className="rounded-xl border border-dashed border-border p-7 text-center text-muted-foreground">
          レース結果と払戻は確定後に表示されます
        </section>
      )}

      <RaceNavigation prev={navigation.prev} next={navigation.next} />
    </main>
  )
}
