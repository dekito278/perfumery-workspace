// Which shop sells a perfume (Dekito, 30 Dec 2026): both, the Indonesian shop only, or the shop abroad only.
// Set in Studio → edit produk. The other shop simply does not have it: no note to buyers about why.
//
// A tag, not a column, like "Main photo: bottle": nothing has to be run in the database, and the public
// view lets it through (it strips only the internal prefixes). No tag = both shops.
export const SOLD_IN_TAG_PREFIX = 'Sold in:';
export const SOLD_IN_CHOICES = ['both', 'id', 'en'];

const tagsOf = (product) => (Array.isArray(product?.tags)
  ? product.tags
  : String(product?.tags || '').split(',')).map((tag) => String(tag).trim());

/** 'both' | 'id' | 'en'. */
export const soldInOf = (product = {}) => {
  if (SOLD_IN_CHOICES.includes(product?.soldIn)) return product.soldIn;
  const tag = tagsOf(product).find((item) => item.toLowerCase().startsWith(SOLD_IN_TAG_PREFIX.toLowerCase()));
  const value = tag ? tag.slice(SOLD_IN_TAG_PREFIX.length).trim().toLowerCase() : '';
  return value === 'id' || value === 'en' ? value : 'both';
};

export const soldInTag = (soldIn) => (soldIn === 'id' || soldIn === 'en' ? `${SOLD_IN_TAG_PREFIX} ${soldIn}` : null);

/** Is this perfume on sale in this shop? `international` = the English shop abroad. */
export const isSoldInShop = (product, international) => {
  const soldIn = soldInOf(product);
  return soldIn === 'both' || soldIn === (international ? 'en' : 'id');
};
