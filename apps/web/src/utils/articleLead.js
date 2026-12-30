// The journal page prints the title and the excerpt above the body. Several articles' bodies open with the
// same lines (fresh buyer audit, 15 Nov 2026: title, italic summary, then the summary again and the title
// again as paragraphs). The article in the database is Dekito's and stays as written; the PAGE skips what
// only repeats what it has already printed. Nothing else in the body is touched.
//
// 30 Dec 2026: it matched nothing live. The body writes the title as a sentence ("…ya akarnya." against the
// title "…ya akarnya"), and the excerpt is usually the first sentences of a longer paragraph. So a trailing
// full stop no longer counts, and a paragraph that OPENS with the title or excerpt keeps only the rest.
const plain = (value) => String(value || '')
  .replace(/^#{1,6}\s+/, '')
  .replace(/[*_`>~]/g, '')
  .replace(/\s+/g, ' ')
  .trim()
  .replace(/[.!?…:]+$/, '')
  .toLowerCase();

// The rest of `block` after it opens with `lead` (case and spacing ignored), or null when it does not.
const afterLead = (block, lead) => {
  const text = String(block).trim().replace(/\s+/g, ' ');
  const head = String(lead).trim().replace(/\s+/g, ' ').replace(/[.!?…:]+$/, '');
  if (!head || text.toLowerCase().indexOf(head.toLowerCase()) !== 0) return null;
  // Only at a sentence end: "…terluka." as excerpt against "…terluka dan melawan jamur" is the body going on.
  if (text.length > head.length && !/[.!?…:]/.test(text.charAt(head.length))) return null;
  return text.slice(head.length).replace(/^[.!?…:]+/, '').trim();
};

export const withoutRepeatedLead = (content = '', { title = '', excerpt = '' } = {}) => {
  const leads = [title, excerpt].filter((lead) => plain(lead));
  if (!leads.length) return String(content || '');
  const blocks = String(content || '').split(/\n\s*\n/);
  let index = 0;
  while (index < blocks.length && index < 3 && leads.length) {
    const block = blocks[index];
    const match = leads.findIndex((lead) => afterLead(block, lead) !== null);
    if (match < 0) break;
    const rest = afterLead(block, leads[match]);
    leads.splice(match, 1);
    if (rest) { blocks[index] = rest; break; }
    blocks.splice(index, 1);
  }
  return blocks.join('\n\n');
};

// The excerpt is the body's first words but the sentence goes on ("…terluka." against "…terluka dan melawan
// jamur…"): the body cannot be cut, so the PAGE leaves out the italic excerpt instead (audit loop, 31 Dec 2026).
// The excerpt still serves the cards and the meta description.
export const bodyOpensWithExcerpt = (content = '', excerpt = '') => {
  const head = plain(excerpt);
  return Boolean(head) && plain(String(content || '').split(/\n\s*\n/)[0]).startsWith(head);
};

export default withoutRepeatedLead;
