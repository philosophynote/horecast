-- horecast-predictor の race_comment_batch（race-comment-v3）が保存する OpenAI 自身の印。
-- [{"horse_number": 5, "mark": "◎"}, ...] を強い順（◎○▲△）に並べる。v2 以前の行は空配列。
-- 既存テーブルへの列追加なので、GRANT と RLS は今のまま。
-- AlterTable
ALTER TABLE "RacePredictionComment" ADD COLUMN "picks" JSONB NOT NULL DEFAULT '[]'::jsonb;
