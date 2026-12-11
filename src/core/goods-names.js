// A carried thing (a bag entry of kind 'gift') keeps its name in English
// (core/bag.js giftEntry): the shop's product names give it back in the
// language in use, so the bag says 돗자리, not "Picnic mat" (Yozi
// 2026-12-09). Built the first time it is asked for.
//
//   const names = goodsNames(() => storeData);
//   localName(names('Picnic mat'), 'ko') → '돗자리'
export function goodsNames(stores) {
  let index = null;
  return (en) => {
    if (!index) {
      index = new Map();
      for (const st of stores() || []) for (const p of st.products || []) {
        const n = p?.name;
        if (n && typeof n === 'object' && n.en && !index.has(n.en)) index.set(n.en, n);
      }
    }
    return index.get(en) || null;
  };
}
