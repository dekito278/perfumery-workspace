-- Lintang Asmoro: notes dan cerita. White floral, melati, kantil, muguet, bersih seperti baju laundry, musk, dan cendana
-- dari Dekito; sisanya dari halaman Fragrantica parfum sejenis, disetujui 25 Des 2026 (tanpa iris). Dua paragraf pertama
-- ceritanya tetap tulisannya. Harga, stok, dan foto tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Aldehydes, Clean Laundry, Bergamot, Pear, White Flowers, Jasmine, Kantil (White Champaca), Lily-of-the-Valley, Orange Blossom, Rose, White Musk, Sandalwood, Ambrette',
       notes_en = 'Aldehydes, Clean Laundry, Bergamot, Pear, White Flowers, Jasmine, Kantil (White Champaca), Lily-of-the-Valley, Orange Blossom, Rose, White Musk, Sandalwood, Ambrette',
       top_notes = '["Aldehydes", "Clean Laundry", "Bergamot", "Pear"]'::jsonb,
       heart_notes = '["White Flowers", "Jasmine", "Kantil (White Champaca)", "Lily-of-the-Valley", "Orange Blossom", "Rose"]'::jsonb,
       base_notes = '["White Musk", "Sandalwood", "Ambrette"]'::jsonb,
       top_notes_en = '["Aldehydes", "Clean Laundry", "Bergamot", "Pear"]'::jsonb,
       heart_notes_en = '["White Flowers", "Jasmine", "Kantil (White Champaca)", "Lily-of-the-Valley", "Orange Blossom", "Rose"]'::jsonb,
       base_notes_en = '["White Musk", "Sandalwood", "Ambrette"]'::jsonb,
       description = $id$Lintang Asmoro, "bintang cinta".

Di bayanganku ada perempuan yang sedang jatuh cinta, duduk di teras, memandangi langit sampai larut. Langitnya putih, tapi ada satu bintang yang paling terang, dan dia memilih bintang itu.

Bajunya masih wangi cucian yang baru kering. Dari halaman ada melati, muguet, dan kantil. Orang Jawa bilang kantil itu kumantil, selalu melekat, seperti perasaan yang tidak mau pergi.

Lalu malam makin larut, dan yang tinggal cuma musk dan cendana yang hangat di kulit.$id$,
       description_en = $en$Lintang Asmoro, "the star of love".

In my head there is a woman who has just fallen in love, sitting on a porch, watching the sky until it is late. The sky is white, but one star is the brightest, and that is the one she chooses.

Her clothes still smell of laundry that has just dried. From the yard come jasmine, lily-of-the-valley and kantil, the white champaca. The Javanese say kantil is kumantil, always clinging, like a feeling that will not leave.

Then the night gets later, and all that stays is musk and sandalwood, warm on the skin.$en$,
       updated_at = now()
 where slug = 'lintang-asmoro';

commit;

-- BATAL (isi lama): {"notes": "Clean Accord, Aldehydes, Floral, Musk Accord", "top_notes": ["Clean Accord", "Aldehydes"], "heart_notes": ["Floral"], "base_notes": ["Musk Accord"], "notes_en": "Clean Accord, Aldehydes, Floral, Musk Accord", "top_notes_en": ["Clean Accord", "Aldehydes"], "heart_notes_en": ["Floral"], "base_notes_en": ["Musk Accord"], "description": "Lintang Asmoro, \"bintang cinta\".\n\nDi bayanganku ada perempuan yang sedang jatuh cinta, duduk di teras, memandangi langit sampai larut. Langitnya putih, tapi ada satu bintang yang paling terang, dan dia memilih bintang itu.\n\nAromanya clean dan aldehydic. Bersih, berkilau tipis, lalu tinggal musk yang hangat di kulit.", "description_en": "Lintang Asmoro, \"the star of love\".\n\nIn my head there is a woman who has just fallen in love, sitting on a porch, watching the sky until it is late. The sky is white, but one star is the brightest, and that is the one she chooses.\n\nIt smells clean and aldehydic. Bright, faintly shining, then only a warm musk left on skin."}
