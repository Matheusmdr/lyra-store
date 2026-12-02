-- Bring databases created with the original text product.category column
-- forward to the current Category relation without discarding catalog data.
CREATE TABLE "category" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "category_pkey" PRIMARY KEY ("id")
);

INSERT INTO "category" ("id", "name", "slug", "sortOrder", "updatedAt")
SELECT
    'cat_' || md5(category_name),
    category_name,
    trim(both '-' from regexp_replace(lower(category_name), '[^a-z0-9]+', '-', 'g')) || '-' || left(md5(category_name), 6),
    row_number() OVER (ORDER BY category_name) - 1,
    CURRENT_TIMESTAMP
FROM (
    SELECT DISTINCT trim("category") AS category_name
    FROM "product"
    WHERE trim("category") <> ''
) AS categories;

ALTER TABLE "product" ADD COLUMN "categoryId" TEXT;

UPDATE "product" AS product
SET "categoryId" = category."id"
FROM "category" AS category
WHERE trim(product."category") = category."name";

ALTER TABLE "product" ALTER COLUMN "categoryId" SET NOT NULL;
ALTER TABLE "product" DROP COLUMN "category";

CREATE UNIQUE INDEX "category_name_key" ON "category"("name");
CREATE UNIQUE INDEX "category_slug_key" ON "category"("slug");
CREATE INDEX "category_active_sortOrder_idx" ON "category"("active", "sortOrder");
CREATE INDEX "product_categoryId_active_idx" ON "product"("categoryId", "active");

ALTER TABLE "product"
ADD CONSTRAINT "product_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "category"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
