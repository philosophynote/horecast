// `npm run build` から呼ぶ。DIRECT_URL があるときだけ prisma migrate deploy を実行する。
// Cloudflare Workers Builds では DIRECT_URL が本番ブランチのビルドにしか渡らないため、
// プレビュー（main 以外のブランチ）のビルドではマイグレーションを飛ばしてビルドを続ける。
import { spawnSync } from "node:child_process"

try {
  process.loadEnvFile()
} catch {
  // .env の無い環境（CI やプラットフォームのビルド）では何もしない
}

if (!process.env.DIRECT_URL) {
  console.warn("DIRECT_URL が未設定のため prisma migrate deploy を飛ばす")
  process.exit(0)
}

const result = spawnSync("prisma", ["migrate", "deploy"], { stdio: "inherit", shell: process.platform === "win32" })
if (result.error) throw result.error
process.exit(result.status ?? 1)
