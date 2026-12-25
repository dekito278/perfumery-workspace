-- HUG N°1, Bloody Luwak, dan Jata Bhumi: notes dan cerita dari gambaran Dekito, diperkaya dari halaman Fragrantica parfum
-- sejenis dan (Jata Bhumi) formula lamanya; disetujui 25 Des 2026. Stok Jata Bhumi yang ada sudah formula baru (kata
-- Dekito). Bloody Luwak: dipakai malam, cuaca sejuk. Harga, stok, dan foto tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Metallic Notes, Medicinal Notes, Soap, Warm Milk, Cream, Marshmallow, Powdery Notes, Skin Musk, Vanilla, Amber, Animal Notes',
       notes_en = 'Metallic Notes, Medicinal Notes, Soap, Warm Milk, Cream, Marshmallow, Powdery Notes, Skin Musk, Vanilla, Amber, Animal Notes',
       top_notes = '["Metallic Notes", "Medicinal Notes", "Soap"]'::jsonb,
       heart_notes = '["Warm Milk", "Cream", "Marshmallow", "Powdery Notes"]'::jsonb,
       base_notes = '["Skin Musk", "Vanilla", "Amber", "Animal Notes"]'::jsonb,
       top_notes_en = '["Metallic Notes", "Medicinal Notes", "Soap"]'::jsonb,
       heart_notes_en = '["Warm Milk", "Cream", "Marshmallow", "Powdery Notes"]'::jsonb,
       base_notes_en = '["Skin Musk", "Vanilla", "Amber", "Animal Notes"]'::jsonb,
       description = $id$Terinspirasi dari momen kelahiran, saat waktu terasa berhenti, dan segalanya berubah.

HUG adalah parfum yang menangkap keajaiban pelukan pertama: ruang bersalin yang bersih, kulit yang hangat, sabun lembut, dan susu pertama yang menyambut hidup.

Dibuka metallic, lalu pelan-pelan jadi manis, hangat, dan milky. Bersih tapi tetap ada yang hidup di dalamnya, dan itu bagian yang paling sulit dijelaskan.$id$,
       description_en = $en$Inspired by the moment of birth, when time seems to stop and everything changes.

HUG is a perfume that holds the wonder of a first embrace: the clean air of a delivery room, warm skin, mild soap, and the first milk that meets a life.

It opens metallic, then slowly turns sweet, warm and milky. Clean, and yet something living stays inside it. That part is the hardest to explain.$en$,
       wear = '{"times": ["malam"], "weather": ["hujan"], "occasions": ["perayaan", "santai"]}'::jsonb,
       updated_at = now()
 where slug = 'hug-n-1';

update public.storefront_products
   set notes = 'Dry Roasted Coffee, Almond, Nutmeg, Indolic Jasmine, White Florals, Civet, Animalic Musk, Earthy Notes, Patchouli, Sandalwood, Tonka Bean',
       notes_en = 'Dry Roasted Coffee, Almond, Nutmeg, Indolic Jasmine, White Florals, Civet, Animalic Musk, Earthy Notes, Patchouli, Sandalwood, Tonka Bean',
       top_notes = '["Dry Roasted Coffee", "Almond", "Nutmeg"]'::jsonb,
       heart_notes = '["Indolic Jasmine", "White Florals"]'::jsonb,
       base_notes = '["Civet", "Animalic Musk", "Earthy Notes", "Patchouli", "Sandalwood", "Tonka Bean"]'::jsonb,
       top_notes_en = '["Dry Roasted Coffee", "Almond", "Nutmeg"]'::jsonb,
       heart_notes_en = '["Indolic Jasmine", "White Florals"]'::jsonb,
       base_notes_en = '["Civet", "Animalic Musk", "Earthy Notes", "Patchouli", "Sandalwood", "Tonka Bean"]'::jsonb,
       description = $id$Bloody Luwak mengambil namanya dari kopi luwak, kopi Indonesia dari biji yang sudah melewati pencernaan luwak.

Wanginya dibuka dengan kopi sangrai gelap: kering, pahit, dan bernuansa tanah. Bunga-bunga putih muncul dari balik kopinya, tapi sama sekali tidak terasa bersih. Melatinya lembap dan indolik. Begitu bertemu kopi, dari situlah sisi hewannya keluar.$id$,
       description_en = $en$Bloody Luwak takes its name from kopi luwak, the Indonesian coffee produced from beans that have passed through the Asian palm civet.

The fragrance begins with dark roasted coffee: dry, bitter and earthy. White florals appear through the coffee, but there is nothing particularly clean about them. The jasmine is humid and indolic. Where it meets the coffee, the animal side comes out.$en$,
       wear = '{"times": ["malam"], "weather": ["sejuk"], "occasions": ["santai"]}'::jsonb,
       updated_at = now()
 where slug = 'bloody-luwak';

update public.storefront_products
   set notes = 'Ozonic Notes, Sea Salt, Grapefruit, Aldehydes, Sea Notes, Jasmine, Lily-of-the-Valley, Firewood Smoke, Wet Earth, Patchouli, Oakmoss, Cashmere Wood, Ambergris, Musk, Animal Notes',
       notes_en = 'Ozonic Notes, Sea Salt, Grapefruit, Aldehydes, Sea Notes, Jasmine, Lily-of-the-Valley, Firewood Smoke, Wet Earth, Patchouli, Oakmoss, Cashmere Wood, Ambergris, Musk, Animal Notes',
       top_notes = '["Ozonic Notes", "Sea Salt", "Grapefruit", "Aldehydes"]'::jsonb,
       heart_notes = '["Sea Notes", "Jasmine", "Lily-of-the-Valley", "Firewood Smoke"]'::jsonb,
       base_notes = '["Wet Earth", "Patchouli", "Oakmoss", "Cashmere Wood", "Ambergris", "Musk", "Animal Notes"]'::jsonb,
       top_notes_en = '["Ozonic Notes", "Sea Salt", "Grapefruit", "Aldehydes"]'::jsonb,
       heart_notes_en = '["Sea Notes", "Jasmine", "Lily-of-the-Valley", "Firewood Smoke"]'::jsonb,
       base_notes_en = '["Wet Earth", "Patchouli", "Oakmoss", "Cashmere Wood", "Ambergris", "Musk", "Animal Notes"]'::jsonb,
       description = $id$Bayangin, lo lagi ikut upacara Nadran di Indramayu.

Sesajen dilepas ke laut sebagai penghormatan untuk yang menjaga air. Perahu goyang, langitnya terang, dan angin laut lewat di mana-mana.

Jata Bhumi adalah aroma dari atas kapal itu: udara laut yang lapang, asap kayu bakar yang tipis, tanah basah, dan sisi animalik yang tetap segar.$id$,
       description_en = $en$Picture yourself at a Nadran ceremony in Indramayu.

Offerings are released into the sea in honour of whatever keeps the water. The boat rocks, the sky is bright, and the sea wind gets into everything.

Jata Bhumi is the scent from the deck of that boat: open sea air, a thin line of firewood smoke, wet earth, and an animalic side that stays fresh.$en$,
       wear = '{"times": ["pagi", "siang"], "weather": ["panas"], "occasions": ["santai", "kerja"]}'::jsonb,
       updated_at = now()
 where slug = 'jata-bhumi';

commit;

-- BATAL (isi lama):
--   hug-n-1: {"notes": "Fragrance Notes: Metallic Accord, Medicinal, Milky, Powdery, Musk Accord, Animalic Accord", "top_notes": ["Metallic Accord", "Medicinal"], "heart_notes": ["Milky", "Powdery"], "base_notes": ["Musk Accord", "Animalic Accord"], "notes_en": "Fragrance Notes: Metallic Accord, Medicinal, Milky, Powdery, Musk Accord, Animalic Accord", "top_notes_en": ["Metallic Accord", "Medicinal"], "heart_notes_en": ["Milky", "Powdery"], "base_notes_en": ["Musk Accord", "Animalic Accord"], "description": "Terinspirasi dari momen kelahiran, saat waktu terasa berhenti, dan segalanya berubah.\n\nHUG adalah parfum yang menangkap keajaiban pelukan pertama: udara ruang yang bersih, kulit yang hangat, sabun lembut, dan susu pertama yang menyambut hidup.\n\nWanginya metallic, musky, powdery, lactonic. Bersih tapi tetap ada yang hidup di dalamnya, dan itu bagian yang paling sulit dijelaskan.", "description_en": "Inspired by the moment of birth, when time seems to stop and everything changes.\n\nHUG is a perfume that holds the wonder of a first embrace: clean air, warm skin, mild soap, and the first milk that meets a life.\n\nIt is metallic, musky, powdery, lactonic. Clean, and yet something living stays inside it — that part is the hardest to explain.", "wear": {"times": ["malam"], "weather": ["hujan"], "occasions": ["perayaan", "santai"]}}
--   bloody-luwak: {"notes": "Dry Roasted Coffee, White Florals, Indolic Jasmine, Civet, Animalic Musk", "top_notes": ["Dry Roasted Coffee"], "heart_notes": ["White Florals", "Indolic Jasmine"], "base_notes": ["Civet", "Animalic Musk"], "notes_en": "Dry Roasted Coffee, White Florals, Indolic Jasmine, Civet, Animalic Musk", "top_notes_en": ["Dry Roasted Coffee"], "heart_notes_en": ["White Florals", "Indolic Jasmine"], "base_notes_en": ["Civet", "Animalic Musk"], "description": "Bloody Luwak mengambil namanya dari kopi luwak, kopi Indonesia dari biji yang sudah melewati pencernaan luwak.\n\nWanginya dibuka dengan kopi sangrai gelap: kering, pahit, dan bernuansa tanah. Bunga-bunga putih muncul dari balik kopinya, tapi sama sekali tidak terasa bersih. Melati memberi kesan lembap dan indolik, sebelum karakter animaliknya mulai kelihatan.", "description_en": "Bloody Luwak takes its name from kopi luwak, the Indonesian coffee produced from beans that have passed through the Asian palm civet.\n\nThe fragrance begins with dark roasted coffee: dry, bitter and earthy. White florals appear through the coffee, but there is nothing particularly clean about them. Jasmine gives the composition a humid, indolic quality before the animalic character begins to show.", "wear": {"times": [], "weather": [], "occasions": ["santai"]}}
--   jata-bhumi: {"notes": "Ozonic, Aquatic, Smoky Accord, Leather Accord, Animalic Accord, Geosmin", "top_notes": ["Ozonic", "Aquatic"], "heart_notes": ["Smoky Accord", "Leather Accord"], "base_notes": ["Animalic Accord", "Geosmin"], "notes_en": "Ozonic, Aquatic, Smoky Accord, Leather Accord, Animalic Accord, Geosmin", "top_notes_en": ["Ozonic", "Aquatic"], "heart_notes_en": ["Smoky Accord", "Leather Accord"], "base_notes_en": ["Animalic Accord", "Geosmin"], "description": "Bayangin, lo lagi ikut upacara Nadran di Indramayu.\n\nSesajen dilepas ke laut sebagai penghormatan untuk yang menjaga air. Perahu goyang, asap dupa kebawa angin, dan bau laut nempel di mana-mana.\n\nJata Bhumi adalah aroma dari atas kapal itu: marine yang asin, asap yang tipis, dan dasar animalik yang dalam di bawahnya.", "description_en": "Picture yourself at a Nadran ceremony in Indramayu.\n\nOfferings are released into the sea in honour of whatever keeps the water. The boat rocks, incense smoke drifts on the wind, and the smell of the sea gets into everything.\n\nJata Bhumi is the scent from the deck of that boat: salt marine, a thin line of smoke, and a deep animalic base underneath.", "wear": {"times": ["pagi", "siang"], "weather": ["panas"], "occasions": ["santai", "kerja"]}}
