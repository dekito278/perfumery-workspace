-- Produk baru + pembaruan formula (Dekito, 22 Des 2026).
-- Jalankan SEKALI di Supabase SQL editor, SESUDAH situsnya ter-deploy (gambar kartu nama ELDF ikut deploy itu).
-- Aman kalau tidak sengaja dijalankan dua kali.
--
-- 1) EVERYONE LIKE DARK FRAGRANCE (ELDF) — produk baru, langsung tampil, stok 0, kategori Limited.
--    Harga sama dengan La rose: ukuran, harga rupiah, harga member dan harga luar negeri DISALIN dari baris
--    La rose saat SQL ini dijalankan (tidak ada angka yang diketik di sini).
--    Deskripsi Inggris = tulisan Dekito. Deskripsi Indonesia = terjemahannya (cek dan ubah di Studio kalau perlu).
--    Notes persis dari Dekito. Gambar: kartu nama seperti Ambar Segara (/brand/covers/), ganti dengan foto botol
--    di Studio kalau sudah ada.
--
-- 2) PATCHOULI SO SEXY — nilam Jawa dan nilam Aceh 1:1, bergamot diganti Bergamot FCF Italia.
--    Notes diperbarui; di deskripsi hanya "nilam Jawa" yang jadi "nilam Jawa dan nilam Aceh". Sisanya tidak diubah.
--
-- 3) ANIMAL FARM — tambah hay absolute dan beeswax absolute (middle) dan skatole (base). Deskripsi tidak diubah.
--
-- TIDAK diubah di sini: Ayang-ayang, Wayback, Pantura, Bloody Luwak, Lintang Asmoro (aroma sama), Jata Bhumi
-- (notes formula barunya belum dikirim).

begin;

-- 1) ELDF ---------------------------------------------------------------------------------------------------
insert into public.storefront_products (
    slug, name, category, price_number, size,
    notes, top_notes, heart_notes, base_notes,
    notes_en, top_notes_en, heart_notes_en, base_notes_en,
    description, description_en,
    concentration, stock, variants, tags, source, featured, limited, reserve, popularity,
    image_url, image_urls
)
select
    'everyone-like-dark-fragrance',
    'Everyone Like Dark Fragrance',
    'Limited',
    r.price_number,
    r.size,
    'Black Plum, Dark Rum, Allspice, Cadaverine, Rose, Hay Absolute, Beeswax, Incense, Suede, Wool, Oakmoss, Birch Tar, Labdanum, Ebony Wood, Agarwood, Sandalwood, Civet, Skatole',
    '["Black Plum", "Dark Rum", "Allspice", "Cadaverine"]'::jsonb,
    '["Rose", "Hay Absolute", "Beeswax", "Incense", "Suede", "Wool"]'::jsonb,
    '["Oakmoss", "Birch Tar", "Labdanum", "Ebony Wood", "Agarwood", "Sandalwood", "Civet", "Skatole"]'::jsonb,
    'Black Plum, Dark Rum, Allspice, Cadaverine, Rose, Hay Absolute, Beeswax, Incense, Suede, Wool, Oakmoss, Birch Tar, Labdanum, Ebony Wood, Agarwood, Sandalwood, Civet, Skatole',
    '["Black Plum", "Dark Rum", "Allspice", "Cadaverine"]'::jsonb,
    '["Rose", "Hay Absolute", "Beeswax", "Incense", "Suede", "Wool"]'::jsonb,
    '["Oakmoss", "Birch Tar", "Labdanum", "Ebony Wood", "Agarwood", "Sandalwood", "Civet", "Skatole"]'::jsonb,
    $id$Semua orang bilang suka parfum yang gelap.

Biasanya maksudnya plum gelap, rum gelap, kayu gelap. Gelap yang masih nyaman.

Aku pengin tahu rasanya kalau terus jalan melewati itu.

Jadi ada cadaverine di pembukaan, lalu civet dan skatole di akhir. Mawar, jerami, dan beeswax duduk di tengah supaya tetap hangat, suede dan wol memberinya sesuatu untuk digenggam, lalu oakmoss, birch tar, dan gaharu menjaga semuanya tetap rendah.$id$,
    $en$Everyone says they like dark fragrance.

Most of the time that means dark plum, dark rum, dark wood. Dark that is still comfortable.

I wanted to know what it is like when it keeps going past that.

So there is cadaverine in the opening, and civet and skatole at the end. Rose, hay and beeswax sit in the middle to keep it warm, suede and wool give it something to hold, and oakmoss, birch tar and agarwood keep the whole thing low.$en$,
    coalesce(r.concentration, 'Eau de Parfum'),
    0,
    -- Same sizes and rupiah prices as La rose, every stock 0.
    coalesce(
        (select jsonb_agg(v || jsonb_build_object('stock', 0) order by ord)
           from jsonb_array_elements(coalesce(r.variants, '[]'::jsonb)) with ordinality as e(v, ord)),
        '[]'::jsonb
    ),
    '[]'::jsonb,
    'custom',
    false,
    true,
    false,
    70,
    'https://www.solivagantscent.com/brand/covers/everyone-like-dark-fragrance.jpg',
    '["https://www.solivagantscent.com/brand/covers/everyone-like-dark-fragrance.jpg"]'::jsonb
from public.storefront_products r
where r.slug = 'la-rose'
on conflict (slug) do nothing;

-- Member / luar negeri: the same rows La rose has, per size.
insert into public.storefront_product_prices (product_id, variant_id, tier, price_number)
select e.id, pp.variant_id, pp.tier, pp.price_number
  from public.storefront_product_prices pp
  join public.storefront_products r on r.id = pp.product_id and r.slug = 'la-rose'
  join public.storefront_products e on e.slug = 'everyone-like-dark-fragrance'
on conflict (product_id, variant_id, tier) do nothing;

-- 2) Patchouli so sexy -------------------------------------------------------------------------------------
update public.storefront_products
   set notes = 'Fragrance Notes: Bergamot FCF Italia, Nilam Jawa, Nilam Aceh, Coklat Putih, Amber, Balsamic, Vanilla',
       top_notes = '["Bergamot FCF Italia", "Nilam Jawa", "Nilam Aceh", "Coklat Putih"]'::jsonb,
       heart_notes = '["Amber", "Balsamic"]'::jsonb,
       base_notes = '["Vanilla", "Nilam"]'::jsonb,
       notes_en = 'Fragrance Notes: Italian Bergamot FCF, Java Patchouli, Aceh Patchouli, White Chocolate, Amber, Balsamic, Vanilla',
       top_notes_en = '["Italian Bergamot FCF", "Java Patchouli", "Aceh Patchouli", "White Chocolate"]'::jsonb,
       heart_notes_en = '["Amber", "Balsamic"]'::jsonb,
       base_notes_en = '["Vanilla", "Patchouli"]'::jsonb,
       description = replace(description, 'Dibuka nilam Jawa yang pekat', 'Dibuka nilam Jawa dan nilam Aceh yang pekat'),
       description_en = replace(description_en, 'It opens with dense Javanese patchouli', 'It opens with dense Javanese and Acehnese patchouli'),
       updated_at = now()
 where slug = 'patchouli-so-sexy';

-- 3) Animal Farm -------------------------------------------------------------------------------------------
update public.storefront_products
   set notes = 'Green, Leather Accord, Musk Accord, Hay Absolute, Beeswax Absolute, Animalic Accord, Earthy Accord, Skatole',
       top_notes = '["Green"]'::jsonb,
       heart_notes = '["Leather Accord", "Musk Accord", "Hay Absolute", "Beeswax Absolute"]'::jsonb,
       base_notes = '["Animalic Accord", "Earthy Accord", "Skatole"]'::jsonb,
       notes_en = 'Green, Leather Accord, Musk Accord, Hay Absolute, Beeswax Absolute, Animalic Accord, Earthy Accord, Skatole',
       top_notes_en = '["Green"]'::jsonb,
       heart_notes_en = '["Leather Accord", "Musk Accord", "Hay Absolute", "Beeswax Absolute"]'::jsonb,
       base_notes_en = '["Animalic Accord", "Earthy Accord", "Skatole"]'::jsonb,
       updated_at = now()
 where slug = 'animal-farm';

commit;

-- CEK
--   select slug, name, category, price_number, stock, variants, limited from public.storefront_products
--    where slug in ('everyone-like-dark-fragrance', 'la-rose');                 -> harga sama, stok ELDF 0
--   select p.slug, pp.variant_id, pp.tier, pp.price_number from public.storefront_product_prices pp
--     join public.storefront_products p on p.id = pp.product_id
--    where p.slug in ('everyone-like-dark-fragrance', 'la-rose') order by pp.tier, p.slug;
--   select slug, top_notes, heart_notes, base_notes from public.storefront_products
--    where slug in ('patchouli-so-sexy', 'animal-farm');
--
-- BATAL ELDF:  delete from public.storefront_products where slug = 'everyone-like-dark-fragrance';
--              (harga ikut terhapus)
-- BATAL notes (isi lama, 22 Des 2026):
--   update public.storefront_products set
--     notes = 'Fragrance Notes: Nilam, Coklat Putih, Amber, Balsamic, Vanilla',
--     top_notes = '["Nilam", "Coklat Putih"]', base_notes = '["Vanilla", "Nilam"]',
--     notes_en = 'Fragrance Notes: Patchouli, White Chocolate, Amber, Balsamic, Vanilla',
--     top_notes_en = '["Patchouli", "White Chocolate"]', base_notes_en = '["Vanilla", "Patchouli"]',
--     description = replace(description, 'Dibuka nilam Jawa dan nilam Aceh yang pekat', 'Dibuka nilam Jawa yang pekat'),
--     description_en = replace(description_en, 'It opens with dense Javanese and Acehnese patchouli', 'It opens with dense Javanese patchouli')
--   where slug = 'patchouli-so-sexy';
--   update public.storefront_products set
--     notes = 'Green, Leather Accord, Musk Accord, Animalic Accord, Earthy Accord',
--     notes_en = 'Green, Leather Accord, Musk Accord, Animalic Accord, Earthy Accord',
--     heart_notes = '["Leather Accord", "Musk Accord"]', base_notes = '["Animalic Accord", "Earthy Accord"]',
--     heart_notes_en = '["Leather Accord", "Musk Accord"]', base_notes_en = '["Animalic Accord", "Earthy Accord"]'
--   where slug = 'animal-farm';
