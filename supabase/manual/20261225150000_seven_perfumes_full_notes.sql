-- Notes lengkap untuk tujuh parfum, dari formulanya di Studio, notes lama, dan ceritanya, dengan nama dan susunan
-- seperti halaman Fragrantica parfum sejenis (Dekito, 25 Des 2026). Vetivernya dari Garut (kata Dekito); .Wayback tanpa
-- Malinau oud (permintaannya), tetap "Oud Accord". Cerita, harga, dan stok tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products p
   set notes = v.notes, notes_en = v.notes,
       top_notes = v.t::jsonb, top_notes_en = v.t::jsonb,
       heart_notes = v.h::jsonb, heart_notes_en = v.h::jsonb,
       base_notes = v.b::jsonb, base_notes_en = v.b::jsonb,
       updated_at = now()
  from (values
    ('j-adore-la-vetiver',
     'Orange, Bergamot, Lime, Neroli, Green Notes, Violet, Orris Root, Cedar, Garut Vetiver, Amberwood, Ambergris, Musk',
     '["Orange", "Bergamot", "Lime", "Neroli", "Green Notes"]',
     '["Violet", "Orris Root", "Cedar"]',
     '["Garut Vetiver", "Amberwood", "Ambergris", "Musk"]'),
    ('la-tulipe',
     'Bergamot, Grapefruit, Black Currant, Aldehydes, Green Notes, Tulip, Lily-of-the-Valley, Cyclamen, Jasmine, Rose, Violet, Musk, Ambrette, Ambergris, Sandalwood, Cedar',
     '["Bergamot", "Grapefruit", "Black Currant", "Aldehydes", "Green Notes"]',
     '["Tulip", "Lily-of-the-Valley", "Cyclamen", "Jasmine", "Rose", "Violet"]',
     '["Musk", "Ambrette", "Ambergris", "Sandalwood", "Cedar"]'),
    ('j-adore-la-vanille',
     'Boozy Vanilla, Incense, Suede, Patchouli, Siam Benzoin, Resins, Vanilla, Sandalwood, Tonka Bean, Cashmere Wood, Ambergris, Musk, Animal Notes',
     '["Boozy Vanilla", "Incense"]',
     '["Suede", "Patchouli", "Siam Benzoin", "Resins"]',
     '["Vanilla", "Sandalwood", "Tonka Bean", "Cashmere Wood", "Ambergris", "Musk", "Animal Notes"]'),
    ('ayang-ayang',
     'Aldehydes, Orange Blossom, Neroli, Peach, Tuberose, Jasmine, Ylang-Ylang, Carnation, Rose, Lily-of-the-Valley, Amber, Vanilla, Sandalwood, Ambergris, Ambrette, Musk',
     '["Aldehydes", "Orange Blossom", "Neroli", "Peach"]',
     '["Tuberose", "Jasmine", "Ylang-Ylang", "Carnation", "Rose", "Lily-of-the-Valley"]',
     '["Amber", "Vanilla", "Sandalwood", "Ambergris", "Ambrette", "Musk"]'),
    ('vanille-planifolia',
     'Whiskey, Rum, Orange, Lime, Cloves, Lily-of-the-Valley, Jasmine, Coconut, Cream, Vanilla Planifolia, Tonka Bean, Benzoin, Sandalwood, Oakmoss, Ambergris, Musk',
     '["Whiskey", "Rum", "Orange", "Lime"]',
     '["Cloves", "Lily-of-the-Valley", "Jasmine", "Coconut", "Cream"]',
     '["Vanilla Planifolia", "Tonka Bean", "Benzoin", "Sandalwood", "Oakmoss", "Ambergris", "Musk"]'),
    ('wayback',
     'Cherry, Bitter Almond, Anise, Metallic Notes, Heliotrope, Rose, Jasmine, Ylang-Ylang, Plum, Nagarmotha, Oud Accord, Sandalwood, Amberwood, Tonka Bean, Vanilla, Oakmoss, Ambergris, Musk, Animal Notes',
     '["Cherry", "Bitter Almond", "Anise", "Metallic Notes"]',
     '["Heliotrope", "Rose", "Jasmine", "Ylang-Ylang", "Plum", "Nagarmotha"]',
     '["Oud Accord", "Sandalwood", "Amberwood", "Tonka Bean", "Vanilla", "Oakmoss", "Ambergris", "Musk", "Animal Notes"]'),
    ('wongka',
     'Mandarin Orange, Lemon, Bergamot, Green Leaves, Galbanum, Mint, Pink Pepper, Lily-of-the-Valley, Geranium, Ylang-Ylang, Tuberose, Violet, Apple, Benzoin, Coconut, Sandalwood, Cedar, Amber, Musk',
     '["Mandarin Orange", "Lemon", "Bergamot", "Green Leaves", "Galbanum", "Mint", "Pink Pepper"]',
     '["Lily-of-the-Valley", "Geranium", "Ylang-Ylang", "Tuberose", "Violet", "Apple"]',
     '["Benzoin", "Coconut", "Sandalwood", "Cedar", "Amber", "Musk"]')
  ) as v(slug, notes, t, h, b)
 where p.slug = v.slug;

commit;

-- BATAL (isi lama):
--   ayang-ayang: {"notes": "Jasmine, Tuberose, Amberwood F, Radiant Musk Accord, Amber", "top_notes": ["Jasmine", "Tuberose"], "heart_notes": ["Amberwood F"], "base_notes": ["Radiant Musk Accord", "Amber"], "notes_en": "Jasmine, Tuberose, Amberwood F, Radiant Musk Accord, Amber", "top_notes_en": ["Jasmine", "Tuberose"], "heart_notes_en": ["Amberwood F"], "base_notes_en": ["Radiant Musk Accord", "Amber"]}
--   vanille-planifolia: {"notes": "Fragrance Notes: Spice, Creamy, Rum, Lily of the Valley, Fruity Note, Musk Accord, Vanilla", "top_notes": ["Spice", "Creamy", "Rum"], "heart_notes": ["Lily of the Valley", "Fruity Note"], "base_notes": ["Musk Accord", "Vanilla"], "notes_en": "Fragrance Notes: Spice, Creamy, Rum, Lily of the Valley, Fruity Note, Musk Accord, Vanilla", "top_notes_en": ["Spice", "Creamy", "Rum"], "heart_notes_en": ["Lily of the Valley", "Fruity Note"], "base_notes_en": ["Musk Accord", "Vanilla"]}
--   j-adore-la-vanille: {"notes": "Fragrance Notes: Boozy Vanilla, Resin, Sandalwood Accord, Vanilla, Animalic Accord", "top_notes": ["Boozy Vanilla"], "heart_notes": ["Resin", "Sandalwood Accord"], "base_notes": ["Vanilla", "Animalic Accord"], "notes_en": "Fragrance Notes: Boozy Vanilla, Resin, Sandalwood Accord, Vanilla, Animalic Accord", "top_notes_en": ["Boozy Vanilla"], "heart_notes_en": ["Resin", "Sandalwood Accord"], "base_notes_en": ["Vanilla", "Animalic Accord"]}
--   la-tulipe: {"notes": "Muguet, Tulip, Musk Accord", "top_notes": ["Muguet"], "heart_notes": ["Tulip"], "base_notes": ["Musk Accord"], "notes_en": "Fragrance Notes: Muguet, Tulip, Musk Accord", "top_notes_en": ["Muguet"], "heart_notes_en": ["Tulip"], "base_notes_en": ["Musk Accord"]}
--   j-adore-la-vetiver: {"notes": "Fragrance Notes: Lime, Amberwood F, Vetiver", "top_notes": ["Lime"], "heart_notes": ["Amberwood F"], "base_notes": ["Vetiver"], "notes_en": "Fragrance Notes: Lime, Amberwood F, Vetiver", "top_notes_en": ["Lime"], "heart_notes_en": ["Amberwood F"], "base_notes_en": ["Vetiver"]}
--   wayback: {"notes": "Fragrance Notes: Metallic Accord, Almond, Cherry, Ylang-ylang, Nagarmotha, Oud Accord, Animalic Accord", "top_notes": ["Metallic Accord", "Almond", "Cherry"], "heart_notes": ["Ylang-ylang", "Nagarmotha"], "base_notes": ["Oud Accord", "Animalic Accord"], "notes_en": "Fragrance Notes: Metallic Accord, Almond, Cherry, Ylang-ylang, Nagarmotha, Oud Accord, Animalic Accord", "top_notes_en": ["Metallic Accord", "Almond", "Cherry"], "heart_notes_en": ["Ylang-ylang", "Nagarmotha"], "base_notes_en": ["Oud Accord", "Animalic Accord"]}
--   wongka: {"notes": "Mandarin, Lemon, Bergamot, Green Leaves, Mint, Muguet, Geranium, Ylang-ylang, Violet, Benzoin, Coconut, Sandalwood, Musk", "top_notes": ["Mandarin", "Lemon", "Bergamot", "Green Leaves", "Mint"], "heart_notes": ["Muguet", "Geranium", "Ylang-ylang", "Violet"], "base_notes": ["Benzoin", "Coconut", "Sandalwood", "Musk"], "notes_en": "Mandarin, Lemon, Bergamot, Green Leaves, Mint, Muguet, Geranium, Ylang-ylang, Violet, Benzoin, Coconut, Sandalwood, Musk", "top_notes_en": ["Mandarin", "Lemon", "Bergamot", "Green Leaves", "Mint"], "heart_notes_en": ["Muguet", "Geranium", "Ylang-ylang", "Violet"], "base_notes_en": ["Benzoin", "Coconut", "Sandalwood", "Musk"]}
