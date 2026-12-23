const idn = (x, d = 2) =>
  typeof x === "number" && Number.isFinite(x) ? x.toFixed(d).replace(".", ",") : "–";
const pTxt = (p) => (p < 0.001 ? "p < 0,001" : `p = ${idn(p, 3)}`);
const sig = (p) => p < 0.05;

/** Paragraf interpretasi bahasa Indonesia untuk satu hasil uji. */
export function interpret(test, res) {
  switch (test) {
    case "uji-t": {
      const { groups = ["Kelompok 1", "Kelompok 2"], m1, m2, t, df, p, d } = res;
      const beda = sig(p)
        ? `Ada perbedaan yang signifikan antara ${groups[0]} (rata-rata ${idn(m1)}) dan ${groups[1]} (rata-rata ${idn(m2)}): t(${df}) = ${idn(t)}, ${pTxt(p)}, d = ${idn(d)}. Rata-rata ${m1 >= m2 ? groups[0] : groups[1]} lebih tinggi.`
        : `Tidak cukup bukti ada perbedaan yang signifikan antara ${groups[0]} (rata-rata ${idn(m1)}) dan ${groups[1]} (rata-rata ${idn(m2)}): t(${df}) = ${idn(t)}, ${pTxt(p)}. Selisih yang terlihat bisa jadi kebetulan data.`;
      return `${beda}\n\nAsumsi: varians kedua kelompok dianggap sama. Periksa ulang sebelum dikutip di skripsi.`;
    }
    case "pearson": {
      const { n, r, p } = res;
      const kuat = Math.abs(r) >= 0.7 ? "kuat" : Math.abs(r) >= 0.4 ? "sedang" : "lemah";
      const arah = r >= 0 ? "positif" : "negatif";
      if (sig(p)) {
        return `Ada korelasi ${arah} yang signifikan dan tergolong ${kuat} antara kedua kolom: r = ${idn(r)}, ${pTxt(p)} (n = ${n}).`;
      }
      return `Tidak cukup bukti ada korelasi yang signifikan antara kedua kolom: r = ${idn(r)}, ${pTxt(p)} (n = ${n}). Kekuatan hubungan yang terlihat belum bisa dipisahkan dari kebetulan.`;
    }
    case "regresi": {
      const { slope, r2, p } = res;
      const arah = slope >= 0 ? "naik" : "turun";
      if (sig(p)) {
        return `Prediktor berpengaruh signifikan: setiap kenaikan 1 satuan prediktor, respons cenderung ${arah} sebesar ${idn(slope, 3)}. R² = ${idn(r2)}, artinya ${idn(r2 * 100, 1)}% variasi respons bisa dijelaskan model (${pTxt(p)}).`;
      }
      return `Tidak cukup bukti prediktor berpengaruh signifikan terhadap respons (${pTxt(p)}). Koefisien yang terlihat ${idn(slope, 3)} dengan R² = ${idn(r2)}; model ini belum layak dipakai untuk memprediksi.`;
    }
    case "chi-square": {
      const { chi2, df, p, cramersV } = res;
      const v = Math.abs(cramersV);
      if (sig(p)) {
        return `Ada hubungan yang signifikan antara kedua kolom kategori: χ²(${df}) = ${idn(chi2)}, ${pTxt(p)}, V = ${idn(cramersV)} (kekuatan ${v >= 0.5 ? "kuat" : v >= 0.3 ? "sedang" : "lemah"}).`;
      }
      return `Tidak cukup bukti ada hubungan antara kedua kolom kategori: χ²(${df}) = ${idn(chi2)}, ${pTxt(p)}.`;
    }
    case "deskriptif": {
      const { name = "Kolom", n, mean: m, sd: s, min, max, median: med } = res;
      return `${name} punya ${n} data. Rata-rata ${idn(m)}, median ${idn(med)}, simpangan baku ${idn(s)}. Nilai terkecil ${idn(min)} dan terbesar ${idn(max)}.`;
    }
    default:
      return "Hasil sudah dihitung. Periksa tabel di atas.";
  }
}
