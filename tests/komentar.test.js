import { describe, it, expect } from "vitest";
import { cariKonteksWatch, parseKomentar } from "../src/lib/komentar.js";

describe("cariKonteksWatch", () => {
  it("ambil apiKey, clientVersion, visitor, token, judul", () => {
    const html = `<title>Judul Video &amp; Uji - YouTube</title><script>{"INNERTUBE_API_KEY":"KEY123","INNERTUBE_CLIENT_VERSION":"2.2026","VISITOR_DATA":"VIS"}</script>
      {"continuationCommand":{"token":"TOK-COMMENT-1"},"sectionIdentifier":"comment-item-section"}`;
    const k = cariKonteksWatch(html);
    expect(k).toMatchObject({
      apiKey: "KEY123",
      clientVersion: "2.2026",
      visitorData: "VIS",
      token: "TOK-COMMENT-1",
      title: "Judul Video & Uji",
    });
  });

  it("tanpa penanda komentar → token null", () => {
    const k = cariKonteksWatch("<title>X - YouTube</title>");
    expect(k.token).toBeNull();
    expect(k.title).toBe("X");
  });
});

describe("parseKomentar", () => {
  const json = {
    frameworkUpdates: {
      entityBatchUpdate: {
        mutations: [
          {
            payload: {
              commentEntityPayload: {
                properties: { commentId: "c1", content: { content: "Komentar pertama" }, publishedTime: "2 hari lalu" },
                author: { displayName: "@ani" },
                toolbar: { likeCountNotliked: "7" },
              },
            },
          },
          {
            payload: {
              commentEntityPayload: {
                properties: { commentId: "c2", content: { content: "Komentar kedua" }, publishedTime: "1 jam lalu" },
                author: { displayName: "@budi" },
                toolbar: { likeCountLiked: 3 },
              },
            },
          },
          { payload: { commentSurfaceEntityPayload: {} } },
          { payload: { commentEntityPayload: { properties: { commentId: "c1", content: { content: "duplikat" } }, author: { displayName: "@ani" } } } },
        ],
      },
    },
    onResponseReceivedEndpoints: [
      { reloadContinuationItemsCommand: { continuationItems: [{ commentsHeaderRenderer: {} }] } },
      {
        reloadContinuationItemsCommand: {
          continuationItems: [
            { commentThreadRenderer: {} },
            {
              continuationItemRenderer: {
                continuationEndpoint: { continuationCommand: { token: "NEXT-PAGE" } },
              },
            },
          ],
        },
      },
    ],
  };

  it("ekstrak komentar unik + token lanjutan", () => {
    const r = parseKomentar(json);
    expect(r.items).toEqual([
      { id: "c1", author: "@ani", text: "Komentar pertama", published: "2 hari lalu", suka: 7 },
      { id: "c2", author: "@budi", text: "Komentar kedua", published: "1 jam lalu", suka: 3 },
    ]);
    expect(r.lanjutan).toBe("NEXT-PAGE");
  });

  it("aman untuk input kosong", () => {
    expect(parseKomentar(null)).toEqual({ items: [], lanjutan: null });
    expect(parseKomentar({})).toEqual({ items: [], lanjutan: null });
  });
});
