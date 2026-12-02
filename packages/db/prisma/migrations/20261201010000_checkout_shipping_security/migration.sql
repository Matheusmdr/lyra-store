ALTER TABLE "product"
ADD COLUMN "requiresShipping" BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE "order"
ADD COLUMN "shippingCents" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "guestAccessTokenHash" TEXT,
ADD COLUMN "stockReserved" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "order_guestAccessTokenHash_key"
ON "order"("guestAccessTokenHash");

ALTER TABLE "order_item"
ADD COLUMN "requiresShipping" BOOLEAN NOT NULL DEFAULT true;

UPDATE "product"
SET "requiresShipping" = false, "stock" = 0
WHERE "slug" = 'lyra-ui-kit-pro-license';

UPDATE "order_item" AS item
SET "requiresShipping" = product."requiresShipping"
FROM "product"
WHERE item."productId" = product."id";
