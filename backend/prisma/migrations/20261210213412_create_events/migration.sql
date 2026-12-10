-- CreateEnum
CREATE TYPE "EventCategory" AS ENUM ('CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE');

-- CreateTable
CREATE TABLE "events" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "category" "EventCategory" NOT NULL,
    "starts_at" TIMESTAMP(3) NOT NULL,
    "price_in_cents" INTEGER NOT NULL,
    "seats_available" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "events_code_key" ON "events"("code");

-- CreateIndex
CREATE INDEX "events_starts_at_idx" ON "events"("starts_at");

-- Last line of defence: even a bug in the booking code cannot oversell or set a negative price.
ALTER TABLE "events" ADD CONSTRAINT "events_seats_available_not_negative" CHECK ("seats_available" >= 0);
ALTER TABLE "events" ADD CONSTRAINT "events_price_not_negative" CHECK ("price_in_cents" >= 0);
