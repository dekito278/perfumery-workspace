-- Isian Dekito di dokumen "Profil parfum SOLIVAGANT (isi sekali)", 25 Des 2026: kategori, tahun rilis, intensitas,
-- konsentrasi, dan kapan dipakai. Harga, stok, tanda LIMITED, notes, dan cerita tidak disentuh.
-- "High" / "high intense" disimpan sebagai "Strong", nama tingkat yang dipakai situs dan Studio.
-- Kapan dipakai untuk ELDF diserahkan ke Claude ("terserah kamu"). Aman dijalankan dua kali.

begin;

update public.storefront_products p
   set category = coalesce(v.category, p.category),
       launch_year = coalesce(v.launch_year, p.launch_year),
       intensity = coalesce(v.intensity, p.intensity),
       concentration = coalesce(v.concentration, p.concentration),
       wear = coalesce(v.wear, p.wear),
       updated_at = now()
  from (values
    ('aquilaria-tuberosa',           'Woody Floral', null::smallint, null,     null,                null::jsonb),
    ('j-adore-la-vetiver',           'Woody',        null,           null,     null,                null),
    ('jata-bhumi',                   'Marine',       null,           null,     null,                null),
    ('lintang-asmoro',               'Musk',         null,           null,     null,                null),
    ('sudra',                        'Woody Green',  null,           null,     null,                null),
    ('maskumambang',                 null,           null,           null,     'Extrait de Parfum', null),
    ('bloody-luwak',                 null,           2024,           null,     null,                '{"times": [], "weather": [], "occasions": ["santai"]}'),
    ('everyone-like-dark-fragrance', 'Dark Woody',   2026,           'Strong', 'Extrait de Parfum', '{"times": ["malam"], "weather": ["sejuk", "hujan"], "occasions": ["santai", "malam"]}'),
    ('samhain',                      null,           2026,           'Strong', 'Extrait de Parfum', null)
  ) as v(slug, category, launch_year, intensity, concentration, wear)
 where p.slug = v.slug;

-- Samhain belum punya notes; kolomnya (tidak boleh kosong) berisi nama konsentrasinya, jadi ikut diganti.
update public.storefront_products set notes = 'Extrait de Parfum' where slug = 'samhain' and notes = 'Eau de Parfum';

commit;

-- BATAL (isi lama):
--   category: aquilaria-tuberosa Floral; j-adore-la-vetiver, jata-bhumi, lintang-asmoro, everyone-like-dark-fragrance Limited; sudra Woody
--   concentration: maskumambang, everyone-like-dark-fragrance, samhain 'Eau de Parfum'
--   launch_year: bloody-luwak, everyone-like-dark-fragrance, samhain null
--   intensity: everyone-like-dark-fragrance null; samhain 'Medium'
--   wear: bloody-luwak {"times": [], "weather": [], "occasions": []}; everyone-like-dark-fragrance, samhain {}
--   notes: samhain 'Eau de Parfum'
