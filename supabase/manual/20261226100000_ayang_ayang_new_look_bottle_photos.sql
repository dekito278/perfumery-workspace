-- Ayang-ayang: three photos of the new-look bottle from Dekito (26 Dec 2026) replace the old bottle photos.
-- Run AFTER the photos are live on the site. Prices, stock, notes and story are not touched. Safe to run twice.

begin;

with photos(slug, files) as (
    values ('ayang-ayang', array['4-baru-label', '5-baru-depan', '6-baru-label-kanan'])
)
update public.storefront_products as p
   set image_url = 'https://www.solivagantscent.com/brand/products/' || p.slug || '/' || ph.files[1] || '.webp',
       image_urls = (select jsonb_agg('https://www.solivagantscent.com/brand/products/' || p.slug || '/' || f || '.webp' order by n)
                       from unnest(ph.files) with ordinality as e(f, n)),
       updated_at = now()
  from photos ph
 where p.slug = ph.slug;

commit;

-- UNDO (the old bottle, as it was before this ran):
--   update public.storefront_products
--      set image_url = 'https://www.solivagantscent.com/brand/products/ayang-ayang/1-samping-label.webp',
--          image_urls = jsonb_build_array(
--            'https://www.solivagantscent.com/brand/products/ayang-ayang/1-samping-label.webp',
--            'https://www.solivagantscent.com/brand/products/ayang-ayang/2-samping-kanan.webp',
--            'https://www.solivagantscent.com/brand/products/ayang-ayang/3-belakang.webp')
--    where slug = 'ayang-ayang';
