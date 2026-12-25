-- Wongka!: notes lengkap dari formulanya di Studio, dan "kapan dipakai" untuk Samhain (Dekito, 25 Des 2026: "Oke boleh").
-- Cerita, harga, dan stok tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Mandarin, Lemon, Bergamot, Green Leaves, Mint, Muguet, Geranium, Ylang-ylang, Violet, Benzoin, Coconut, Sandalwood, Musk',
       top_notes = '["Mandarin", "Lemon", "Bergamot", "Green Leaves", "Mint"]'::jsonb,
       heart_notes = '["Muguet", "Geranium", "Ylang-ylang", "Violet"]'::jsonb,
       base_notes = '["Benzoin", "Coconut", "Sandalwood", "Musk"]'::jsonb,
       notes_en = 'Mandarin, Lemon, Bergamot, Green Leaves, Mint, Muguet, Geranium, Ylang-ylang, Violet, Benzoin, Coconut, Sandalwood, Musk',
       top_notes_en = '["Mandarin", "Lemon", "Bergamot", "Green Leaves", "Mint"]'::jsonb,
       heart_notes_en = '["Muguet", "Geranium", "Ylang-ylang", "Violet"]'::jsonb,
       base_notes_en = '["Benzoin", "Coconut", "Sandalwood", "Musk"]'::jsonb,
       updated_at = now()
 where slug = 'wongka';

update public.storefront_products
   set wear = '{"times": ["malam"], "weather": ["sejuk", "hujan"], "occasions": []}'::jsonb,
       updated_at = now()
 where slug = 'samhain';

commit;

-- BATAL (isi lama): wongka notes dan notes_en 'Fresh, Green, Musk Accord'; top ["Fresh"], heart ["Green"],
-- base ["Musk Accord"], sama untuk _en. samhain wear {}.
