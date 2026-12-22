-- Jason Voorhees: notes dari daftar Parfumo, deskripsi baru (Dekito, 22 Des 2026).
-- BACA DULU DESKRIPSINYA. Notes adalah 13 notes dari Parfumo, dibagi ke top/middle/base oleh Claude (Parfumo
-- tidak membaginya). Deskripsinya ditulis baru oleh Claude dengan gaya Dekito — bukan ulasan Jannis83 — dan
-- baru boleh dijalankan setelah Dekito setuju. Ubah teks di antara $id$ ... $id$ dan $en$ ... $en$ kalau perlu.
-- Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Gunpowder, Clove, Fir, Blood, Meat, Rust, Leather, Charred Wood, Ash, Damp Soil, Moss, Vetiver, Benzoin',
       top_notes = '["Gunpowder", "Clove", "Fir", "Blood"]'::jsonb,
       heart_notes = '["Meat", "Rust", "Leather", "Charred Wood"]'::jsonb,
       base_notes = '["Ash", "Damp Soil", "Moss", "Vetiver", "Benzoin"]'::jsonb,
       notes_en = 'Gunpowder, Clove, Fir, Blood, Meat, Rust, Leather, Charred Wood, Ash, Damp Soil, Moss, Vetiver, Benzoin',
       top_notes_en = '["Gunpowder", "Clove", "Fir", "Blood"]'::jsonb,
       heart_notes_en = '["Meat", "Rust", "Leather", "Charred Wood"]'::jsonb,
       base_notes_en = '["Ash", "Damp Soil", "Moss", "Vetiver", "Benzoin"]'::jsonb,
       description = $id$Terinspirasi dari danau dan hutan yang mengelilinginya, dan dari apa yang terjadi di sana setelah gelap.

Dibuka mesiu, cengkeh, dan cemara yang tajam, dengan bau darah yang metalik sampai kamu berhenti sebentar. Lalu daging, karat, dan kulit, di atas kayu yang hangus.

Di dasarnya tanah basah, lumut, dan akar wangi, dengan abu dan benzoin yang menahannya tetap dekat di kulit.

Bukan parfum untuk semua orang. Memang nggak dibuat begitu.$id$,
       description_en = $en$Inspired by a lake and the forest around it, and by what happens there after dark.

It opens sharp with gunpowder, clove and fir, and a metallic edge of blood that makes you stop for a second. Then meat, rust and leather, over charred wood.

Underneath, damp soil, moss and vetiver, with ash and benzoin keeping it close to the skin.

Not a perfume for everyone. It was never meant to be.$en$,
       updated_at = now()
 where slug = 'jason-voorhees';

commit;

-- CEK:  select top_notes, heart_notes, base_notes, description from public.storefront_products where slug = 'jason-voorhees';
--
-- BATAL (isi lama, 22 Des 2026):
--   update public.storefront_products set
--     notes = 'Green, Wet Moss, Leather Accord, Smoky Accord, Animalic Accord, Earthy',
--     notes_en = 'Green, Wet Moss, Leather Accord, Smoky Accord, Animalic Accord, Earthy',
--     top_notes = '["Green", "Wet Moss"]', heart_notes = '["Leather Accord", "Smoky Accord"]', base_notes = '["Animalic Accord", "Earthy"]',
--     top_notes_en = '["Green", "Wet Moss"]', heart_notes_en = '["Leather Accord", "Smoky Accord"]', base_notes_en = '["Animalic Accord", "Earthy"]',
--     description = 'Terinspirasi dari danau dan hutan yang mengelilinginya.' || chr(10) || chr(10) || 'Dibuka hijau dan basah — lumut, kayu lembap, udara setelah hujan. Lalu leather accord dan asap tipis naik pelan, dan di bawahnya animalic accord yang hangat dan gelap.' || chr(10) || chr(10) || 'Aroma untuk malam yang panjang, buat orang yang nggak buru-buru pulang.',
--     description_en = 'Inspired by a lake and the forest that closes in around it.' || chr(10) || chr(10) || 'It opens green and wet — moss, damp wood, the air after rain. Then a leather accord and a thin line of smoke rise slowly, and underneath them a warm, dark animalic accord.' || chr(10) || chr(10) || 'A scent for a long night, for someone in no hurry to go home.'
--   where slug = 'jason-voorhees';
