import { cosine } from "../src/lib/retrieval.js";
import { embedPassages, embedQuery } from "../src/lib/embed.js";

const a = "Kucing duduk di atas meja.";
const b = "Seekor kucing berada di meja.";
const c = "Harga saham naik hari ini.";

const [va, vb, vc] = await embedPassages([a, b, c]);
console.log(`dim=${va.length}`);
console.log(`mirip=${cosine(va, vb).toFixed(3)} beda=${cosine(va, vc).toFixed(3)}`);

const q = await embedQuery("di mana kucing berada?");
const keKucing = cosine(q, va);
const keSaham = cosine(q, vc);
console.log(`query-terdekat=${keKucing > keSaham ? "kucing (benar)" : "saham (salah)"} (${keKucing.toFixed(3)} vs ${keSaham.toFixed(3)})`);
