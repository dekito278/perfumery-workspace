-- Bloody Luwak: notes dan cerita (Dekito, 24 Des 2026 — dari halaman Bloody Luwak di Gallery by Flo).
-- Jalankan SEKALI di Supabase SQL editor. Aman dijalankan dua kali.
--
-- - Notes: lima notes dari halaman itu. Halaman itu tidak membaginya ke top/middle/base; pembagian di bawah
--   mengikuti urutan ceritanya (kopi di awal, bunga putih dan melati di tengah, civet dan musk di akhir).
-- - Deskripsi Inggris = teks "Story" dari halaman itu, apa adanya. Deskripsi Indonesia = terjemahannya;
--   cek dan ubah di Studio kalau perlu.
-- - Harga, stok (masih 0) dan gambar TIDAK diubah.

begin;

update public.storefront_products
   set notes = 'Dry Roasted Coffee, White Florals, Indolic Jasmine, Civet, Animalic Musk',
       top_notes = '["Dry Roasted Coffee"]'::jsonb,
       heart_notes = '["White Florals", "Indolic Jasmine"]'::jsonb,
       base_notes = '["Civet", "Animalic Musk"]'::jsonb,
       notes_en = 'Dry Roasted Coffee, White Florals, Indolic Jasmine, Civet, Animalic Musk',
       top_notes_en = '["Dry Roasted Coffee"]'::jsonb,
       heart_notes_en = '["White Florals", "Indolic Jasmine"]'::jsonb,
       base_notes_en = '["Civet", "Animalic Musk"]'::jsonb,
       description = $id$Bloody Luwak mengambil namanya dari kopi luwak, kopi Indonesia dari biji yang sudah melewati pencernaan luwak.

Wanginya dibuka dengan kopi sangrai gelap: kering, pahit, dan bernuansa tanah. Bunga-bunga putih muncul dari balik kopinya, tapi sama sekali tidak terasa bersih. Melati memberi kesan lembap dan indolik, sebelum karakter animaliknya mulai kelihatan.$id$,
       description_en = $en$Bloody Luwak takes its name from kopi luwak, the Indonesian coffee produced from beans that have passed through the Asian palm civet.

The fragrance begins with dark roasted coffee: dry, bitter and earthy. White florals appear through the coffee, but there is nothing particularly clean about them. Jasmine gives the composition a humid, indolic quality before the animalic character begins to show.$en$,
       updated_at = now()
 where slug = 'bloody-luwak';

commit;

-- CEK:  select notes, top_notes, heart_notes, base_notes, description from public.storefront_products where slug = 'bloody-luwak';
--
-- BATAL (isi lama, 24 Des 2026: notes 'Eau de Parfum', piramida dan deskripsi kosong):
--   update public.storefront_products set notes = 'Eau de Parfum', notes_en = null,
--     top_notes = '[]', heart_notes = '[]', base_notes = '[]', top_notes_en = '[]', heart_notes_en = '[]', base_notes_en = '[]',
--     description = '', description_en = ''
--   where slug = 'bloody-luwak';
