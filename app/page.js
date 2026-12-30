"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  FiActivity,
  FiAlertTriangle,
  FiArrowRight,
  FiBarChart2,
  FiBookOpen,
  FiCheckSquare,
  FiClock,
  FiCompass,
  FiEdit3,
  FiFileText,
  FiFlag,
  FiHelpCircle,
  FiList,
  FiMessageSquare,
  FiPlay,
  FiPrinter,
  FiUsers,
} from "react-icons/fi";
import { getProjects, saveProject } from "@/lib/local.js";
import { skorKesiapan } from "@/lib/siap.js";
import { labelMilestone } from "@/lib/timeline.js";
import { TEMPLATES, infoTemplate } from "@/lib/template.js";
import { Badge, GlassCard, Notice, PrimaryButton } from "@/components/ui.jsx";

const FITUR = [
  {
    judul: "Berkas",
    icon: FiFileText,
    isi: "Unggah PDF slide, jurnal, atau bab buku lalu tandai bab dan statusnya (draf, revisi, final). File lain seperti .docx cukup dicatat sebagai tautan. Tanya isi PDF, lalu buka kutipan jawaban lengkap dengan nama dokumen dan halaman.",
  },
  {
    judul: "Bimbingan",
    icon: FiMessageSquare,
    isi: "Tempel catatan dosen per bab, centang yang sudah dikerjakan, lalu salin ringkasan untuk bimbingan berikutnya.",
  },
  {
    judul: "Timeline",
    icon: FiFlag,
    isi: "Tandai target proposal, tiap bab, dan sidang sebagai milestone; progres bab dihitung dari status berkas dan bisa diekspor ke kalender (.ics).",
  },
  {
    judul: "Checklist",
    icon: FiCheckSquare,
    isi: "Butir standar struktur skripsi per bab (latar belakang sampai saran) yang bisa dicentang, dengan skor kesiapan sidang di Ringkasan.",
  },
  {
    judul: "Laporan",
    icon: FiPrinter,
    isi: "Buka rangkuman siap cetak — progres bab, milestone, catatan bimbingan, tenggat, berkas, daftar pustaka — lalu cetak atau simpan sebagai PDF.",
  },
  {
    judul: "Kutipan",
    icon: FiBookOpen,
    isi: "Simpan kutipan penting beserta penulis, tahun, dan halaman, impor referensi BibTeX/RIS atau DOI, lalu salin daftar pustaka APA/Chicago/IEEE.",
  },
  {
    judul: "Catatan",
    icon: FiEdit3,
    isi: "Tulis catatan bebas dan hubungkan dengan [[Judul Catatan]] seperti Obsidian — backlink dan peta graph antar catatan membantu brainstorming ide skripsi.",
  },
  {
    judul: "Panduan",
    icon: FiCompass,
    isi: "Panduan pemula 6 langkah untuk semua jurusan: pilih metode, ikuti alur, buka glosarium istilah, dan pakai pembantu memilih uji statistik.",
  },
  {
    judul: "Uji kritis",
    icon: FiAlertTriangle,
    isi: "Periksa naskah tanpa LLM: sorot klaim tanpa sitasi, klaim sebab-akibat tanpa bukti, kata lemah, paragraf panjang, dan bab kosong — lengkap dengan skor dan daftar perbaikan.",
  },
  {
    judul: "Alur",
    icon: FiList,
    isi: "Outline subbab standar tiap bab plus daftar kelengkapan sidang (transkrip, pengesahan, bebas plagiasi, slide) yang bisa dicentang dan ditambah sendiri.",
  },
  {
    judul: "Kolaborasi",
    icon: FiUsers,
    isi: "Buat link pembimbing (baca + komentar) dan link kolaborator (ikut edit) tanpa akun; komentar per bagian, tandai selesai, dan lihat log aktivitas.",
  },
  {
    judul: "Log menulis",
    icon: FiActivity,
    isi: "Catat jumlah kata harian, lihat streak dan grafik 14 hari, dan cadangkan seluruh isi proyek sebagai file JSON.",
  },
  {
    judul: "Latihan sidang",
    icon: FiHelpCircle,
    isi: "Buat daftar pertanyaan sidang dari PDF yang diunggah, buka petunjuk kalimat sumbernya, lalu salin pertanyaan untuk latihan dengan teman.",
  },
  {
    judul: "Data",
    icon: FiBarChart2,
    isi: "Unggah CSV, pilih uji (korelasi, regresi, uji t, chi-square, deskriptif), dan dapat tabel plus paragraf interpretasi. Semua dihitung di browser, file tidak dikirim ke server.",
  },
  {
    judul: "Tenggat",
    icon: FiClock,
    isi: "Tempel chat atau catatan tugas. Baris seperti “makalah besok jam 23.59” jadi tugas bertanggal yang bisa dikoreksi, disimpan, dan diekspor ke kalender (.ics).",
  },
];

export default function Home() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [template, setTemplate] = useState("kuantitatif");
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState([]);
  const [ringkas, setRingkas] = useState({});
  const infoTerpilih = template ? infoTemplate(template) : null;

  useEffect(() => {
    const list = getProjects();
    setProjects(list);
    let batal = false;
    (async () => {
      const out = {};
      await Promise.all(
        list.slice(0, 20).map(async (p) => {
          try {
            const res = await fetch(`/api/projects/${p.id}`);
            if (!res.ok) return;
            const data = await res.json();
            out[p.id] = {
              skor: skorKesiapan(data).skor,
              revisi: data.revisions.filter((r) => !r.done).length,
              milestone: data.milestones.find((m) => !m.done) ?? null,
            };
          } catch {
            // abaikan proyek yang gagal dimuat
          }
        }),
      );
      if (!batal) setRingkas(out);
    })();
    return () => {
      batal = true;
    };
  }, []);

  async function buat(e) {
    e.preventDefault();
    const nama = title.trim();
    if (!nama) {
      setError("Isi nama proyek dulu.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nama, template: template || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal membuat proyek.");
        return;
      }
      saveProject({ id: data.id, title: data.title, editKey: data.editKey });
      router.push(`/p/${data.id}`);
    } catch {
      setError("Tidak bisa menghubungi server.");
    } finally {
      setBusy(false);
    }
  }

  async function cobademo() {
    setError("");
    setDemoBusy(true);
    try {
      const res = await fetch("/api/demo", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal membuat proyek demo.");
        return;
      }
      saveProject({ id: data.id, title: data.title, editKey: data.editKey });
      router.push(`/p/${data.id}?tab=ringkasan#k=${data.editKey}`);
    } catch {
      setError("Tidak bisa menghubungi server.");
    } finally {
      setDemoBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/75 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 ring-1 ring-indigo-100">
            All Three · workspace skripsi
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-4xl lg:text-[3.25rem]">
            Bahan, data, dan{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-cyan-600 bg-clip-text text-transparent">
              tenggat kuliah
            </span>{" "}
            di satu tempat.
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Skripsi, tesis, laporan magang/PKL, penelitian pengembangan, atau makalah — untuk semua jurusan. Bahan, data,
            naskah, dan tenggat ada di satu proyek, tanpa perlu daftar akun.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <PrimaryButton type="button" onClick={cobademo} disabled={demoBusy}>
              <FiPlay className="mr-1.5 inline h-4 w-4" /> {demoBusy ? "Menyiapkan demo…" : "Coba proyek demo"}
            </PrimaryButton>
            <a href="#mulai" className="neu-btn inline-flex items-center px-4 py-2.5 text-sm font-semibold text-slate-700">
              Mulai proyek sendiri
            </a>
          </div>
          {error && (
            <div className="mt-3 max-w-xl">
              <Notice>{error}</Notice>
            </div>
          )}
        </div>
        <div className="lg:col-span-5">
          <div className="glass overflow-hidden p-2">
            <Image
              src="/screenshots/workspace-desktop.png"
              width={1422}
              height={1154}
              alt="Tampilan workspace All Three: ringkasan proyek, berkas, dan tenggat"
              className="h-auto w-full rounded-[1.25rem]"
              priority
            />
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Untuk siapa">
        <div className="neu p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Kuantitatif</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">Bersihkan CSV & uji statistik</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Shapiro-Wilk, Levene, Cronbach, ANOVA, Mann-Whitney, dan lainnya — semua di browser, data tidak diunggah.
          </p>
        </div>
        <div className="neu p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Kualitatif</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">Transkrip, koding, dan tema</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Transkrip audio wawancara, kelompok tema→kode, matriks tema × sumber, ringkasan Markdown Bab 4.
          </p>
        </div>
        <div className="neu p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Lintas jurusan</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">R&D, magang/PKL, metode campuran</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Enam template karya siap pakai, panduan pemula 6 langkah, glosarium istilah, dan uji kritis naskah.
          </p>
        </div>
        <div className="neu p-4">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Dosen pembimbing</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">Ruang pembimbing tanpa akun</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Buka link dari mahasiswa, beri komentar, verifikasi revisi, dan pantau kesiapan sidang di /dosen.
          </p>
        </div>
      </section>

      <div className="mt-10 grid gap-4 lg:grid-cols-12 lg:items-start">
        <GlassCard id="mulai" className="lg:col-span-5 scroll-mt-6">
          <form onSubmit={buat}>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              Mulai proyek baru
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              Satu proyek untuk satu mata kuliah, satu skripsi, atau satu makalah.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <input
                id="nama-proyek"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                placeholder="mis. Skripsi: pengaruh jam belajar terhadap nilai"
                className="field min-w-0 w-full px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400"
              />
              <label htmlFor="template-proyek" className="text-sm font-semibold text-slate-800">
                Template
              </label>
              <select
                id="template-proyek"
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="field min-w-0 w-full px-4 py-3 text-sm text-slate-900"
              >
                {TEMPLATES.map((tid) => (
                  <option key={tid} value={tid}>
                    {infoTemplate(tid).label}
                  </option>
                ))}
                <option value="">Kosong — mulai dari nol</option>
              </select>
              {infoTerpilih ? (
                <div className="neu p-3 text-xs leading-relaxed text-slate-600">
                  <p className="text-sm font-semibold text-slate-900">{infoTerpilih.label}</p>
                  <p className="mt-0.5 text-slate-500">Cocok untuk: {infoTerpilih.untuk}</p>
                  <p className="mt-1">{infoTerpilih.deskripsi}</p>
                  <details className="mt-2">
                    <summary className="cursor-pointer font-semibold text-indigo-700">
                      Lihat isi template ({infoTerpilih.outline} subbab, {infoTerpilih.catatan.length} catatan)
                    </summary>
                    <ul className="mt-1.5 space-y-0.5">
                      {infoTerpilih.bab.map((b) => (
                        <li key={b.chapter}>
                          <span className="font-semibold text-slate-700">{b.label}</span> ({b.jumlah}): {b.judul.join(", ")}
                        </li>
                      ))}
                    </ul>
                    <p className="mt-1.5">
                      Catatan: {infoTerpilih.catatan.join(", ")}. {infoTerpilih.tugas} tugas, {infoTerpilih.milestone} milestone
                      {infoTerpilih.admin > 0 ? `, ${infoTerpilih.admin} butir kelengkapan` : ""}.
                    </p>
                  </details>
                </div>
              ) : (
                <p className="text-xs leading-relaxed text-slate-600">
                  Proyek kosong tanpa outline, milestone, atau catatan awal — isi sendiri semuanya.
                </p>
              )}
              <PrimaryButton type="submit" disabled={busy} className="shrink-0">
                {busy ? "Membuat…" : "Mulai proyek"}
              </PrimaryButton>
            </div>
            {error && (
              <div className="mt-3">
                <Notice>{error}</Notice>
              </div>
            )}
          </form>
        </GlassCard>

        <section className="lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-slate-900">Proyek di perangkat ini</h2>
            {projects.length > 0 && (
              <span className="chip bg-indigo-100 text-indigo-700">{projects.length} proyek</span>
            )}
          </div>
          {projects.length > 0 ? (
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {projects.map((p) => {
                const r = ringkas[p.id];
                const ms = r?.milestone;
                return (
                  <li
                    key={p.id}
                    className="neu group flex flex-col gap-2 p-4 transition duration-150 hover:-translate-y-0.5 hover:shadow-[8px_8px_18px_rgba(148,163,184,0.32),-6px_-6px_16px_rgba(255,255,255,0.95)]"
                  >
                    <Link
                      href={`/p/${p.id}`}
                      className="min-w-0 truncate text-base font-semibold text-slate-800 transition-colors group-hover:text-indigo-700"
                    >
                      {p.title || "(tanpa nama)"}
                    </Link>
                    {r && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={r.skor >= 80 ? "green" : r.skor >= 50 ? "amber" : "red"}>
                          Kesiapan {r.skor}%
                        </Badge>
                        <Badge tone={r.revisi ? "amber" : "slate"}>{r.revisi} revisi terbuka</Badge>
                        {ms && (
                          <Badge tone="cyan">
                            {ms.title}: {labelMilestone(ms.due_at, false, Date.now()).teks}
                          </Badge>
                        )}
                      </div>
                    )}
                    <Link href={`/p/${p.id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline">
                      Buka <FiArrowRight className="h-3 w-3" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="neu mt-2 p-3 text-sm text-slate-500">
              Belum ada proyek di perangkat ini. Mulai dari formulir di samping.
            </p>
          )}
        </section>
      </div>

      <section className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {FITUR.map((f) => {
          const Ikon = f.icon;
          return (
            <div
              key={f.judul}
              className="neu group p-5 transition duration-150 hover:-translate-y-0.5 hover:shadow-[8px_8px_18px_rgba(148,163,184,0.3),-6px_-6px_16px_rgba(255,255,255,0.95)]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-cyan-50 text-indigo-700 ring-1 ring-indigo-100 transition-colors group-hover:from-indigo-600 group-hover:to-cyan-600 group-hover:text-white">
                  <Ikon className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-bold text-slate-900">{f.judul}</h2>
              </div>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{f.isi}</p>
            </div>
          );
        })}
      </section>

      <p className="mt-10 text-xs leading-relaxed text-slate-500">
        Perlu internet untuk memuat halaman, mengunggah PDF, dan menyimpan tugas. Hitungan statistik dan ekspor
        kalender tetap jalan di browser.
      </p>
    </main>
  );
}
