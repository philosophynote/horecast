import { expect, test } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import NotFound, { metadata } from "./not-found"
import Error from "./error"

test("404は日本語で、トップへ戻る導線を出す", () => {
  const html = renderToStaticMarkup(<NotFound />)
  expect(html).toContain("ページが見つかりません")
  expect(html).toContain('href="/"')
  expect(metadata.title).toBe("ページが見つかりません - Horecast")
})

test("エラー画面は内容を出さず、再読み込みとトップへの導線を出す", () => {
  const html = renderToStaticMarkup(<Error retry={() => {}} />)
  expect(html).toContain("ページを表示できませんでした")
  expect(html).toContain("再読み込み")
  expect(html).toContain('href="/"')
})
