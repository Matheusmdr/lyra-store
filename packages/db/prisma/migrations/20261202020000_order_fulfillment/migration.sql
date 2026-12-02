CREATE TYPE "FulfillmentStatus" AS ENUM (
  'NOT_APPLICABLE',
  'UNFULFILLED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED'
);

ALTER TABLE "order"
ADD COLUMN "fulfillmentStatus" "FulfillmentStatus" NOT NULL DEFAULT 'UNFULFILLED',
ADD COLUMN "trackingCode" TEXT,
ADD COLUMN "shippedAt" TIMESTAMP(3),
ADD COLUMN "deliveredAt" TIMESTAMP(3);

UPDATE "order" AS o
SET "fulfillmentStatus" = 'NOT_APPLICABLE'
WHERE o."status" IN ('FAILED', 'CANCELED', 'REFUNDED', 'REFUND_PENDING')
   OR NOT EXISTS (
      SELECT 1
      FROM "order_item" AS oi
      WHERE oi."orderId" = o."id"
        AND oi."requiresShipping" = true
   );
