import Link from "next/link"

/**
 * 全ページ共通のフッター。予想の扱いの注意書きと利用規約へのリンクを置く。* /terms は静的なページなので先読みは既定のままでよい
 */
export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto flex flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed">
          予想は的中や払戻を保証するものではありません。馬券の購入はご自身の判断と責任で行ってください。20歳未満の方は馬券を購入できません。
        </p>
        <nav aria-label="サイト情報" className="shrink-0">
          <Link href="/terms" className="underline underline-offset-4 hover:text-foreground">
            利用規約
          </Link>
        </nav>
      </div>
    </footer>
  )
}
