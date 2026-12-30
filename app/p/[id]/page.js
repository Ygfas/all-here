"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiAlertTriangle,
  FiArrowLeft,
  FiBarChart2,
  FiBookOpen,
  FiCheckSquare,
  FiClock,
  FiCalendar,
  FiCompass,
  FiCopy,
  FiCpu,
  FiEdit2,
  FiEdit3,
  FiFileText,
  FiFlag,
  FiGrid,
  FiHelpCircle,
  FiLink,
  FiList,
  FiMessageSquare,
  FiPrinter,
  FiSearch,
  FiTag,
  FiTrash2,
  FiType,
  FiUsers,
} from "react-icons/fi";
import { copyText, findProject, getAkses, getDataset, removeProject, saveAkses, saveDataset, saveProject } from "@/lib/local.js";
import { cariProyek } from "@/lib/cari.js";
import { ringkasChecklist } from "@/lib/checklist.js";
import { progresOutline } from "@/lib/alur.js";
import { ringkasKomentar } from "@/lib/kolab.js";
import TanyaBox from "@/components/TanyaBox.jsx";
import BimbinganPanel from "@/components/BimbinganPanel.jsx";
import BahanPanel from "@/components/BahanPanel.jsx";
import ChecklistPanel from "@/components/ChecklistPanel.jsx";
import NotesPanel from "@/components/NotesPanel.jsx";
import DataPanel from "@/components/DataPanel.jsx";
import TenggatPanel from "@/components/TenggatPanel.jsx";
import KutipanPanel from "@/components/KutipanPanel.jsx";
import SidangPanel from "@/components/SidangPanel.jsx";
import TimelinePanel from "@/components/TimelinePanel.jsx";
import LaporanPanel from "@/components/LaporanPanel.jsx";
import Ringkasan from "@/components/Ringkasan.jsx";
import AlurPanel from "@/components/AlurPanel.jsx";
import KolaborasiPanel from "@/components/KolaborasiPanel.jsx";
import LogBox from "@/components/LogBox.jsx";
import BackupBox from "@/components/BackupBox.jsx";
import Pintasan from "@/components/Pintasan.jsx";
import HasilCari from "@/components/HasilCari.jsx";
import KorpusPanel from "@/components/KorpusPanel.jsx";
import KodingPanel from "@/components/KodingPanel.jsx";
import NaskahPanel from "@/components/NaskahPanel.jsx";
import PertemuanPanel from "@/components/PertemuanPanel.jsx";
import KritisPanel from "@/components/KritisPanel.jsx";
import PanduanPanel from "@/components/PanduanPanel.jsx";
import { Badge, NeuButton, Notice } from "@/components/ui.jsx";
import { useKonfirmasi } from "@/components/umpan.jsx";

const HASH_KEY = /^#k=([0-9a-f]{32})$/;
const HASH_SHARE = /^#s=([0-9a-f]{32})$/;
const TAB_IDS = [
  "ringkasan",
  "panduan",
  "bimbingan",
  "berkas",
  "korpus",
  "checklist",
  "alur",
  "catatan",
  "koding",
  "naskah",
  "kritis",
  "data",
  "tenggat",
  "timeline",
  "kutipan",
  "laporan",
  "sidang",
  "kolaborasi",
];

const GRUP = [
  { id: "ringkasan", label: "Ringkasan", icon: FiGrid, tabs: ["ringkasan", "panduan"] },
  { id: "bahan", label: "Bahan", icon: FiBookOpen, tabs: ["berkas", "korpus", "kutipan", "catatan"] },
  { id: "tulis", label: "Tulis", icon: FiEdit3, tabs: ["naskah", "kritis", "koding", "alur", "checklist"] },
  { id: "analisis", label: "Data & Waktu", icon: FiBarChart2, tabs: ["data", "tenggat", "timeline"] },
  { id: "bimbingan", label: "Bimbingan", icon: FiMessageSquare, tabs: ["bimbingan", "kolaborasi"] },
  { id: "laporan", label: "Laporan & Sidang", icon: FiPrinter, tabs: ["laporan", "sidang"] },
];

export default function WorkspacePage() {
  const { id } = useParams();
  const router = useRouter();
  const [project, setProject] = useState(null);
  const [editKey, setEditKey] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [dosenToken, setDosenToken] = useState(null);
  const [shareRole, setShareRole] = useState(null);
  const [shareLabel, setShareLabel] = useState("");
  const [dataset, setDatasetState] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [tab, setTab] = useState("ringkasan");
  const [q, setQ] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [titleErr, setTitleErr] = useState("");
  const [ingatTab, setIngatTab] = useState({});
  const [onboard, setOnboard] = useState(true);
  const { konfirmasi, dialog } = useKonfirmasi();

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/projects/${id}`);
      if (!res.ok) {
        setError("Proyek tidak ditemukan.");
        return;
      }
      setProject(await res.json());
    } catch {
      setError("Tidak bisa menghubungi server.");
    } finally {
      setLoaded(true);
    }
  }, [id]);

  useEffect(() => {
    let key = findProject(id)?.editKey ?? null;
    let owner = Boolean(key);
    const tabUrl = new URLSearchParams(window.location.search).get("tab");
    if (tabUrl && TAB_IDS.includes(tabUrl)) setTab(tabUrl);
    if (!key) {
      const m = window.location.hash.match(HASH_KEY);
      if (m) {
        key = m[1];
        owner = true;
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
    }
    setEditKey(key);
    setIsOwner(owner);
    setDatasetState(getDataset(id));
    load();
    (async () => {
      let tok = null;
      const m2 = window.location.hash.match(HASH_SHARE);
      if (m2) {
        tok = m2[1];
        history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      if (!tok && !owner) tok = getAkses(id);
      if (!tok) return;
      try {
        const res = await fetch(`/api/shares/${tok}`);
        if (!res.ok) return;
        const info = await res.json();
        if (info.projectId !== id || info.revoked || info.expired) return;
        saveAkses(id, tok);
        setShareLabel(info.label || "");
        if (info.role === "dosen" && !owner) {
          setShareRole("dosen");
          setDosenToken(tok);
        } else if (info.role === "editor" && !owner) {
          setShareRole("editor");
          setEditKey(tok);
        }
      } catch {
        // abaikan; mode hanya-lihat tetap jalan
      }
    })();
  }, [id, load]);

  useEffect(() => {
    if (project && editKey && isOwner) saveProject({ id, title: project.title, editKey });
  }, [project, editKey, isOwner, id]);

  // Menempel link #k= / #s= di address bar saat halaman sudah terbuka hanya mengubah hash (tanpa reload).
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash;
      if (HASH_KEY.test(h) || HASH_SHARE.test(h)) window.location.reload();
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function pilihTab(next) {
    const gLama = GRUP.find((g) => g.tabs.includes(tab));
    const gBaru = GRUP.find((g) => g.tabs.includes(next));
    if (gLama && gBaru && gLama.id !== gBaru.id) {
      setIngatTab((m) => ({ ...m, [gLama.id]: tab, [gBaru.id]: next }));
    }
    setTab(next);
    const url = next === "ringkasan" ? window.location.pathname : `${window.location.pathname}?tab=${next}`;
    history.replaceState(null, "", url);
  }

  useEffect(() => {
    try {
      if (localStorage.getItem(`at:onboard:${id}`)) setOnboard(false);
    } catch {
      // localStorage tidak tersedia → onboarding tampil
    }
  }, [id]);

  function tutupOnboarding() {
    try {
      localStorage.setItem(`at:onboard:${id}`, "1");
    } catch {
      // abaikan
    }
    setOnboard(false);
  }

  async function salin(teks, label) {
    const ok = await copyText(teks);
    setNote(ok ? `${label} tersalin.` : "Gagal menyalin. Salin manual dari address bar.");
    setTimeout(() => setNote(""), 2500);
  }

  async function hapusProyek() {
    if (
      !(await konfirmasi("Semua berkas, catatan, dan riwayat di server ikut terhapus dan tidak bisa dikembalikan.", {
        judul: `Hapus proyek “${project.title}”?`,
        label: "Hapus proyek",
      }))
    ) {
      return;
    }
    setError("");
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Gagal menghapus proyek.");
        return;
      }
      removeProject(id);
      router.push("/");
    } catch {
      setError("Tidak bisa menghubungi server.");
    }
  }

  async function simpanJudul(e) {
    e.preventDefault();
    setTitleErr("");
    const title = titleDraft.trim();
    if (!title) {
      setTitleErr("Nama proyek tidak boleh kosong.");
      return;
    }
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ editKey, title }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setTitleErr(data.error || "Gagal menyimpan nama.");
        return;
      }
      setProject((p) => ({ ...p, title: data.title }));
      setEditingTitle(false);
    } catch {
      setTitleErr("Tidak bisa menghubungi server.");
    }
  }

  if (!loaded) {
    return <main className="mx-auto w-full max-w-[1600px] px-4 py-16 text-sm text-slate-500 sm:px-6 lg:px-8">Memuat…</main>;
  }

  if (!project) {
    return (
      <main className="mx-auto w-full max-w-2xl px-4 py-16">
        <p className="text-slate-700">{error || "Proyek tidak ditemukan."}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">
          ← Kembali ke beranda
        </Link>
      </main>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const revisiTerbuka = project.revisions.filter((r) => !r.done).length;
  const tenggatAktif = project.tasks.filter((t) => !t.done && t.due_at != null).length;
  const cek = ringkasChecklist(project.checklist);
  const progresAlur = progresOutline(project.outline);
  const komentar = ringkasKomentar(project.comments);
  const labelPeranSaya = isOwner
    ? "Pemilik"
    : editKey
      ? `Kolaborator${shareLabel ? ` · ${shareLabel}` : ""}`
      : shareRole === "dosen"
        ? `Pembimbing${shareLabel ? ` · ${shareLabel}` : ""}`
        : "Hanya lihat";
  const tabs = [
    { id: "ringkasan", label: "Ringkasan", icon: FiGrid },
    { id: "panduan", label: "Panduan", icon: FiCompass },
    { id: "bimbingan", label: "Bimbingan", icon: FiMessageSquare, info: revisiTerbuka || null },
    { id: "berkas", label: "Berkas", icon: FiFileText, info: project.documents.length || null },
    { id: "korpus", label: "Korpus", icon: FiLink, info: (project.korpus ?? []).length || null },
    { id: "checklist", label: "Checklist", icon: FiCheckSquare, info: `${cek.selesai}/${cek.total}` },
    { id: "alur", label: "Alur", icon: FiList, info: `${progresAlur.selesai}/${progresAlur.total}` },
    { id: "catatan", label: "Catatan", icon: FiEdit3, info: project.notes.length || null },
    { id: "koding", label: "Koding", icon: FiTag, info: (project.codes ?? []).length || null },
    { id: "naskah", label: "Naskah", icon: FiType, info: project.naskah?.reduce((s, n) => s + String(n.body ?? "").trim().split(/\s+/).filter(Boolean).length, 0) || null },
    { id: "kritis", label: "Uji kritis", icon: FiAlertTriangle },
    { id: "data", label: "Data", icon: FiBarChart2 },
    { id: "tenggat", label: "Tenggat", icon: FiClock, info: tenggatAktif || null },
    {
      id: "timeline",
      label: "Timeline",
      icon: FiFlag,
      info: project.milestones.filter((m) => !m.done).length || null,
    },
    { id: "kutipan", label: "Kutipan", icon: FiBookOpen, info: project.quotes.length || null },
    { id: "laporan", label: "Laporan", icon: FiPrinter },
    { id: "sidang", label: "Latihan sidang", icon: FiHelpCircle },
    { id: "kolaborasi", label: "Kolaborasi", icon: FiUsers, info: komentar.terbuka || null },
  ];
  const petaTab = Object.fromEntries(tabs.map((t) => [t.id, t]));
  const grupAktif = GRUP.find((g) => g.tabs.includes(tab)) ?? GRUP[0];
  const infoGrup = (g) => {
    let total = 0;
    let ada = false;
    for (const tid of g.tabs) {
      const v = petaTab[tid]?.info;
      if (typeof v === "number") {
        total += v;
        ada = true;
      }
    }
    return ada ? total : null;
  };
  const bukaGrup = (g) => {
    const target = ingatTab[g.id] ?? (g.tabs.includes(tab) ? tab : g.tabs[0]);
    setQ("");
    pilihTab(target);
  };
  const kosong =
    project.documents.length === 0 &&
    project.quotes.length === 0 &&
    (project.codes ?? []).length === 0 &&
    project.revisions.length === 0 &&
    !(project.naskah ?? []).some((n) => String(n.body ?? "").trim());
  const mencari = q.trim().length >= 2;

  return (
    <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
        <aside className="glass area-scroll p-5 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:w-64 lg:shrink-0 lg:overflow-y-auto">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-indigo-700">
            <FiArrowLeft className="h-3.5 w-3.5" /> All Three
          </Link>
          <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">Proyek</p>
          {shareRole && (
            <Link href="/dosen" className="mt-1 block text-xs font-semibold text-indigo-600 hover:underline">
              Ruang Pembimbing
            </Link>
          )}
          {editingTitle ? (
            <form onSubmit={simpanJudul} className="mt-1 flex flex-wrap items-center gap-2">
              <input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                maxLength={120}
                autoFocus
                aria-label="Nama proyek"
                className="field min-w-0 px-3 py-1.5 text-base font-bold text-slate-900"
              />
              <NeuButton type="submit" className="!px-3 !py-1.5">
                Simpan
              </NeuButton>
              <button
                type="button"
                onClick={() => setEditingTitle(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Batal
              </button>
            </form>
          ) : (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="min-w-0 break-words text-xl font-bold leading-tight tracking-tight text-slate-900">{project.title}</h1>
              {editKey && (
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(project.title);
                    setTitleErr("");
                    setEditingTitle(true);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                >
                  <FiEdit2 className="h-3 w-3" /> Ubah nama
                </button>
              )}
            </div>
          )}
          {titleErr && <p className="mt-1 text-xs text-red-600">{titleErr}</p>}
          <p className="mt-1 text-xs text-slate-500">
            {project.documents.length} berkas · {project.tasks.length} tugas · {revisiTerbuka} revisi terbuka
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge tone={editKey ? (isOwner ? "indigo" : "amber") : shareRole === "dosen" ? "cyan" : "slate"}>
              {labelPeranSaya}
            </Badge>
            <NeuButton onClick={() => salin(`${origin}/p/${id}`, "Link bagikan")} className="!px-3 !py-1.5 text-xs">
              <FiCopy className="mr-1 inline h-3.5 w-3.5" /> Salin link
            </NeuButton>
            {isOwner && (
              <NeuButton onClick={() => salin(`${origin}/p/${id}#k=${editKey}`, "Link edit")} className="!px-3 !py-1.5 text-xs">
                <FiCopy className="mr-1 inline h-3.5 w-3.5" /> Salin link edit
              </NeuButton>
            )}
          </div>
          {note && <Notice tone="info" className="mt-2 text-xs">{note}</Notice>}
          {error && <Notice className="mt-2 text-xs">{error}</Notice>}

          <div className="relative mt-4">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari di proyek…"
              aria-label="Cari di proyek"
              className="field w-full py-1.5 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400"
            />
          </div>

          <nav
            aria-label="Bagian proyek"
            className="area-scroll mt-3 flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0"
          >
            {GRUP.map((g) => {
              const aktif = !mencari && grupAktif.id === g.id;
              const Ikon = g.icon;
              const info = infoGrup(g);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => bukaGrup(g)}
                  aria-current={aktif ? "page" : undefined}
                  className={`${aktif ? "btn-primary" : "neu-btn"} flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition lg:w-full ${
                    aktif ? "" : "text-slate-700 hover:text-indigo-700"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Ikon className="h-4 w-4 shrink-0" />
                    {g.label}
                  </span>
                  {info != null && (
                    <span className={`chip ${aktif ? "bg-white/25 text-white" : "bg-slate-200/80 text-slate-700"}`}>
                      {info}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {isOwner && (
            <button
              type="button"
              onClick={hapusProyek}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 ring-1 ring-red-200 transition hover:bg-red-50"
            >
              <FiTrash2 className="h-3.5 w-3.5" /> Hapus proyek
            </button>
          )}
        </aside>

        <div className="min-w-0 flex-1 space-y-4">
          {mencari ? (
            <HasilCari
              query={q.trim()}
              hasil={cariProyek(project, q)}
              onPilih={(tabId) => {
                setQ("");
                pilihTab(tabId);
              }}
            />
          ) : (
            <>
              {onboard && editKey && kosong && tab === "ringkasan" && (
                <section className="glass p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-bold tracking-tight text-slate-900">
                        Selamat datang — mulai dalam 3 langkah
                      </h2>
                      <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
                        Proyek ini masih kosong. Ikuti langkah singkat berikut; semuanya bisa diubah kapan saja.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={tutupOnboarding}
                      className="text-xs font-semibold text-slate-500 hover:text-indigo-700"
                    >
                      Mengerti, sembunyikan
                    </button>
                  </div>
                  <ol className="mt-4 grid gap-3 sm:grid-cols-3">
                    <li className="neu p-4">
                      <p className="text-xs font-bold text-indigo-600">1 · Rencana</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">Lihat alur & checklist</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Template sudah mengisi 16 subbab, milestone, dan syarat sidang.
                      </p>
                      <button
                        type="button"
                        onClick={() => pilihTab("alur")}
                        className="neu-btn mt-2 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Buka Alur
                      </button>
                    </li>
                    <li className="neu p-4">
                      <p className="text-xs font-bold text-indigo-600">2 · Bahan</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">Unggah PDF & simpan kutipan</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Tanya isi PDF dengan sitasi halaman, atau tempel tautan ke Korpus.
                      </p>
                      <button
                        type="button"
                        onClick={() => pilihTab("berkas")}
                        className="neu-btn mt-2 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Buka Berkas
                      </button>
                    </li>
                    <li className="neu p-4">
                      <p className="text-xs font-bold text-indigo-600">3 · Tulis</p>
                      <p className="mt-1 text-sm font-semibold text-slate-900">Mulai draf bab & analisis</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        Tulis naskah per bab, hitung statistik di browser, catat bimbingan.
                      </p>
                      <button
                        type="button"
                        onClick={() => pilihTab("naskah")}
                        className="neu-btn mt-2 px-3 py-1.5 text-xs font-semibold text-slate-700"
                      >
                        Buka Naskah
                      </button>
                    </li>
                  </ol>
                </section>
              )}
              {grupAktif.tabs.length > 1 && (
                <div
                  role="tablist"
                  aria-label={`Menu ${grupAktif.label}`}
                  className="area-scroll -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
                >
                  {grupAktif.tabs.map((tid) => {
                    const t = petaTab[tid];
                    const Ikon = t.icon;
                    const aktif = tab === tid;
                    return (
                      <button
                        key={tid}
                        type="button"
                        role="tab"
                        aria-selected={aktif}
                        onClick={() => pilihTab(tid)}
                        className={`${aktif ? "btn-primary" : "neu-btn"} inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold ${
                          aktif ? "" : "text-slate-700 hover:text-indigo-700"
                        }`}
                      >
                        <Ikon className="h-4 w-4" />
                        {t.label}
                        {t.info != null && (
                          <span className={`chip ${aktif ? "bg-white/25 text-white" : "bg-slate-200/80 text-slate-700"}`}>
                            {t.info}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
              {tab === "ringkasan" && (
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="lg:col-span-7 xl:col-span-5">
                    <Ringkasan project={project} onPilih={pilihTab} petaTab={petaTab} className="h-full" />
                  </div>
                  <div className="lg:col-span-5 xl:col-span-4">
                    <LogBox projectId={id} logs={project.logs} editKey={editKey} onChanged={load} className="h-full" />
                  </div>
                  <div className="lg:col-span-12 xl:col-span-3">
                    <Pintasan project={project} onPilih={pilihTab} className="h-full" />
                  </div>
                  <div className="lg:col-span-7">
                    <TanyaBox projectId={id} dataset={dataset} className="h-full" />
                  </div>
                  <div className="lg:col-span-5">
                    <BackupBox project={project} editKey={editKey} onChanged={load} className="h-full" />
                  </div>
                </div>
              )}
              {tab === "panduan" && (
                <PanduanPanel
                  project={project}
                  adaDataset={Boolean(dataset)}
                  petaTab={petaTab}
                  onPilihTab={pilihTab}
                />
              )}
              {tab === "bimbingan" && (
                <div className="space-y-4">
                  <BimbinganPanel
                    projectId={id}
                    title={project.title}
                    revisions={project.revisions}
                    editKey={editKey}
                    dosenToken={dosenToken}
                    onChanged={load}
                  />
                  <PertemuanPanel
                    projectId={id}
                    pertemuan={project.pertemuan ?? []}
                    editKey={editKey}
                    onChanged={load}
                  />
                </div>
              )}
              {tab === "berkas" && (
                <BahanPanel projectId={id} documents={project.documents} editKey={editKey} onChanged={load} />
              )}
              {tab === "korpus" && (
                <KorpusPanel
                  projectId={id}
                  korpus={project.korpus ?? []}
                  editKey={editKey}
                  onChanged={load}
                  onDataset={(ds) => {
                    setDatasetState(ds);
                    saveDataset(id, ds);
                    pilihTab("data");
                  }}
                />
              )}
              {tab === "checklist" && (
                <ChecklistPanel projectId={id} checklist={project.checklist} editKey={editKey} onChanged={load} />
              )}
              {tab === "alur" && (
                <AlurPanel projectId={id} outline={project.outline} admin={project.admin} editKey={editKey} onChanged={load} />
              )}
              {tab === "catatan" && <NotesPanel projectId={id} notes={project.notes} editKey={editKey} onChanged={load} />}
              {tab === "koding" && (
                <KodingPanel projectId={id} codes={project.codes ?? []} editKey={editKey} onChanged={load} />
              )}
              {tab === "naskah" && (
                <NaskahPanel projectId={id} project={project} editKey={editKey} onChanged={load} onKeTab={pilihTab} />
              )}
              {tab === "kritis" && <KritisPanel project={project} onKeTab={pilihTab} />}
              {tab === "data" && <DataPanel projectId={id} dataset={dataset} setDataset={setDatasetState} />}
              {tab === "tenggat" && (
                <TenggatPanel projectId={id} tasks={project.tasks} editKey={editKey} onChanged={load} />
              )}
              {tab === "timeline" && (
                <TimelinePanel
                  projectId={id}
                  milestones={project.milestones}
                  documents={project.documents}
                  editKey={editKey}
                  onChanged={load}
                />
              )}
              {tab === "kutipan" && (
                <KutipanPanel projectId={id} quotes={project.quotes} editKey={editKey} onChanged={load} />
              )}
              {tab === "laporan" && <LaporanPanel project={project} />}
              {tab === "sidang" && <SidangPanel projectId={id} hasPdf={project.documents.some((d) => d.chunks > 0)} />}
              {tab === "kolaborasi" && (
                <KolaborasiPanel
                  projectId={id}
                  comments={project.comments}
                  activity={project.activity}
                  editKey={editKey}
                  isOwner={isOwner}
                  dosenToken={dosenToken}
                  shareRole={shareRole}
                  shareLabel={shareLabel}
                  onChanged={load}
                />
              )}
            </>
          )}

          <p className="no-print px-1 pt-2 text-xs leading-relaxed text-slate-500">
            Tanpa akun. Link bagikan membuka mode baca untuk siapa pun yang memegangnya. Link edit memindahkan hak edit
            pemilik; link pembimbing (tab Kolaborasi) bisa membaca semua dan berkomentar, link kolaborator bisa ikut
            mengubah — keduanya bisa dicabut. Data CSV tetap di browser ini dan tidak pernah dikirim ke server.
          </p>
        </div>
      </div>
      {dialog}
    </main>
  );
}
