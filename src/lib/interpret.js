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
    case "shapiro": {
      const { name = "Kolom", n, W, p } = res;
      if (sig(p)) {
        return `${name} (n = ${n}) tidak berdistribusi normal menurut uji Shapiro-Wilk: W = ${idn(W, 3)}, ${pTxt(p)}. Pertimbangkan transformasi data atau uji nonparametrik (Spearman, Mann-Whitney, Wilcoxon).`;
      }
      return `${name} (n = ${n}) berdistribusi normal menurut uji Shapiro-Wilk: W = ${idn(W, 3)}, ${pTxt(p)}. Syarat normalitas untuk uji parametrik terpenuhi.`;
    }
    case "levene": {
      const { groups = [], F, df1, df2, p } = res;
      if (sig(p)) {
        return `Varians antar kelompok (${groups.join(", ")}) tidak homogen menurut uji Levene: F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}. Sebaiknya pakai uji yang tidak mengasumsikan varians sama (mis. Mann-Whitney) atau koreksi Welch.`;
      }
      return `Varians antar kelompok (${groups.join(", ")}) homogen menurut uji Levene: F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}. Syarat homogenitas untuk ANOVA/uji t terpenuhi.`;
    }
    case "reliabilitas": {
      const { k, n, alpha, itemTotal = [] } = res;
      const tingkat = alpha >= 0.7 ? "baik" : alpha >= 0.6 ? "cukup" : "rendah";
      const valid = itemTotal.filter((it) => sig(it.p)).map((it) => it.col);
      const tidak = itemTotal.filter((it) => !sig(it.p)).map((it) => it.col);
      const rincian = `Alpha Cronbach = ${idn(alpha, 3)} dari ${k} butir dan ${n} responden (reliabilitas ${tingkat}).`;
      const vTxt = valid.length ? `Item dengan korelasi item-total signifikan: ${valid.join(", ")}.` : "Belum ada item yang korelasi item-totalnya signifikan.";
      const tTxt = tidak.length ? ` Item yang belum signifikan: ${tidak.join(", ")} — periksa atau pertimbangkan dibuang.` : "";
      return `${rincian} ${vTxt}${tTxt} Validitas item-total masih perlu dibandingkan dengan r tabel/ahli; hasil ini heuristik.`;
    }
    case "spearman": {
      const { n, rho, p } = res;
      const kuat = Math.abs(rho) >= 0.7 ? "kuat" : Math.abs(rho) >= 0.4 ? "sedang" : "lemah";
      const arah = rho >= 0 ? "positif" : "negatif";
      if (sig(p)) return `Ada korelasi peringkat (Spearman) ${arah} yang signifikan dan tergolong ${kuat}: ρ = ${idn(rho, 3)}, ${pTxt(p)} (n = ${n}).`;
      return `Tidak cukup bukti ada korelasi peringkat (Spearman): ρ = ${idn(rho, 3)}, ${pTxt(p)} (n = ${n}).`;
    }
    case "mann-whitney": {
      const { groups = ["Kelompok 1", "Kelompok 2"], n1, n2, U, z, p, r } = res;
      if (sig(p)) {
        return `Ada perbedaan yang signifikan antara ${groups[0]} (n = ${n1}) dan ${groups[1]} (n = ${n2}) menurut uji Mann-Whitney: U = ${idn(U, 1)}, z = ${idn(z)}, ${pTxt(p)}, r = ${idn(r)}. Alternatif nonparametrik untuk uji t independen.`;
      }
      return `Tidak cukup bukti ada perbedaan antara ${groups[0]} (n = ${n1}) dan ${groups[1]} (n = ${n2}) menurut uji Mann-Whitney: U = ${idn(U, 1)}, z = ${idn(z)}, ${pTxt(p)}.`;
    }
    case "wilcoxon": {
      const { n, wp, wm, T, z, p, r } = res;
      if (sig(p)) {
        return `Ada perbedaan signifikan antara dua pengukuran berpasangan menurut uji Wilcoxon: T = ${idn(T, 1)} (W+ = ${idn(wp, 1)}, W- = ${idn(wm, 1)}), z = ${idn(z)}, ${pTxt(p)}, r = ${idn(r)} (n = ${n} selisih bukan nol).`;
      }
      return `Tidak cukup bukti ada perbedaan antara dua pengukuran berpasangan menurut uji Wilcoxon: T = ${idn(T, 1)}, z = ${idn(z)}, ${pTxt(p)} (n = ${n}).`;
    }
    case "anova": {
      const { groups = [], F, df1, df2, p, eta2, means = [] } = res;
      const mTxt = groups.map((g, i) => `${g} = ${idn(means[i])}`).join(", ");
      if (sig(p)) {
        return `Ada perbedaan rata-rata yang signifikan antar kelompok (${mTxt}) menurut ANOVA satu arah: F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}, η² = ${idn(eta2, 3)}. Lanjutkan dengan uji post-hoc (mis. Tukey) bila perlu tahu kelompok mana yang berbeda.`;
      }
      return `Tidak cukup bukti ada perbedaan rata-rata antar kelompok (${mTxt}) menurut ANOVA satu arah: F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}, η² = ${idn(eta2, 3)}.`;
    }
    case "paired-t": {
      const { n, meanDiff, t, df, p, d } = res;
      if (sig(p)) {
        return `Ada perbedaan signifikan antara dua pengukuran berpasangan: selisih rata-rata ${idn(meanDiff)}, t(${df}) = ${idn(t)}, ${pTxt(p)}, d = ${idn(d)} (n = ${n} pasangan).`;
      }
      return `Tidak cukup bukti ada perbedaan antara dua pengukuran berpasangan: selisih rata-rata ${idn(meanDiff)}, t(${df}) = ${idn(t)}, ${pTxt(p)} (n = ${n} pasangan).`;
    }
    case "welch": {
      const { groups = ["Kelompok 1", "Kelompok 2"], m1, m2, t, df, p, d } = res;
      if (sig(p)) {
        return `Ada perbedaan signifikan antara ${groups[0]} (rata-rata ${idn(m1)}) dan ${groups[1]} (rata-rata ${idn(m2)}) menurut uji t Welch (tanpa asumsi varians sama): t(${idn(df, 1)}) = ${idn(t)}, ${pTxt(p)}, d = ${idn(d)}.`;
      }
      return `Tidak cukup bukti ada perbedaan antara ${groups[0]} (rata-rata ${idn(m1)}) dan ${groups[1]} (rata-rata ${idn(m2)}) menurut uji t Welch: t(${idn(df, 1)}) = ${idn(t)}, ${pTxt(p)}.`;
    }
    case "anova-posthoc": {
      const { groups = [], F, df1, df2, p, eta2, means: ms = [], pasangan = [] } = res;
      const mTxt = groups.map((g, i) => `${g} = ${idn(ms[i])}`).join(", ");
      const utama = sig(p)
        ? `Ada perbedaan rata-rata signifikan antar kelompok (${mTxt}): F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}, η² = ${idn(eta2, 3)}.`
        : `Tidak cukup bukti ada perbedaan rata-rata antar kelompok (${mTxt}): F(${df1}, ${df2}) = ${idn(F)}, ${pTxt(p)}, η² = ${idn(eta2, 3)}.`;
      const lanjut = pasangan
        .map((x) => `${x.a} vs ${x.b}: selisih ${idn(x.selisih)}, t = ${idn(x.t)}, p Bonferroni = ${idn(x.p, 3)}${x.signifikan ? " (signifikan)" : ""}`)
        .join("; ");
      return `${utama}\n\nUji lanjutan pairwise (koreksi Bonferroni): ${lanjut}.`;
    }
    default:
      return "Hasil sudah dihitung. Periksa tabel di atas.";
  }
}
