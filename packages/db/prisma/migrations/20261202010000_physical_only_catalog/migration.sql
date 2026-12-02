-- Keep purchased legacy products for order history, but prevent new digital sales.
UPDATE "product"
SET "active" = false
WHERE "requiresShipping" = false;

DELETE FROM "product" AS p
WHERE p."requiresShipping" = false
  AND NOT EXISTS (
    SELECT 1 FROM "order_item" AS oi WHERE oi."productId" = p."id"
  );

DELETE FROM "category" AS c
WHERE c."slug" = 'digital'
  AND NOT EXISTS (
    SELECT 1 FROM "product" AS p WHERE p."categoryId" = c."id"
  );
