/** Helper YouTube comments (innertube) — murni supaya bisa diuji tanpa jaringan. */

const decode = (s) =>
  String(s ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

/** Ambil api key, client version, visitor data, token balasan komentar, dan judul dari HTML watch page. */
export function cariKonteksWatch(html) {
  const s = String(html ?? "");
  const apiKey = s.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1] ?? null;
  const clientVersion = s.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] ?? null;
  const visitorData = s.match(/"VISITOR_DATA":"([^"]+)"/)?.[1] ?? null;
  const rawTitle = s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const title = decode(rawTitle).replace(/\s*-\s*YouTube\s*$/i, "").trim().slice(0, 180);

  let token = null;
  const pos = s.indexOf('"sectionIdentifier":"comment-item-section"');
  if (pos >= 0) {
    const seg = s.slice(Math.max(0, pos - 4000), pos);
    const all = [...seg.matchAll(/"token":"([^"]+)"/g)];
    if (all.length) token = all[all.length - 1][1];
  }
  return { apiKey, clientVersion, visitorData, token, title };
}

/** Respons youtubei/v1/next → { items: [{id, author, text, published, suka}], lanjutan } */
export function parseKomentar(json) {
  const muts = json?.frameworkUpdates?.entityBatchUpdate?.mutations ?? [];
  const items = [];
  const seen = new Set();
  for (const m of muts) {
    const p = m?.payload?.commentEntityPayload;
    if (!p) continue;
    const text = p?.properties?.content?.content;
    const author = p?.author?.displayName;
    const id = p?.properties?.commentId ?? "";
    if (!text || !author || (id && seen.has(id))) continue;
    if (id) seen.add(id);
    const suka = Number(p?.toolbar?.likeCountNotliked ?? p?.toolbar?.likeCountLiked ?? 0);
    items.push({
      id,
      author: String(author).slice(0, 120),
      text: String(text).trim().slice(0, 2000),
      published: String(p?.properties?.publishedTime ?? "").slice(0, 60),
      suka: Number.isFinite(suka) ? suka : 0,
    });
  }
  let lanjutan = null;
  for (const ep of json?.onResponseReceivedEndpoints ?? []) {
    const list = ep?.reloadContinuationItemsCommand?.continuationItems ?? ep?.appendContinuationItemsAction?.continuationItems ?? [];
    for (const it of list) {
      const t = it?.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token;
      if (t) lanjutan = t;
    }
  }
  return { items, lanjutan };
}
