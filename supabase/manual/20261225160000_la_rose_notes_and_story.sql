-- La rose: notes dan paragraf pertama ceritanya, dari kata-kata Dekito ("mawar jawa, asem madu, kelopak rose yang paling
-- disenangi lebah, ada nektarnya"), disetujui 25 Des 2026. Harga, stok, dan foto tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Nectar, Black Currant, Rhubarb, Green Leaves, Javanese Rose, Rose Petals, Honey, Beeswax, Musk',
       notes_en = 'Nectar, Black Currant, Rhubarb, Green Leaves, Javanese Rose, Rose Petals, Honey, Beeswax, Musk',
       top_notes = '["Nectar", "Black Currant", "Rhubarb", "Green Leaves"]'::jsonb,
       heart_notes = '["Javanese Rose", "Rose Petals", "Honey", "Beeswax"]'::jsonb,
       base_notes = '["Musk"]'::jsonb,
       top_notes_en = '["Nectar", "Black Currant", "Rhubarb", "Green Leaves"]'::jsonb,
       heart_notes_en = '["Javanese Rose", "Rose Petals", "Honey", "Beeswax"]'::jsonb,
       base_notes_en = '["Musk"]'::jsonb,
       description = $id$Seperti mencium kelopak mawar Jawa yang masih mengeluarkan nektarnya. Manis, sedikit asam seperti madu, mawar yang paling disenangi lebah.

Bukan mawar parfum yang rapi, tapi mawar yang baru dipetik: basah, dan masih hijau di pangkalnya.

Musk di bawahnya membuat mawar ini bertahan di kulit jauh lebih lama daripada bunganya sendiri.$id$,
       description_en = $en$Like smelling the petals of a Javanese rose that is still giving up its nectar. Sweet, a little tart like honey, the kind of rose bees love most.

Not a tidy perfumer's rose, but one just cut: wet, and still green at the stem.

The musk underneath keeps this rose on skin far longer than the flower itself would last.$en$,
       updated_at = now()
 where slug = 'la-rose';

commit;

-- BATAL (isi lama): {"notes": "Fragrance Notes: Nectar, Rose, Musk Accord", "top_notes": ["Nectar"], "heart_notes": ["Rose"], "base_notes": ["Musk Accord"], "notes_en": "Fragrance Notes: Nectar, Rose, Musk Accord", "top_notes_en": ["Nectar"], "heart_notes_en": ["Rose"], "base_notes_en": ["Musk Accord"], "description": "Seperti sedang menghirup bunga mawar yang masih mengeluarkan nektarnya.\n\nBukan mawar parfum yang rapi, tapi mawar yang baru dipetik: manis, basah, dan masih hijau di pangkalnya.\n\nMusk di bawahnya membuat mawar ini bertahan di kulit jauh lebih lama daripada bunganya sendiri.", "description_en": "Like breathing in a rose that is still giving up its nectar.\n\nNot a tidy perfumer's rose, but one just cut: sweet, wet, still green at the stem.\n\nThe musk underneath keeps this rose on skin far longer than the flower itself would last."}
