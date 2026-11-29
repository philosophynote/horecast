import type { MetadataRoute } from "next"

/**
 * すべてのクローラーにサイト全体を辿らせない。
 * 利用者は開発者本人だけで、検索に載せる必要がない。クローラーがキャッシュに無いレース詳細などを
 * 順に開くと、そのたびに描画が走って Workers 無料プランの CPU 上限（1リクエスト 10ms）を超える。
 * robots.txt を守らないクローラーは Cloudflare 側のボット対策で止める
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  }
}
