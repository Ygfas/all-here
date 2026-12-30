# All Three — baca bahan, hitung data, jaga tenggat

Satu proyek untuk skripsi atau satu mata kuliah. Tanpa akun.

- **Berkas**: unggah PDF, tandai bab (Bab 1–5, Proposal, Jurnal, Lainnya) dan status (Draf/Revisi/Final), tanya isinya — jawaban menyebut nama dokumen dan halaman (kutipan). File lain seperti .docx cukup dicatat sebagai tautan.
- **Bimbingan**: tempel catatan dosen per bab, centang yang sudah dikerjakan, lalu salin ringkasan untuk bimbingan berikutnya.
- **Kutipan**: simpan kutipan penting (penulis, tahun, judul, halaman, sumber, tautan) dengan tag bab, impor referensi dari BibTeX/RIS atau DOI (CrossRef), lalu salin daftar pustaka gaya APA/Chicago/IEEE (per bab atau semua), sitasi dalam teks, atau BibTeX — satu entri per sumber, urut abjad. Tombol **Cek sitasi di PDF** membandingkan pola sitasi (Penulis, Tahun) di teks PDF dengan daftar pustaka.
- **Korpus**: tempel tautan YouTube/TikTok/X atau tautan artikel/jurnal web → server mengambil metadata publik (oEmbed), caption TikTok, teks post X, dan isi artikel HTML (host lokal/privat diblokir, batas 1,5 MB); **cari video YouTube langsung dari tab Korpus (tanpa API key, hasil bisa ditambahkan ke korpus sekali klik)**; teks/transkrip bisa diedit atau ditarik lewat CLI Python (`scripts/riset/fetch.py`), lalu dikonversi jadi dataset di tab Data.
- **Ringkasan (bento)**: kartu ringkasan + log menulis + pintasan + Tanya + cadangan dalam bento grid; skor kesiapan sidang, jumlah revisi terbuka, tenggat aktif, berkas, bab tanpa berkas, dan satu kalimat langkah berikutnya.
- **Checklist**: butir standar struktur skripsi Bab 1–5 (18 butir) yang bisa dicentang; jumlahnya ikut ke Ringkasan, Laporan, dan skor kesiapan.
- **Alur**: outline subbab standar per bab (bisa ditambah/dihapus/dicentang) dan daftar kelengkapan sidang (6 bawaan + tambahan sendiri, tautan opsional); proyek baru bisa dibuat dengan 6 template: skripsi kuantitatif, skripsi kualitatif, metode campuran (mixed), penelitian & pengembangan (R&D), laporan magang/PKL/kerja praktik, atau makalah (3 bab) — beranda menampilkan pratinjau subbab tiap template.
- **Panduan pemula**: 6 langkah pengerjaan dengan status otomatis (Selesai / Langkah aktif / Belum) dari isi proyek dan tombol "Lanjutkan langkah ini", pembantu memilih uji statistik berdasarkan tujuan & asumsi, dan glosarium 16 istilah (bisa dicari). Kartu Ringkasan juga punya tombol "Buka <bagian> →" sesuai langkah berikutnya.
- **Uji kritis**: pemeriksaan naskah heuristik tanpa LLM — klaim tanpa sitasi, klaim sebab-akibat tanpa bukti, kata lemah, paragraf >200 kata, bab kosong, sitasi yang belum ada di daftar pustaka, dan referensi yang belum dikutip — dengan skor 0–100 dan tombol salin daftar perbaikan.
- **Kolaborasi**: link pembimbing (`#s=<token>` — baca semua + komentar) dan link kolaborator (ikut mengubah seperti pemilik), masa berlaku link (permanen/7/30/90 hari), komentar per bagian (Umum/Bimbingan/Berkas/Catatan) dengan status selesai, log aktivitas terbaru, buat/cabut/hapus link (maksimal 20 per proyek, token disimpan sebagai hash SHA-256 dan hanya ditampilkan sekali saat dibuat).
- **Verifikasi pembimbing**: pembimbing (link dosen) bisa menandai catatan bimbingan "Diverifikasi · <nama>" — mahasiswa tetap mencentang selesai, pembimbing yang memverifikasi.
- **Riwayat versi**: simpan kondisi proyek sebagai versi (snapshot) di server (maksimal 20 terbaru), pulihkan versi kapan saja; memulihkan cadangan/versi otomatis menyimpan kondisi sekarang dulu sehingga bisa dibatalkan.
- **Ruang Pembimbing** (`/dosen`): halaman untuk dosen melihat semua proyek yang pernah dibuka lewat link akses di perangkatnya — kesiapan, komentar terbuka, revisi terbuka, revisi siap diverifikasi, milestone berikutnya.
- **Catatan (gaya Obsidian)**: catatan bebas dengan tautan `[[Judul Catatan]]`, backlink "Disebut di", tautan keluar, peta graph SVG, dan tautan ke judul yang belum ada bisa dibuat sekali klik; ikut ke pencarian dan cadangan.
- **Timeline**: milestone skripsi (proposal, bab, sidang) dengan tanggal + status, tombol "Isi template skripsi" (7 milestone mundur dari tanggal sidang), progres bab dari status berkas, ekspor .ics.
- **Laporan bimbingan**: rangkuman siap cetak (kesiapan sidang, progres bab + checklist, milestone, catatan bimbingan, tenggat, berkas, daftar pustaka) — tombol cetak memakai dialog cetak browser untuk disimpan sebagai PDF.
- **Log menulis**: catat jumlah kata + menit hari ini (WIB), streak, grafik 14 hari; tampil di Ringkasan.
- **Cadangan**: unduh seluruh isi proyek (JSON, termasuk kunci edit) dan pulihkan dari file; PDF & CSV lokal tidak ikut.
- **Cari**: kotak cari di sidebar untuk catatan bimbingan, kutipan, tugas, milestone, dan berkas; klik hasil untuk membuka bagiannya.
- **Tab di URL**: `?tab=laporan` (dan tab lain) bisa di-refresh/dibagikan; beranda menampilkan ringkasan tiap proyek (kesiapan, revisi terbuka, milestone berikutnya).
- **Navigasi & onboarding**: sidebar berisi 6 kelompok menu utama (Ringkasan, Bahan, Tulis, Data & Waktu, Bimbingan, Laporan & Sidang) dengan sub-tab di atas konten; proyek kosong menampilkan kartu onboarding 3 langkah (tersimpan di localStorage); beranda punya tombol **Coba proyek demo** (`POST /api/demo` membuat proyek contoh nyata).
- **Konfirmasi & notifikasi**: semua aksi hapus/pulihkan memakai modal konfirmasi di dalam aplikasi (bukan `window.confirm`), hasil aksi muncul sebagai toast; hapus kutipan, catatan, item korpus, dan komentar bisa di-Urungkan.
- **Latihan sidang**: pertanyaan sidang disusun dari kalimat PDF yang diunggah (definisi "X adalah Y" + bank pertanyaan topik), tiap pertanyaan menyebut dokumen dan halaman serta petunjuk kalimat sumbernya, dan daftarnya bisa disalin.
- **Data**: unggah CSV, rapikan dulu (spasi, koma desimal, paksa angka, buang duplikat/baris kosong, isi kosong dengan mean/median/modus, laporan sebelum→sesudah tetap tampil setelah diterapkan, unduh CSV bersih; "Kembalikan data asli" tersedia), lalu pilih uji (dengan pembantu "Bingung pilih uji?" yang merekomendasikan uji dari tujuan, berpasangan/tidak, normalitas, dan homogenitas): deskriptif, Pearson, regresi, uji t, chi-square, **Shapiro-Wilk (normalitas), Levene (homogenitas), Cronbach alpha + validitas item-total, Spearman, Mann-Whitney U, Wilcoxon berpasangan, ANOVA satu arah, uji t berpasangan, uji t Welch, ANOVA + uji lanjutan pairwise (Bonferroni)** — tabel, grafik, dan paragraf interpretasi. Semua dihitung di browser; CSV tidak pernah dikirim ke server.
- **Koding (kualitatif)**: tempel kutipan + kode + tema + sumber, lihat kelompok tema→kode, matriks tema × sumber, dan salin ringkasan Markdown untuk Bab 4. Di atasnya ada **Transkrip audio wawancara (STT)** — unggah rekaman, transkrip otomatis lewat API STT, lalu simpan jadi Catatan (butuh `STT_API_KEY`).
- **Naskah**: editor draf per bab dengan target kata + progres otomatis, penanda "Belum disimpan/Tersimpan", tombol "Simpan & lanjut Bab berikutnya" (plus peringatan bila menutup halaman dengan draf belum tersimpan), **impor file Word `.docx`** (judul Bab I–V dikenali otomatis, langsung tersimpan ke bab masing-masing, lalu diberi skor Uji kritis + tombol ke tab Uji kritis), sisipkan sitasi dari daftar pustaka (APA/Chicago/IEEE), cek sitasi naskah vs daftar pustaka, unduh naskah gabungan .md atau .doc (HTML) atau **.docx asli** lengkap dengan daftar pustaka, plus **Asisten LLM** opsional (parafrase, ringkas, cek argumen lemah, pertanyaan sidang) bila `LLM_API_KEY` diisi.
- **Pertemuan bimbingan**: catat jadwal, agenda, hasil, dan tindak lanjut (otomatis jadi catatan revisi); ekspor jadwal .ics.
- **Komentar YouTube**: di tab Korpus tombol "Ambil komentar" menarik komentar publik video (maks 50 sekali ambil) jadi item korpus.
- **Tenggat**: tempel chat tugas, tanggal seperti "besok", "jumat", "24/12", "5 Januari 2027" dikenali, hasilnya bisa dikoreksi sebelum disimpan, lalu diekspor ke kalender (.ics).
- **Tanya**: satu kotak yang memilih sendiri mau menjawab dari dokumen atau menghitung dari data (bisa diganti manual).

## Jalan di lokal

```bash
npm install
# isi DATABASE_URL di .env (Neon; tabel berprefix at_)
npm run migrate          # ok: 20 tabel
npm run seed             # opsional: proyek contoh "Skripsi — contoh"
npm run dev -- -p 3100   # http://localhost:3100  (port 3000 mesin ini dipakai proses lain)
```

Produksi lokal: `npm run build && npx next start -p 3100`.

## Environment

| Key | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Connection string Neon Postgres |
| `LLM_BASE_URL` | tidak | Default `https://openrouter.ai/api/v1` |
| `STT_API_KEY` | tidak | Kunci API STT (OpenAI/Whisper-compatible) untuk transkrip audio wawancara; `STT_BASE_URL` default `https://api.openai.com/v1`, `STT_MODEL` default `whisper-1` |
| `LLM_API_KEY` | tidak | Jika diisi, jawaban literatur dirangkai LLM (endpoint OpenAI-compatible) dengan sitasi bernomor; jika kosong/gagal → jawaban ekstraktif berupa kutipan halaman teratas |
| `LLM_MODEL` | tidak | Default `openai/gpt-4o-mini` |
| `EMBED_MODEL` | tidak | Default `Xenova/multilingual-e5-small` (dimensi 384, prefix `query:`/`passage:`) |

## Tes & cek

```bash
npm test                     # vitest: 41 file, 281 tes (statistik, naskah, koding, transkrip, dll.)
npm run lint                 # eslint (next core-web-vitals)
node scripts/check-embed.mjs # dim=384, mirip > beda, query terdekat benar
node scripts/check-pdf.mjs path/ke/file.pdf
```

Acuan angka statistik di tes: uji t A=[12,14,15,13,16] vs B=[10,11,13,12,9] → t=3,0, df=8, p=0,017072; korelasi/regresi X=[1..5], Y=[2,4,5,4,5] → r=0,774597, p=0,124027; chi-square [[10,20],[20,10]] → χ²=6,666667, p=0,009823.

## Cara kerja singkat

- **Pemilik** = perangkat yang menyimpan `editKey` di localStorage. Link `#k=<editKey>` memindahkan hak edit ke perangkat lain (hash langsung dibersihkan dari address bar). Link tanpa `#k=` = mode "Hanya lihat": bisa membaca dan bertanya, tidak bisa mengunggah/menghapus/mengubah tugas. Pemilik bisa mengganti nama proyek dan menghapus proyek (`DELETE /api/projects/[id]` `{editKey}` → hapus `at_projects`, semua data anak ikut terhapus lewat cascade; localStorage `at:projects` + dataset ikut dibersihkan). Ikon UI memakai `react-icons/fi`.
- **PDF** (maks 12 MB, 80 halaman) diurai per halaman dengan `pdfjs-dist`, dipecah jadi potongan ±900 karakter (tumpang tindih 150), di-embed di server dengan model e5 kecil, disimpan di `at_chunks.embedding` (jsonb). Pencarian = cosine brute force di Node, 5 potongan teratas. PDF tanpa teks (hasil scan) ditolak dengan pesan jelas.
- **Berkas**: `at_documents` menyimpan `kind` (proposal, bab1..bab5, jurnal, lainnya), `status` (draf/revisi/final), dan `url` (tautan http/https untuk file non-PDF; file aslinya tidak diunggah). Berkas non-PDF dicatat lewat `POST /api/projects/[id]/documents` dengan body JSON (tanpa file), PDF lewat form-data.
- **Bimbingan**: catatan dosen per bab di `at_revisions` (`done`, `done_at`); ringkasan untuk bimbingan berikutnya disusun di browser.
- **Kutipan**: teks + penulis/tahun/judul/halaman/sumber/tautan/bab (`chapter` ∈ Umum/Bab 1–5) di `at_quotes`; daftar pustaka dibentuk di browser oleh `src/lib/kutipan.js` (entri unik per penulis+tahun+judul, urut abjad) dengan gaya APA (default), Chicago, atau IEEE, plus `sitasiDalamTeks` (`(Nama, 2020)` / `(Nama 2020)` / `[n]`) dan filter per bab; `PATCH /api/quotes/[id]` `{editKey, chapter}` untuk memindah bab.
- **Latihan sidang**: `GET /api/projects/[id]/sidang` membaca teks `at_chunks` lalu menyusun pertanyaan dengan `src/lib/sidang.js` (definisi "X adalah Y" + bank pertanyaan topik + cadangan kalimat terpanjang); tanpa LLM dan tanpa tabel baru.
- **Timeline**: milestone di `at_milestones` (`due_at`, `done`, `done_at`, tanggal disimpan 23:59 WIB); status tiap bab dihitung di browser oleh `progresBab` (`src/lib/skripsi.js`: final > revisi > draf) dan label tanggal oleh `labelMilestone` (`src/lib/timeline.js`).
- **Laporan**: `LaporanPanel` merender `dataLaporan` (`src/lib/laporan.js`) lalu `window.print()`; aturan `@media print` di `app/globals.css` menyembunyikan sidebar/tombol (`.no-print`) dan menjadikan kartu putih.
- **Cek sitasi**: `GET /api/projects/[id]/sitasi` mengekstrak sitasi dari teks `at_chunks` (`src/lib/sitasi.js`: "(Penulis, Tahun)", "Penulis (Tahun)", dipisah `;`, `hlm.`), mencocokkan nama pertama + tahun dengan `at_quotes`, hasilnya `tanpaEntri` dan `takDikutip`.
- **Checklist & skor**: `at_checklist` (PK project_id+kind+idx) untuk 18 butir `src/lib/checklist.js`; `skorKesiapan` (`src/lib/siap.js`) = bab final 40 + checklist 20 + revisi 20 + milestone 10 + tenggat terkendali 10 (tugas terlambat −5, maks −10).
- **Log menulis**: `at_logs` (PK project_id+day, upsert per hari WIB); streak & deret 14 hari di `src/lib/log.js`.
- **Cadangan**: `buatBackup`/`rapikanBackup` (`src/lib/backup.js`) + `POST /api/projects/[id]/restore` mengganti judul, tugas, revisi, kutipan, korpus, milestone, checklist, catatan, outline, syarat sidang, dan berkas tautan dalam satu `sql.transaction` (PDF/chunk tidak disentuh; id yang hilang/duplikat dibuat ulang; komentar/link akses/aktivitas tidak ikut).
- **Impor referensi**: `src/lib/referensi.js` parse BibTeX/RIS jadi `{author (penulis pertama), year, title, source, page, url}`; `POST quotes` dengan `referensi: true` + `text: ""` (referensi tanpa kutipan). `GET /api/doi?doi=<DOI>` (`src/lib/doi.js`: `parseDoi`, `crossrefKeReferensi`) mengambil metadata dari CrossRef (timeout 8 detik, 404/422/502) lalu UI menyimpannya lewat `POST quotes`. Ekspor `formatBibTeX(quotes)` (tombol Salin BibTeX).
- **Korpus**: tabel `at_korpus` (url, source youtube|tiktok|x|manual|web, author, title, body ≤20.000, created_at; maks 200 item/proyek) — ikut backup/restore/snapshot. `src/lib/tautan.js`: `deteksiSource` (pola URL YouTube/TikTok/X), `ambilTeksTweet`, `parseTiktokHtml` (caption/penulis dari `__UNIVERSAL_DATA_FOR_REHYDRATION__`), `rapikanKorpusItem`; `src/lib/youtube-cari.js`: `ambilJsonSetelah`, `parseHasilYoutube` (ytInitialData → videoRenderer), `cariVideoYoutube`; API publik `GET /api/youtube/cari?q=2–120&limit=1–8` (fetch HTML hasil YouTube, parse, Cache-Control s-maxage 3600, 502 bila gagal; tanpa API key); UI KorpusPanel: input `Kata kunci video YouTube` + tombol `Cari video` + `Tambah ke korpus` (lewat endpoint korpus/ambil); `src/lib/halaman.js`: `urlPublik` + `ipPrivat` (guard SSRF: hanya http/https port 80/443, tolak localhost/IP privat/link-local/metadata), `ekstrakTeksHalaman` (og/meta, `<article>`/`<main>`, paragraf, fallback meta description, potong 20.000); API `POST /api/projects/[id]/korpus` (batch 1–20, juga target `--kirim` CLI), `POST /api/projects/[id]/korpus/ambil` (`{editKey, urls[]}` 1–10 → YouTube/X/TikTok oEmbed + fallback halaman TikTok, artikel web lewat fetch SSRF-safe dengan redirect manual maks 3 & cek DNS, timeout 8 dtk, respons ≤512 KB oEmbed / ≤1,5 MB halaman, balas `{created, gagal[]}`; semua gagal → 400), `PATCH|DELETE /api/korpus/[id]`. UI `KorpusPanel` di tab Korpus + tombol "Jadikan CSV di Data" (mengisi dataset lokal `korpus`).
- **Pembersih CSV**: `src/lib/clean.js` `rapikanData(dataset, opsi)` murni di browser (trim, koma desimal → angka, paksa angka per kolom, buang baris kosong/duplikat, isi kosong hapus/mean/median/modus) → laporan `{totalAwal, sisaBaris, duplikat, kosong, nonAngka, diisi, kolomAngkaBaru}`; DataPanel punya pratinjau, Terapkan, Kembalikan data asli, Unduh CSV (`Papa.unparse`).
- **Cari**: `cariProyek` (`src/lib/cari.js`) filter di browser atas revisi/kutipan/tugas/milestone/berkas/catatan.
- **Template proyek**: `POST /api/projects` `{title, template}` dengan `template` ∈ `kuantitatif` (alias lama `skripsi`), `kualitatif`, `mixed`, `rnd`, `magang`, `makalah`, atau kosong (`null`) = proyek kosong; nilai lain → 400. Isi dari `src/lib/template.js` (`templateProyek`, `idTemplate`, `infoTemplate`): kuantitatif = 5 tugas, 4 milestone ±14/30/60/120 hari, 16 outline, 6 syarat sidang, 3 catatan; kualitatif = bab 3 wawancara/triangulasi + catatan Pedoman Wawancara, Kerangka Koding, Catatan Lapangan; mixed = integrasi kuantitatif+kualitatif; rnd = spesifikasi produk, validasi ahli, uji coba; magang = profil instansi, uraian kegiatan, 6 kelengkapan magang; makalah = bab 1–3 saja, 2 milestone, 4 tugas, tanpa syarat sidang, catatan Daftar Pustaka.
- **Uji kritis & panduan**: `src/lib/kritis.js` (`analisisKritis({naskah, quotes, chapters})` → `{skor, totalKata, temuan, ringkas}`; heuristik tanpa LLM, bab mengikuti outline proyek kecuali kosong → bab1–bab5); `src/lib/panduan.js` (`LANGKAH_PANDUAN` 6 langkah, `GLOSARIUM` 16 istilah, `rekomendasiUji({tujuan, pasangan, normal, homogen})` → `{id, label, alasan, cekAsumsi, alternatif}`, `labelUji`). UI: tab `panduan` (grup Ringkasan) `PanduanPanel` + tab `kritis` (grup Tulis) `KritisPanel`; `PilihUji` dipakai di `PanduanPanel` dan di `<details>` "Bingung pilih uji?" pada `DataPanel`.
- **Alur**: `at_outline` (chapter bab1..bab5, title, done) dan `at_admin` (title, url, done); template & validasi di `src/lib/alur.js`; API `POST projects/[id]/outline`, `PATCH|DELETE outline/[id]`, `POST projects/[id]/admin`, `PATCH|DELETE admin/[id]`.
- **Kolaborasi**: `at_shares` (token = SHA-256 hash 64 hex sebagai PK, role `dosen`|`editor`, label, revoked, `expires_at` nullable; token mentah 32 hex hanya dikembalikan sekali saat `POST shares` dan link memakai token mentah; migrasi `migrate.mjs` meng-hash token lama berpanjang 32), `at_comments` (target, author_role, author_name, body, resolved/resolved_at), `at_activity` (actor_role, actor_name, aksi); `canEdit` menerima editKey pemilik ATAU token share `editor` aktif (`hashToken` + `shareAktif`: tidak dicabut & belum kedaluwarsa), `peranKunci` → `{role, label}`; API `GET|POST projects/[id]/shares` (owner; GET butuh `?editKey=`, item berisi hash token sebagai id + expiresAt), `GET /api/shares/[id]` publik (hash token mentah; kembalikan `expired`), `PATCH|DELETE /api/shares/[id]` (owner; terima token mentah atau hash via `getShareByIdEither`). Halaman membaca hash `#s=<token>` (disimpan di localStorage `at:akses`), badge Pemilik/Kolaborator/Pembimbing/Hanya lihat, reload otomatis saat hash `#k=`/`#s=` ditempel di address bar, dan menolak share yang `revoked`/`expired`. `GET projects/[id]` tidak pernah memuat daftar share/token. Jawaban latihan sidang disimpan di localStorage `at:sidang:<id>`.
- **Verifikasi & versi**: `at_revisions` punya `verified/verified_by/verified_at` (alur: `POST /api/revisions/[id]/verify` `{shareToken, verified}` — hanya role `dosen`); `at_snapshots` (id, label, `ringkas` jsonb jumlah item, `data` jsonb = hasil `buatBackup(project, null)`, created_at; maksimal 20 per proyek lewat `pruneSnapshots`); `src/lib/versi.js` `simpanVersi()` dipakai saat simpan versi manual, restore cadangan (`Otomatis sebelum pulihkan cadangan`), dan restore versi (`Otomatis sebelum pulihkan versi`); API `GET|POST projects/[id]/snapshots`, `DELETE /api/snapshots/[id]`, `POST /api/snapshots/[id]/restore`; id unik saat restore dipusatkan di `src/lib/pemulihan.js` (`siapkanDataRestore`). `/dosen` membaca `at:akses` lalu `GET /api/shares/<token>` + `GET /api/projects/<id>` per proyek.
- **Catatan**: `at_notes` (title, body ≤20.000 karakter, created_at, updated_at); `parseTautan` + `petaCatatan` (`src/lib/catatan.js`) mencocokkan `[[Judul]]` case-insensitive ke judul catatan dan menghasilkan simpul/sisi/backlink/belumAda; peta digambar SVG lingkaran di `NotesPanel` (klik node untuk membuka). API: `POST /api/projects/[id]/notes`, `PATCH|DELETE /api/notes/[id]`.
- **Statistik lanjutan**: `src/lib/statlanjut.js` (`shapiroWilk` Royston/AS R94, `levene`, `cronbachAlpha`, `spearman`, `mannWhitney`, `wilcoxon`, `anova`, `pairedTTest`, `welchTTest`, `postHocBonferroni`) dijalankan lewat `runSpec` + paragraf `interpret`; UI DataPanel menambah pilihan uji dan input (kolom angka, checkbox butir reliabilitas, kelompok+nilai, dua kolom berpasangan). Nilai acuan diuji terhadap scipy (`tests/statlanjut.test.js`).
- **Koding**: tabel `at_codes` (code, quote, source, theme, created_at); `src/lib/koding.js` (`rapikanKode`, `ringkasKoding`, `matriksKoding`, `formatKodingMarkdown`); API `POST /api/projects/[id]/codes`, `PATCH|DELETE /api/codes/[id]`; panel `KodingPanel` di tab Koding.
- **Naskah & asisten**: tabel `at_naskah` (PK project_id+chapter, body ≤300.000, target kata, updated_at); `src/lib/naskah.js` (`hitungKata`, `ringkasNaskah`, `sisipTeks`, `cekSitasiNaskah`, `formatNaskahMarkdown`, `naskahKeHtml` — ekspor menyertakan daftar pustaka bila quotes ada); `src/lib/docx.js` (`pecahBabDocx` untuk impor teks Word ke bab1–bab5/umum, `buatDocxNaskah` → Blob .docx asli via paket `docx`); API `PUT /api/projects/[id]/naskah`, `POST /api/projects/[id]/docx` (form-data `editKey`+`file` .docx ≤5 MB → `mammoth.extractRawText` + `pecahBabDocx`, balas `{teks, adaJudul, bab}`), `POST /api/projects/[id]/asisten` (`{editKey, aksi, teks}`; butuh `LLM_API_KEY`, 400 bila belum diisi, 403 tanpa hak edit; `AKSI_ASISTEN` di `llm.js`: parafrase/ringkas/cek-argumen/pertanyaan-sidang); UI `NaskahPanel` di tab Naskah (impor Word → simpan semua bab via PUT → skor Uji kritis awal + tombol "Buka Uji kritis"; tombol Unduh .docx).
- **Pertemuan**: tabel `at_pertemuan` (date_at, agenda, hasil, tindak_lanjut, created_at); `src/lib/pertemuan.js` (`barisTindakLanjut`, `rapikanPertemuan`, `pertemuanKeIcsItems`); API `POST /api/projects/[id]/pertemuan` (tindak lanjut jadi revisi chapter umum), `PATCH|DELETE /api/pertemuan/[id]`; UI `PertemuanPanel` di tab Bimbingan + ekspor .ics.
- **Komentar YouTube**: `src/lib/komentar.js` (`cariKonteksWatch`, `parseKomentar`) + `POST /api/projects/[id]/korpus/komentar` `{editKey, url, maks 1–100}` (fetch watch page → youtubei/v1/next, paginasi maks 10 halaman, simpan komentar sebagai item korpus). Hanya YouTube; TikTok/X tidak didukung.
- **Kutipan file**: panel Kutipan bisa memuat file `.bib/.ris` ke kotak impor dan mengunduh `daftar-pustaka.bib`; `referensi.js` (+ `petakanOpenAlex`, `petakanCrossref`, `cariReferensi(q, {limit, fetchImpl})` — OpenAlex dulu, fallback Crossref, timeout 8 dtk, hasil dirapikan ke bentuk referensi lalu didedupe `saringReferensiBaru`) + API publik `GET /api/referensi/cari?q=2–120&limit=1–10` (header Cache-Control s-maxage 3600; 502 bila OpenAlex & Crossref gagal; tanpa API key); UI KutipanPanel: input `Kata kunci referensi` + tombol `Cari referensi` + daftar hasil + tombol `Tambah` (POST quotes `referensi:true`).
- **Layout**: sidebar kiri + konten kanan lebar penuh (`max-w-[1600px]`); tab Ringkasan memakai bento grid 12 kolom (Ringkasan 5 + Log 4 + Pintasan 3; Tanya 7 + Cadangan 5 di xl).
- **Ringkasan**: angka dan kalimat langkah berikutnya dihitung di browser oleh `src/lib/skripsi.js` (fungsi murni, tabelnya diuji di `tests/skripsi.test.js`).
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
- `shortcut: berkas non-PDF hanya katalog + tautan di at_documents; belum ada upload file asli ke object storage (R2/Blob)`.
- `shortcut: bab dianggap "ada berkas" bila ada dokumen ber-kind bab itu; belum mensyaratkan status final`.
- Daftar pustaka memakai format APA dasar (penulis ditulis apa adanya, tanpa inisial/DOI otomatis); periksa ulang sebelum dikumpulkan ke kampus.
- `shortcut: pertanyaan sidang dari heuristik teks PDF (pola kalimat + kata kunci), bukan LLM; sambungkan LLM saat LLM_API_KEY tersedia`.
- `shortcut: cek sitasi hanya mengenali pola (Penulis, Tahun) dan Penulis (Tahun) dan mencocokkan nama keluarga pertama + tahun; sitasi format lain atau nama yang ditulis berbeda tidak dikenali`.
- Laporan bimbingan memakai dialog cetak browser (bukan file PDF dari server); hasil cetak mengikuti pengaturan margin printer.
- `shortcut: impor BibTeX/RIS hanya membaca field dasar (author, year/date, title, journal/booktitle/publisher, pages, url, doi) dan mengambil penulis pertama; entri dengan kurung bersarang atau format aneh bisa terlewat`.
- `shortcut: impor DOI mengambil penulis pertama + judul/container-title/halaman/tahun dari CrossRef saja (tanpa membedakan artikel/buku/prosiding) dan tanpa rate limit — jangan dipakai sebagai proxy DOI publik sebelum ada batas per IP`.
- `shortcut: gaya Chicago & IEEE disederhanakan (tanpa inisial penulis IEEE, tanpa edisi/penerbit lengkap Chicago); periksa ulang sebelum dikumpulkan ke kampus`.
- `shortcut: sitasi dalam teks memakai nama keluarga pertama + tahun saja (et al./& dipotong); nomor IEEE mengikuti urutan daftar pustaka yang sedang difilter`. 
- `shortcut: log menulis satu angka per hari (WIB) — mencatat ulang menimpa angka hari itu; cadangan berisi kunci edit jadi jangan dibagikan`.
- `shortcut: restore menimpa isi proyek dari cadangan dan tidak memulihkan file PDF asli/chunk maupun CSV lokal`.
- `shortcut: pencarian hanya atas data proyek yang sudah dimuat di browser (bukan isi teks PDF)`.
- `shortcut: tautan catatan hanya mencocokkan judul catatan lain (belum blok/heading/file), body tampil apa adanya (tanpa render Markdown) dan peta digambar lingkaran sederhana; judul ganda dipakai yang pertama`.
- `shortcut: link pembimbing/kolaborator adalah bearer token di URL (#s=); siapa pun pemegang link bisa akses sampai dicabut/kedaluwarsa, token tersimpan di localStorage perangkat itu, maksimal 20 link per proyek; server hanya menyimpan hash token sehingga link hanya tampil sekali saat dibuat (kalau lupa, buat link baru lalu cabut yang lama)`.
- `shortcut: versi/snapshot disimpan di server sebagai JSON (tanpa file PDF asli & CSV lokal) dan tidak memuat komentar/link akses/aktivitas; memulihkan versi mengembalikan checklist, outline, catatan, dll. tetapi status verifikasi revisi kembali false`.
- `shortcut: jadwal/pertemuan bimbingan belum ada — pakai milestone Timeline + catatan Bimbingan dulu`.
- `shortcut: cadangan & restore tidak memuat komentar, link akses, dan log aktivitas; restore juga tidak menghapus ketiganya`.
- `shortcut: jawaban latihan sidang hanya di localStorage browser (hilang bila data browser dibersihkan)`.
- `shortcut: Shapiro-Wilk memakai aproksimasi Royston untuk 3–5.000 data; validitas item-total Cronbach memakai signifikansi p (belum tabel r); uji lanjutan ANOVA memakai pairwise t + koreksi Bonferroni (bukan Tukey HSD), regresi berganda belum ada`.
- `shortcut: komentar YouTube dibatasi 50–100 per ambil lewat innertube tanpa login dan bisa berubah/dibatasi YouTube; komentar TikTok/X tidak didukung`.
- `shortcut: asisten LLM butuh LLM_API_KEY, tanpa rate limit per IP, hasil parafrase/ringkasan wajib dicek manual`.
- `shortcut: ekspor .doc adalah HTML berformat Word; ekspor .docx asli memakai paket docx; impor .docx hanya file .docx ≤5 MB (file .doc lama harus disimpan ulang sebagai .docx), pemetaan judul "BAB I–V" heuristik regex dan teks sebelum BAB I masuk tab Umum; Word targets sync manual`.
- `shortcut: pencarian referensi memakai OpenAlex/Crossref (bukan Google Scholar; metadata bisa kurang lengkap/tanpa abstrak, OpenAlex bisa membatasi 429 → fallback Crossref); DOI lookup tetap lewat Crossref`.
- `shortcut: cari video YouTube membaca HTML hasil pencarian (`var ytInitialData = `) tanpa API key — bisa berubah/dibatasi YouTube; transkrip YouTube tetap tidak diambil server (pakai CLI Python); komentar TikTok butuh signature a_bogus (belum didukung)`.
- `shortcut: koding kualitatif hanya tema→kode→kutipan (tanpa kode warna/relasi antar-kode)`.
- `shortcut: transkrip audio STT butuh STT_API_KEY (OpenAI/Whisper-compatible), batas 20 MB/request (Vercel body ~4,5 MB — di Vercel perlu upload langsung/presigned untuk audio besar), file tidak disimpan di server; tanpa key tombol transkrip balas 400`.
- `shortcut: impor tautan: metadata oEmbed publik YouTube/TikTok/X + caption TikTok dari halaman watch + artikel HTML umum (regex parser, bukan reader-mode penuh; halaman yang butuh login/JavaScript gagal); transkrip YouTube tidak diambil server (pakai CLI Python scripts/riset/fetch.py; butuh youtube_transcript_api atau yt-dlp); X hanya teks post publik; cek DNS sebelum fetch (TOCTOU rebinding tetap mungkin, upgrade dengan fetch berbasis IP terverifikasi bila perlu)`.
- `shortcut: ambil tautan dibatasi 10 URL sekali jalan, 200 item korpus per proyek, body ≤20.000 karakter; transkrip sangat panjang dipecah manual`.
- `shortcut: pembersih CSV hanya aturan dasar (trim, duplikat, kosong, angka, mean/median/modus); tidak mendeteksi outlier atau typo domain`.
- `shortcut: template makalah memakai kunci bab1–bab3 agar kompatibel dengan progres outline; tidak ada bab 4–5 kosong`.
- `shortcut: uji kritis berbasis kata kunci & sitasi sederhana (tanpa LLM) — hasil indikatif, bisa false positive; tambahkan analisis semantik bila perlu`.
- `shortcut: pembantu pilih uji hanya menyarankan uji yang tersedia di aplikasi (belum ada Kruskal-Wallis); tetap cek asumsi & konsultasi pembimbing`.

## Riset tautan dari laptop (opsional, Python)

`scripts/riset/fetch.py` (stdlib; integrasi `youtube_transcript_api`/`yt-dlp` opsional) menarik metadata + teks/transkrip lalu bisa mengirim langsung ke API korpus:

```bash
python scripts/riset/fetch.py --selftest
python scripts/riset/fetch.py "https://youtu.be/VIDEO_ID" "https://x.com/user/status/ID" --json
python scripts/riset/fetch.py "https://youtu.be/VIDEO_ID" --kirim http://localhost:3100 <projectId> <editKey>
```

Tanpa `youtube_transcript_api`/`yt-dlp`, video YouTube tetap tersimpan dengan judul + penulis saja; tempel transkrip manual di tab Korpus.

## Deploy (Vercel)

Set env `DATABASE_URL` (dan opsional `LLM_*`), jalankan `npm run migrate` sekali ke database produksi, lalu deploy seperti Next.js biasa. `next.config.mjs` menandai `pdfjs-dist`, `@huggingface/transformers`, dan `onnxruntime-node` sebagai `serverExternalPackages` supaya worker/binary-nya tidak dibundel Turbopack.

## Struktur

```
app/                 layout, globals.css (tema glass × neumorph), page.js, p/[id]/page.js, dosen/page.js, api/...
src/lib/             db, auth, http, ids, csv, stat, statlanjut, interpret, router, run, deadline, ics, retrieval, pdf, embed, llm, local, skripsi, kutipan, doi, tautan, komentar, clean, koding, naskah, pertemuan, sidang, timeline, laporan, sitasi, checklist, siap, log, referensi, cari, backup, catatan, alur, kolab, template, pemulihan, snapshot, versi, kritis, panduan, halaman, docx, youtube-cari
src/components/      ui, umpan (modal konfirmasi + toast), PilihUji, KritisPanel, PanduanPanel, TanyaBox, BimbinganPanel, PertemuanPanel, BahanPanel, KorpusPanel, KodingPanel, NaskahPanel, DataPanel, HasilUji, TenggatPanel, Ringkasan, KutipanPanel, SidangPanel, TimelinePanel, LaporanPanel, ChecklistPanel, NotesPanel, AlurPanel, KolaborasiPanel, LogBox, BackupBox, Pintasan, HasilCari
tests/               41 file tes vitest
scripts/             migrate.mjs, seed.mjs, check-embed.mjs, check-pdf.mjs, lib/pdf-fixture.mjs, riset/fetch.py
docs/screenshots/    hasil capture REA (desktop, mobile, 390px)
```
