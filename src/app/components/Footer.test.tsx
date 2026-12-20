import { expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import { Footer } from "./Footer"

test("全ページのフッターに自己責任の注意書きと利用規約へのリンクを出す", () => {
  const html = renderToStaticMarkup(<Footer />)
  expect(html).toContain("馬券の購入はご自身の判断と責任で行ってください")
  expect(html).toContain('href="/terms"')
  expect(html).toContain("利用規約")
})
