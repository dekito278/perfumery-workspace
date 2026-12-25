-- Sudra: notes, cerita, dan waktu pakai. Allspice, cengkeh, kapulaga hijau, dan gambaran sawah pagi dari Dekito; sisanya
-- dari notes lama dan halaman Fragrantica parfum sejenis, disetujui 25 Des 2026 ("Gas, waktunya ganti pagi dan sore").
-- Harga, stok, dan foto tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Green Cardamom, Allspice, Cloves, Rice Leaf, Morning Dew, Rice, Green Grass, Hay, Wet Earth, Cedar, Amberwood, Vetiver, Guaiac Wood, Musk',
       notes_en = 'Green Cardamom, Allspice, Cloves, Rice Leaf, Morning Dew, Rice, Green Grass, Hay, Wet Earth, Cedar, Amberwood, Vetiver, Guaiac Wood, Musk',
       top_notes = '["Green Cardamom", "Allspice", "Cloves", "Rice Leaf", "Morning Dew"]'::jsonb,
       heart_notes = '["Rice", "Green Grass", "Hay", "Wet Earth"]'::jsonb,
       base_notes = '["Cedar", "Amberwood", "Vetiver", "Guaiac Wood", "Musk"]'::jsonb,
       top_notes_en = '["Green Cardamom", "Allspice", "Cloves", "Rice Leaf", "Morning Dew"]'::jsonb,
       heart_notes_en = '["Rice", "Green Grass", "Hay", "Wet Earth"]'::jsonb,
       base_notes_en = '["Cedar", "Amberwood", "Vetiver", "Guaiac Wood", "Musk"]'::jsonb,
       description = $id$Sudra adalah penghormatan untuk tangan-tangan yang jarang disorot, untuk mereka yang hidupnya berdenyut dari tanah, keringat, dan waktu.

Bayangkan sawah pagi-pagi sekali. Embunnya belum kering, tanahnya masih basah, dan ada orang yang sudah mendorong gerobak penuh padi.

Kapulaga hijau, allspice, dan cengkeh datang duluan, seperti udara dingin yang pelan-pelan jadi hangat. Lalu padi, rumput basah, dan jerami.

Yang tinggal cuma kayu yang hangat dan tidak minta diperhatikan.

Sudra bukan tentang kemewahan, tapi tentang keberlangsungan, tentang kerja yang sunyi.$id$,
       description_en = $en$Sudra is a tribute to the hands nobody photographs, to people whose lives run on soil, sweat, and time.

Picture a rice field very early in the morning. The dew has not dried, the soil is still wet, and someone is already pushing a cart full of rice.

Green cardamom, allspice and clove come first, like cold air slowly turning warm. Then rice, wet grass and hay.

All that stays is a warm wood that asks for no attention.

Sudra is not about luxury. It is about continuing, about quiet work.$en$,
       wear = '{"times": ["pagi", "sore"], "weather": ["sejuk"], "occasions": ["santai"]}'::jsonb,
       updated_at = now()
 where slug = 'sudra';

commit;

-- BATAL (isi lama): {"notes": "Spice, Green, Rice Note, Cedarwood, Amberwood F", "top_notes": ["Spice", "Green"], "heart_notes": ["Rice Note", "Cedarwood"], "base_notes": ["Amberwood F"], "notes_en": "Spice, Green, Rice Note, Cedarwood, Amberwood F", "top_notes_en": ["Spice", "Green"], "heart_notes_en": ["Rice Note", "Cedarwood"], "base_notes_en": ["Amberwood F"], "description": "Sudra adalah penghormatan untuk tangan-tangan yang jarang disorot, untuk mereka yang hidupnya berdenyut dari tanah, keringat, dan waktu.\n\nTerinspirasi dari kehidupan petani dan kaum buruh, Sudra bukan tentang kemewahan, tapi tentang keberlangsungan, tentang kerja yang sunyi, tentang aroma yang lahir dari realita.\n\nRempah yang kering, hijau yang masih basah, beras, lalu kayu yang hangat dan tidak minta diperhatikan.", "description_en": "Sudra is a tribute to the hands nobody photographs, to people whose lives run on soil, sweat, and time.\n\nInspired by the lives of farmers and labourers, Sudra is not about luxury. It is about continuing, about quiet work, about a scent that comes out of the real.\n\nDry spice, green that is still wet, rice, then a warm wood that asks for no attention.", "wear": {"times": ["sore", "malam"], "weather": ["sejuk"], "occasions": ["santai"]}}
