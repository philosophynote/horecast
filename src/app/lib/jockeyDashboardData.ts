import { unstable_cache } from "next/cache"
import { getPrisma } from "@/lib/prisma"
import { JOCKEY_SEARCH_LIMIT } from "./jockeyDashboard"

type JockeySearchEntry = { id: number; name: string; aliases: string[] }

/**
 * 検索に使う騎手名と成績表上の表記を1時間キャッシュする。
 * 成績表（約10万行）の部分一致は索引が効かず、検索のたびに全行をなめると1秒以上かかるため。
 * 騎手は数百人なので、絞り込みはメモリ上で行う
 */
const getJockeySearchEntries = unstable_cache(
  async (): Promise<JockeySearchEntry[]> => {
    const prisma = getPrisma()
    const [masters, recordNames] = await Promise.all([
      prisma.jockeyMaster.findMany({ select: { id: true, name: true } }),
      prisma.jockeyRacecourseRecord.groupBy({
        by: ["jockey_master_id", "jockey_name"],
        where: { jockey_master_id: { not: null } },
      }),
    ])
    const aliases = new Map<number, string[]>()
    for (const row of recordNames) {
      if (row.jockey_master_id === null) continue
      aliases.set(row.jockey_master_id, [...(aliases.get(row.jockey_master_id) ?? []), row.jockey_name])
    }
    return masters.map((master) => ({ ...master, aliases: aliases.get(master.id) ?? [] }))
  },
  ["jockey-search-entries"],
  { revalidate: 60 * 60 }
)

/** 騎手名か成績表上の表記に、大文字小文字を区別せず検索語を含む騎手を名前順に返す */
export function filterJockeys(entries: JockeySearchEntry[], q: string) {
  const needle = q.toLowerCase()
  return entries
    .filter((entry) => [entry.name, ...entry.aliases].some((name) => name.toLowerCase().includes(needle)))
    .sort((a, b) => a.name.localeCompare(b.name, "ja") || a.id - b.id)
    .map(({ id, name }) => ({ id, name }))
}

/** 空の検索では全件を返さない。余分な1件は検索の絞り直し案内に使う。 */
export async function searchJockeys(q: string) {
  if (!q) return { jockeys: [], hasMore: false }
  const matches = filterJockeys(await getJockeySearchEntries(), q)
  return { jockeys: matches.slice(0, JOCKEY_SEARCH_LIMIT), hasMore: matches.length > JOCKEY_SEARCH_LIMIT }
}

export async function getJockeyDashboardData(jockeyId: number) {
  return getPrisma().jockeyMaster.findUnique({
    where: { id: jockeyId },
    select: {
      id: true,
      name: true,
      JockeyRacecourseRecord: {
        select: {
          period: true,
          racecourse: true,
          surface: true,
          distance_band: true,
          rides: true,
          wins: true,
          seconds: true,
          thirds: true,
          first_race_date: true,
          last_race_date: true,
          generated_at: true,
        },
        orderBy: [{ generated_at: "desc" }, { id: "desc" }],
      },
    },
  })
}
