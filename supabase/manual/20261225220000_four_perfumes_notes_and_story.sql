-- Maskumambang, Aquilaria tuberosa, Animal Farm, Patchouli so sexy: notes lengkap dari gambaran Dekito dan halaman
-- Fragrantica parfum sejenis, plus cerita yang disesuaikan; disetujui 25 Des 2026 ("gas semuanya"). Patchouli so sexy
-- terus terang rekonstruksi Coromandel (kata Dekito); nama Chanel hanya di cerita, tidak di nama atau tagline.
-- Harga, stok, foto, dan waktu pakai tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Watery Notes, Neroli, Green Notes, Jasmine Sambac, Cempaka, Olibanum, Lotus, Magnolia, Deer Musk Accord, White Musk, Ambrette, Sandalwood, Orris Root, Amber',
       notes_en = 'Watery Notes, Neroli, Green Notes, Jasmine Sambac, Cempaka, Olibanum, Lotus, Magnolia, Deer Musk Accord, White Musk, Ambrette, Sandalwood, Orris Root, Amber',
       top_notes = '["Watery Notes", "Neroli", "Green Notes"]'::jsonb,
       heart_notes = '["Jasmine Sambac", "Cempaka", "Olibanum", "Lotus", "Magnolia"]'::jsonb,
       base_notes = '["Deer Musk Accord", "White Musk", "Ambrette", "Sandalwood", "Orris Root", "Amber"]'::jsonb,
       top_notes_en = '["Watery Notes", "Neroli", "Green Notes"]'::jsonb,
       heart_notes_en = '["Jasmine Sambac", "Cempaka", "Olibanum", "Lotus", "Magnolia"]'::jsonb,
       base_notes_en = '["Deer Musk Accord", "White Musk", "Ambrette", "Sandalwood", "Orris Root", "Amber"]'::jsonb,
       description = $id$Dari seri Macapat.

Maskumambang adalah tembang yang pertama, tentang sesuatu yang masih mengambang: kehidupan yang baru mulai terbentuk di dalam perut ibu. Belum punya nama, belum punya wujud, tapi sudah ada.

Ibu di sini adalah melati sambac yang basah, ditemani cempaka yang sama basahnya. Olibanum memberi hangat yang tenang seperti doa, lalu musk menutupnya seperti selimut.$id$,
       description_en = $en$From the Macapat series.

Maskumambang is the first of the songs: about something still floating — a life only beginning to take shape inside a mother. No name yet, no form yet, and already there.

The mother here is a wet jasmine sambac, with cempaka just as wet beside it. Olibanum gives a warmth as quiet as a prayer, then musk closes over it like a blanket.$en$,
       updated_at = now()
 where slug = 'maskumambang';

update public.storefront_products
   set notes = 'Tuberose Absolute, Orange Flower Absolute, Neroli, Gardenia, Narcissus, Orris Root, Sandalwood Accord, Oud Accord, Amberwood, Tolu Balsam, Vanilla, Patchouli, Musk',
       notes_en = 'Tuberose Absolute, Orange Flower Absolute, Neroli, Gardenia, Narcissus, Orris Root, Sandalwood Accord, Oud Accord, Amberwood, Tolu Balsam, Vanilla, Patchouli, Musk',
       top_notes = '["Tuberose Absolute", "Orange Flower Absolute", "Neroli"]'::jsonb,
       heart_notes = '["Gardenia", "Narcissus", "Orris Root", "Sandalwood Accord"]'::jsonb,
       base_notes = '["Oud Accord", "Amberwood", "Tolu Balsam", "Vanilla", "Patchouli", "Musk"]'::jsonb,
       top_notes_en = '["Tuberose Absolute", "Orange Flower Absolute", "Neroli"]'::jsonb,
       heart_notes_en = '["Gardenia", "Narcissus", "Orris Root", "Sandalwood Accord"]'::jsonb,
       base_notes_en = '["Oud Accord", "Amberwood", "Tolu Balsam", "Vanilla", "Patchouli", "Musk"]'::jsonb,
       description = $id$Dua hal yang jarang mau duduk berdampingan: tuberose yang mekar penuh, dan oud yang gelap dan berat.

Di awal tuberose bicara lebih dulu, putih, creamy, sedikit memabukkan. Lalu nada cendana dan orris menurunkan suhunya, sampai oud naik dari bawah dan mengambil alih.

Aquilaria tuberosa adalah pertemuan itu: bunga yang tidak mau mengalah, dan kayu yang tidak perlu bicara keras.

Gelap, tapi dihangatkan tuberose-nya. Cantik, sekaligus misterius.$id$,
       description_en = $en$Two things that rarely sit side by side: tuberose in full bloom, and oud, dark and heavy.

At first the tuberose speaks — white, creamy, slightly intoxicating. Then a sandalwood note and orris bring the temperature down, until the oud rises from underneath and takes over.

Aquilaria tuberosa is that meeting: a flower that will not give way, and a wood that never needs to raise its voice.

Dark, but warmed by its tuberose. Beautiful, and mysterious at the same time.$en$,
       updated_at = now()
 where slug = 'aquilaria-tuberosa';

update public.storefront_products
   set notes = 'Grass, Mud, Artemisia, Hay Absolute, Beeswax Absolute, Leather, Musk, Tobacco, Animal Notes, Skatole, Civet, Earthy Notes, Oakmoss, Patchouli',
       notes_en = 'Grass, Mud, Artemisia, Hay Absolute, Beeswax Absolute, Leather, Musk, Tobacco, Animal Notes, Skatole, Civet, Earthy Notes, Oakmoss, Patchouli',
       top_notes = '["Grass", "Mud", "Artemisia"]'::jsonb,
       heart_notes = '["Hay Absolute", "Beeswax Absolute", "Leather", "Musk", "Tobacco"]'::jsonb,
       base_notes = '["Animal Notes", "Skatole", "Civet", "Earthy Notes", "Oakmoss", "Patchouli"]'::jsonb,
       top_notes_en = '["Grass", "Mud", "Artemisia"]'::jsonb,
       heart_notes_en = '["Hay Absolute", "Beeswax Absolute", "Leather", "Musk", "Tobacco"]'::jsonb,
       base_notes_en = '["Animal Notes", "Skatole", "Civet", "Earthy Notes", "Oakmoss", "Patchouli"]'::jsonb,
       description = $id$Bayangin lo lagi jalan di peternakan pagi-pagi. Tanah basah, jerami, kandang, suara ternak dari kejauhan. Semua campur jadi satu suasana yang liar, kacau, tapi jujur.

Dari sanalah aku dapet ide bikin parfum ini. Namanya Animal Farm. Sebuah eksperimen aroma yang gak manis, gak indah, tapi nyata, kayak hidup yang apa adanya.

Dibuka hijau dan basah: rumput di tengah kandang, bercampur lumpur, dengan ayam dan ternak lain di sekitarnya. Lalu leather dan musk naik, sampai akhirnya tinggal yang paling jujur: animalic dan tanah.$id$,
       description_en = $en$Picture yourself walking through a farmyard early in the morning. Wet earth, straw, pens, livestock somewhere in the distance. It all runs together into one atmosphere: wild, chaotic, and honest.

That is where I got the idea for this perfume. Animal Farm. A scent experiment that is not sweet and not beautiful, but real — the way life is.

It opens green and wet: grass in the middle of the pens, mixed with mud, with chickens and other livestock all around. Then leather and musk rise, until all that remains is the most honest part: animalic notes and earth.$en$,
       updated_at = now()
 where slug = 'animal-farm';

update public.storefront_products
   set notes = 'Bergamot, Bitter Orange, Neroli, Javanese Patchouli, Aceh Patchouli, Orris Root, Rose, Jasmine, White Chocolate, Amber, Benzoin, Vanilla, Olibanum, Incense, Musk',
       notes_en = 'Bergamot, Bitter Orange, Neroli, Javanese Patchouli, Aceh Patchouli, Orris Root, Rose, Jasmine, White Chocolate, Amber, Benzoin, Vanilla, Olibanum, Incense, Musk',
       top_notes = '["Bergamot", "Bitter Orange", "Neroli"]'::jsonb,
       heart_notes = '["Javanese Patchouli", "Aceh Patchouli", "Orris Root", "Rose", "Jasmine"]'::jsonb,
       base_notes = '["White Chocolate", "Amber", "Benzoin", "Vanilla", "Olibanum", "Incense", "Musk"]'::jsonb,
       top_notes_en = '["Bergamot", "Bitter Orange", "Neroli"]'::jsonb,
       heart_notes_en = '["Javanese Patchouli", "Aceh Patchouli", "Orris Root", "Rose", "Jasmine"]'::jsonb,
       base_notes_en = '["White Chocolate", "Amber", "Benzoin", "Vanilla", "Olibanum", "Incense", "Musk"]'::jsonb,
       description = $id$Nilam biasanya dibilang aroma tua, berat, dan gelap. Di sini nilamnya justru dibuat menggoda.

Aku suka banget sama Coromandel dari Chanel. Patchouli so sexy adalah rekonstruksi versiku, dan yang ditonjolkan dua nilam Indonesia: nilam Jawa dan nilam Aceh.

Dibuka nilam Jawa dan nilam Aceh yang pekat dengan sentuhan coklat putih, lalu amber dan balsamic membuatnya melunak dan menempel. Vanilla di bawah menutupnya jadi hangat.

Patchouli so sexy: nilam yang tidak minta izin dulu.$id$,
       description_en = $en$Patchouli usually gets called old, heavy, and dark. Here it has been made seductive instead.

I love Coromandel by Chanel. Patchouli so sexy is my own reconstruction of it, and what stands out here is two Indonesian patchoulis: Javanese and Acehnese.

It opens with dense Javanese and Acehnese patchouli and a touch of white chocolate, then amber and balsamic soften it and make it cling. Vanilla underneath closes it in warmth.

Patchouli so sexy: patchouli that does not ask permission first.$en$,
       updated_at = now()
 where slug = 'patchouli-so-sexy';

commit;

-- BATAL (isi lama):
--   animal-farm: {"notes": "Green, Leather Accord, Musk Accord, Hay Absolute, Beeswax Absolute, Animalic Accord, Earthy Accord, Skatole", "top_notes": ["Green"], "heart_notes": ["Leather Accord", "Musk Accord", "Hay Absolute", "Beeswax Absolute"], "base_notes": ["Animalic Accord", "Earthy Accord", "Skatole"], "notes_en": "Green, Leather Accord, Musk Accord, Hay Absolute, Beeswax Absolute, Animalic Accord, Earthy Accord, Skatole", "top_notes_en": ["Green"], "heart_notes_en": ["Leather Accord", "Musk Accord", "Hay Absolute", "Beeswax Absolute"], "base_notes_en": ["Animalic Accord", "Earthy Accord", "Skatole"], "description": "Bayangin lo lagi jalan di peternakan pagi-pagi. Tanah basah, jerami, kandang, suara ternak dari kejauhan. Semua campur jadi satu suasana yang liar, kacau, tapi jujur.\n\nDari sanalah aku dapet ide bikin parfum ini. Namanya Animal Farm. Sebuah eksperimen aroma yang gak manis, gak indah, tapi nyata, kayak hidup yang apa adanya.\n\nDibuka hijau dan basah, lalu leather accord dan musk naik, sampai akhirnya tinggal yang paling jujur: animalic accord dan tanah.", "description_en": "Picture yourself walking through a farmyard early in the morning. Wet earth, straw, pens, livestock somewhere in the distance. It all runs together into one atmosphere: wild, chaotic, and honest.\n\nThat is where I got the idea for this perfume. Animal Farm. A scent experiment that is not sweet and not beautiful, but real — the way life is.\n\nIt opens green and wet, then a leather accord and musk rise, until all that remains is the most honest part: an animalic accord and earth."}
--   aquilaria-tuberosa: {"notes": "Tuberose Absolute, Orange Flower Absolute, Sandalwood Accord, Orris Root, Ambrocenide, Oud Accord", "top_notes": ["Tuberose Absolute", "Orange Flower Absolute"], "heart_notes": ["Sandalwood Accord", "Orris Root"], "base_notes": ["Ambrocenide", "Oud Accord"], "notes_en": "Fragrance Notes: Tuberose Absolute, Orange Flower Absolute, Sandalwood Accord, Orris Root, Ambrocenide, Oud Accord", "top_notes_en": ["Tuberose Absolute", "Orange Flower Absolute"], "heart_notes_en": ["Sandalwood Accord", "Orris Root"], "base_notes_en": ["Ambrocenide", "Oud Accord"], "description": "Dua hal yang jarang mau duduk berdampingan: tuberose yang mekar penuh, dan oud yang gelap dan berat.\n\nDi awal tuberose bicara lebih dulu, putih, creamy, sedikit memabukkan. Lalu nada cendana dan orris menurunkan suhunya, sampai oud naik dari bawah dan mengambil alih.\n\nAquilaria tuberosa adalah pertemuan itu: bunga yang tidak mau mengalah, dan kayu yang tidak perlu bicara keras.", "description_en": "Two things that rarely sit side by side: tuberose in full bloom, and oud, dark and heavy.\n\nAt first the tuberose speaks — white, creamy, slightly intoxicating. Then a sandalwood note and orris bring the temperature down, until the oud rises from underneath and takes over.\n\nAquilaria tuberosa is that meeting: a flower that will not give way, and a wood that never needs to raise its voice."}
--   maskumambang: {"notes": "Jasmine Sambac, Cempaka, Olibanum Boswellia, White Musk Accord, Deer Musk Accord", "top_notes": ["Jasmine Sambac"], "heart_notes": ["Cempaka", "Olibanum Boswellia"], "base_notes": ["White Musk Accord", "Deer Musk Accord"], "notes_en": "Jasmine Sambac, Champaca, Olibanum Boswellia, White Musk Accord, Deer Musk Accord", "top_notes_en": ["Jasmine Sambac"], "heart_notes_en": ["Champaca", "Olibanum Boswellia"], "base_notes_en": ["White Musk Accord", "Deer Musk Accord"], "description": "Dari seri Macapat.\n\nMaskumambang adalah tembang yang pertama, tentang sesuatu yang masih mengambang: kehidupan yang baru mulai terbentuk di dalam perut ibu. Belum punya nama, belum punya wujud, tapi sudah ada.\n\nWanginya melati sambac dan cempaka yang lembut, olibanum yang tenang seperti doa, lalu musk yang hangat dan menutup seperti selimut.", "description_en": "From the Macapat series.\n\nMaskumambang is the first of the songs: about something still floating — a life only beginning to take shape inside a mother. No name yet, no form yet, and already there.\n\nIt smells of jasmine sambac and soft cempaka, of olibanum quiet as a prayer, then a musk that closes over it like a blanket."}
--   patchouli-so-sexy: {"notes": "Fragrance Notes: Bergamot FCF Italia, Nilam Jawa, Nilam Aceh, Coklat Putih, Amber, Balsamic, Vanilla", "top_notes": ["Bergamot FCF Italia", "Nilam Jawa", "Nilam Aceh", "Coklat Putih"], "heart_notes": ["Amber", "Balsamic"], "base_notes": ["Vanilla", "Nilam"], "notes_en": "Fragrance Notes: Italian Bergamot FCF, Java Patchouli, Aceh Patchouli, White Chocolate, Amber, Balsamic, Vanilla", "top_notes_en": ["Italian Bergamot FCF", "Java Patchouli", "Aceh Patchouli", "White Chocolate"], "heart_notes_en": ["Amber", "Balsamic"], "base_notes_en": ["Vanilla", "Patchouli"], "description": "Nilam biasanya dibilang aroma tua, berat, dan gelap. Di sini nilamnya justru dibuat menggoda.\n\nDibuka nilam Jawa dan nilam Aceh yang pekat dengan sentuhan coklat putih, lalu amber dan balsamic membuatnya melunak dan menempel. Vanilla di bawah menutupnya jadi hangat.\n\nPatchouli so sexy: nilam yang tidak minta izin dulu.", "description_en": "Patchouli usually gets called old, heavy, and dark. Here it has been made seductive instead.\n\nIt opens with dense Javanese and Acehnese patchouli and a touch of white chocolate, then amber and balsamic soften it and make it cling. Vanilla underneath closes it in warmth.\n\nPatchouli so sexy: patchouli that does not ask permission first."}
