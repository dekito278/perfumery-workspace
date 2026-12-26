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

const SCENES = { maskumambang: maskumambangLines };

/** The lines of the designed page for this perfume, or null when it has none. */
export const sceneLinesFor = (slug, description) => SCENES[slug]?.(description) || null;
