"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { copyText, findProject, getDataset, saveProject } from "@/lib/local.js";
import TanyaBox from "@/components/TanyaBox.jsx";
import BahanPanel from "@/components/BahanPanel.jsx";
import DataPanel from "@/components/DataPanel.jsx";
import TenggatPanel from "@/components/TenggatPanel.jsx";
import { Badge, NeuButton } from "@/components/ui.jsx";

const HASH_KEY = /^#k=([0-9a-f]{32})$/;

export default function WorkspacePage() {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [editKey, setEditKey] = useState(null);
  const [dataset, setDatasetState] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [titleErr, setTitleErr] = useState("");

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
    if (!key) {
      const m = window.location.hash.match(HASH_KEY);
      if (m) {
        key = m[1];
        history.replaceState(null, "", window.location.pathname);
      }
    }
    setEditKey(key);
    setDatasetState(getDataset(id));
    load();
  }, [id, load]);

  useEffect(() => {
    if (project && editKey) saveProject({ id, title: project.title, editKey });
  }, [project, editKey, id]);

  async function salin(teks, label) {
    const ok = await copyText(teks);
    setNote(ok ? `${label} tersalin.` : "Gagal menyalin. Salin manual dari address bar.");
    setTimeout(() => setNote(""), 2500);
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
    return <main className="mx-auto max-w-6xl px-4 py-16 text-sm text-slate-500">Memuat…</main>;
  }

  if (!project) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <p className="text-slate-700">{error || "Proyek tidak ditemukan."}</p>
        <Link href="/" className="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:underline">
          ← Kembali ke beranda
        </Link>
      </main>
    );
  }

  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:py-10">
      <header className="glass flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link href="/" className="text-xs font-semibold text-slate-500 hover:text-slate-800">
            ← All Three
          </Link>
          {editingTitle ? (
            <form onSubmit={simpanJudul} className="mt-1 flex flex-wrap items-center gap-2">
              <input
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                maxLength={120}
                autoFocus
                aria-label="Nama proyek"
                className="field min-w-0 px-3 py-1.5 text-lg font-bold text-slate-900"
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
              <h1 className="truncate text-xl font-bold text-slate-900 sm:text-2xl">{project.title}</h1>
              {editKey && (
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(project.title);
                    setTitleErr("");
                    setEditingTitle(true);
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Ubah nama
                </button>
              )}
            </div>
          )}
          {titleErr && <p className="mt-1 text-xs text-red-600">{titleErr}</p>}
          <p className="mt-1 text-xs text-slate-500">
            {project.documents.length} dokumen · {project.tasks.length} tugas
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={editKey ? "indigo" : "slate"}>{editKey ? "Pemilik" : "Hanya lihat"}</Badge>
          <NeuButton onClick={() => salin(`${origin}/p/${id}`, "Link bagikan")}>Salin link</NeuButton>
          {editKey && (
            <NeuButton onClick={() => salin(`${origin}/p/${id}#k=${editKey}`, "Link edit")}>
              Salin link edit
            </NeuButton>
          )}
        </div>
      </header>
      {note && <p className="px-1 text-sm text-slate-600">{note}</p>}

      <TanyaBox projectId={id} dataset={dataset} />

      <div className="grid gap-4 lg:grid-cols-3">
        <BahanPanel projectId={id} documents={project.documents} editKey={editKey} onChanged={load} />
        <DataPanel projectId={id} dataset={dataset} setDataset={setDatasetState} />
        <TenggatPanel projectId={id} tasks={project.tasks} editKey={editKey} onChanged={load} />
      </div>

      <p className="px-1 pt-2 text-xs leading-relaxed text-slate-500">
        Tanpa akun. Link bagikan membuka mode baca dan tanya untuk siapa pun yang memegangnya. Link edit memindahkan
        hak edit ke perangkat lain yang membukanya. Data CSV tetap di browser ini dan tidak pernah dikirim ke server.
      </p>
    </main>
  );
}
