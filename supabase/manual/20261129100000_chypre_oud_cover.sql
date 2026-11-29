-- Gambar untuk Chypre Oud: kartu nama seperti Ambar Segara (Dekito, 29 Nov 2026: "buatkan gambarnya spt
-- Ambar Segara"), dan konsentrasinya Extrait de Parfum (Dekito, 29 Nov 2026; SQL produknya menyalin
-- "Eau de Parfum" dari Aquilaria tuberosa). Jalankan SESUDAH 20261129090000_chypre_oud_product.sql.
-- Aman dijalankan dua kali.
--
-- Gambarnya kartu nama polos (SOLIVAGANT · Chypre Oud · Extrait de Parfum), disajikan dari situs di
-- /brand/covers/chypre-oud.jpg — bukan foto botol. Ganti dengan foto botol di Studio kalau sudah ada.
-- Foto yang sudah kamu upload sendiri TIDAK ditimpa: hanya diisi kalau produknya belum punya gambar.

update public.storefront_products
   set image_url = 'https://www.solivagantscent.com/brand/covers/chypre-oud.jpg',
       image_urls = jsonb_build_array('https://www.solivagantscent.com/brand/covers/chypre-oud.jpg')
 where slug = 'chypre-oud'
   and coalesce(image_url, '') = '';

update public.storefront_products
   set concentration = 'Extrait de Parfum'
 where slug = 'chypre-oud';

-- CEK:  select slug, concentration, image_url, image_urls from public.storefront_products where slug = 'chypre-oud';
