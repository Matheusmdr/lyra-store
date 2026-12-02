ALTER TABLE "product" ADD COLUMN "digitalAssetKey" TEXT;

-- Prevent incomplete digital listings from being sold before a real file is attached.
UPDATE "product" SET "active" = false
WHERE "requiresShipping" = false AND "digitalAssetKey" IS NULL;