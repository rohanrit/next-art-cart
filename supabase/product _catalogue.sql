                                          -- Idempotent product catalogue seed for the public.products table in the workflow migration.
                                          begin;

insert into public.products (
  product_code, name, description, category, product_type, unit_price,
  pricing_details, image_url, source_url, is_active, sort_order
)
values
  (
    'acrylic-tags', 'Acrylic Tags',
    'Custom acrylic tag created from the customer artwork.', 'Tags & Labels',
    'physical', 150, 'INR 150 per tag. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/acrylic-tags/Acrylic-Tags-1.jpg',
    'https://theartcart.co.in/acrylic-tags', true, 10
  ),
  (
    'art-envelopes', 'Art Envelopes',
    'Custom art envelope with a metallic finish for gifting artwork.', 'Stationery',
    'physical', 25, 'INR 25 per envelope. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/Art-Envelope-01.jpeg',
    'https://theartcart.co.in/index.php?route=product/product&product_id=68', true, 20
  ),
  (
    'art-keychains', 'Art keychains',
    'Custom keychain made from kids artwork.', 'Accessories',
    'physical', 100, 'INR 100 per keychain. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/01.jpg', 'https://theartcart.co.in/art-keychains', true, 30
  ),
  (
    'art-loops', 'Art Loops',
    'Custom acrylic bag charm or keychain with kids artwork.', 'Accessories',
    'physical', 200, 'INR 200 per loop. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/Art-Loops-2.jpeg', 'https://theartcart.co.in/index.php?route=product/product&product_id=69', true, 40
  ),
  (
    'art-medals', 'Art Medals',
    'Custom art medal made from children artwork.', 'Keepsakes',
    'physical', 120, 'INR 120 per medal. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/Medals/WhatsApp-Image-2025-07-12-at-19.59c.jpg', 'https://theartcart.co.in/art-medals', true, 50
  ),
  (
    'art-trinkets', 'Art Trinkets',
    'Custom acrylic dangler and keepsake from kids artwork.', 'Keepsakes',
    'physical', 150, 'INR 150 per trinket. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/Art-trinkets-01.jpeg', 'https://theartcart.co.in/index.php?route=product/product&product_id=70', true, 60
  ),
  (
    'custom-story-book', 'Custom Story Book',
    'Personalized 8-page illustrated adventure story book.', 'Books',
    'physical', 1200, 'INR 1,200 per book. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/001-Copy.jpg', 'https://theartcart.co.in/index.php?route=product/product&product_id=67', true, 70
  ),
  (
    'disney-cruise-door-decor', 'DISNEY CRUISE DOOR DECOR',
    'Customized cruise door decor and magnet.', 'Home & Decor',
    'physical', 3500, 'INR 3,500 per decor. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/DISNEY/004.jpg', 'https://theartcart.co.in/index.php?route=product/product&product_id=73', true, 80
  ),
  (
    'pixie-dust-fish-extenders', 'Pixie Dust Fish Extenders by The Art Cart',
    'Custom pixie dust fish extender for cruise gifting.', 'Cruise Gifts',
    'physical', 900, 'INR 900 per extender. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/001.jpg', 'https://theartcart.co.in/index.php?route=product/product&product_id=74', true, 90
  ),
  (
    'the-block-buddies', 'The Block Buddies',
    'Personalized wooden name block for kids.', 'Keepsakes',
    'physical', 250, 'INR 250 per block. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/01.jpg', 'https://theartcart.co.in/index.php?route=product/product&product_id=71', true, 100
  ),
  (
    'travel-tag-along', 'Travel Tag Along',
    'Personalized travel tag along with caricature.', 'Tags & Labels',
    'physical', 250, 'INR 250 per tag. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/0011.jpg', 'https://theartcart.co.in/index.php?route=product/product&product_id=72', true, 110
  ),
  (
    'bag-tags', 'Bag Tags',
    'Custom art bag tag for school bags and luggage.', 'Tags & Labels',
    'physical', 150, 'INR 150 per tag. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/bag-tags/Bag-Tags-1.jpg', 'https://theartcart.co.in/bag-tags', true, 120
  ),
  (
    'gift-tags', 'Gift Tags',
    'Custom art gift tag in folded or single-card format.', 'Tags & Labels',
    'physical', 7.14, 'INR 7.14 per single card; INR 14.29 per folded card. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/gift-tags/Gift-Tags-1.jpg', 'https://theartcart.co.in/gift-tags', true, 130
  ),
  (
    'memory-book', 'Memory Book',
    'Personalized memory book for preserving artwork and moments.', 'Books',
    'physical', 2500, 'INR 2,500 per book. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/memory-book/001.jpg', 'https://theartcart.co.in/memory-book', true, 140
  ),
  (
    'mosaic-frame', 'Mosaic Frame',
    'Custom mosaic frame made from children artwork.', 'Home & Decor',
    'physical', 1500, 'INR 1,500 per frame. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/mosaic-frame/001.jpg', 'https://theartcart.co.in/mosaic-frame', true, 150
  ),
  (
    'playing-cards', 'Playing Cards',
    'Custom playing card deck using the customer artwork.', 'Games',
    'physical', 750, 'INR 750 per deck. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/playing-cards/Playing-Cards-1.jpg', 'https://theartcart.co.in/playing-cards', true, 160
  ),
  (
    'square-slim-waterproof-nt-stickers', 'Square/Slim Waterproof NT Stickers',
    'Custom waterproof name tag sticker sheet in square or slim layout.', 'Stickers',
    'physical', 150, 'INR 150 per sheet. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/slim-stickers/Slim-Stickers-1.jpg', 'https://theartcart.co.in/square-slim-waterproof-nt-sStickers', true, 170
  ),
  (
    'table-calendar', 'Table Calendar',
    'Personalized table calendar featuring custom artwork.', 'Stationery',
    'physical', 2000, 'INR 2,000 per calendar. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/table-calendar/Table-Calendar-1.jpg', 'https://theartcart.co.in/table-calendar', true, 180
  ),
  (
    'gift-wrapping-paper', 'Gift Wrapping Paper',
    'Custom gift wrapping paper sheet printed from kids artwork.', 'Stationery',
    'physical', 70, 'INR 70 per sheet. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/gift-wrapping-paper/Gift-Wrapping-Paper-1.jpg', 'https://theartcart.co.in/gift-wrapping-paper', true, 190
  ),
  (
    '2d-stickers', '2D Stickers',
    'Custom 2D sticker sheet made from the customer artwork.', 'Stickers',
    'physical', 400, 'INR 400 per sheet. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/2d-stickers/2D-stickers.jpg', 'https://theartcart.co.in/2d-stickers', true, 200
  ),
  (
    'art-tags', 'Art Tags',
    'Custom art tag for backpacks and gifts.', 'Tags & Labels',
    'physical', 200, 'INR 200 per tag. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/custom-artwork-backpack-tags/Custom-Artwork-Backpack-Tags.jpg', 'https://theartcart.co.in/art-tags', true, 210
  ),
  (
    'custom-iron-on-stickers', 'Custom Iron-On Stickers',
    'Custom iron-on sticker sheet for garments and fabric.', 'Stickers',
    'physical', 300, 'INR 300 per sheet. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/custom-iron-on-stickers/custom-iron-on-stickers.jpg', 'https://theartcart.co.in/custom-iron-on-stickers', true, 220
  ),
  (
    'acrylic-art-magnets', 'Acrylic Art Magnets',
    'Custom acrylic magnet made from children artwork.', 'Home & Decor',
    'physical', 25, 'INR 25 per magnet. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/acrylic-art-magnets/acrylic-art-magnets.jpg', 'https://theartcart.co.in/acrylic-art-magnets', true, 230
  ),
  (
    'artistic-table-mats', 'Artistic Table Mats',
    'Custom table mat printed with the customer artwork.', 'Home & Decor',
    'physical', 550, 'INR 550 per mat. Quantity can be adjusted in quotation.',
    'https://theartcart.co.in/image/cache/catalog/products/artistic-table-mats/table-matts.jpg', 'https://theartcart.co.in/artistic-table-mats', true, 240
  )
on conflict (product_code) do update set
  name = excluded.name,
  description = excluded.description,
  category = excluded.category,
  product_type = excluded.product_type,
  unit_price = excluded.unit_price,
  pricing_details = excluded.pricing_details,
  image_url = excluded.image_url,
  source_url = excluded.source_url,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order,
  updated_at = now();

commit;
