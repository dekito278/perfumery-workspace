// Order notes are a newline-joined blob built by cartService.buildOrderNotes:
//   Address: <address>\nArea: <area>\nShipping: <summary>\nPayment: <method>\nNotes: <free text>
// A delivery address the buyer typed across several lines therefore spans several lines of the blob.
// Splitting on '\n' and taking the first line dropped everything after the first newline — the shipping
// label printed a truncated address (audit round 7). Parse by key instead: a value runs until the next
// known key.

// Cart orders (cartService.buildOrderNotes) and bespoke orders (bespokeOrder.buildBespokeNotes) share this
// parser. Every label either builder emits must be listed, or its line is glued onto the previous value —
// which is how 'Area' used to carry the entire 1,500-character aroma brief on a bespoke order.
export const ORDER_NOTE_KEYS = [
  'Address', 'Area', 'Shipping', 'Payment', 'Notes',
  'Perfume name', 'Mood', 'Occasion', 'Budget', 'Size', 'Preferred aroma', 'Avoided notes', 'Story',
  'Bottle type', 'Cap design', 'Label design', 'Exotic material', 'Shipping fee', 'Voucher', 'Voucher discount',
  'Estimated total', 'Pre-order acknowledgement', 'Reference scent',
  // One line naming every brief field the customer left blank, instead of a "Label: -" row for each.
  'Tidak diisi',
];

// Orders from the English shop (api/orders/create.js) write the address under an Indonesian label,
// "Alamat:" followed by the address on its own lines. Read it as Address: the shipping label and the order
// pages only looked for "Address:", so every abroad order printed "Alamat belum tersedia" (Dekito, 2 Jan 2027,
// DKT-MY83O43N-DNJVR2 to Honolulu) although the address was in the order.
export const ORDER_NOTE_ALIASES = { Alamat: 'Address', Catatan: 'Notes' };

const keyOf = (line) => {
  const lower = line.toLowerCase();
  const key = ORDER_NOTE_KEYS.find((k) => lower.startsWith(`${k.toLowerCase()}:`));
  if (key) return { key, length: key.length };
  const alias = Object.keys(ORDER_NOTE_ALIASES).find((k) => lower.startsWith(`${k.toLowerCase()}:`));
  return alias ? { key: ORDER_NOTE_ALIASES[alias], length: alias.length } : null;
};

export const parseOrderNoteRows = (notes = '') => {
  const rows = [];
  for (const rawLine of String(notes || '').split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;

    const found = keyOf(line);
    if (found) {
      rows.push({ label: found.key, value: line.slice(found.length + 1).trim() });
      continue;
    }

    // A continuation line belongs to the value above it.
    if (rows.length) {
      rows[rows.length - 1].value = [rows[rows.length - 1].value, line].filter(Boolean).join('\n');
    } else {
      const [label, ...rest] = line.split(':');
      rows.push({ label: label || 'Note', value: rest.join(':').trim() });
    }
  }
  return rows.map((row) => ({ ...row, value: row.value || '-' }));
};

export const getOrderNoteField = (notes = '', label) => {
  const row = parseOrderNoteRows(notes).find((item) => item.label.toLowerCase() === String(label).toLowerCase());
  return row && row.value !== '-' ? row.value : '';
};

// The text an admin expects when they tap "Salin" on an order. The mobile list used to copy
// order.checkoutDraft directly, so an order without a draft put the literal string "undefined" on the
// clipboard and a clipboard rejection went unhandled (audit round 7).
export const buildOrderCopyText = (order = {}) => (
  order.checkoutDraft || order.notes || order.orderNumber || ''
);
