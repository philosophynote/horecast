import type { Entry, Predict, Result } from "@prisma/client"
import Link from "next/link"
import { formatInTimeZone } from "date-fns-tz"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/app/components/ui/table"
import { type HorseIndicatorLabels, INSUFFICIENT_LABEL } from "@/app/lib/indicatorLabels"
import type { HorsePredictionRank } from "@/app/lib/horsePredictionRanks"
import { frameColorClass } from "@/app/lib/frameColors"
import {
  FALLBACK_NOTE,
  formatRate,
  INSUFFICIENT_RECORD_LABEL,
  type JockeyRecordLabel,
  type JockeyRecordSummary,
  MIN_RIDES,
  NO_RECORD_LABEL,
  selectTopRateJockeyIds,
  TOP_RATE_COUNT,
} from "@/app/lib/jockeyRecordLabels"
import { buildIndicatorMarks, buildOriginalMarks, sortResults } from "@/app/lib/raceDetail"
import { jockeyDashboardHref } from "@/app/lib/jockeyDashboard"
import { horseTimeIndexHref } from "@/app/lib/horseTimeIndexDashboard"
import { FrameNumber } from "./FrameNumber"
import { IndicatorMeter } from "./IndicatorMeter"
import { TimeIndexSparkline } from "./TimeIndexSparkline"

type EntryWithMasters = Pick<
  Entry,
  "id" | "horse_number" | "bracket_number" | "sex" | "age" | "jockey_master_id" | "jockey_weight"
> & {
  HorseMaster: { name: string } | null
  JockeyMaster: { name: string } | null
}

type Props = {
  entries: EntryWithMasters[]
  predicts: Pick<Predict, "horse_number" | "score">[]
  indicators?: HorseIndicatorLabels[]
  indicatorPredictionRanks?: HorsePredictionRank[]
  /** OpenAI の印（RacePredictionComment.picks）から求めた順位 */
  openAiPredictionRanks?: HorsePredictionRank[]
  /** 確定後の着順。渡したときだけ「着」列に値が入る */
  results?: Pick<Result, "rank" | "horse_number">[]
  /** 騎手成績。障害レースや取得失敗時は null で、成績も脚注も出さない */
  jockeyRecords?: JockeyRecordSummary | null
}

const INDICATOR_COLUMNS = ["地力", "条件適性", "展開適性", "近走状態"] as const

function Mark({ mark }: { mark: string | undefined }) {
  if (!mark) return <span className="text-border">·</span>
  return <span className={mark === "◎" ? "text-primary" : "text-foreground"}>{mark}</span>
}

function finishClass(rank: string): string {
  const value = Number.parseInt(rank, 10)
  return !Number.isNaN(value) && value <= 3 ? "text-primary" : "text-muted-foreground"
}

/** 率の数字。レース内上位の騎手は文字を大きくして目立たせる */
function Rate({ rate, isTop, name }: { rate: number; isTop: boolean; name: string }) {
  return (
    <span
      className={`numeric text-foreground ${isTop ? "text-base font-bold" : "font-semibold"}`}
      title={isTop ? `レース内の${name}上位${TOP_RATE_COUNT}位以内` : undefined}
    >
      {formatRate(rate)}
    </span>
  )
}

/**
 * 騎手名の下に、このレースの開催条件での勝率・複勝率と騎乗数を出す。
 * 条件を広げた値は ※ を付け、注記の本文はテーブル下の脚注にまとめる。
 */
function JockeyRecord({
  label,
  isTopWinRate,
  isTopPlaceRate,
}: {
  label: JockeyRecordLabel | undefined
  isTopWinRate: boolean
  isTopPlaceRate: boolean
}) {
  if (!label || label.status === "none") {
    return <span className="mt-0.5 block text-xs text-muted-foreground">{NO_RECORD_LABEL}</span>
  }
  if (label.status === "insufficient") {
    return <span className="mt-0.5 block text-xs text-muted-foreground">{INSUFFICIENT_RECORD_LABEL}</span>
  }
  return (
    <>
      <span className="mt-0.5 block whitespace-nowrap text-xs leading-snug text-muted-foreground">
        勝率 <Rate rate={label.winRate} isTop={isTopWinRate} name="勝率" />
        <span className="mx-1 text-border">|</span>
        複勝率 <Rate rate={label.placeRate} isTop={isTopPlaceRate} name="複勝率" />{" "}
        <span className="numeric">{label.rides}騎乗</span>
      </span>
      <span
        className={`block whitespace-nowrap text-[11px] leading-snug ${label.isFallback ? "text-warning" : "text-muted-foreground"}`}
        title={label.isFallback ? FALLBACK_NOTE : undefined}
      >
        {label.isFallback && "※"}
        {label.conditionLabel}
      </span>
    </>
  )
}

function JockeyRecordFootnote({ summary }: { summary: JockeyRecordSummary }) {
  const hasFallback = summary.labels.some((label) => label.status === "ready" && label.isFallback)
  const generatedOn = summary.generatedAt ? formatInTimeZone(summary.generatedAt, "Asia/Tokyo", "yyyy-MM-dd") : null
  return (
    <div className="px-5 pb-4 text-xs leading-relaxed text-muted-foreground">
      <p>
        騎手成績はJRA平地（障害・地方・海外を含まない）の集計で、勝率 = 1着 / 騎乗数、複勝率 = 3着以内 / 騎乗数。
        レース内で上位{TOP_RATE_COUNT}位以内の率は大きく表示しています。
        {generatedOn && (
          <>
            {" "}
            <span className="numeric">{generatedOn}</span> 時点。
          </>
        )}
      </p>
      {hasFallback && (
        <p className="text-warning">
          ※ 開催条件での騎乗数が{MIN_RIDES}未満のため、距離・芝ダ・競馬場の順に条件を広げた値です。{FALLBACK_NOTE}。
        </p>
      )}
    </div>
  )
}

/** 出馬表とAI指標 */
export function EntryTable({
  entries,
  predicts,
  indicators = [],
  indicatorPredictionRanks = [],
  openAiPredictionRanks = [],
  results,
  jockeyRecords = null,
}: Props) {
  const rows = [...entries].sort((a, b) => a.horse_number - b.horse_number)
  const indicatorMap = new Map(indicators.map((indicator) => [indicator.horseNumber, indicator]))
  const originalMarks = buildOriginalMarks(predicts)
  const indicatorMarks = buildIndicatorMarks(indicatorPredictionRanks)
  const openAiMarks = buildIndicatorMarks(openAiPredictionRanks)
  const finishByHorse = new Map(results ? sortResults(results).map((result) => [result.horse_number, result.rank]) : [])
  const showIndicators = indicators.length > 0
  const showFinish = results !== undefined && results.length > 0
  const jockeyRecordMap = new Map((jockeyRecords?.labels ?? []).map((label) => [label.jockeyMasterId, label]))
  const showJockeyRecords = jockeyRecords !== null
  const topWinRateIds = selectTopRateJockeyIds(jockeyRecords?.labels ?? [], "winRate")
  const topPlaceRateIds = selectTopRateJockeyIds(jockeyRecords?.labels ?? [], "placeRate")
  // 騎手成績の2行が入ると騎手列が広がるので、表の最小幅も合わせる
  const tableMinWidth = showIndicators
    ? showJockeyRecords
      ? "min-w-[1370px]"
      : "min-w-[1170px]"
    : showJockeyRecords
      ? "min-w-[830px]"
      : "min-w-[710px]"

  return (
    <section aria-labelledby="entries-title" className="rounded-xl border border-border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-3 px-5 pb-1.5 pt-4">
        <h2 id="entries-title" className="text-xl font-bold">
          出馬表とAI指標
        </h2>
        {showIndicators && (
          <div className="flex flex-wrap items-center gap-3.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="flex gap-[3px]" aria-hidden="true">
                <span className="h-1.5 w-2.5 rounded-[1px] bg-primary" />
                <span className="h-1.5 w-2.5 rounded-[1px] bg-primary" />
                <span className="h-1.5 w-2.5 rounded-[1px] bg-primary" />
                <span className="h-1.5 w-2.5 rounded-[1px] bg-border" />
                <span className="h-1.5 w-2.5 rounded-[1px] bg-border" />
              </span>
              目盛りはレース内の相対評価
            </span>
            <span>指数は100が同条件の標準的な勝ち時計</span>
          </div>
        )}
      </div>
      <div className="overflow-x-auto px-2.5 pb-3">
        <Table className={tableMinWidth}>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-10">着</TableHead>
              <TableHead className="w-8">枠</TableHead>
              <TableHead className="w-14">馬番</TableHead>
              <TableHead className="w-14 text-center">独自</TableHead>
              <TableHead className="w-16 text-center">AI予想</TableHead>
              <TableHead className="w-16 text-center">OpenAI</TableHead>
              <TableHead className="min-w-[170px]">馬名</TableHead>
              <TableHead className={showJockeyRecords ? "min-w-[230px]" : "min-w-[120px]"}>騎手 · 斤量</TableHead>
              {showIndicators &&
                INDICATOR_COLUMNS.map((name) => (
                  <TableHead key={name} className="min-w-[120px]">
                    {name}
                  </TableHead>
                ))}
              {showIndicators && <TableHead className="min-w-[170px]">タイム指数（直近5走）</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((entry) => {
              const original = originalMarks.get(entry.horse_number)
              const indicator = indicatorMarks.get(entry.horse_number)
              const openAi = openAiMarks.get(entry.horse_number)
              const labels = indicatorMap.get(entry.horse_number)
              const insufficient = !labels || labels.isInsufficient
              const highlighted = original === "◎" || indicator === "◎" || openAi === "◎"
              const finish = finishByHorse.get(entry.horse_number)
              return (
                <TableRow key={entry.id} className={highlighted ? "bg-accent hover:bg-accent" : undefined}>
                  <TableCell className={`numeric text-base font-semibold ${finish ? finishClass(finish) : "text-muted-foreground"}`}>
                    {showFinish ? (finish ?? "—") : ""}
                  </TableCell>
                  <TableCell>
                    <span
                      aria-label={`${entry.bracket_number}枠`}
                      className={`block h-[30px] w-2.5 rounded-sm ${frameColorClass(entry.bracket_number)}`}
                    />
                  </TableCell>
                  <TableCell>
                    <FrameNumber bracketNumber={entry.bracket_number}>{entry.horse_number}</FrameNumber>
                  </TableCell>
                  <TableCell className="text-center text-xl">
                    <Mark mark={original} />
                  </TableCell>
                  <TableCell className="text-center text-xl">
                    <Mark mark={indicator} />
                  </TableCell>
                  <TableCell className="text-center text-xl">
                    <Mark mark={openAi} />
                  </TableCell>
                  <TableCell className="min-w-0">
                    {entry.HorseMaster ? <Link href={horseTimeIndexHref(entry.HorseMaster.name)} prefetch={false} className="block truncate text-[15px] font-bold underline decoration-border underline-offset-4 hover:text-primary">{entry.HorseMaster.name}</Link> : <span className="block text-[15px] font-bold">不明</span>}
                    <span className="block text-xs text-muted-foreground">
                      {entry.sex}
                      {entry.age}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="block whitespace-nowrap">
                      {entry.JockeyMaster ? (
                        <Link href={jockeyDashboardHref(entry.jockey_master_id)} prefetch={false} className="underline decoration-border underline-offset-4 hover:text-primary">
                          {entry.JockeyMaster.name}
                        </Link>
                      ) : "不明"}{" "}
                      <span className="numeric text-xs text-muted-foreground">{entry.jockey_weight}kg</span>
                    </span>
                    {showJockeyRecords && (
                      <JockeyRecord
                        label={jockeyRecordMap.get(entry.jockey_master_id)}
                        isTopWinRate={topWinRateIds.has(entry.jockey_master_id)}
                        isTopPlaceRate={topPlaceRateIds.has(entry.jockey_master_id)}
                      />
                    )}
                  </TableCell>
                  {showIndicators &&
                    (insufficient ? (
                      <TableCell colSpan={INDICATOR_COLUMNS.length}>
                        <span className="inline-block rounded-md border border-dashed border-muted-foreground px-3 py-1 text-xs text-muted-foreground">
                          {INSUFFICIENT_LABEL} · 国内の出走履歴がありません
                        </span>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell>
                          <IndicatorMeter name="地力" indicator={labels.ability} />
                        </TableCell>
                        <TableCell>
                          <IndicatorMeter name="条件適性" indicator={labels.conditionFit} />
                        </TableCell>
                        <TableCell>
                          <IndicatorMeter name="展開適性" indicator={labels.paceFit} />
                        </TableCell>
                        <TableCell>
                          <IndicatorMeter name="近走状態" indicator={labels.freshness} levelCount={4} />
                        </TableCell>
                      </>
                    ))}
                  {showIndicators && (
                    <TableCell>
                      <TimeIndexSparkline recentTimeIndexes={labels?.recentTimeIndexes ?? []} />
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
      {jockeyRecords && <JockeyRecordFootnote summary={jockeyRecords} />}
    </section>
  )
}
