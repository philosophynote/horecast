-- 競走馬データの馬名検索を速くする。
-- 完全一致（馬ごとの集計）は B-tree、部分一致（候補検索の LIKE '%…%'）は pg_trgm の GIN 索引を使う。
-- Supabase は拡張を extensions スキーマに置くので、ローカル DB でも同じ場所に作る。
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;

CREATE INDEX "HorseTimeIndex_horse_name_idx" ON "HorseTimeIndex"("horse_name");
CREATE INDEX "HorseTimeIndex_horse_name_trgm_idx" ON "HorseTimeIndex" USING GIN ("horse_name" extensions.gin_trgm_ops);
