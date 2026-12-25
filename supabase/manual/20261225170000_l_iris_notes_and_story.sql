-- L'iris: notes dan cerita. Aldehydes, iris pallida, white suede, white musk, powder, sandalwood dari Dekito; sisanya
-- diperkaya dari halaman Fragrantica parfum iris sejenis, disetujui 25 Des 2026 ("Gas"). Harga, stok, dan foto tidak
-- disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Aldehydes, Bergamot, Neroli, Carnation, Iris Pallida, Orris Butter, Violet, Heliotrope, Rose, Powdery Notes, White Suede, White Musk, Sandalwood, Cedar, Vanilla, Tonka Bean, Amber',
       notes_en = 'Aldehydes, Bergamot, Neroli, Carnation, Iris Pallida, Orris Butter, Violet, Heliotrope, Rose, Powdery Notes, White Suede, White Musk, Sandalwood, Cedar, Vanilla, Tonka Bean, Amber',
       top_notes = '["Aldehydes", "Bergamot", "Neroli", "Carnation"]'::jsonb,
       heart_notes = '["Iris Pallida", "Orris Butter", "Violet", "Heliotrope", "Rose", "Powdery Notes"]'::jsonb,
       base_notes = '["White Suede", "White Musk", "Sandalwood", "Cedar", "Vanilla", "Tonka Bean", "Amber"]'::jsonb,
       top_notes_en = '["Aldehydes", "Bergamot", "Neroli", "Carnation"]'::jsonb,
       heart_notes_en = '["Iris Pallida", "Orris Butter", "Violet", "Heliotrope", "Rose", "Powdery Notes"]'::jsonb,
       base_notes_en = '["White Suede", "White Musk", "Sandalwood", "Cedar", "Vanilla", "Tonka Bean", "Amber"]'::jsonb,
       description = $id$Wangi iris tidak datang dari bunganya, tapi dari akarnya. Akar itu dikeringkan dan disimpan bertahun-tahun dulu, baru keluar wanginya.

L'iris dibuka bersih, seperti bedak yang baru dibuka tutupnya. Di tengah ada iris pallida yang dingin dan halus, ditemani violet.

Lama-lama jadi suede putih. Lembut dan hangat, seperti bagian dalam sarung tangan yang sering dipakai.

Vanila, cendana, dan musk yang paling lama tinggal di kulit.

Wangi yang nggak minta diperhatiin.$id$,
       description_en = $en$The scent of iris does not come from the flower but from the root. The root is dried and kept for years before it gives anything up.

L'iris opens clean, like a powder box with the lid just lifted. In the middle is iris pallida, cool and fine, with violet beside it.

Slowly it turns to white suede. Soft and warm, like the inside of a glove that has been worn often.

Vanilla, sandalwood and musk stay longest on the skin.

A scent that does not ask to be noticed.$en$,
       updated_at = now()
 where slug = 'l-iris';

commit;

-- BATAL (isi lama): {"notes": "Iris, Spice, Leather Accord, Orris, Musk Accord, Sandalwood Accord", "top_notes": ["Iris", "Spice"], "heart_notes": ["Leather Accord", "Orris"], "base_notes": ["Musk Accord", "Sandalwood Accord"], "notes_en": "Iris, Spice, Leather Accord, Orris, Musk Accord, Sandalwood Accord", "top_notes_en": ["Iris", "Spice"], "heart_notes_en": ["Leather Accord", "Orris"], "base_notes_en": ["Musk Accord", "Sandalwood Accord"], "description": "Awalnya powdery. Lama-lama jadi leathery. Vanila, nada cendana, dan musk yang bertahan.\n\nWangi yang nggak minta diperhatiin.", "description_en": "It opens powdery and turns leathery as it settles. Vanilla, a sandalwood note and musk are what stay.\n\nA scent that does not ask to be noticed."}
