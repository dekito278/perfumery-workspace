-- Samhain: notes dan cerita (Dekito, 25 Des 2026: "cerita yg pertama ok, notenya yg skrg").
-- Notes diturunkan dari formula yang ia kirim; ceritanya ditulis Claude: pembuka dari versi yang ia pilih,
-- lalu orang melingkar di lapangan seperti ritual, sesuai permintaannya. Inggrisnya terjemahan.
-- Harga, stok, dan foto tidak disentuh. Aman dijalankan dua kali.

begin;

update public.storefront_products
   set notes = 'Green Apple, Rum, Pumpkin, Maple Syrup, Roasted Nuts, Cocoa, Burnt Sugar, Black Vanilla, Cedarwood, Amberwood',
       top_notes = '["Green Apple", "Rum"]'::jsonb,
       heart_notes = '["Pumpkin", "Maple Syrup", "Roasted Nuts", "Cocoa"]'::jsonb,
       base_notes = '["Burnt Sugar", "Black Vanilla", "Cedarwood", "Amberwood"]'::jsonb,
       notes_en = 'Green Apple, Rum, Pumpkin, Maple Syrup, Roasted Nuts, Cocoa, Burnt Sugar, Black Vanilla, Cedarwood, Amberwood',
       top_notes_en = '["Green Apple", "Rum"]'::jsonb,
       heart_notes_en = '["Pumpkin", "Maple Syrup", "Roasted Nuts", "Cocoa"]'::jsonb,
       base_notes_en = '["Burnt Sugar", "Black Vanilla", "Cedarwood", "Amberwood"]'::jsonb,
       description = $id$Satu malam dalam setahun, kata orang dulu, pintu antara yang hidup dan yang mati tidak tertutup rapat.

Malam itu orang berkumpul di lapangan. Mereka berdiri melingkar, api di tengah, tidak ada yang bicara.

Di dalam lingkaran ada makanan untuk yang datang. Apel yang terlalu matang, rum yang tumpah, labu yang masih hangat. Manis, sampai kamu hitung lagi orangnya dan jumlahnya lebih satu.

Lalu gulanya gosong, apinya mengecil, dan yang tersisa cuma vanila hitam dan kayu peti.

Kalau ada yang menggandeng tanganmu, jangan menoleh dulu.$id$,
       description_en = $en$One night a year, people used to say, the door between the living and the dead does not quite close.

That night they gathered in a field. They stood in a circle, a fire in the middle, and nobody spoke.

Inside the circle was food for whatever came. Apples left too long, spilled rum, pumpkin still warm. Sweet, until you count the people again and there is one too many.

Then the sugar burns, the fire sinks, and all that is left is black vanilla and coffin wood.

If someone takes your hand, do not look just yet.$en$,
       updated_at = now()
 where slug = 'samhain';

commit;

-- BATAL (isi lama): notes 'Extrait de Parfum', notes_en null, semua daftar notes '[]', description dan description_en null.
