-- Ambar Sagara (lini Prive): satu kalimat di akhir cerita, "heavy on natural" bukan "full natural"
-- (Dekito, 28 Des 2026: ada sentuhan sintetis, tapi jangan sampai terdengar menurunkan kualitas).
-- Cerita saja; notes, harga, stok, gambar, kategori dan status Prive TIDAK diubah.
-- Aman dijalankan dua kali (baris yang sudah memuat "heavy on natural" dilewati).
-- MENUNGGU persetujuan kata-kata dari Dekito. Setelah jalan: tambahkan kalimat yang sama di dokumen
-- "Profil parfum SOLIVAGANT (isi sekali)" bagian Ambar Sagara → Cerita, supaya diff berikutnya tidak membuangnya.

-- Cadangan dulu:
--   select slug, description, description_en, updated_at from public.storefront_products where slug = 'ambar-segara';

begin;

update public.storefront_products
   set description = description || E'\n\n' || 'Isinya heavy on natural: sebagian besar bahan alami, dengan sedikit molekul modern yang aku pakai untuk merapikannya.',
       description_en = description_en || E'\n\n' || 'It is heavy on natural: mostly natural materials, with a few modern molecules I use to round them out.',
       updated_at = now()
 where slug = 'ambar-segara'
   and description not ilike '%heavy on natural%'
   and description_en not ilike '%heavy on natural%';

commit;

-- Baca balik:
--   select slug, right(description, 160), right(description_en, 160) from public.storefront_products where slug = 'ambar-segara';

-- BATAL (isi sebelum, dibaca dari storefront_products_public 28 Des 2026, updated_at 2026-12-27T17:00:48Z):
--   update public.storefront_products
--      set description = replace(description, E'\n\nIsinya heavy on natural: sebagian besar bahan alami, dengan sedikit molekul modern yang aku pakai untuk merapikannya.', ''),
--          description_en = replace(description_en, E'\n\nIt is heavy on natural: mostly natural materials, with a few modern molecules I use to round them out.', ''),
--          updated_at = now()
--    where slug = 'ambar-segara';
