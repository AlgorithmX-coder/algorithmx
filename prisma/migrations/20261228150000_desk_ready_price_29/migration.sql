-- Desk Ready: owner set the price to £29 (2026-12-28), up from £25, so it
-- matches the other three workplace courses. Consumer prices are VAT
-- inclusive, so £29 nets £24.17. Data only; touches the one row and nothing else.

UPDATE "Product" SET "priceGBP" = 2900, "updatedAt" = now() WHERE "slug" = 'desk-ready';
