-- Ambar Segara: empat foto botol dari Dekito (25 Des 2026) menggantikan kartu nama sebagai gambar produk.
-- Dijalankan SETELAH fotonya tayang di situs. Harga, stok, notes, dan cerita tidak disentuh. Aman dijalankan dua kali.

begin;

with photos(slug, files) as (
    values ('ambar-segara', array['1-depan', '2-samping-label', '3-samping', '4-belakang'])
)
update public.storefront_products as p
   set image_url = 'https://www.solivagantscent.com/brand/products/' || p.slug || '/' || ph.files[1] || '.webp',
       image_urls = (select jsonb_agg('https://www.solivagantscent.com/brand/products/' || p.slug || '/' || f || '.webp' order by n)
                       from unnest(ph.files) with ordinality as e(f, n)),
       updated_at = now()
  from photos ph
 where p.slug = ph.slug;

commit;

-- BATAL:
--   update public.storefront_products
--      set image_url = 'https://www.solivagantscent.com/brand/covers/ambar-segara.jpg',
--          image_urls = '["https://www.solivagantscent.com/brand/covers/ambar-segara.jpg"]'
--    where slug = 'ambar-segara';
