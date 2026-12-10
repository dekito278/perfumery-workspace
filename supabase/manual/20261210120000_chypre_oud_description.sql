-- Chypre Oud: deskripsi + label oud (Dekito, 10 Des 2026).
-- Jalankan SEKALI di Supabase SQL editor. Aman dijalankan dua kali.
--
-- Permintaan: "Oud muara sambak accord sintetis, trus deskripsinya kamu buat aja kan ada note2nya".
--
-- 1. Deskripsi ID + EN ditulis HANYA dari piramida yang sudah tampil di halaman produk (tidak ada cerita, asal
--    bahan, atau klaim ketahanan yang dikarang). Cendana ditulis "nada cendana", seperti di Aquilaria tuberosa.
--    Hanya mengisi kalau deskripsinya masih kosong, jadi tidak menimpa apa pun yang sudah diketik di Studio.
-- 2. "Oud Muara Sambak" -> "Oud Muara Sambak Accord": Dekito memastikan itu accord sintetis. Sama dengan cara
--    oud lain ditulis sejak 7 Okt 2026, dan cocok dengan kalimat bea cukai di toko EN ("All oud, musk and
--    animalic notes are synthetic accords").

begin;

update public.storefront_products
   set description = E'Chypre yang klasik, dengan oud di dasarnya.\n\nDibukanya terang dan sedikit pedas: bergamot, jeruk nipis dan jeruk pahit, lalu lada merah muda dan kapulaga. Setelah itu mawar, iris dan melati sambac masuk pelan, bersama olibanum dan suede yang lembut.\n\nDasarnya yang bikin dia chypre: oakmoss, patchouli dan labdanum. Di sana juga ada kulit, tembakau, nada cendana, dan oud yang kering dan gelap. Paling pas buat sore yang hujan dan malam yang sejuk.',
       updated_at = now()
 where slug = 'chypre-oud'
   and coalesce(btrim(description), '') = '';

update public.storefront_products
   set description_en = E'A classic chypre, with oud at its base.\n\nIt opens bright and a little spicy: bergamot, lime and bitter orange, then pink pepper and cardamom. Rose, orris and jasmine sambac follow slowly, with olibanum and a soft suede.\n\nThe base is what makes it a chypre: oakmoss, patchouli and labdanum. Down there too are leather, tobacco, a sandalwood note, and an oud that is dry and dark. Best on a rainy afternoon or a cool night.',
       updated_at = now()
 where slug = 'chypre-oud'
   and coalesce(btrim(description_en), '') = '';

update public.storefront_products
   set base_notes    = replace(base_notes::text,    '"Oud Muara Sambak"', '"Oud Muara Sambak Accord"')::jsonb,
       base_notes_en = replace(base_notes_en::text, '"Oud Muara Sambak"', '"Oud Muara Sambak Accord"')::jsonb,
       notes_en      = replace(notes_en, 'Oud Muara Sambak,', 'Oud Muara Sambak Accord,'),
       updated_at = now()
 where slug = 'chypre-oud';

commit;

-- CEK — 1 baris, kedua deskripsi terisi, base note "Oud Muara Sambak Accord":
--   select slug, description, description_en, base_notes, base_notes_en, notes_en
--     from public.storefront_products where slug = 'chypre-oud';
--
-- BATAL
--   update public.storefront_products
--      set description = '', description_en = null,
--          base_notes    = replace(base_notes::text,    '"Oud Muara Sambak Accord"', '"Oud Muara Sambak"')::jsonb,
--          base_notes_en = replace(base_notes_en::text, '"Oud Muara Sambak Accord"', '"Oud Muara Sambak"')::jsonb,
--          notes_en      = replace(notes_en, 'Oud Muara Sambak Accord,', 'Oud Muara Sambak,')
--    where slug = 'chypre-oud';
