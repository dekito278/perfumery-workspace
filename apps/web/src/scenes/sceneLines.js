// The words of a perfume's designed page, cut from Dekito's own description — never written here, so an edit in
// Studio (or in the profile doc) reaches the page by itself, in both languages.
//
// Shape he wrote for the Macapat series: a line naming the series, a paragraph on the life still forming (its last
// sentence stands alone), and a paragraph that goes from the mother, to the prayer, to the blanket. A description
// that no longer has that shape answers null, and the ordinary product page is shown instead of a broken scene.

const sentences = (paragraph) => String(paragraph || '').replace(/\s+/g, ' ').trim().match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) || [];

export const maskumambangLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [series, birth, mother] = paragraphs;
  const birthLines = sentences(birth);
  const motherLines = sentences(mother);
  if (birthLines.length < 2 || motherLines.length !== 2) return null;
  // "Olibanum …, lalu musk menutupnya …" / "Olibanum …, then musk closes …"
  const turn = motherLines[1].match(/^(.*?,)\s+((?:lalu|then)\s.+)$/i);
  if (!turn) return null;
  return {
    intro: `${series} ${birthLines.slice(0, -1).join(' ')}`.trim(),
    birth: birthLines[birthLines.length - 1],
    mother: motherLines[0],
    prayer: turn[1],
    blanket: turn[2],
  };
};

// Ayang-ayang (26 Dec 2026): a question; a paragraph on where it came from (its last sentence stands alone); and the
// scent in three sentences — what it smells of, how it feels, and what it is like, which closes the page by the bottle.
export const ayangLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [question, origin, scent] = paragraphs;
  const asked = sentences(question);
  const originLines = sentences(origin);
  const scentLines = sentences(scent);
  if (asked.length !== 1 || !/\?["”’)]*$/.test(asked[0]) || originLines.length < 2 || scentLines.length !== 3) return null;
  return {
    question: asked[0],
    origin: originLines.slice(0, -1).join(' '),
    daydream: originLines[originLines.length - 1],
    scent: scentLines[0],
    feeling: scentLines[1],
    memory: scentLines[2],
  };
};

// Lintang Asmoro (26 Dec 2026): the name and its meaning; the woman and her star (two sentences); the washing, the yard
// and kantil (three sentences); and the late night, which closes the page by the bottle.
export const lintangLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [name, sky, yard, late] = paragraphs.map(sentences);
  if (name.length !== 1 || sky.length !== 2 || yard.length !== 3 || late.length !== 1) return null;
  return { name: name[0], dream: sky[0], star: sky[1], laundry: yard[0], yard: yard[1], kantil: yard[2], late: late[0] };
};

// Sudra (26 Dec 2026): the tribute; the field at dawn (two sentences); the scent (two sentences); the wood that stays; and
// what it is about, which closes the page on cream (one paragraph, however many sentences).
export const sudraLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 5) return null;
  const [tribute, field, scent, wood] = paragraphs.slice(0, 4).map(sentences);
  if (tribute.length !== 1 || field.length !== 2 || scent.length !== 2 || wood.length !== 1) return null;
  return { tribute: tribute[0], picture: field[0], field: field[1], spices: scent[0], harvest: scent[1], wood: wood[0], quiet: paragraphs[4].replace(/\s+/g, ' ') };
};

// Jata Bhumi (26 Dec 2026): the invitation to Nadran; the offerings let go; the boat, the sky, the wind; and the scent from
// the deck, which closes the page on cream by the bottle.
export const jataLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [invite, sea, scent] = paragraphs.map(sentences);
  if (invite.length !== 1 || sea.length !== 2 || scent.length !== 1) return null;
  return { invite: invite[0], offering: sea[0], boat: sea[1], scent: scent[0] };
};

// Pantura (26 Dec 2026): the long road home; the opening, the road and the fish drying by it; the flowers on the verge
// (two sentences); the dry-down and the feeling of finally being home (two sentences); and the note on this second blend,
// which closes the page on cream by the bottle (one paragraph, however many sentences).
export const panturaLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [road, verge, home] = paragraphs.slice(0, 3).map(sentences);
  if (road.length !== 2 || verge.length !== 2 || home.length !== 2) return null;
  return { road: road[0], salt: road[1], verge: verge[0], plain: verge[1], drydown: home[0], home: home[1], blend: paragraphs[3].replace(/\s+/g, ' ') };
};

// Wongka! (26 Dec 2026): the strange place calm comes from; the breathing waterfall; that moment, the playful zen, the magic.
// The name itself ends in "!", so a lone first word is joined back to the sentence it opens.
export const wongkaLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second] = paragraphs.slice(0, 2).map(sentences);
  const third = sentences(paragraphs[2]);
  if (third.length > 1 && !/\s/.test(third[0])) third.splice(0, 2, `${third[0]} ${third[1]}`);
  if (first.length !== 1 || second.length !== 1 || third.length !== 3) return null;
  return { strange: first[0], waterfall: second[0], moment: third[0], zen: third[1], magic: third[2] };
};

// Chypre Oud (26 Dec 2026): the classic chypre; its bright spicy opening; the flowers that follow; the chypre base; what
// lies down there; the rainy afternoon and cool night it suits.
export const chypreLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 3) return null;
  return { classic: first[0], opening: second[0], heart: second[1], base: third[0], deep: third[1], when: third[2] };
};

// La rose (26 Dec 2026): a Javanese rose still giving up its nectar; sweet and a little tart like honey, the rose bees love;
// not a tidy perfumer's rose but one just cut, wet and green at the stem; the musk that keeps it on skin, by the bottle.
export const roseLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 2 || second.length !== 1 || third.length !== 1) return null;
  return { nectar: first[0], honey: first[1], cut: second[0], musk: third[0] };
};

// Patchouli so sexy (26 Dec 2026): patchouli called old, heavy and dark; made seductive here; Java and Aceh patchouli with
// white chocolate, then amber and balsamic; vanilla closing it warm; the last line by the bottle. The second paragraph,
// which names the perfume it reconstructs, is never shown on the page (Dekito: name it only in the story).
export const patchouliLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [first, , third, fourth] = paragraphs.map(sentences);
  if (first.length !== 2 || third.length !== 2 || fourth.length !== 1) return null;
  // "Dibuka nilam … coklat putih, lalu amber …" / "It opens with … white chocolate, then amber …"
  const turn = third[0].match(/^(.*?,)\s+((?:lalu|then)\s.+)$/i);
  if (!turn) return null;
  const lines = { old: first[0], tempt: first[1], opens: turn[1], cling: turn[2], warm: third[1], bold: fourth[0] };
  return Object.values(lines).some((line) => /chanel|coromandel/i.test(line)) ? null : lines;
};

// J'adore la Vetiver (26 Dec 2026): a tribute to the root; a thin line of lime, then down into the earth, dry, bitter,
// rooted; amber holding it back; clean but never far from the ground, on cream.
export const vetiverLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1) return null;
  // "Dibuka lime yang tipis, lalu turun ke tanah …" / "It opens with a thin line of lime, then goes down …"
  const turn = second[0].match(/^(.*?,)\s+((?:lalu|then)\s.+)$/i);
  if (!turn) return null;
  return { tribute: first[0], lime: turn[1], earth: turn[2], amber: second[1], clean: third[0] };
};

// J'adore la Vanille (26 Dec 2026): a tribute to vanilla; not a cake's sweet vanilla, but old vanilla; dark, resinous, with
// frankincense and sandalwood, until it smells of something burning slowly in a closed room; the sweetness held back, on cream.
export const vanilleLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1) return null;
  // "Bukan vanila manis seperti kue, tapi vanila yang tua." / "Not the sweet vanilla of a cake, but old vanilla."
  const turn = second[0].match(/^(.*?,)\s+((?:tapi|but)\s.+)$/i);
  // "… nada cendana sampai terasa seperti …" / "… a sandalwood note until it smells like …"
  const slow = second[1].match(/^(.+?)\s+((?:sampai|until)\s.+)$/i);
  if (!turn || !slow) return null;
  return { tribute: first[0], cake: turn[1], old: turn[2], dark: slow[1], burn: slow[2], held: third[0] };
};

// Vanille Planifolia (26 Dec 2026): a vanilla bean left to speak; made from a tincture in whisky, so the sweetness is never
// even; spice and rum at the opening, cream in the middle, then musk and vanilla that stay; how long it lasts, by the bottle.
export const planifoliaLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1) return null;
  // "… dengan pelarut wiski, jadi manisnya …" / "… with whisky as the solvent, so the sweetness …"
  const made = second[0].match(/^(.*?,)\s+((?:jadi|so)\s.+)$/i);
  // "Ada spicy dan rum di awal, creamy di tengah, lalu musk …" / "There is spice and rum at the opening, cream in the middle, then musk …"
  const notes = second[1].match(/^(.*?,)\s+(.*?,)\s+((?:lalu|then)\s.+)$/i);
  if (!made || !notes) return null;
  return { bean: first[0], tincture: made[1], uneven: made[2], spice: notes[1], cream: notes[2], stay: notes[3], lasts: third[0] };
};

// Ambar Sagara (26 Dec 2026, the Prive line; slug still ambar-segara): long curious about ambergris; not the price; nobody
// works it into a scent; it is left in the sea for years; nothing can hurry it; gold at the bottom of the sea; attar and
// tincture; the rest built around it; the notes, on cream with the bottle. One line per sentence.
export const ambarLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 6) return null;
  const s = paragraphs.map(sentences);
  if (s[0].length !== 1 || s[1].length !== 1 || s[2].length !== 1 || s[3].length !== 2 || s[4].length !== 2 || s[5].length !== 2) return null;
  return {
    curious: s[0][0], price: s[1][0], worked: s[2][0], sea: s[3][0], hurry: s[3][1],
    gold: s[4][0], forms: s[4][1], built: s[5][0], notes: s[5][1],
  };
};

// Aquilaria tuberosa (26 Dec 2026): two things that rarely sit together; the tuberose speaking first; sandalwood and orris
// cooling it, until the oud rises and takes over; that meeting; dark but warmed; beautiful and mysterious, by the bottle.
export const aquilariaLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [first, second, third, fourth] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1 || fourth.length !== 2) return null;
  // "Lalu nada cendana dan orris menurunkan suhunya, sampai oud naik …" / "Then a sandalwood note … down, until the oud rises …"
  const rise = second[1].match(/^(.*?,)\s+((?:sampai|until)\s.+)$/i);
  if (!rise) return null;
  return { two: first[0], tuberose: second[0], cool: rise[1], oud: rise[2], meeting: third[0], dark: fourth[0], mystery: fourth[1] };
};

// La tulipe (26 Dec 2026): a tribute to the tulip; it has almost no scent, so this is a shadow, not a recording; clear muguet,
// the cold green petal; then a soft musk; a flower whose beauty is its silence, on cream. The Indonesian says the shadow and
// the notes in two sentences, the English in one (joined by a colon); both give the same five lines.
export const tulipeLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 1 || third.length !== 1) return null;
  let shadow; let notes;
  if (second.length === 2) [shadow, notes] = second;
  else if (second.length === 1) [, shadow, notes] = second[0].match(/^(.*?:)\s+(.+)$/) || [];
  if (!shadow || !notes) return null;
  // "Muguet … di tengah, lalu musk …" / "clear muguet … in the middle, then a soft musk …"
  const close = notes.match(/^(.*,)\s+((?:lalu|then)\s.+)$/i);
  if (!close) return null;
  return { tribute: first[0], shadow, petal: close[1], musk: close[2], silence: third[0] };
};

// L'iris (26 Dec 2026): the scent comes from the root, not the flower; dried and kept for years; it opens like a powder box;
// iris pallida with violet; slowly white suede; soft and warm like a worn glove; vanilla, sandalwood and musk stay; a scent
// that does not ask to be noticed, by the bottle.
export const irisLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 5) return null;
  const [first, second, third, fourth, fifth] = paragraphs.map(sentences);
  if (first.length !== 2 || second.length !== 2 || third.length !== 2 || fourth.length !== 1 || fifth.length !== 1) return null;
  return { root: first[0], dried: first[1], powder: second[0], pallida: second[1], suede: third[0], glove: third[1], stay: fourth[0], quiet: fifth[0] };
};

// Animal Farm (26 Dec 2026): a farmyard early in the morning; wet earth, straw, pens; wild, messy, honest; where the idea
// came from and its name (one line); not sweet, not beautiful, but real; it opens green and wet among the hens; leather and
// musk rise; until only the most honest part is left, on cream with the bottle.
export const farmLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [first, second, third] = paragraphs.map(sentences);
  if (first.length !== 3 || second.length !== 3 || third.length !== 2) return null;
  // "Lalu leather dan musk naik, sampai akhirnya …" / "Then leather and musk rise, until all that remains …"
  const end = third[1].match(/^(.*?,)\s+((?:sampai|until)\s.+)$/i);
  if (!end) return null;
  return {
    walk: first[0], earth: first[1], wild: first[2], idea: `${second[0]} ${second[1]}`, real: second[2],
    green: third[0], leather: end[1], honest: end[2],
  };
};

// Jason Voorhees (26 Dec 2026): a lake and its forest, after dark; gunpowder, clove and fir; a metallic edge; meat, rust and
// leather over charred wood; damp soil, moss, vetiver, ash and benzoin; not for everyone; never meant to be, on cream with
// the bottle. No person, no character, no violence is drawn.
export const jasonLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [first, second, third, fourth] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1 || fourth.length !== 2) return null;
  // "Dibuka mesiu, cengkeh, dan cemara yang tajam, dengan bau darah …" / "It opens sharp with gunpowder, clove and fir, and a metallic edge …"
  const open = second[0].match(/^(.*?,)\s+((?:dengan|and a)\s.+)$/i);
  if (!open) return null;
  return { lake: first[0], open: open[1], edge: open[2], rust: second[1], soil: third[0], notForAll: fourth[0], meant: fourth[1] };
};

// Bloody Luwak (26 Dec 2026): the name from kopi luwak; it opens with dark roasted coffee: dry, bitter, earthy; white florals
// through the coffee, but nothing clean about them; humid, indolic jasmine; where it meets the coffee the animal side comes
// out, on cream. No whole animal is drawn.
export const luwakLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 2) return null;
  const [first, second] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 4) return null;
  const roast = second[0].match(/^(.*?:)\s+(.+)$/);
  const florals = second[1].match(/^(.*?,)\s+((?:tapi|but)\s.+)$/i);
  if (!roast || !florals) return null;
  return { name: first[0], roast: roast[1], dry: roast[2], florals: florals[1], clean: florals[2], jasmine: second[2], animal: second[3] };
};

// Everyone Like Dark Fragrance (26 Dec 2026): everyone says they like dark; dark plum, rum, wood; dark that is comfortable;
// what if it keeps going past that; what is in the opening and the end; the middle keeps it warm, suede and wool to hold,
// and the base keeps it low (the long last sentence in three lines, the last on cream). No corpse, no person is drawn.
export const eldfLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 4) return null;
  const [first, second, third, fourth] = paragraphs.map(sentences);
  if (first.length !== 1 || second.length !== 2 || third.length !== 1 || fourth.length !== 2) return null;
  // "… supaya tetap hangat, suede dan wol …, lalu oakmoss …" / "… to keep it warm, suede and wool …, and oakmoss …"
  const rest = fourth[1].match(/^(.+?\s(?:hangat|warm),)\s+(.+?,)\s+((?:lalu|and)\s.+)$/i);
  if (!rest) return null;
  return {
    says: first[0], means: second[0], comfy: second[1], past: third[0], open: fourth[0],
    warm: rest[1], hold: rest[2], low: rest[3],
  };
};

// Samhain (26 Dec 2026): one night a year the door does not quite close; a field, a circle, a fire, nobody spoke; food for
// whatever came; apples, rum, pumpkin; sweet, until there is one too many; the sugar burns, the fire sinks, black vanilla and
// coffin wood; if someone takes your hand, on cream with the bottle. One line per sentence. Figures are faceless silhouettes.
export const samhainLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 5) return null;
  const s = paragraphs.map(sentences);
  if (s[0].length !== 1 || s[1].length !== 2 || s[2].length !== 3 || s[3].length !== 1 || s[4].length !== 1) return null;
  return { door: s[0][0], field: s[1][0], circle: s[1][1], food: s[2][0], apples: s[2][1], count: s[2][2], burns: s[3][0], hand: s[4][0] };
};

// .Wayback (29 Dec 2026, from Dekito's own photos): memories we do not want to open again and keep anyway; the wrong road home;
// cherry gone past ripe, bitter almond, then a slow darkening, until only oud is left and something wild behind it; for someone
// lost, in no hurry to be found (on cream). The long sentence is cut at its commas; ".Wayback" keeps its dot.
export const waybackLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const [memory, road, lost] = [sentences(paragraphs[0]), paragraphs[1].replace(/\s+/g, ' '), sentences(paragraphs[2])];
  if (memory.length !== 1 || lost.length !== 1) return null;
  const cut = road.match(/^(\.?Wayback\s[^.!?]*[.!?])\s+([^,]+,)\s+([^,]+,)\s+((?:lalu|then)\s.+?)\s+((?:sampai|until)\s.+)$/i);
  if (!cut) return null;
  return { memory: memory[0], road: cut[1], cherry: cut[2], almond: cut[3], dark: cut[4], wild: cut[5], lost: lost[0] };
};

// HUG N°1 (29 Dec 2026): the moment of birth, when time stops; HUG holds the wonder of a first embrace: the clean delivery room,
// warm skin; mild soap and the first milk; it opens metallic, then turns sweet, warm and milky; clean, yet something living
// stays inside it (the rest of the last paragraph, on cream). No baby, no person, no blood is drawn.
export const hugLines = (description) => {
  const paragraphs = String(description || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  if (paragraphs.length !== 3) return null;
  const born = sentences(paragraphs[0]);
  const last = sentences(paragraphs[2]);
  if (born.length !== 1 || last.length < 2) return null;
  const cut = paragraphs[1].replace(/\s+/g, ' ').match(/^(HUG\b[^:]*:)\s+([^,]+,\s+[^,]+,)\s+(.+)$/);
  if (!cut) return null;
  return { born: born[0], hug: cut[1], clean: cut[2], milk: cut[3], opens: last[0], alive: last.slice(1).join(' ') };
};

const SCENES = { maskumambang: maskumambangLines, 'ayang-ayang': ayangLines, 'lintang-asmoro': lintangLines, sudra: sudraLines, 'jata-bhumi': jataLines, pantura: panturaLines, wongka: wongkaLines, 'chypre-oud': chypreLines, 'la-rose': roseLines, 'patchouli-so-sexy': patchouliLines, 'j-adore-la-vetiver': vetiverLines, 'j-adore-la-vanille': vanilleLines, 'vanille-planifolia': planifoliaLines, 'ambar-segara': ambarLines, 'aquilaria-tuberosa': aquilariaLines, 'la-tulipe': tulipeLines, 'l-iris': irisLines, 'animal-farm': farmLines, 'jason-voorhees': jasonLines, 'bloody-luwak': luwakLines, 'everyone-like-dark-fragrance': eldfLines, 'samhain': samhainLines, 'wayback': waybackLines, 'hug-n-1': hugLines };

/** The lines of the designed page for this perfume, or null when it has none. */
export const sceneLinesFor = (slug, description) => SCENES[slug]?.(description) || null;
