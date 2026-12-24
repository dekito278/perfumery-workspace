-- Ambar Segara: notes, kapan dipakai, cerita (Dekito, 25 Des 2026 — ditulis di dokumen "Profil parfum SOLIVAGANT").
-- Cerita Inggris = tulisan Dekito. Cerita Indonesia = terjemahan Claude. Notes sama di kedua toko.
-- Harga, stok, gambar, kategori dan status Reserve TIDAK diubah. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Saffron, Davana, Orange Blossom, Jasmine Sambac, Tobacco Absolute, Heliotrope, Cuir de Russie, Cistus Labdanum, Haitian Vetiver, Kupang Sandalwood, Ambergris Attar',
       top_notes = '["Saffron", "Davana", "Orange Blossom"]'::jsonb,
       heart_notes = '["Jasmine Sambac", "Tobacco Absolute", "Heliotrope"]'::jsonb,
       base_notes = '["Cuir de Russie", "Cistus Labdanum", "Haitian Vetiver", "Kupang Sandalwood", "Ambergris Attar"]'::jsonb,
       notes_en = 'Saffron, Davana, Orange Blossom, Jasmine Sambac, Tobacco Absolute, Heliotrope, Cuir de Russie, Cistus Labdanum, Haitian Vetiver, Kupang Sandalwood, Ambergris Attar',
       top_notes_en = '["Saffron", "Davana", "Orange Blossom"]'::jsonb,
       heart_notes_en = '["Jasmine Sambac", "Tobacco Absolute", "Heliotrope"]'::jsonb,
       base_notes_en = '["Cuir de Russie", "Cistus Labdanum", "Haitian Vetiver", "Kupang Sandalwood", "Ambergris Attar"]'::jsonb,
       wear = '{"times": ["malam"], "weather": ["sejuk", "hujan"], "occasions": ["santai", "malam"]}'::jsonb,
       description = $id$Sudah lama aku penasaran dengan ambergris.

Harganya mahal dan susah dicari, tapi bukan itu yang bikin aku suka.

Ambergris tidak jadi wangi karena ada yang mengerjakannya.

Ia cuma dibiarkan di laut, bertahun-tahun, sampai jadi dirinya sendiri. Tidak ada yang bisa mempercepatnya.

Ambar Segara, emas di dasar laut. Ambergris ada di dalamnya dalam dua bentuk, attar dan tincture.

Sisanya aku bangun di sekitarnya. Saffron dan davana di awal, tembakau dan kulit di tengah, lalu labdanum dan cendana yang paling lama tinggal di kulit.$id$,
       description_en = $en$I have been curious about ambergris for a long time.

It is expensive and hard to find, but that is not what I like about it.

Ambergris does not turn fragrant because someone worked on it.

It is just left in the sea, for years, until it becomes what it is. Nothing can hurry that.

Ambar Segara, gold at the bottom of the sea. Ambergris sits inside it in two forms, attar and tincture.

The rest I built around them. Saffron and davana at the start, tobacco and leather in the middle, then labdanum and sandalwood that stay longest on the skin.$en$,
       updated_at = now()
 where slug = 'ambar-segara';

commit;

-- BATAL (isi lama, dicadangkan 25 Des 2026 sebelum dijalankan): notes 'Extrait de Parfum', piramida kosong,
-- wear kosong, deskripsi '' dan deskripsi Inggris null:
--   update public.storefront_products set notes = 'Extrait de Parfum', notes_en = null,
--     top_notes = '[]', heart_notes = '[]', base_notes = '[]', top_notes_en = '[]', heart_notes_en = '[]', base_notes_en = '[]',
--     wear = '{"times": [], "weather": [], "occasions": []}', description = '', description_en = null
--   where slug = 'ambar-segara';
