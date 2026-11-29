-- Harga luar negeri +US$5 dan ongkir yang kami tanggung lebih besar (Dekito, 30 Nov 2026 — "Pilihan B":
-- "80 jadi 85, 95 jadi 100 dan lain-lain ... terus kita kasih potongan ongkirnya lebih besar"; ia setuju 95 → 99
-- supaya tetap di bawah seratus).
-- Jalankan SEKALI di Supabase SQL editor. Aman kalau tidak sengaja dijalankan dua kali: kenaikan harga hanya
-- terjadi pada jalan PERTAMA (dicatat di storefront_manual_runs), jadi tidak akan naik dua kali.
--
-- 1) HARGA LUAR NEGERI (botol saja; discovery set dan vial TIDAK diubah):
--      US$80  → US$85        US$140 → US$145
--      US$95  → US$99        US$160 → US$165 (Maskumambang)
--                            US$185 → US$190 (Ambar Segara)
--    Disimpan sebagai dolar × 16.500 (kurs harga toko), sehingga situs menampilkan persis angka itu.
--    Harga rupiah dan harga member TIDAK disentuh.
--
-- 2) ONGKIR DHL YANG DITANGGUNG SOLIVAGANT (bisa diubah lagi kapan saja di Studio → Ekspor):
--      1 botol   : US$30 → US$45
--      2+ botol  : US$50 → US$65
--
-- Hasil untuk pembeli (botol US$85): 1 botol ke Singapura US$105 (tadinya US$115), ke AS US$135 (tadinya
-- US$145); 2 botol ke Singapura US$170 dengan ONGKIR GRATIS (tadinya US$175).

begin;

create table if not exists public.storefront_manual_runs (
    key text primary key,
    ran_at timestamptz not null default timezone('utc', now())
);
alter table public.storefront_manual_runs enable row level security;
revoke all on public.storefront_manual_runs from anon, authenticated;

with first_run as (
    insert into public.storefront_manual_runs (key)
    values ('20261130_abroad_prices_plus5')
    on conflict (key) do nothing
    returning key
),
shown as (
    -- The dollar figure the shop shows today for each export row: an exact number of dollars as it is,
    -- anything else rounded up to the next US$5 (utils/usdPrice.js).
    select pp.id,
           case when pp.price_number % 16500 = 0 then pp.price_number / 16500
                else ceil(pp.price_number / 16500.0 / 5) * 5
           end as usd
      from public.storefront_product_prices pp
      join public.storefront_products p on p.id = pp.product_id
     where pp.tier = 'overseas'
       and lower(btrim(coalesce(p.category, ''))) not in ('discovery set', 'vial')
)
update public.storefront_product_prices pp
   set price_number = (case when s.usd = 95 then 99 else s.usd + 5 end) * 16500,
       updated_at = now()
  from shown s, first_run
 where pp.id = s.id;

update public.storefront_export_shipping_settings
   set support_single_usd = 45,
       support_multiple_usd = 65,
       updated_at = now()
 where id = 'default';

commit;

-- CEK — harga luar negeri sekarang (kolom usd harus 85 / 99 / 145 / 165 / 190; set tetap 35 / 45 / 115):
--   select p.name, pp.variant_id, pp.price_number, pp.price_number / 16500 as usd
--     from public.storefront_product_prices pp join public.storefront_products p on p.id = pp.product_id
--    where pp.tier = 'overseas' order by pp.price_number, p.name;
--   select support_single_usd, support_multiple_usd from public.storefront_export_shipping_settings;  -> 45, 65
--
-- BATAL (kembali ke harga dan tanggungan lama):
--   update public.storefront_product_prices pp
--      set price_number = case pp.price_number
--            when 1402500 then 1320000 when 1633500 then 1510000 when 2392500 then 2280000
--            when 2722500 then 2630000 when 3135000 then 3052500 else pp.price_number end
--     from public.storefront_products p
--    where p.id = pp.product_id and pp.tier = 'overseas'
--      and lower(btrim(coalesce(p.category, ''))) not in ('discovery set', 'vial');
--   delete from public.storefront_manual_runs where key = '20261130_abroad_prices_plus5';
--   update public.storefront_export_shipping_settings set support_single_usd = 30, support_multiple_usd = 50 where id = 'default';
