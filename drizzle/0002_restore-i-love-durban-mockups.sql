-- Bring the I Love Durban Tee back (archived in 0001) with the new mockup photos.
UPDATE "product" SET "status" = 'active' WHERE "slug" = 'i-love-durban-tee';
--> statement-breakpoint
UPDATE "image" SET "url" = '/products/i-love-durban-mockup-white.jpg' WHERE "url" = '/products/i-love-durban-white.jpg';
--> statement-breakpoint
UPDATE "image" SET "url" = '/products/i-love-durban-mockup-black.jpg' WHERE "url" = '/products/i-love-durban-black.jpg';
--> statement-breakpoint
UPDATE "image" SET "url" = '/products/i-love-durban-mockup-both.jpg' WHERE "url" = '/products/i-love-durban-both.jpg';
