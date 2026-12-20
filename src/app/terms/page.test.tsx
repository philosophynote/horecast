import { expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import TermsPage, { metadata } from "./page"

test("馬券の購入は利用者の判断と責任で行う旨を条文に書く", () => {
  const html = renderToStaticMarkup(<TermsPage />)
  expect(html).toContain("第3条（馬券の購入と自己責任）")
  expect(html).toContain("利用者ご自身の判断と責任で決めてください")
  expect(html).toContain("運営者は一切の責任を負いません")
  expect(html).toContain("20歳未満の方は、法律により馬券を購入できません")
})

test("Googleアナリティクスの利用と外部リンクを新しいタブで開く設定を書く", () => {
  const html = renderToStaticMarkup(<TermsPage />)
  expect(html).toContain("Googleアナリティクス")
  expect(html).toContain('href="https://tools.google.com/dlpage/gaoptout?hl=ja"')
  expect(html).toContain('rel="noopener noreferrer"')
})

test("ページタイトルを付ける", () => {
  expect(metadata.title).toBe("利用規約 - Horecast")
})
