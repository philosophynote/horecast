import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = {
  title: "ページが見つかりません - Horecast",
}

/** 存在しないURL全般の404。レース詳細は races/[id]/not-found.tsx が別に出す */
export default function NotFound() {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center gap-4 bg-background px-4 py-16 text-center">
      <div className="numeric text-xs tracking-[0.14em] text-muted-foreground">404 NOT FOUND</div>
      <h1 className="text-2xl font-bold">ページが見つかりません</h1>
      <p className="text-sm text-muted-foreground">URLが間違っているか、ページが削除された可能性があります。</p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-[10px] bg-primary px-5 text-sm font-bold text-primary-foreground"
      >
        レース一覧へ
      </Link>
    </main>
  )
}
