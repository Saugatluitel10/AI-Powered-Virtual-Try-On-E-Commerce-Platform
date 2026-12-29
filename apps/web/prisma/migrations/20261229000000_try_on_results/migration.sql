-- Keep legacy sessions but store only explicitly saved private preview images.
ALTER TABLE "TryOnSession" ADD COLUMN "image" BLOB;
UPDATE "Product" SET "isTryonEnabled" = CASE WHEN "id" IN ('demo-2','demo-6','demo-14','demo-15','demo-31','demo-34') THEN 1 ELSE 0 END;
