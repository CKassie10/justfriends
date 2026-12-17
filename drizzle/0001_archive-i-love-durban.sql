-- Take the I Love Durban Tee off the shop. Archived rather than deleted so any
-- past orders that reference its variants keep their history.
UPDATE "product" SET "status" = 'archived' WHERE "slug" = 'i-love-durban-tee';
