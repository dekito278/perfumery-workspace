-- Ambar Segara -> Ambar Sagara, sama dengan tulisan di botolnya (Dekito, 25 Des 2026). Nama dan ceritanya saja;
-- slug (alamat halaman), harga, stok, dan pesanan lama tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set name = 'Ambar Sagara',
       description = replace(description, 'Ambar Segara', 'Ambar Sagara'),
       description_en = replace(description_en, 'Ambar Segara', 'Ambar Sagara'),
       updated_at = now()
 where slug = 'ambar-segara';

commit;

-- BATAL: jalankan lagi dengan 'Ambar Sagara' dan 'Ambar Segara' ditukar.
