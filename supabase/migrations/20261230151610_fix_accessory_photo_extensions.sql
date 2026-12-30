-- 53 accessory rows (22 cables, mice and keyboards plus 31 gear items added
-- later) pointed at `.jpg` paths while the files we ship are `.webp`, so every
-- one of them rendered as alt text and a torn-image glyph on the storefront and
-- on its product page.
--
-- Only the paths listed here are rewritten, so a genuine .jpg added later is
-- left alone. Every replacement target exists in public/.
update ik_products
set photo = regexp_replace(photo, '\.jpg$', '.webp')
where photo in (
  '/cable.jpg',
  '/mouse.jpg',
  '/keyboard.jpg',
  '/gear/vga.jpg',
  '/gear/adapter.jpg',
  '/gear/gamemouse.jpg',
  '/gear/keys.jpg',
  '/gear/blue65.jpg',
  '/gear/dell90.jpg',
  '/gear/legion.jpg',
  '/gear/dp.jpg',
  '/gear/hdmi.jpg',
  '/gear/dvi.jpg',
  '/gear/trackball.jpg',
  '/gear/mini.jpg',
  '/gear/numpad.jpg',
  '/gear/fold.jpg',
  '/gear/acer90lead.jpg',
  '/gear/asus120.jpg',
  '/gear/alien330lead.jpg',
  '/gear/hp90lead.jpg',
  '/gear/surface65lead.jpg',
  '/gear/toshiba75.jpg',
  '/gear/think65lead.jpg',
  '/gear/dell130lead.jpg'
);

-- The same mistake in the hover/gallery image, if it is ever filled in.
update ik_products
set rear = regexp_replace(rear, '\.jpg$', '.webp')
where rear in (
  '/cable.jpg',
  '/mouse.jpg',
  '/keyboard.jpg',
  '/gear/vga.jpg',
  '/gear/adapter.jpg',
  '/gear/gamemouse.jpg',
  '/gear/keys.jpg'
);
