-- Bespoke 30 ml: "Ukuran default bespoke." -> "Ukuran standar." (Dekito, 11 Des 2026: "boleh").
-- Jalankan SEKALI di Supabase SQL editor. Aman dijalankan dua kali.
-- Hanya mengganti kalau teksnya masih yang lama, jadi tidak menimpa apa pun yang sudah diketik di Studio.

update public.storefront_bespoke_options
   set description = 'Ukuran standar.',
       description_en = case when description_en = 'The standard bespoke size.' then 'The standard size.' else description_en end,
       updated_at = now()
 where id = '30-ml'
   and description = 'Ukuran default bespoke.';

-- Cek: harus satu baris, "Ukuran standar." / "The standard size."
select id, description, description_en from public.storefront_bespoke_options where id = '30-ml';
