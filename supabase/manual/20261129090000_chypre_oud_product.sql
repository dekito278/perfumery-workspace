-- Produk baru: Chypre Oud (Dekito, 29 Nov 2026).
-- Jalankan SEKALI di Supabase SQL editor. Aman dijalankan dua kali (slug yang sudah ada dilewati).
--
-- Permintaan: "Harga samain aja kaya Aquilaria tuberosa. Stock 0." + piramida notes di bawah.
--
-- - Harga TIDAK diketik di sini: ukuran dan harga rupiah disalin dari baris Aquilaria tuberosa saat SQL ini
--   dijalankan, begitu juga harga member / luar negeri (storefront_product_prices). Stok semua ukuran 0.
-- - Notes persis dari Dekito. Deskripsi, mood, foto dan cerita sengaja KOSONG — diisi Dekito di Studio.
-- - Kategori "Woody" (kategori yang paling dekat dari yang sudah ada: oud, sandalwood, patchouli, oakmoss).
--   Ganti di Studio kalau mau kategori lain (mis. bikin kategori "Chypre" di Studio → Kategori).
-- - Masuk sebagai DRAF (tag "Studio draft"): belum tampil di toko. Setelah foto + deskripsi diisi, buka produknya
--   di Studio dan centang "Tampil di katalog".

begin;

insert into public.storefront_products (
    slug, name, category, price_number, size,
    notes, top_notes, heart_notes, base_notes,
    notes_en, top_notes_en, heart_notes_en, base_notes_en,
    concentration, stock, variants, tags, source, featured, limited, reserve, popularity, intensity
)
select
    'chypre-oud',
    'Chypre Oud',
    'Woody',
    a.price_number,
    a.size,
    'Italian Bergamot, Lime, Bitter Orange, Pink Pepper, Green Cardamom, Allspice, Davana, Rose Absolute, Geranium, Orris Root, Olibanum, Jasmine Sambac, Suede Accord, Oud Muara Sambak, Cuir de Russie Accord, Oakmoss, Java Patchouli, Aceh Patchouli, Cistus Labdanum, Tobacco Absolute, Kupang Sandalwood, Tonkin Musk Accord',
    '["Italian Bergamot", "Lime", "Bitter Orange", "Pink Pepper", "Green Cardamom", "Allspice", "Davana"]'::jsonb,
    '["Rose Absolute", "Geranium", "Orris Root", "Olibanum", "Jasmine Sambac", "Suede Accord"]'::jsonb,
    '["Oud Muara Sambak", "Cuir de Russie Accord", "Oakmoss", "Java Patchouli", "Aceh Patchouli", "Cistus Labdanum", "Tobacco Absolute", "Kupang Sandalwood", "Tonkin Musk Accord"]'::jsonb,
    'Italian Bergamot, Lime, Bitter Orange, Pink Pepper, Green Cardamom, Allspice, Davana, Rose Absolute, Geranium, Orris Root, Olibanum, Jasmine Sambac, Suede Accord, Oud Muara Sambak, Cuir de Russie Accord, Oakmoss, Java Patchouli, Aceh Patchouli, Cistus Labdanum, Tobacco Absolute, Kupang Sandalwood, Tonkin Musk Accord',
    '["Italian Bergamot", "Lime", "Bitter Orange", "Pink Pepper", "Green Cardamom", "Allspice", "Davana"]'::jsonb,
    '["Rose Absolute", "Geranium", "Orris Root", "Olibanum", "Jasmine Sambac", "Suede Accord"]'::jsonb,
    '["Oud Muara Sambak", "Cuir de Russie Accord", "Oakmoss", "Java Patchouli", "Aceh Patchouli", "Cistus Labdanum", "Tobacco Absolute", "Kupang Sandalwood", "Tonkin Musk Accord"]'::jsonb,
    coalesce(a.concentration, 'Eau de Parfum'),
    0,
    -- Same sizes and rupiah prices as Aquilaria tuberosa, every stock 0.
    coalesce(
        (select jsonb_agg(v || jsonb_build_object('stock', 0) order by ord)
           from jsonb_array_elements(coalesce(a.variants, '[]'::jsonb)) with ordinality as e(v, ord)),
        '[]'::jsonb
    ),
    '["Studio draft"]'::jsonb,
    'custom',
    false,
    false,
    false,
    70,
    'Medium'
from public.storefront_products a
where a.slug = 'aquilaria-tuberosa'
on conflict (slug) do nothing;

-- Member / luar negeri: the same rows Aquilaria tuberosa has, per size.
insert into public.storefront_product_prices (product_id, variant_id, tier, price_number)
select c.id, pp.variant_id, pp.tier, pp.price_number
from public.storefront_product_prices pp
join public.storefront_products a on a.id = pp.product_id and a.slug = 'aquilaria-tuberosa'
join public.storefront_products c on c.slug = 'chypre-oud'
on conflict (product_id, variant_id, tier) do nothing;

commit;

-- CEK — harus 1 baris, harga sama dengan Aquilaria tuberosa, stok 0, tag "Studio draft":
--   select slug, name, category, price_number, stock, variants, tags
--     from public.storefront_products where slug in ('chypre-oud', 'aquilaria-tuberosa');
--   select p.slug, pp.variant_id, pp.tier, pp.price_number
--     from public.storefront_product_prices pp join public.storefront_products p on p.id = pp.product_id
--    where p.slug in ('chypre-oud', 'aquilaria-tuberosa') order by pp.tier, p.slug;
--
-- BATAL
--   delete from public.storefront_products where slug = 'chypre-oud';   -- harga ikut terhapus (cascade)
