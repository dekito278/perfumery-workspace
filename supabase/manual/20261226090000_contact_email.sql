-- Email toko (Dekito, 26 Des 2026): muncul di halaman Bantuan, Syarat & Ketentuan, dan Kebijakan Privasi, kedua toko.
-- Bisa diganti kapan saja di Studio -> Fakta toko. Aman dijalankan dua kali.

begin;

update public.storefront_site_settings
   set facts = coalesce(facts, '{}'::jsonb) || '{"contactEmail": "dekito@solivagantscent.com"}'::jsonb,
       updated_at = now()
 where id = 'default';

commit;

-- BATAL: update public.storefront_site_settings set facts = facts - 'contactEmail' where id = 'default';
