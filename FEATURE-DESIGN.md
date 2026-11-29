# Lorekeeper — Rancangan Fitur Studio

**Versi:** 1.0 · **Status:** Aktif — sumber kebenaran untuk pengembangan Studio
**Cakupan:** fitur Writing Studio dan editor cerita/bab. Tidak mengubah
identitas visual; untuk tampilan, `DESIGN-SPEC.md` tetap acuan.

> Dokumen ini menjawab pertanyaan "apa yang dibangun berikutnya di Studio, dan
> seperti apa bentuknya". Setiap fitur punya masalah, perilaku, spesifikasi
> desain, kriteria selesai, dan konsep React yang dilatih. Bila dokumen ini
> berselisih dengan kode, dokumen yang menang; bila berselisih dengan perilaku
> yang sudah berjalan, perilaku yang menang.

---

## 0. Konteks

### 0.1 Kondisi Studio saat ini

Studio berisi 11 halaman, ±3.100 baris:

| Halaman | Berkas | Fungsi |
|---|---|---|
| Creations | `creations.jsx` | Indeks semua karya |
| Writing Studio | `writing-studio.jsx` | Daftar cerita + draft |
| Story editor | `story-editor.jsx` | Metadata cerita + daftar bab |
| Chapter editor | `chapter-editor.jsx` | Permukaan menulis bab |
| Worlds | `worlds.jsx` | Indeks universe |
| Create universe | `create-universe.jsx` | Form universe baru |
| World detail | `world-detail.jsx` | Ringkasan satu universe |
| Encyclopedia | `encyclopedia.jsx` | Entri lore |
| Lore editor | `lore-editor.jsx` | Editor entri lore |
| Timeline | `timeline.jsx` | Kronologi event |
| RPG Studio | `campaigns.jsx` | Kampanye tabletop |

Layanan data (`src/services/mock-api.js`): `storyService`, `chapterService`,
`creatorService`, `universeService`, `loreService`, `eventService`,
`campaignService`, `libraryService`. Semuanya CRUD ke localStorage dengan
`SEED_VERSION` sebagai penjaga versi seed.

### 0.2 Yang sudah dikuasai

`useState`, `useEffect`, React Router (route + parameter), komponen bersama,
form dengan React Hook Form + Zod, pemisahan komponen primitif (`ui`) dan
tersusun (`shared`).

### 0.3 Yang belum ada

- Autosave dan pemulihan draft
- Penjaga perubahan belum tersimpan
- Pengurutan ulang bab
- Validasi sebelum terbit
- Jumlah kata yang dihitung dari isi sebenarnya
- Riwayat versi
- Pratinjau sebagai pembaca
- Statistik menulis
- Pencarian dan filter di dalam Studio
- Pintasan keyboard

### 0.4 Aset desain yang sudah tersedia

Tidak perlu membuat komponen baru dari nol untuk sebagian besar fitur.

| Kebutuhan | Komponen yang ada |
|---|---|
| Judul halaman workspace | `PageHeader` (`type-ui-title`) |
| Judul section | `SectionHead` (`type-section`) |
| Baris data padat | `Card` varian `plain` / `frame`, atau baris bergaris |
| Dialog konfirmasi | `Dialog`, `DialogContent`, `DialogFooter` |
| Form | `Field`, `Input`, `Textarea`, `Select` |
| Status / cap | `Badge`, `.label-box` |
| Angka | `type-num`, `StatRow` |
| Kosong / error / loading | `EmptyState`, `ErrorState`, `LoadingState` |
| Toolbar filter | `Toolbar`, `ToolbarSearch`, `ToolbarSelect` |
| Notifikasi ringkas | Belum ada — lihat §1.4 |

---

## 1. Fase 1 — Pemulihan Draft & Penjaga Perubahan

### 1.1 Masalah

Chapter editor punya `save()` manual dan indikator "Unsaved changes", tapi tidak
menjaga apa pun. Menekan Back setelah menulis 2.000 kata menghilangkan semuanya
tanpa peringatan. Tidak ada cara memulihkan.

### 1.2 Perilaku yang diinginkan

1. **Autosave berdebounce.** Setelah pengguna berhenti mengetik 1,5 detik,
   chapter tersimpan otomatis.
2. **Penjaga keluar.** Bila ada perubahan belum tersimpan, menutup tab atau
   berpindah route memunculkan konfirmasi.
3. **Pemulihan.** Draft tersimpan per `chapterId` di localStorage. Saat membuka
   chapter dengan draft yang lebih baru dari versi tersimpan, muncul tawaran
   "Pulihkan draft?" dengan pilihan Pulihkan atau Buang.

### 1.3 Spesifikasi desain

**Baris status simpan** (sudah ada di footer editor, ditingkatkan):

```
[●] Tersimpan 14:32          ← dot positive, teks type-num 11px ink-faint
[●] Menyimpan…               ← dot caution, animasi pulse 1.6s
[●] Belum tersimpan          ← dot caution, tanpa animasi
[●] Draft lokal lebih baru   ← dot brass, jadi tombol
```

Dot 6px, `rounded-full`, warna mengikuti token status. Jarak 8px ke teks.
Baris ini `aria-live="polite"` — pembaca layar mengumumkan perubahan status
tanpa mengganggu pengetikan.

**Dialog pemulihan** memakai `Dialog` + `DialogContent size="sm"`:

- Judul `type-section` 20px: "Draft yang belum disimpan"
- Deskripsi 13.5px `ink-muted`: "Ada tulisan dari 14:28 yang lebih baru dari
  versi tersimpan. Pulihkan?"
- Dua aksi di `DialogFooter`: `Button variant="outline"` "Buang draft" dan
  `Button` (primary) "Pulihkan"
- Cuplikan 3 baris pertama draft di atas aksi, `font-reading` 15px,
  `bg-paper-muted`, padding 12px, radius 3px — supaya pengguna tahu isi apa
  yang dipulihkan sebelum memilih.

**Penjaga keluar** tidak butuh komponen baru: `window.beforeunload` untuk tab,
dan `useBlocker` React Router untuk navigasi internal. Untuk navigasi internal,
dialog konfirmasi memakai `Dialog` yang sama.

### 1.4 Catatan: notifikasi ringkas

Autosave tidak perlu toast. Baris status sudah cukup dan tidak mengganggu.
Toast hanya dipakai untuk aksi eksplisit (terbit, hapus) — dan itu belum
dibangun di fase ini.

### 1.5 Kriteria selesai

- Mengetik lalu diam 1,5 detik → status berubah ke "Tersimpan" dengan waktu.
- Menutup tab dengan perubahan → browser meminta konfirmasi.
- Berpindah route dengan perubahan → dialog konfirmasi muncul, dengan opsi
  simpan lalu pergi.
- Menutup tab, membuka lagi, membuka chapter yang sama → tawaran pulihkan.
- Semua berjalan tanpa error di console dan tanpa render berlebih (dicek dengan
  React DevTools Profiler).

### 1.6 Konsep React yang dilatih

| Konsep | Di mana |
|---|---|
| `useEffect` + cleanup | Timer debounce, listener `beforeunload` |
| `useRef` untuk timer | Timer tidak boleh memicu render |
| `useCallback` | Fungsi simpan yang stabil sebagai dependency |
| Derived state | `isDirty` dihitung dari `content !== savedContent`, bukan state sendiri |
| Race condition | Autosave yang tumpang tindih saat mengetik cepat |

---

## 2. Fase 2 — Jumlah Kata & Waktu Baca

### 2.1 Masalah

`words` pada chapter adalah angka statis dari seed. Mengetik tidak mengubahnya.
`wordCount` cerita hanya menjumlahkan seed. Halaman publik menampilkan angka
yang tidak benar.

### 2.2 Perilaku yang diinginkan

1. Jumlah kata dihitung live dari `content` saat ini.
2. Estimasi waktu baca (kata ÷ 220 kata/menit), dibulatkan ke menit.
3. Angka dikirim ke layanan saat simpan, sehingga halaman publik akurat.

### 2.3 Spesifikasi desain

Strip toolbar chapter editor sudah memuat penghitung kata di kanan. Bentuknya
dipertahankan, isinya diperkaya:

```
[ B ] [ I ] [ ❝ ] [ — ]                         1.284 kata · 6 mnt
```

- Angka: `type-num` 11px, `ink-faint`, `tabular-nums` supaya tidak bergetar
  saat digit bertambah.
- Pemisah `·` dalam `ink-faint` opacity 60%.
- Di bawah 500px lebar, waktu baca disembunyikan — hanya jumlah kata tersisa.

Penghitung tidak pernah `aria-live`; mengumumkan setiap ketukan akan membuat
pembaca layar tidak terpakai. Nilai akhir diumumkan saat simpan.

### 2.4 Kriteria selesai

- Mengetik mengubah angka dalam < 100ms tanpa lag.
- Angka sama di editor, di story editor, dan di halaman publik setelah simpan.
- Menempel 10.000 kata tidak membekukan UI.

### 2.5 Konsep React yang dilatih

`useMemo` untuk kalkulasi turunan, kapan **tidak** memakai `useState` (ini
derived value), debounce vs langsung, dan biaya komputasi string besar.

---

## 3. Fase 3 — Alur Terbit yang Jujur

### 3.1 Masalah

`saveAndPublish()` hanya mengubah status. Cerita bisa berstatus terbit dengan
nol bab, atau bab kosong. Pembaca bisa menemukan halaman kosong di katalog.

### 3.2 Perilaku yang diinginkan

1. Sebelum terbit, sistem memeriksa syarat minimum.
2. Dialog konfirmasi menampilkan daftar periksa, hijau untuk terpenuhi, merah
   untuk belum.
3. Bila ada yang belum, tombol terbit nonaktif dan setiap baris yang gagal
   menautkan ke tempat memperbaikinya.
4. Setelah berhasil terbit, arahkan ke halaman publik cerita (`/stories/:slug`),
   bukan kembali ke Studio.

### 3.3 Syarat terbit

| Syarat | Diperiksa dari |
|---|---|
| Judul terisi, minimal 3 karakter | `story.title` |
| Genre dipilih | `story.genre` |
| Sinopsis minimal 120 karakter | `story.synopsis` |
| Minimal satu bab berstatus terbit | `chapters` |
| Setiap bab terbit minimal 300 kata | `chapter.words` |

### 3.4 Spesifikasi desain

**Dialog periksa terbit** memakai `DialogContent size="lg"`:

- Overline kuningan: "Sebelum terbit"
- Judul `type-page` 28px: nama cerita
- Daftar periksa sebagai baris bergaris (`divide-y divide-border`), bukan kartu:

```
✓  Judul                                    The Last Ember
✓  Genre                                    Literary Fantasy
✓  Sinopsis                                 312 karakter
✗  Bab terbit                               0 dari 3
→  Buka daftar bab
```

- Ikon centang: `Check` Lucide 16px, `text-positive`.
- Ikon silang: `X` Lucide 16px, `text-alert`.
- Label kiri `type-meta` `ink-faint` lebar tetap 160px.
- Nilai kanan `text-[13.5px] text-ink`, `tabular-nums` untuk angka.
- Baris yang gagal mendapat tautan `text-arcane-bright` dengan panah `→` yang
  membawa ke halaman perbaikan.
- Footer: `Button variant="ghost"` "Nanti" + `Button` primary "Terbitkan"
  (nonaktif bila ada kegagalan).

**Setelah terbit:** halaman publik cerita, dengan baris status di atas judul:
`label-box` border `positive` berisi "Baru saja diterbitkan".

### 3.5 Kriteria selesai

- Cerita tanpa bab tidak bisa diterbitkan.
- Setiap syarat yang gagal bisa diklik dan membawa ke tempat memperbaikinya.
- Setelah terbit, pengguna mendarat di halaman publik, bukan Studio.
- Cerita terbit muncul di `/discover` dan `/stories`.

### 3.6 Konsep React yang dilatih

Validasi lintas-entitas (cerita + bab), derived state untuk daftar periksa,
dialog terkontrol, navigasi terprogram setelah aksi async, dan penanganan
status tombol saat request berjalan.

---

## 4. Fase 4 — Pengurutan Ulang Bab

### 4.1 Masalah

`addChapter()` selalu menambah di akhir. Tidak ada cara memindahkan bab 3 ke
posisi 1. Field `index` ada di data tapi tidak bisa diubah pengguna.

### 4.2 Perilaku yang diinginkan

1. Daftar bab di story editor bisa diurutkan dengan drag-and-drop.
2. Setelah lepas, semua `index` ditulis ulang dalam satu operasi.
3. UI berubah seketika (optimistic), dan kembali ke urutan lama bila gagal.
4. Alternatif keyboard: setiap baris punya tombol naik/turun.

### 4.3 Spesifikasi desain

Baris bab yang ada dipertahankan bentuknya (baris bergaris dengan nomor folio
`type-num`), dengan tambahan:

- **Handle drag** di kiri: `GripVertical` Lucide 14px, `text-ink-faint`,
  `cursor-grab`. Saat baris di-drag, handle jadi `cursor-grabbing` dan baris
  naik ke `bg-paper-muted` dengan border kiri 2px `brass`.
- **Indikator drop**: garis 2px `arcane-bright` selebar baris, muncul di antara
  dua baris saat drag melintas.
- **Nomor folio** ikut berubah seketika setelah lepas.
- Baris yang sedang di-drag diberi `opacity-60` dan `shadow` dalam, mengikuti
  kursor sebagai elemen mengambang.

Untuk keyboard, handle punya `aria-label="Pindahkan bab"` dan mendukung
`Space` untuk mengambil, panah untuk memindah, `Space` untuk lepas, `Esc` untuk
membatalkan. Ini pola WAI-ARIA untuk drag-and-drop.

### 4.4 Implementasi

- Library: `@dnd-kit/core` + `@dnd-kit/sortable` (ringan, aksesibel, tidak
  butuh HTML5 drag API yang perilakunya berbeda antar browser). Alternatif tanpa
  dependency: HTML5 native `draggable`, tapi keyboard support harus ditulis
  manual.
- Layanan baru: `chapterService.reorder(storyId, orderedIds)` — menulis ulang
  `index` untuk semua bab dalam satu `persist()`.

### 4.5 Kriteria selesai

- Drag bab 3 ke posisi 1 mengubah urutan dan nomor folio.
- Urutan bertahan setelah reload.
- Bisa dilakukan sepenuhnya dengan keyboard.
- Bila layanan gagal, urutan kembali dan muncul pesan error.

### 4.6 Konsep React yang dilatih

`useReducer` untuk state daftar (akhirnya kepakai sungguhan), pembaruan array
immutable, rollback optimistik, dan penanganan error yang tidak menghilangkan
data pengguna.

---

## 5. Fase 5 — Pratinjau sebagai Pembaca

### 5.1 Masalah

Penulis tidak bisa melihat hasilnya sebagai pembaca tanpa menerbitkan dulu.
Perbedaan antara textarea dan tampilan `.reading` baru terasa setelah terbit.

### 5.2 Perilaku yang diinginkan

1. Toggle "Tulis / Pratinjau" di chapter editor.
2. Mode pratinjau memakai `.reading` yang sama dengan reader sungguhan —
   drop cap, ukuran, leading, ukuran baris.
3. Tersedia pemilih lebar: ponsel (390px) dan desktop.

### 5.3 Spesifikasi desain

**Toggle** memakai `SegmentedControl` yang sudah ada (dipakai di Discover):

```
[ Tulis ] [ Pratinjau ]
```

Ditempatkan di strip toolbar, di kiri penghitung kata. Di mode pratinjau,
toolbar pemformatan disembunyikan; yang tersisa hanya toggle, pemilih lebar,
dan penghitung kata.

**Area pratinjau:**

- Latar `bg-paper` (ground arsip), bukan `surface`, supaya terasa seperti
  halaman sungguhan.
- Kolom maksimal 34em, di tengah.
- Konten memakai kelas `.reading` — jadi drop cap kuningan, Cormorant
  `clamp(1.25rem, 1.1rem + 0.55vw, 1.4375rem)`, line-height 1.8, jarak paragraf
  1.5em, semuanya otomatis sama dengan reader.
- Judul bab di atas memakai `type-page`.
- Di mode ponsel, kolom dibatasi 390px dengan border 1px `border` dan radius
  3px, meniru bingkai perangkat tanpa menggambar perangkat.

### 5.4 Kriteria selesai

- Pratinjau menampilkan isi yang sama persis dengan yang akan dilihat pembaca.
- Mengubah isi di mode Tulis langsung terlihat saat beralih ke Pratinjau.
- Lebar ponsel tidak memunculkan overflow horizontal.
- Mode pratinjau tidak bisa mengedit (read-only).

### 5.5 Konsep React yang dilatih

Conditional rendering, memakai ulang utilitas CSS lintas konteks, dan menjaga
state editor tetap utuh saat berpindah mode.

---

## 6. Fase 6 — Riwayat Versi

### 6.1 Masalah

Autosave di Fase 1 menyimpan satu draft terakhir. Menimpa paragraf yang bagus
lalu menyimpan berarti paragraf itu hilang selamanya.

### 6.2 Perilaku yang diinginkan

1. Simpan 5 snapshot terakhir per bab.
2. Panel "Riwayat" menampilkan waktu dan cuplikan tiap snapshot.
3. Bisa memulihkan snapshot mana pun; versi saat ini disimpan dulu sebagai
   snapshot sebelum dipulihkan.
4. Snapshot tertua dibuang saat melewati 5.

### 6.3 Spesifikasi desain

**Panel riwayat** dibuka dari tombol di footer editor (`History` Lucide 14px +
"Riwayat"). Bentuknya `Dropdown` yang sudah ada, lebar 320px:

```
Riwayat
──────────────────────────────
14:32 · 1.284 kata       ← terbaru, label-box brass "Kini"
14:08 · 1.276 kata
13:41 · 1.240 kata
13:02 · 1.198 kata
12:55 · 1.155 kata
──────────────────────────────
Pulihkan versi terpilih
```

- Setiap baris 44px, `type-num` 11px untuk waktu, `text-[13px]` untuk kata.
- Baris terpilih: border kiri 2px `arcane-bright`, `bg-paper-muted`.
- Baris terbaru mendapat `label-box` border `brass` bertuliskan "Kini".
- Footer panel berisi satu tombol `variant="outline"` selebar penuh.

**Konfirmasi pulihkan** memakai `Dialog size="sm"` dengan peringatan eksplisit:
"Versi saat ini akan disimpan sebagai riwayat sebelum dipulihkan."

### 6.4 Kriteria selesai

- Setelah 6 kali simpan, hanya 5 snapshot tersimpan.
- Memulihkan snapshot mengubah isi editor dan menyimpan versi sebelumnya.
- Riwayat bertahan setelah reload.
- Kuota localStorage penuh tidak membuat editor crash — muncul peringatan dan
  snapshot tertua dibuang.

### 6.5 Konsep React yang dilatih

Struktur data ring buffer, serialisasi, penanganan `QuotaExceededError`, dan
pola "simpan sebelum menimpa".

---

## 7. Fase 7 — Statistik Menulis

### 7.1 Masalah

Tidak ada umpan balik tentang seberapa banyak yang ditulis. Tidak ada alasan
untuk kembali menulis besok.

### 7.2 Perilaku yang diinginkan

1. Kata yang ditulis hari ini, minggu ini, dan total.
2. Streak harian: berapa hari berturut-turut menulis.
3. Grafik 30 hari terakhir.

### 7.3 Spesifikasi desain

Ditempatkan di Writing Studio, di atas daftar cerita, sebagai satu baris stat
yang memakai `StatRow`:

```
KATA HARI INI     KATA MINGGU INI     STREAK          TOTAL
1.284             8.910               7 hari          42.318
```

Angka `type-display` 24–30px `brass`. Label `type-meta` `ink-faint`.

**Grafik 30 hari**: SVG batang, tinggi 64px, lebar penuh kolom. Batang 6px,
jarak 3px, radius 1px. Batang hari ini `brass`, hari lain `border-strong`.
Hari tanpa tulisan: batang 1px `border`. Tanpa sumbu, tanpa gridline, tanpa
tooltip — hanya aria-label per batang berisi tanggal dan jumlah kata.

### 7.4 Kriteria selesai

- Angka bertambah saat menyimpan bab.
- Streak putus bila ada hari kosong.
- Grafik akurat untuk 30 hari terakhir.
- Tidak ada dependency chart baru.

### 7.5 Konsep React yang dilatih

Agregasi data berbasis tanggal, `Intl.DateTimeFormat`, dan menggambar grafik
sederhana tanpa library.

---

## 8. Fase 8 — Pencarian & Filter di Studio

### 8.1 Masalah

`creations.jsx` menampilkan semua karya tanpa filter. Dengan 20 cerita, sulit
menemukan satu.

### 8.2 Perilaku yang diinginkan

1. Pencarian lintas entitas: cerita, dunia, lore, kampanye.
2. Filter status: draft, terbit, arsip.
3. Urutkan: terbaru diubah, A–Z, paling banyak dibaca.
4. State filter tersimpan di URL agar bisa dibagikan dan bertahan saat refresh.

### 8.3 Spesifikasi desain

Memakai `Toolbar` yang sudah ada:

```
[ Cari cerita, dunia, entri…        ]  [ Semua status ▾ ]  [ Terbaru ▾ ]
```

- `ToolbarSearch` dengan ikon `Search`, placeholder seperti di atas.
- `ToolbarSelect` untuk status dan urutan.
- Hitungan hasil di bawah toolbar, `type-meta` `ink-faint`, `aria-live="polite"`:
  "12 karya · 3 draft".
- Saat filter tidak menemukan apa pun: `EmptyState` dengan judul "Tidak ada
  yang cocok" dan aksi "Bersihkan filter".

### 8.4 Kriteria selesai

- Mengetik menyaring dalam < 100ms.
- URL berubah dan bisa dibagikan; membuka URL itu memulihkan filter.
- Kombinasi pencarian + status + urutan bekerja bersamaan.

### 8.5 Konsep React yang dilatih

`useSearchParams` untuk sinkronisasi state ↔ URL, `useMemo` untuk filter,
dan menangani input terkontrol yang cepat.

---

## 9. Fase 9 — Pintasan Keyboard

### 9.1 Masalah

Menulis panjang butuh tangan tetap di keyboard. Sekarang setiap simpan harus
memakai mouse.

### 9.2 Perilaku yang diinginkan

| Pintasan | Aksi | Konteks |
|---|---|---|
| `Ctrl/Cmd + S` | Simpan | Editor mana pun |
| `Ctrl/Cmd + Enter` | Simpan lalu terbit | Chapter editor |
| `Ctrl/Cmd + K` | Buka pencarian | Global |
| `Esc` | Tutup dialog / keluar pratinjau | Di mana pun |
| `Ctrl/Cmd + Shift + P` | Buka pratinjau | Chapter editor |

### 9.3 Spesifikasi desain

- Tidak ada UI baru. Pintasan diumumkan lewat `kbd` kecil di samping label
  tombol: `Button` "Simpan" diikuti `kbd` `⌘S` dalam `type-num` 10px,
  `border border-border-strong`, padding 2px 4px, radius 2px.
- Di halaman Settings, satu section "Pintasan" berisi tabel bergaris berisi
  daftar di atas.

### 9.4 Kriteria selesai

- Semua pintasan bekerja di Mac dan Windows/Linux.
- `Ctrl/Cmd + S` tidak memicu dialog simpan browser.
- Pintasan tidak aktif saat fokus berada di input yang membutuhkannya
  (misalnya `Ctrl+K` di dalam textarea tetap mengetik).

### 9.5 Konsep React yang dilatih

Listener global di `useEffect` dengan cleanup, `preventDefault`, deteksi
platform, dan menghindari konflik dengan pintasan browser.

---

## 10. Urutan Pengerjaan

| # | Fase | Alasan urutan | Perkiraan |
|---|---|---|---|
| 1 | Pemulihan draft & penjaga perubahan | Paling terasa; menyelamatkan data | 1 sesi |
| 2 | Jumlah kata & waktu baca | Kecil, hasilnya langsung terlihat | ½ sesi |
| 3 | Alur terbit yang jujur | Membuat Studio terasa serius | 1 sesi |
| 4 | Pengurutan ulang bab | Latihan `useReducer` | 1 sesi |
| 5 | Pratinjau sebagai pembaca | Murah, memuaskan | ½ sesi |
| 6 | Riwayat versi | Paling rumit, paling banyak belajar | 1 sesi |
| 7 | Statistik menulis | Bisa kapan saja | 1 sesi |
| 8 | Pencarian & filter | Tunggu datanya banyak | ½ sesi |
| 9 | Pintasan keyboard | Polish terakhir | ½ sesi |

Urutan ini disusun agar setiap fase menaikkan satu tingkat konsep React:
cleanup → derived state → validasi lintas-entitas → `useReducer` → reuse
komponen → struktur data → agregasi → sinkronisasi URL → listener global.

---

## 11. Di Luar Cakupan

Sengaja tidak dikerjakan sekarang, beserta alasannya:

| Hal | Alasan |
|---|---|
| Backend sungguhan | Semua masih mock + localStorage. Migrasi ke API adalah proyek tersendiri. |
| Kolaborasi / multi-pengguna | Butuh backend dan model izin lebih dulu. |
| Editor rich text (bold, italic, heading visual) | Markdown-lite yang ada sudah cukup; rich text menyita banyak waktu. |
| Unggah gambar sampul | Bertabrakan dengan keputusan "sampul dikomposisi, bukan gambar". Bila diinginkan, perlu keputusan desain tersendiri. |
| Ekspor PDF / EPUB | Menarik, tapi bukan prioritas belajar React. |
| Analitik pembaca (siapa membaca apa) | Butuh backend. |

---

## 12. Konvensi Pengerjaan

Berlaku untuk semua fase:

1. **Satu fase, satu commit.** Jangan campur dua fase dalam satu perubahan.
2. **Lint dan build harus lolos** sebelum fase dianggap selesai:
   `npm run lint` dan `npm run build`.
3. **Verifikasi di browser**, bukan hanya dari build yang lolos. Periksa di
   390px, 900px, dan 1440px.
4. **Tanpa dependency baru kecuali disebut di dokumen ini.** Satu-satunya
   penambahan yang disetujui: `@dnd-kit` untuk Fase 4.
5. **Komponen baru hanya bila yang ada tidak cukup.** Prioritaskan memakai
   `ui/*` dan `shared/*` yang sudah ada.
6. **Token, bukan nilai mentah.** Warna dari `index.css`, tipe dari rung
   `type-*`. Tidak ada `#hex` di dalam komponen.
7. **Teks antarmuka berbahasa Inggris**, konsisten dengan seluruh aplikasi.
   Dokumen ini berbahasa Indonesia; kode tidak.
8. **Aksesibilitas bukan tambahan.** Setiap kontrol baru harus punya label,
   fokus terlihat, dan bisa dipakai dengan keyboard.
