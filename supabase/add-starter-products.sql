-- Manic Madhouse DTF Designs: product pricing and starter catalogue
-- Run this in Supabase SQL Editor for the project connected to the website.
-- Print-only price is stored in products.price; T-shirt price is stored in products.shirt_price.

ALTER TABLE public.products
ADD COLUMN IF NOT EXISTS shirt_price numeric(10,2) NOT NULL DEFAULT 29.99;

INSERT INTO public.products
(name, slug, description, price, shirt_price, category, image_path, published, sort_order)
VALUES
('Chaos But Make It Cute', 'design1',
 'Add some personality to your next shirt with our Chaos But Make It Cute DTF transfer. This funny and cheeky design is perfect for custom T-shirts, hoodies, jumpers, tote bags and other suitable garments.',
 14.95, 29.99, 'Funny', NULL, true, 1),
('Hot Mess Express', 'design2',
 'Bring some humour to your next custom garment with our Hot Mess Express DTF transfer. Perfect for adding personality to T-shirts, hoodies, jumpers and other suitable garments.',
 14.95, 29.99, 'Funny', NULL, true, 2),
('JDM Legends', 'design5',
 'Show your love for JDM car culture with our JDM Legends DTF transfer. A great choice for custom T-shirts, hoodies, jumpers and other suitable garments.',
 14.95, 29.99, 'Cars & JDM', NULL, true, 3),
('Built Different', 'design6',
 'Make a statement with our Built Different DTF transfer. Add this design to suitable custom T-shirts, hoodies, jumpers and other garments.',
 14.95, 29.99, 'General', NULL, true, 4),
('JDM Legend', 'design7',
 'Celebrate your passion for JDM automotive culture with our JDM Legend DTF transfer. Perfect for suitable custom T-shirts, hoodies, jumpers and other garments.',
 14.95, 29.99, 'Cars & JDM', NULL, true, 5),
('Country & Western', 'design10',
 'Bring country-inspired style to your next custom garment with our Country & Western DTF transfer. Perfect for suitable T-shirts, hoodies, jumpers and other garments.',
 14.95, 29.99, 'Country', NULL, true, 6)
ON CONFLICT (slug) DO UPDATE SET
 name=EXCLUDED.name,
 description=EXCLUDED.description,
 price=EXCLUDED.price,
 shirt_price=EXCLUDED.shirt_price,
 category=EXCLUDED.category,
 published=EXCLUDED.published,
 sort_order=EXCLUDED.sort_order,
 updated_at=now();
