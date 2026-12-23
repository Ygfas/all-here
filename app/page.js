"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getProjects, saveProject } from "@/lib/local.js";
import { GlassCard, Notice, PrimaryButton } from "@/components/ui.jsx";

const FITUR = [
  {
    judul: "Bahan",
    isi: "Unggah PDF slide, jurnal, atau bab buku. Tanya isinya, lalu buka kutipan yang dipakai sebagai jawaban lengkap dengan nama dokumen dan halaman.",
  },
  {
    judul: "Data",
    isi: "Unggah CSV, pilih uji (korelasi, regresi, uji t, chi-square, deskriptif), dan dapat tabel plus paragraf interpretasi. Semua dihitung di browser, file tidak dikirim ke server.",
  },
  {
    judul: "Tenggat",
    isi: "Tempel chat atau catatan tugas. Baris seperti “makalah besok jam 23.59” jadi tugas bertanggal yang bisa dikoreksi, disimpan, dan diekspor ke kalender (.ics).",
  },
];

export default function Home() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [projects, setProjects] = useState([]);

  useEffect(() => setProjects(getProjects()), []);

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
        body: JSON.stringify({ title: nama }),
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

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:py-16">
      <p className="text-sm font-bold tracking-tight text-indigo-700">All Three</p>
      <h1 className="mt-2 text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
        Bahan, data, dan tenggat kuliah di satu tempat.
      </h1>
      <p className="mt-3 text-base leading-relaxed text-slate-600">
        Biasanya skripsi mandek karena tiga hal: bahan yang menumpuk dan lupa isinya, data yang belum diuji, dan
        tenggat yang cuma nongkrong di chat grup. Taruh ketiganya di satu proyek, tanpa perlu daftar akun.
      </p>

      <GlassCard className="mt-8">
        <form onSubmit={buat}>
          <label htmlFor="nama-proyek" className="block text-sm font-semibold text-slate-800">
            Mulai proyek baru
          </label>
          <p className="mt-1 text-sm text-slate-600">Satu proyek untuk satu mata kuliah, satu skripsi, atau satu makalah.</p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              id="nama-proyek"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
              placeholder="mis. Skripsi: pengaruh jam belajar terhadap nilai"
              className="field min-w-0 flex-1 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400"
            />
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

      {projects.length > 0 && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold text-slate-700">Proyek di perangkat ini</h2>
          <ul className="mt-2 space-y-2">
            {projects.map((p) => (
              <li key={p.id} className="neu flex items-center justify-between gap-3 p-3">
                <Link href={`/p/${p.id}`} className="min-w-0 truncate text-sm font-semibold text-slate-800 hover:text-indigo-700">
                  {p.title || "(tanpa nama)"}
                </Link>
                <Link href={`/p/${p.id}`} className="shrink-0 text-xs font-semibold text-indigo-600 hover:underline">
                  Buka
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-10 space-y-4">
        {FITUR.map((f) => (
          <div key={f.judul} className="flex gap-4">
            <div className="neu mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-indigo-700">
              {f.judul[0]}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">{f.judul}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.isi}</p>
            </div>
          </div>
        ))}
      </section>

      <p className="mt-10 text-xs leading-relaxed text-slate-500">
        Perlu internet untuk memuat halaman, mengunggah PDF, dan menyimpan tugas. Hitungan statistik dan ekspor
        kalender tetap jalan di browser.
      </p>
    </main>
  );
}
