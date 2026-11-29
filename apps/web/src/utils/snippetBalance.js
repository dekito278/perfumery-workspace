/**
 * How many perfumes may be described unevenly between the two shops before the BUILD stops.
 *
 * The build compares each perfume's Indonesian and English search snippets (tools/build.mjs). They are
 * written from Dekito's own copy, so one new perfume without a description must never stop a deploy — on
 * 29 Nov 2026 exactly that froze every deploy, silently. A code regression (the snippet built from the wrong
 * field) moves the whole catalogue at once; this is the line between the two: two perfumes, or a quarter of
 * the catalogue, whichever is more.
 */
export const snippetImbalanceLimit = (compared) => Math.max(2, Math.floor((Number(compared) || 0) / 4));

export default snippetImbalanceLimit;
