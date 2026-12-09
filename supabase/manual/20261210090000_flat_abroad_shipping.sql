-- Ongkir luar negeri FLAT (Dekito, 10 Des 2026: "ikut saran homhaute aja").
--
-- Satu ongkir per order ke semua negara, berapa pun botolnya: US$65. Gratis kalau total parfum mencapai
-- US$500. Menggantikan aturan lama "tarif DHL dikurangi yang ditanggung SOLIVAGANT" (US$45 / US$65).
--
-- Toko SUDAH memakai US$65 / US$500 tanpa SQL ini (angka bawaan di kode). SQL ini hanya menambah dua
-- kolom supaya angkanya bisa diubah dari Studio → Ekspor → Kebijakan ongkir ekspor. Kolom lama
-- support_single_usd / support_multiple_usd dibiarkan (tidak dibaca lagi), supaya bisa kembali.
--
-- Jalankan di Supabase → SQL Editor.

alter table public.storefront_export_shipping_settings
    add column if not exists flat_usd integer not null default 65 check (flat_usd >= 0),
    add column if not exists free_from_usd integer not null default 500 check (free_from_usd >= 0);

update public.storefront_export_shipping_settings
   set flat_usd = 65,
       free_from_usd = 500,
       updated_at = now()
 where id = 'default';

-- Cek: satu baris, 65 dan 500.
select flat_usd, free_from_usd, cost_rate_idr, max_quoted_bottles
  from public.storefront_export_shipping_settings where id = 'default';

-- BATAL (kembali ke aturan lama butuh kode lama juga; kolomnya boleh dibuang):
--   alter table public.storefront_export_shipping_settings drop column if exists flat_usd, drop column if exists free_from_usd;
