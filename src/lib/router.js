const DATA_RE =
  /(uji|test|korelasi|correlation|regresi|regression|chi|khi|signifikan|p-value|rata-rata|mean|median|perbedaan|beda|berpengaruh|pengaruh|hubungan|hipotesis)/i;

/** Pertanyaan dijawab dari dokumen atau dihitung dari data? Mode manual selalu menang. */
export function routeQuestion(question, { hasDataset = false, manual = null } = {}) {
  if (manual === "docs" || manual === "data") return manual;
  if (hasDataset && DATA_RE.test(String(question ?? ""))) return "data";
  return "docs";
}

const mentions = (q, name) => {
  const n = name.toLowerCase();
  return q.includes(n) || q.includes(n.replace(/_/g, " "));
};

/** Tebak uji + kolom dari pertanyaan. null kalau tidak yakin (pengguna memilih manual). */
export function pilihUji(question, columns, rows) {
  const q = String(question ?? "").toLowerCase();
  const nums = columns.filter((c) => c.type === "number").map((c) => c.name);
  const cats = columns.filter((c) => c.type === "string").map((c) => c.name);
  const numMentioned = nums.filter((n) => mentions(q, n));
  const catMentioned = cats.filter((n) => mentions(q, n));
  const pickNums = (count) => {
    const out = [...numMentioned];
    for (const n of nums) if (out.length < count && !out.includes(n)) out.push(n);
    return out.slice(0, count);
  };

  if (/chi|khi/.test(q)) {
    const cs = [...catMentioned];
    for (const c of cats) if (cs.length < 2 && !cs.includes(c)) cs.push(c);
    return cs.length >= 2 ? { test: "chi-square", a: cs[0], b: cs[1] } : null;
  }
  if (/korelasi|hubungan|berkaitan|correlation/.test(q)) {
    const [x, y] = pickNums(2);
    return x && y ? { test: "pearson", x, y } : null;
  }
  if (/regresi|pengaruh|mempengaruhi|prediksi|regression/.test(q)) {
    const [x, y] = pickNums(2);
    return x && y ? { test: "regresi", x, y } : null;
  }
  if (/uji\s*t|t-test|perbedaan|beda|berbeda|bandingkan/.test(q)) {
    const group = catMentioned[0] ?? cats[0];
    const value = numMentioned[0] ?? nums[0];
    return group && value ? { test: "uji-t", group, value } : null;
  }
  if (/deskriptif|ringkasan|rata-rata|mean|median/.test(q)) {
    return nums.length ? { test: "deskriptif" } : null;
  }
  return null;
}
