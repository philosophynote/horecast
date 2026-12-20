"use client"

import Link from "next/link"

/**
 * 個別の error.tsx を持たないページ（レース詳細など）の描画エラー。
 * サーバーのエラー内容は画面に出さない
 */
export default function Error({ retry }: { retry: () => void }) {
  return (
    <main className="container mx-auto flex min-h-screen flex-col items-center gap-4 bg-background px-4 py-16 text-center">
      <h1 className="text-2xl font-bold">ページを表示できませんでした</h1>
      <p role="alert" className="text-sm text-muted-foreground">時間をおいて、もう一度お試しください。</p>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          onClick={() => retry()}
          className="min-h-11 rounded-[10px] bg-primary px-5 text-sm font-bold text-primary-foreground"
        >
          再読み込み
        </button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-[10px] border border-border px-5 text-sm">
          レース一覧へ
        </Link>
      </div>
    </main>
  )
}
