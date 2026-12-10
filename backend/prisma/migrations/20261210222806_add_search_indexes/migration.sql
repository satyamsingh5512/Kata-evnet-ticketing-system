-- Trigram matching for name and venue search.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- CreateIndex
CREATE INDEX "events_name_trgm_idx" ON "events" USING GIN ("name" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "events_venue_trgm_idx" ON "events" USING GIN ("venue" gin_trgm_ops);

-- CreateIndex
CREATE INDEX "events_category_starts_at_idx" ON "events"("category", "starts_at");

