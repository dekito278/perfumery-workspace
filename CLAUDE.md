# SOLIVAGANT — working memory for Claude

One-person artisan perfume shop by Dekito (Bogor), live at https://www.solivagantscent.com.
Owner talks Indonesian; reply to him in Indonesian, plain and short. Code, commits and PRs are in English.

## Shape of the app
- `apps/web`: React + Vite storefront AND the owner's "Studio" (behind a login). Supabase for data/auth,
  Vercel for hosting (`apps/web/vercel.json`). `apps/api`, `apps/pocketbase` are legacy.
- Two shops from one app: Indonesian at `/` (rupiah, domestic only: cart → checkout → payment page with
  bank transfer + proof upload or DOKU) and English at `/en` (buyers abroad, US$, DHL). Since 11 Dec 2026 the
  EN cart has TWO ways side by side: an address form → order number → `/en/pay/<token>` (Wise/Remitly/WU/wire
  + receipt upload, no PayPal) AND "Order on WhatsApp". The form alone (10–14 Nov) made buyers stop writing to
  Dekito, so the WhatsApp button must stay beside it (guard `abroadOrdersTwoWays`).
- All buyer text lives in `apps/web/src/i18n/messages.js` (`MESSAGES.id` / `MESSAGES.en`, keys paired).
  Studio text is mostly hardcoded Indonesian in JSX.
- Product content (names, notes, descriptions, prices, stock, articles) lives in Supabase and is Dekito's.

## How every change ships
1. Branch `claude/confident-lovelace-d2ojyu`, reset onto `origin/main` before new work.
2. `cd apps/web && node tools/selfcheck.mjs` (320+ guard chains; a failing guard usually encodes an earlier
   decision — read it before changing it), `npx eslint src api --quiet`, and the build:
   `VITE_SUPABASE_URL=https://example.supabase.co VITE_SUPABASE_ANON_KEY=dummy node tools/build.mjs`.
3. Verify in the running app (Playwright; Chromium is preinstalled). Never place an order, sign in, upload,
   or send WhatsApp; stub `**/api/shipping/**`.
4. Commit (trailers from the session), push, open a PR, wait for the Vercel status to be green, squash-merge
   (Dekito allows merging), then check production and report briefly in Indonesian.

## Standing rules from Dekito
- Never change prices (IDR or USD), perfume notes/accords, or the WhatsApp order-confirmation flow.
- Database changes (since 24 Dec 2026, Dekito: "kamu kerjakan semuanya sendiri" — he works from his phone): write the
  SQL in `supabase/manual/*.sql` as before, then RUN IT YOURSELF with `supabase/run-sql.sh <file>` (Supabase
  Management API; his access token is a network secret for api.supabase.com on the cloud environment
  "perfumery-workspace", never in a file or variable). Back up the touched rows with a SELECT first, read them
  back after, check the live page, and mark the file "run" in `supabase/manual/README.md`. Anything touching
  prices, stock, orders or payments: ask him before running. If the call answers 401, the token was revoked or
  replaced — ask him for a new one (Account → Access Tokens, `sbp_…`, not a project key).
- Never invent product content (descriptions, notes, photos).
- Voice: "kami"/"kamu", warm, plain, a little cheeky — taken from his own product copy. Use the name
  "Dekito" rarely (brand line only); he found it "terlalu caper". Perfume is "diracik", not "dirakit".
- Home headline is "Buat yang jalan sendiri." / "For those who wander alone." (what *solivagant* means).
  Under it, Dekito's own words, signed (11 Dec 2026): "…Saya meracik tiap botol dengan tangan, dalam small batch.
  Terima kasih telah mengikuti perjalanan saya. — Dekito" (the one place he signs). "Small batch", never "edisi kecil".
- Prive (`reserve`) is "heavy on natural", never "full/100% natural" (Dekito, 28 Dec 2026): mostly natural materials,
  rounded out by a few modern molecules. Say it plainly and confidently; never lead with "sintetis" or apologise for it.
  Every Prive product page shows one quiet line under the name (`pdp.priveNote`); not in each story, not louder.
- "kode pelanggan" is the one name for the old SOLI code (no longer handed out; member pricing = member
  code + Google sign-in). "Bespoke ritual" stays as the menu name.
- The visitor's COUNTRY picks the shop (18 Nov 2026, `apps/web/middleware.js` + `src/utils/shopByCountry.js`):
  abroad → `/en` (US$, no member, no rupiah anywhere), Indonesia → `/`. No ID/EN switch on the pages. Robots,
  order pages (payment, pay, track, invoices), Studio and login are never moved. Dekito previews the other
  shop with `?toko=en` / `?toko=id` (cookie, 30 days); `?toko=auto` turns it back on.
- Abroad pricing (Dekito, 30 Nov 2026, SQL `20261130090000_abroad_prices_and_shipping_support.sql`): bottles
  +US$5 (85 / 99 / 145 / 165 / 190; sets unchanged), stored as dollars × 16.500 — a whole-dollar amount shows
  as itself (`usdPriceFor`), anything else rounds up to US$5. Shipping abroad is PER REGION (Dekito, 2 Jan 2027,
  on DHL's 2027 sheet: "saya gak mau boncos"): the buyer pays the dearest DHL zone in their region for the parcel
  size (1–2 / 3–4 / 5–6 bottles), rounded up to US$5, derived from `data/exportRates.js` by `regionFeeUsd` — so
  shipping never costs the shop more than the buyer pays (guard `oneShippingPolicy`). Free shipping is OFF
  (threshold 0 in the database since 2 Jan 2027; still a setting in Studio → Ekspor). 10 Dec 2026 – 2 Jan 2027 it was a flat US$65, free from US$500.
  A box holds 2 bottles, so on an odd count the cart says "add one more bottle, shipping stays US$X" and the product
  page "two bottles fit one box" (Dekito, 2 Jan 2027; guard `abroadWorthIt`).
  US$0 shipping is a real figure and reads "Free". DHL's remote-area (ODA) fee is the shop's cost, never charged or mentioned to buyers (Dekito, 10 Dec 2026). The destination
  is pre-selected from the visitor's country (`solivagant_country` cookie set by `middleware.js`), and the
  product page says the delivered total under the price. Guard: `abroadLandedPrice`.
  The buyer's own money shows beside US$ (Dekito, 11 Dec 2026, `utils/localCurrency.js`, daily rate, rounded, "≈"):
  catalogue/product page lead with it ("≈ AED 365 · US$99"), cart and pay page lead with US$. A guide only — the
  charge stays US$. Guard: `localCurrency`.
- "Cara jadi member" opens WhatsApp ("saya mau jadi member"); Dekito replies with a code (Indonesian shop only).
- Free vial: one per bottle, at most 3 per order, each a different scent (18 Nov 2026); server enforces it.
  A vial the buyer leaves unpicked is picked at random and shown, changeable (Dekito, 30 Dec 2026).
- Discovery sets (category "Discovery Set", `src/utils/discoverySet.js`): Set I–III Rp199.000 / US$35, Set IV
  Rp269.000 / US$45, Set Lengkap Rp699.000 / US$115 (Dekito's numbers). Not a bottle → no free vial; no
  automatic member/export price. Abroad a set rides with a bottle (one set per bottle adds no DHL weight).
  English shop shows English set names from `SET_NAMES_EN` (he asked, 19 Nov 2026); perfume names never change.

- Buyer reviews (20 Nov 2026, `src/utils/reviews.js`, SQL `supabase/manual/20261120090000_buyer_reviews.sql`): only
  for perfumes in a SHIPPED order of the signed-in buyer (linked customer code, or `client_context.buyer_account`
  written by `api/orders/create.js` from the verified session); 1–5 stars, text optional (600); "Rina D." or
  "Pembeli terverifikasi"; every review waits until Dekito publishes it in Studio → Ulasan (he can reply, never
  edit); editable 30 days, an edit waits again. PDP shows them only when there are any; catalogue stars from 3
  reviews; `/reviews` page; EN shop shows them with "Reviews from buyers in Indonesia, in Indonesian." The old
  pasted quotes stay, headed "Dari chat pembeli". Studio order page has a separate "Minta ulasan" WhatsApp button.
  Old buyers link a past order on the account page (order number + WhatsApp number, SQL
  `20261126120000_claim_past_orders.sql`, 10 misses/hour lock) so it becomes reviewable.
- Designed perfume pages (26 Dec 2026, `src/scenes/`, guard `designedPages`): the opening above the ordinary product page.
  Maskumambang: one rendered journey the scroll plays (drop falls, the camera dives in, a jasmine bud opens with the scroll,
  smoke becomes cloth; he found live WebGL "patah-patah" and "basic"), from dark red to cream, no picture of
  an unborn child, no sung tembang. Its bottle joins the end once he sends photos. Words are cut from the product's own description (`sceneLines.js`); a description of
  another shape shows the ordinary page. Text needs strong contrast ("masih terlalu nyaru"). Music is Udan Mas, slow and
  clean, synthesised by us (`design/maskumambang/render/gending.py`), starts by itself where the browser allows it, else
  on the first tap; off stays off. Films: `design/maskumambang/README.md`.
  Ayang-ayang (26 Dec 2026, agreed): mint night → misted name → a white flower never reached → amber, petals to gold → cream
  and the new bottle cut from his photo; no person drawn; own synthesised piano tune. `design/ayang-ayang/README.md`.
  Lintang Asmoro (26 Dec 2026, he chose the concept): pale night, one star; white washing swinging; jasmine, muguet, kantil
  falling; late warm night, the star lands as a glint on the bottle. Journey pages share `scenes/journey/` (each perfume = a
  `scene.js` + its lines in `sceneLines.js` + frames/music in `public/brand/scenes/<slug>/`). `design/lintang-asmoro/README.md`.
  Sudra (26 Dec 2026, he chose the concept): rice field before sunrise, dew, a cart of rice on the dyke (nobody drawn), sun
  rises gold, cream. No bottle photo of Sudra exists yet; it joins the end once he sends one. `design/sudra/README.md`.
  Jata Bhumi (26 Dec 2026): from the bow of a boat at Nadran, offerings drifting off, a sun shower he asked for, the bottle.
  Pantura (26 Dec 2026): a jam on the hot north-coast road at midday, salted fish on racks, flowers on the verge, dusk,
  the bottle; music nods to roadside dangdut/tarling. Its last line is the note on the second blend (Gallery by Flo).
  Wongka! (26 Dec 2026): misty forest, three waterfalls that breathe, dripping leaves, drops rising like fireflies, cream;
  no bottle yet (no clean photo; it joins the end once he sends one). Music: kalimba-like, own synthesis.
  Chypre Oud (26 Dec 2026): moss forest after rain, late sun in shafts, wild roses wet with rain, moss close up on a trunk,
  a cool dark, cream; no bottle photo in /brand/products yet. Music: felt piano in D minor, in three, own synthesis.
  La rose (27 Dec 2026): a garden of Javanese roses in the morning, right in among the petals to the nectar, a bee settles,
  honey runs from the petals, the wet green stem, cream and the bottle (`la-rose/1-depan`). Music: harp and flute, own synthesis.
  Patchouli so sexy (27 Dec 2026): an old sea chart in the dark, a gold line Aceh → Java, a patchouli grows at each (Java's
  with lilac spikes), then white chocolate, amber, benzoin running, vanilla pods, cream and the bottle. Paragraph 2 (Chanel)
  never shows on the page. Music: slow swung ballad in D minor (e-piano, bass, brushes, clarinet), own synthesis.
  J'adore la Vetiver (27 Dec 2026): tall vetiver clumps in the sun, a lime at the foot of one, down into the soil, roots like
  golden threads, crumbs falling, amber light from below → cream; no bottle yet (only a label card; it joins once he sends a
  photo). Music: kacapi-suling-like, salendro-ish scale, own synthesis.
  J'adore la Vanille (27 Dec 2026): a dark closed wooden room, one benzoin ember in a brass censer, smoke curling round an old
  black glistening vanilla pod, a thin light through a crack, the smoke thicker and warmer → cream and the bottle (`1-depan`).
  Music: slow waltz in C minor (cellos, felt piano, ember crackle), own synthesis.
  Vanille Planifolia (27 Dec 2026): a vanilla flower on its vine, the pod grows and blackens, drops into a glass of whisky,
  seeds and bubbles swirl, the whisky turns creamy → cream and the bottle (`1-depan`). Music: F major, nylon guitar, vibraphone.
  Ambar Sagara (27 Dec 2026, Prive): from the glittering sea surface down into deepening blue with a lump of ambergris while days
  and seasons pass above, it settles and glows gold on the sand, saffron threads → cream and the bottle (`1-depan`). Music: harp, choir.
  Aquilaria tuberosa (27 Dec 2026): night, a tuberose spike under the moon, down to an agarwood trunk veined with black resin,
  smoke rising to wrap the glowing flowers → cream and the bottle (`1-depan`). Music: plucked lute, Hijaz-like mode, drone.
  La tulipe (27 Dec 2026): a cold silent morning, one pale tulip alone, lily-of-the-valley and dew below, the camera circling
  slowly → cream; no bottle yet (label card only; it joins once he sends a photo). Music: sparse celesta and high strings.
  L'iris (27 Dec 2026): a pale iris in cold light, down to its rhizome and a rack of rhizomes drying, a powder box with the lid
  lifted and powder rising, small violets, warm white suede → cream and the bottle (`1-depan`). Music: reed, plucked strings.
  Animal Farm (27 Dec 2026): a misty farmyard morning low over mud and wet grass, fence, hay, pens, hens and a cow's passing
  shadow, feathers in the air, warm light on an old saddle → cream and the bottle (`1-depan`). Music: porch groove, harmonica-like reed.
  Jason Voorhees (27 Dec 2026): dusk on a misty pine lake, an old jetty, night falls, thin smoke, dark red dripping from a rusted
  chain into the water, a dead campfire, ash → cream and the bottle (`1-depan`); nobody drawn. Music: drone, detuned piano.
  Bloody Luwak (27 Dec 2026): a coffee garden at night, dark red cherries, a civet's eyes for a moment (no animal drawn), beans
  roasting dark in an iron pan, damp jasmine opening between them → cream; no bottle yet (name card only). Music: pelog-like metallophone, gong.
  Everyone Like Dark Fragrance (27 Dec 2026): candlelit plums, rum and polished wood, then on through a door into a dark barn:
  wilted roses on hay, honeycomb and melting beeswax, wool and suede, moss, tar smoke → cream; no bottle yet. Music: lounge e-piano, cello rub.
  Samhain (27 Dec 2026): a misty night field, a ring of faceless cloaked silhouettes round a fire, apples, pumpkins, spilled rum;
  circling, one figure too many; the fire sinks, sugar burns, coffin wood → cream and the bottle (`1-terang`). Music: drone, frame drum, flute.
  .Wayback (29 Dec 2026, from his own post's photos): a wet road under an overpass at night, red flare smoke, a sign whose arrow
  points back; a flare on the asphalt, crushed cherries, almond petals in red smoke; a crowd as black silhouettes under an old beam
  and a blank banner; flares die, embers, an animal's eyes; the road empty → cream; no bottle yet. Music: lo-fi e-piano, sub bass.
  HUG N°1 (29 Dec 2026): a delivery room at night, cold blue, the clock stopped; a steel tray; soap, foam, powder in a beam; the
  warmer's lamp turns the room warm over a folded swaddle; a drop of milk; morning, the clock moving → cream; no baby, no person,
  no blood drawn; no bottle yet. Music: music-box lullaby, soft strings, a heartbeat.
  Every agreed concept for the next pages, in order, is in `design/CONCEPTS.md`; build only what is marked agreed there.
  Every designed page also gets a door on Home ("Masuk ke dunianya", 29 Dec 2026): one still from its film in
  `WORLD_FRAMES` (`components/storefront/PerfumeWorlds.jsx`); guard `perfumeWorlds` fails the build without it.
- Home (26 Nov 2026): featured bottle + grid of 8 chosen by `pickHomeShelf` (only bottle photos from
  `/brand/products/`, Studio-flagged first, featured needs stock ≥ 3); catalogue is a photo grid, photographed
  bottles before label cards. Bottle photos ship with -240/-600 copies (storageImage.js picks the size).

## Policies he agreed (16 Nov 2026) — on the Help page, guarded by returnsPolicyIsWritten
- Damaged/wrong/short parcel: report within 2×24 h with an unboxing video → resend or full refund incl.
  shipping (window can be set in Studio → Fakta toko). ABROAD (26 Dec 2026, DHL is too dear for him): the price of the
  affected bottle only, or a new one with the next order; shipping back only if the whole parcel was our mistake; a dented
  box is not covered; photos + video, packaging kept. Change of mind abroad: the bottle's price, not the first shipping.
- Change of mind: sealed bottle within 7 days, return shipping on the buyer; opened bottles no return.
- Cancel free before paying (24 h hold); paid-not-shipped = full refund. Bespoke refundable until the
  brief is agreed. Abroad: duties on recipient, no shipping refund if refused at customs.
- Refund within 3 working days of approval.
- Footer "Tetap terhubung" is WhatsApp-only (no email list). Shop email for buyers (26 Dec 2026): dekito@solivagantscent.com, a shop
  fact (Studio → Fakta toko), shown on Help, Terms and Privacy.
- `/terms` and `/privacy` in both shops (26 Dec 2026, `src/data/legalPages.js`): the policies are the Help page's own
  `help.*` sentences, and the privacy page names every service that receives buyer data. A new tracker, service or
  order field means changing it, and the date in `legal.updated`. Guard: `legalPages`.

## Open items (checked on live data, 24 Dec 2026)
- Run on 24–25 Dec 2026 (by Claude): ELDF, Patchouli so sexy, Animal Farm, Bloody Luwak, Ambar Segara, Jason Voorhees
  (Parfumo notes + new story, "jason note baru") and the first round of doc edits. `supabase/manual/README.md` marks every file.
- A category may be a finer name ("Woody Floral", "Dark Woody"): the card prints it, the catalogue pills use the main
  families inside it (`familiesOf` in `productBadge.js`). What he typed under "Label" is the scent's character
  (`PERFUME_CHARACTERS`, product page details); the LIMITED mark is separate and stays.
- Product copy is edited by Dekito in the Claude Doc "Profil parfum SOLIVAGANT (isi sekali)"
  (https://claude.ai/artifact/2myFuBPBcHxf9oJJT2Dn1H): one field, once, one language. When he says "sudah", read the
  doc, diff it against the database, translate the other language, run the SQL. "(isi di sini)" = still empty. Taglines
  live in `apps/web/src/data/perfumeTaglines.js`, not the database. Prices and stock there are information only. The
  older doc "Profil parfum SOLIVAGANT" is superseded. A page per perfume with its own
  design and story: Maskumambang is the first (26 Dec 2026, `apps/web/src/scenes/`), the pattern for the Macapat series.
  AGREE THE CONCEPT WITH HIM FIRST for each next one.
- Owner content: Samhain has notes and a story (25 Dec 2026) but no stock, and its formula PDF lists 4 IFRA
  warnings to check before it sells; Ambar Sagara and Bloody Luwak have no stock (Bloody
  Luwak and ELDF still on name-card covers). The site follows the bottle since 25 Dec 2026: "Ambar Sagara"
  (slug still `ambar-segara`), and the line is "Prive" on screen, `reserve` in code. Jata Bhumi's stock is the new formula, and its page
  describes that one. On 25 Dec 2026 every perfume whose notes were short got a full Fragrantica-style pyramid he approved.
  For a new one: look at Fragrantica pages of comparable perfumes, mark what is a guess, and wait for his "gas". Pantura has two versions: Gallery by Flo
  sells the first (their page keeps the old notes), this site sells the second, brighter one, and its story says so. Patchouli so sexy is openly his reconstruction of
  Chanel's Coromandel: say "rekonstruksi", never "replika", and name Chanel only in the story.
- "New look" bottles: Ayang-ayang's photos arrived 26 Dec 2026 (`4-baru-…`, `5-…`, `6-…`); Bloody Luwak and Jata Bhumi — not received yet. Main image is
  still a storage upload (not a `/brand/products/` bottle photo) for Chypre Oud, HUG N°1, J'adore la Vetiver,
  La tulipe, Maskumambang, Sudra, Wayback, Wongka; the Studio tick "Foto utama = foto botol" makes an upload count.
- Card payments abroad: DOKU has no card channel active (Settings → Service, 30 Nov 2026). Dekito applies via
  "+ Tambah Layanan" and then allows foreign cards in Settings → Cards → Country & BIN Filtering; only then can
  the EN help/cart say "pay by card". PayPal is permanently banned — never suggest it.
- Bottle photos: add more the same way as Nov 2026 — optimise into `public/brand/products/<slug>/*.webp`
  (1200×1600 + -240/-600 copies), list them in a new manual SQL, guard `bottlePhotosExist` checks the files.
- Discovery sets: Set Lengkap stock 0 and its own weight not given; still waiting for the code printed on the
  Rp50.000/Rp100.000 card (make it a voucher).
- Build note: one perfume with unbalanced ID/EN copy only warns in the build log (`snippetBalance.js`); a
  catalogue-wide imbalance still fails the build.

## Verifying Studio screens
- Studio needs an admin session, which we never have. Run the dev server with
  `VITE_SUPABASE_URL=https://example.supabase.co VITE_ADMIN_EMAILS=studio@example.test`, put a fake session
  in localStorage key `solivagant.supabase.auth.v1`, and answer every `*.supabase.co` request from Playwright
  routes (stub rows; writes fulfilled locally). Nothing reaches the real backend.
