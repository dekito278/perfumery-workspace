# supabase/manual

SQL that must never be applied by a migration run, only by hand and on purpose — since 24 Dec 2026 run with
`supabase/run-sql.sh <file>` (see CLAUDE.md).

| file | what it does | when to run |
| --- | --- | --- |
| `20261007093000_fragrance_notes_accord_labels.rollback.sql` | restores ALL product text to its 2026-10-07 values | to undo everything, including Deer Musk Accord and the four rewritten descriptions |
| `20261007140000_oud_is_an_accord.rollback.sql` | puts back "Oud Malinau" and "Oud" | to undo only the oud |
| `20261007150000_sandalwood_is_an_accord.rollback.sql` | puts back "Sandalwood Kupang" and "Sandalwood" | to undo only the sandalwood |
| `20261007160000_prose_matches_the_notes.rollback.sql` | puts back the three descriptions, "oud Malinau" included | to undo only the prose |
| `20261007170000_notes_without_the_label.rollback.sql` | puts the "Fragrance Notes:" heading back into the field | to undo only the label removal |
| `20261016090000_who_can_write_check.sql` | **hanya membaca**: tiga SELECT yang menjawab siapa boleh MENULIS ke setiap tabel, tabel mana yang RLS-nya mati, dan daftar lengkapnya | kapan saja, dan setelah setiap perubahan kebijakan — ini satu-satunya pertanyaan yang tidak bisa dijawab dari luar database |
| `20261018090000_ifra_zero_means_not_recorded.sql` | turns the 76 `ifra_limit_percent = 0` profiles into NULL, which is what they mean — 94 others already hold NULL | once, by hand; re-running matches nothing |
| `20261018090100_pyramid_placement_56_used_materials.sql` | BLOCK 1 fills `pyramid_placement` for the 29 formula-used materials that have a reference profile behind the suggestion (measured 78% accurate, so ~6 will be wrong); BLOCK 2 lists the 27 with no evidence as comments for Dekito to place himself | block 1 whenever you want; block 2 is a worksheet, not a script |
| `20261009090100_launch_years_to_fill.sql` | superseded by 20261011080000 | **never** — kept for history |
| `20261009120000_journal_title_spelling.sql` | "Vorhees" → "Voorhees" in the one journal article | once |
| `20261011080000_launch_years_are_per_perfume.sql` | launch years per perfume, left empty until Dekito states them | once |
| `20261116090000_jason_voorhees_typos.sql` | two typos in the journal article "Kisah Jason Voorhees" | once |
| `20261115090000_three_new_variants.sql` | adds Samhain, Bloody Luwak, Ambar Segara (prices, name-card covers) | once — **run** (rows live) |
| `20261115100000_names_and_vanille_slug.sql` | product names in Dekito's spelling; J'adore la Vanille's own slug | once — **run** (slug live) |
| `20261115110000_batch_and_process_photos.sql` | batch label/size and process photos columns; recreates the public view | once — **run** (columns live) |
| `20261118120000_discovery_sets.sql` | the five discovery sets | once — **run** |
| `20261119090000_discovery_sets_live.sql` | discovery sets: overseas prices, shown in the shop | once — **run** |
| `20261119100000_discovery_sets_english.sql` | discovery sets: English descriptions | once — **run** |
| `20261120090000_buyer_reviews.sql` | verified buyer reviews: table, public view, stats, RPCs | once — **run** |
| `20261126090000_bottle_photos.sql` | 11 perfumes' main image from `/brand/products/` | after the photos deploy — **run** |
| `20261126120000_claim_past_orders.sql` | old buyers link a past order (order number + WhatsApp number) | after buyer_reviews — **run** |
| `20261126150000_animal_farm_bottle_photo.sql` | Animal Farm's main image from `/brand/products/` | after the photo deploys — **run** |
| `20261129090000_chypre_oud_product.sql` | adds Chypre Oud, priced as Aquilaria tuberosa | once — **run** |
| `20261130090000_abroad_prices_and_shipping_support.sql` | export prices +US$5 (85/99/145/165/190); DHL support 45/65 (support later replaced by the flat rule) | once (price step runs once only) — **run** |
| `20261210090000_flat_abroad_shipping.sql` | flat abroad shipping: US$65 an order, free from US$500 | once — **run** (columns live) |
| `20261210120000_chypre_oud_description.sql` | Chypre Oud description (ID + EN) | once — **run** |
| `20261211090000_bespoke_standard_size.sql` | bespoke 30 ml: "Ukuran standar." | once — **run** |
| `20261222090000_eldf_and_formula_updates.sql` | adds Everyone Like Dark Fragrance (priced as La rose); Patchouli so sexy and Animal Farm notes | after the ELDF cover deploys (#731) — **run** 24 Dec 2026 (by Claude, `supabase/run-sql.sh`) |
| `20261222100000_jason_voorhees_notes_and_copy.sql` | Jason Voorhees: 13 notes from Parfumo + new description | once — **run** 25 Dec 2026 (by Claude; Dekito: "jason note baru") |
| `20261224090000_bloody_luwak_notes_and_story.sql` | Bloody Luwak: five notes and the story from its Gallery by Flo page (ID translation) | once — **run** 24 Dec 2026 (by Claude) |
| `20261225090000_ambar_segara_profile.sql` | Ambar Segara: notes, when to wear, story (EN by Dekito, ID translated) | once — **run** 25 Dec 2026 (by Claude) |
| `20261225100000_product_doc_edits.sql` | category, year, intensity, concentration and when to wear, from Dekito's product doc | once — **run** 25 Dec 2026 (by Claude) |
| `20261225110000_ambar_segara_samhain_bottle_photos.sql` | Ambar Segara (4) and Samhain (2): bottle photos replace the name cards | once — **run** 25 Dec 2026 (by Claude) |
| `20261225120000_ambar_sagara_name.sql` | Ambar Segara becomes Ambar Sagara, as on the bottle (name and story; slug unchanged) | once — **run** 25 Dec 2026 (by Claude) |
| `20261225130000_samhain_notes_and_story.sql` | Samhain: notes from his formula, and a story of people circling a fire in a field, as he asked | once — **run** 25 Dec 2026 (by Claude) |
| `20261225140000_wongka_notes_samhain_wear.sql` | Wongka!: full notes from its Studio formula; Samhain: when to wear | once — **run** 25 Dec 2026 (by Claude) |
| `20261225150000_seven_perfumes_full_notes.sql` | Full Fragrantica-style notes for J'adore la Vetiver, La tulipe, J'adore la Vanille, Ayang-ayang, Vanille Planifolia, .Wayback and Wongka! | once — **run** 25 Dec 2026 (by Claude) |
| `20261225160000_la_rose_notes_and_story.sql` | La rose: Javanese rose and honey notes, and a new first paragraph from his words | once — **run** 25 Dec 2026 (by Claude) |
| `20261225170000_l_iris_notes_and_story.sql` | L'iris: 17 notes around iris pallida and white suede, and a longer story | once — **run** 25 Dec 2026 (by Claude) |
| `20261225180000_lintang_asmoro_notes_and_story.sql` | Lintang Asmoro: 13 notes (jasmine, kantil, clean laundry), and two new closing paragraphs | once — **run** 25 Dec 2026 (by Claude) |
| `20261225190000_sudra_notes_story_wear.sql` | Sudra: 14 notes, a story set in a rice field at dawn, worn morning and late afternoon | once — **run** 25 Dec 2026 (by Claude) |
| `20261225200000_hug_luwak_jata_notes_and_story.sql` | HUG N°1, Bloody Luwak and Jata Bhumi (new formula): full notes and updated stories; Bloody Luwak: when to wear | once — **run** 25 Dec 2026 (by Claude) |
| `20261225210000_pantura_notes_second_version.sql` | Pantura: full notes from the second version, and one line saying the first version is at Gallery by Flo | once — **run** 25 Dec 2026 (by Claude) |
| `20261225220000_four_perfumes_notes_and_story.sql` | Maskumambang, Aquilaria tuberosa, Animal Farm and Patchouli so sexy: full notes and updated stories | once — **run** 25 Dec 2026 (by Claude) |
| `20261226090000_contact_email.sql` | The shop's email on the Help, Terms and Privacy pages | once — **run** 26 Dec 2026 (by Claude) |
| `20261226100000_ayang_ayang_new_look_bottle_photos.sql` | Ayang-ayang: three photos of the new-look bottle replace the old ones | after the photos deploy — **run** 26 Dec 2026 (by Claude) |
| `20270102090000_abroad_free_shipping_off.sql` | Abroad shipping: free shipping off (threshold 0; was US$500), shipping is per region now | once — **run** 2 Jan 2027 (by Claude; Dekito: "Hapus gratis ongkir") |

Everything that is safe to apply unconditionally lives in `supabase/migrations/` instead.
