-- Pantura: notes lengkap dari formula versi kedua (yang dijual di web ini), plus satu kalimat bahwa versi pertama ada di
-- Gallery by Flo dan versi kedua lebih terang. Disetujui Dekito 25 Des 2026. Halaman Flo tetap memakai notes lamanya.
-- Harga, stok, foto, dan waktu pakai tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Orange, Lime, Bergamot, Sea Salt, Ozonic Notes, Green Notes, Solar Notes, Asphalt, Saffron, Rose, Jasmine, Earthy Notes, Birch Tar, Guaiac Wood, Cedar, Patchouli, Amber, Amberwood, Ambergris, Musk, Powdery Notes',
       notes_en = 'Orange, Lime, Bergamot, Sea Salt, Ozonic Notes, Green Notes, Solar Notes, Asphalt, Saffron, Rose, Jasmine, Earthy Notes, Birch Tar, Guaiac Wood, Cedar, Patchouli, Amber, Amberwood, Ambergris, Musk, Powdery Notes',
       top_notes = '["Orange", "Lime", "Bergamot", "Sea Salt", "Ozonic Notes", "Green Notes"]'::jsonb,
       heart_notes = '["Solar Notes", "Asphalt", "Saffron", "Rose", "Jasmine", "Earthy Notes"]'::jsonb,
       base_notes = '["Birch Tar", "Guaiac Wood", "Cedar", "Patchouli", "Amber", "Amberwood", "Ambergris", "Musk", "Powdery Notes"]'::jsonb,
       top_notes_en = '["Orange", "Lime", "Bergamot", "Sea Salt", "Ozonic Notes", "Green Notes"]'::jsonb,
       heart_notes_en = '["Solar Notes", "Asphalt", "Saffron", "Rose", "Jasmine", "Earthy Notes"]'::jsonb,
       base_notes_en = '["Birch Tar", "Guaiac Wood", "Cedar", "Patchouli", "Amber", "Amberwood", "Ambergris", "Musk", "Powdery Notes"]'::jsonb,
       description = $id$Pantura adalah aroma perjalanan panjang menuju pulang. Dibuka citrus yang tipis dan angin asin dari laut jauh, lalu perlahan membawa debu jalan, aspal panas, dan asin yang datang dari ikan yang dijemur di pinggir jalan.

Di tengahnya floral lembut muncul seperti bunga-bunga di bahu jalan. Sederhana, hidup, dan penuh kenangan.

Semuanya kemudian mengering jadi musk hangat, powder lembut, dan woody amber yang teduh. Sebuah aroma tentang jalan, jarak, dan rasa "akhirnya pulang" yang tinggal lama di kulit.

Ini racikan kedua Pantura, lebih terang dari yang pertama. Racikan pertamanya ada di Gallery by Flo.$id$,
       description_en = $en$Pantura is the smell of a long road home. It opens with thin citrus and salt air off a distant sea, then slowly brings in road dust, hot asphalt, and the salt that comes off fish drying at the roadside.

In the middle, soft florals appear like the flowers on the verge. Plain, alive, and full of memory.

Everything then dries down into warm musk, soft powder, and a sheltering woody amber. A scent about roads, distance, and the feeling of finally being home, which stays on skin a long time.

This is the second blend of Pantura, brighter than the first. The first is at Gallery by Flo.$en$,
       updated_at = now()
 where slug = 'pantura';

commit;

-- BATAL (isi lama):
--   pantura: {"notes": "Orange, Lime, Bergamot, Sea Salt Accord, Green, Solar Note, Floral, Bitter, Smoky Accord, Amber, Amberwood F, Musk Accord", "top_notes": ["Orange", "Lime", "Bergamot", "Sea Salt Accord", "Green"], "heart_notes": ["Solar Note", "Floral", "Bitter"], "base_notes": ["Smoky Accord", "Amber", "Amberwood F", "Musk Accord"], "notes_en": "Orange, Lime, Bergamot, Sea Salt Accord, Green, Solar Note, Floral, Bitter, Smoky Accord, Amber, Amberwood F, Musk Accord", "top_notes_en": ["Orange", "Lime", "Bergamot", "Sea Salt Accord", "Green"], "heart_notes_en": ["Solar Note", "Floral", "Bitter"], "base_notes_en": ["Smoky Accord", "Amber", "Amberwood F", "Musk Accord"], "description": "Pantura adalah aroma perjalanan panjang menuju pulang. Dibuka citrus yang tipis dan angin asin dari laut jauh, lalu perlahan membawa debu jalan, aspal panas, dan asin yang datang dari ikan yang dijemur di pinggir jalan.\n\nDi tengahnya floral lembut muncul seperti bunga-bunga di bahu jalan. Sederhana, hidup, dan penuh kenangan.\n\nSemuanya kemudian mengering jadi musk hangat, powder lembut, dan woody amber yang teduh. Sebuah aroma tentang jalan, jarak, dan rasa \"akhirnya pulang\" yang tinggal lama di kulit.", "description_en": "Pantura is the smell of a long road home. It opens with thin citrus and salt air off a distant sea, then slowly brings in road dust, hot asphalt, and the salt that comes off fish drying at the roadside.\n\nIn the middle, soft florals appear like the flowers on the verge. Plain, alive, and full of memory.\n\nEverything then dries down into warm musk, soft powder, and a sheltering woody amber. A scent about roads, distance, and the feeling of finally being home, which stays on skin a long time."}
