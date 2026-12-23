# All Three — baca bahan, hitung data, jaga tenggat

Satu proyek untuk skripsi atau satu mata kuliah. Tanpa akun.

- **Bahan**: unggah PDF, tanya isinya, jawaban menyebut nama dokumen dan halaman (kutipan).
- **Data**: unggah CSV, pilih uji (deskriptif, korelasi Pearson, regresi linear, uji t independen, chi-square), dapat tabel, grafik, dan paragraf interpretasi. Semua dihitung di browser; CSV tidak pernah dikirim ke server.
- **Tenggat**: tempel chat tugas, tanggal seperti "besok", "jumat", "24/12", "5 Januari 2027" dikenali, hasilnya bisa dikoreksi sebelum disimpan, lalu diekspor ke kalender (.ics).
- **Tanya**: satu kotak yang memilih sendiri mau menjawab dari dokumen atau menghitung dari data (bisa diganti manual).

## Jalan di lokal

```bash
npm install
# isi DATABASE_URL di .env (Neon; tabel berprefix at_)
npm run migrate          # ok: 4 tabel
npm run seed             # opsional: proyek contoh "Skripsi — contoh"
npm run dev -- -p 3100   # http://localhost:3100  (port 3000 mesin ini dipakai proses lain)
```

Produksi lokal: `npm run build && npx next start -p 3100`.

## Environment

| Key | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Connection string Neon Postgres |
| `LLM_BASE_URL` | tidak | Default `https://openrouter.ai/api/v1` |
| `LLM_API_KEY` | tidak | Jika diisi, jawaban literatur dirangkai LLM (endpoint OpenAI-compatible) dengan sitasi bernomor; jika kosong/gagal → jawaban ekstraktif berupa kutipan halaman teratas |
| `LLM_MODEL` | tidak | Default `openai/gpt-4o-mini` |
| `EMBED_MODEL` | tidak | Default `Xenova/multilingual-e5-small` (dimensi 384, prefix `query:`/`passage:`) |

## Tes & cek

```bash
npm test                     # vitest: csv, stat, interpret, router, deadline, ics, retrieval, llm, pdf, auth (58 tes)
node scripts/check-embed.mjs # dim=384, mirip > beda, query terdekat benar
node scripts/check-pdf.mjs path/ke/file.pdf
```

Acuan angka statistik di tes: uji t A=[12,14,15,13,16] vs B=[10,11,13,12,9] → t=3,0, df=8, p=0,017072; korelasi/regresi X=[1..5], Y=[2,4,5,4,5] → r=0,774597, p=0,124027; chi-square [[10,20],[20,10]] → χ²=6,666667, p=0,009823.

## Cara kerja singkat

- **Pemilik** = perangkat yang menyimpan `editKey` di localStorage. Link `#k=<editKey>` memindahkan hak edit ke perangkat lain (hash langsung dibersihkan dari address bar). Link tanpa `#k=` = mode "Hanya lihat": bisa membaca dan bertanya, tidak bisa mengunggah/menghapus/mengubah tugas.
- **PDF** (maks 12 MB, 80 halaman) diurai per halaman dengan `pdfjs-dist`, dipecah jadi potongan ±900 karakter (tumpang tindih 150), di-embed di server dengan model e5 kecil, disimpan di `at_chunks.embedding` (jsonb). Pencarian = cosine brute force di Node, 5 potongan teratas. PDF tanpa teks (hasil scan) ditolak dengan pesan jelas.
- **Statistik** jalan di browser dengan `jstat` untuk p-value; sumber logika di `src/lib/stat.js`, `interpret.js`, `router.js`, `run.js`.
- **Dataset** disimpan di localStorage `at:dataset:<projectId>` (maks 1,5 MB; lebih dari itu hanya di memori).
- **Tenggat** disimpan di Neon (`at_tasks`), waktu relatif dihitung dengan WIB tetap (UTC+7).

## Batasan MVP

- Tanpa rate limit di `POST /ask` dan `POST /documents`: jangan pasang `LLM_API_KEY` di deployment publik sebelum ada pembatasan per IP.
- Uji t mengasumsikan varians kelompok sama; belum ada uji asumsi (normalitas/homogenitas). Selalu periksa ulang hasil sebelum dikutip di skripsi.
- `shortcut: cosine brute force di Node atas seluruh chunk proyek; pindah ke pgvector + HNSW saat melewati ~20k chunk`.
- `shortcut: upload PDF lewat route handler; Vercel membatasi body ~4,5 MB, jadi di Vercel pakai PDF kecil dulu atau tambahkan upload langsung (presigned)`.
- OCR belum ada; PDF hasil scan ditolak.
- Dataset CSV hanya hidup di browser pemilik (tidak ikut link bagikan).

## Deploy (Vercel)

Set env `DATABASE_URL` (dan opsional `LLM_*`), jalankan `npm run migrate` sekali ke database produksi, lalu deploy seperti Next.js biasa. `next.config.mjs` menandai `pdfjs-dist`, `@huggingface/transformers`, dan `onnxruntime-node` sebagai `serverExternalPackages` supaya worker/binary-nya tidak dibundel Turbopack.

## Struktur

```
app/                 layout, globals.css (tema glass × neumorph), page.js, p/[id]/page.js, api/...
src/lib/             db, auth, http, ids, csv, stat, interpret, router, run, deadline, ics, retrieval, pdf, embed, llm, local
src/components/      ui, TanyaBox, BahanPanel, DataPanel, HasilUji, TenggatPanel
tests/               10 file tes vitest
scripts/             migrate.mjs, seed.mjs, check-embed.mjs, check-pdf.mjs, lib/pdf-fixture.mjs
docs/screenshots/    hasil capture REA (desktop, mobile, 390px)
```
