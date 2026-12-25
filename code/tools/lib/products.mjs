// The brand's product list, and the checks that a product and an address are still good.
import fs from 'node:fs';
import { at } from './base.mjs';
import { NoAnswer, publicAddress, request } from './http.mjs';
import { sha } from './post.mjs';

export const idIsSafe = (id) => typeof id === 'string' && /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,150}$/u.test(id);
const clean = (text, most = 300) => String(text ?? '').replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, most);
export const PICTURE = { accept: 'image/jpeg,image/png;q=0.9,image/*;q=0.5' };

/** Reads the whole list from the website (Shopify), or from the brand's own list (a JSON or TSV file, or an address). */
export async function readList(c) {
  if (c.get('SHOP_TYPE') === 'shopify') {
    const all = [];
    for (let page = 1; page <= 100; page++) {
      const a = await request(`${c.get('SHOP_URL')}/products.json?limit=250&page=${page}`, { redirects: 3, maxBytes: 50_000_000 });
      if (!a.ok || !Array.isArray(a.json?.products)) throw new Error(`The website gave no product list (answer ${a.status})`);
      if (!a.json.products.length) break;
      for (const p of a.json.products) {
        if (!idIsSafe(p.handle)) continue;
        all.push({
          id: p.handle, name: clean(p.title), type: clean(p.product_type), tags: (Array.isArray(p.tags) ? p.tags : String(p.tags ?? '').split(',')).map((t) => clean(t, 60)).slice(0, 30),
          available: (p.variants ?? []).some((v) => v.available === true), page: `${c.get('SHOP_URL')}/products/${encodeURIComponent(p.handle)}`,
          photo_urls: (p.images ?? []).map((i) => i.src).filter((u) => publicAddress(u)).slice(0, 10),
        });
      }
    }
    return all;
  }
  const source = c.get('PRODUCT_LIST');
  if (!source) throw new Error('SHOP_TYPE is other, so PRODUCT_LIST in config.md must name a file or an https address');
  let text;
  if (/^https:/i.test(source)) { const a = await request(source, { redirects: 3 }); if (!a.ok) throw new Error(`The product list did not open (answer ${a.status})`); text = a.text; } else text = fs.readFileSync(at(source), 'utf8');
  let items;
  if (/^\s*[[{]/.test(text)) { const j = JSON.parse(text); items = Array.isArray(j) ? j : j.products; } else {
    const [head, ...rows] = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((x) => x.trim()));
    items = rows.map((r) => Object.fromEntries(head.map((h, i) => [h.toLowerCase(), r[i] ?? ''])));
  }
  return (items ?? []).map((p) => ({
    id: String(p.id ?? ''), name: clean(p.name), type: clean(p.type), tags: [], available: p.available === true || /^(yes|true|1)$/i.test(String(p.available)),
    page: publicAddress(p.page)?.href ?? '', photo_urls: [].concat(p.photo ?? p.photos ?? []).flatMap((x) => String(x).split(';')).map((s) => s.trim()).filter((u) => publicAddress(u)),
  })).filter((p) => idIsSafe(p.id) && p.name && p.page);
}

let listNow = null;
/** Is a product still for sale, and does its page open? { ok } or { ok: false, later, why }. "later" means: try again on the next run. */
export async function productIsGood(id, c) {
  try {
    let product;
    if (c.get('SHOP_TYPE') === 'shopify') {
      const a = await request(`${c.get('SHOP_URL')}/products/${encodeURIComponent(id)}.js`, { redirects: 3 });
      if (a.status === 404) return { ok: false, why: `the product "${id}" is no longer on the website` };
      if (typeof a.json?.available === 'boolean') product = { available: a.json.available, page: `${c.get('SHOP_URL')}/products/${encodeURIComponent(id)}` };
      else if (a.status >= 500 || a.status === 429) return { ok: false, later: true, why: `the website did not answer well (${a.status})` };
    }
    if (!product) { listNow ??= await readList(c); product = listNow.find((p) => p.id === id); }
    if (!product) return { ok: false, why: `the product "${id}" is no longer in the list` };
    if (!product.available) return { ok: false, why: `the product "${id}" is sold out on the website` };
    const page = await request(product.page, { redirects: 3 });
    if (page.ok) return { ok: true };
    return { ok: false, later: page.status >= 500 || page.status === 429, why: `the page of "${id}" does not open (answer ${page.status})` };
  } catch (e) {
    return { ok: false, later: true, why: e instanceof NoAnswer ? e.message : `the product list could not be read: ${e.message}` };
  }
}

/** Does each public address give exactly the file that was approved? */
export async function addressesAreGood(post) {
  const urls = Array.isArray(post.meta.media_urls) ? post.meta.media_urls : [];
  const wrong = []; let later = false;
  await Promise.all(urls.map(async (address, i) => {
    try {
      const a = await request(address, { headers: PICTURE, redirects: 3, timeout: 25_000, maxBytes: 1_000_000_000 });
      if (a.status >= 500 || a.status === 429) { later = true; wrong.push(`the address of file ${i + 1} did not answer well (${a.status})`); } else if (!a.ok) wrong.push(`the address of file ${i + 1} does not open (answer ${a.status})`);
      else if (sha(a.data) !== post.media[i]?.sha) wrong.push(`the address of file ${i + 1} shows a different file than ${post.media[i]?.name}`);
    } catch (e) { later = e instanceof NoAnswer || later; wrong.push(`the address of file ${i + 1}: ${e.message}`); }
  }));
  return { ok: !wrong.length, later, why: wrong.join('; ') };
}
