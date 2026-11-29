# Lorekeeper — Spesifikasi Desain Visual & Antarmuka

**Versi:** 2.2 · **Status:** Aktif — menggantikan v1.0
**Stack:** React + Vite, Tailwind CSS v4, React Router, React Hook Form, Zod, Lucide.
**Cakupan:** identitas visual dan keahlian antarmuka. Perilaku produk tidak berubah.

> v1.0 mendeskripsikan arsip zaitun gelap dengan aksen emas dan teks berbahasa
> Indonesia. v2.0 beralih ke sistem editorial kertas-dan-tinta. **v2.1
> mempertahankan disiplin editorial v2.0 dan mengganti atmosfernya**: arsip kini
> adalah perpustakaan fantasi gelap — obsidian, wine darah, biru arcane, vellum
> tua — dibaca lewat tipografi dan spasi modern. **v2.2** mengganti keluarga
> font ke aset lokal (Cinzel, Cormorant Garamond, Inter), menambah tangga tipe
> bernama, mencatat motif sampul, dan memperbarui struktur Home setelah indeks
> genre serta panel penutup dihapus.

Dokumen ini adalah sumber kebenaran untuk tampilan. Bila ia berselisih dengan
kode lama, dokumen yang menang. Bila ia berselisih dengan perilaku yang sudah
berjalan, perilaku yang menang.

---

## 1. Identitas Produk

Lorekeeper adalah platform penerbitan kreatif dan pembangunan dunia: fiksi
berseri, dunia fiktif terstruktur, dan kampanye tabletop dalam satu arsip.

**Setiap dunia punya cerita. Setiap cerita punya tempat.**

### 1.1 Tesis visual

**Dark Medieval Fantasy × Modern Editorial.**

Antarmuka harus terasa seperti ruang baca di gedung yang sangat tua yang baru
dikatalogkan ulang oleh penerbit kontemporer:

- cahayanya rendah dan hangat, dindingnya gelap;
- tipografinya modern, lapang, dan mudah dibaca;
- ornamennya jarang, ditempatkan manual, dan selalu melayani hierarki;
- tidak ada yang dihias bila belum berguna.

Ini **bukan** template web abad pertengahan. Tanpa kayu imitasi, tanpa blackletter
di badan teks, tanpa serif berbayang di setiap judul, tanpa tekstur perkamen di
belakang paragraf. Referensi abad pertengahan hidup di *material dan suasana*:
tinta, vellum, fitting kuningan, kain wine gelap, kaca biru. Referensi modern
hidup di *struktur*: grid, ukuran baris, ritme, kontras, pengekangan.

### 1.2 Empat prinsip

1. **Arsipnya gelap; bacaannya terang.**
   Aplikasi ini obsidian. Cahaya adalah material yang *dibelanjakan* untuk hal
   yang penting: sampul unggulan, bab yang terbuka, entri yang aktif. Satu
   halaman sebaiknya punya satu titik terang.

2. **Tipografi adalah ornamen.**
   Hierarki datang dari skala, ukuran baris, dan letterspacing — bukan dari
   kotak, bayangan, atau warna. Saat sebuah bagian butuh bobot, jawabannya
   adalah serif lebih besar atau margin lebih lebar, bukan kartu.

3. **Ornamen harus layak.**
   Garis, tick, diamond, folio, dan label kotak muncul di tempat yang membawa
   makna (pemisah bagian, status kanon, tanggal). Hiasan demi hiasan adalah
   cacat.

4. **Asimetri di atas simetri, urutan di atas grid.**
   Halaman dibaca dari atas ke bawah seperti spread cetak. Grid tiga kolom
   berisi kartu identik adalah cadangan, bukan bawaan. Bila komposisi bisa
   asimetris — kolom teks lebar di samping rail marginalia sempit, sampul yang
   menembus kontainernya, caption yang menggantung di kiri plat — maka
   seharusnya begitu.

### 1.3 Anti-pola

Glassmorphism. Gradien dekoratif sebagai isian. Gradien "SaaS" ungu/biru. Emoji.
Set ikon berwarna. Strip kotak KPI. Kartu super membulat (radius ≥ 12px).
Tekstur berat di belakang badan teks. Crimson *dan* biru *dan* kuningan saling
bersaing dalam satu tampilan. Kepadatan ornamen yang melebihi kepadatan konten.

---

## 2. Warna

### 2.1 Peran, bukan dekorasi

Setiap aksen punya tepat satu tugas. Mereka tidak bisa saling tukar.

| Peran | Token | Tugas |
|---|---|---|
| **Crimson** | `crimson` / `crimson-bright` | Aksi dan konsekuensi: tombol primer, tanda nav aktif, niat destruktif, "ini sudah live". |
| **Biru arcane** | `arcane` / `arcane-bright` | Navigasi dan referensi: tautan, focus ring, state terpilih, progres, UI bacaan. |
| **Parchment** | `parchment` / `parchment-dim` | Penekanan editorial: kutipan tarik, label era, folio, kicker unggulan. Tidak pernah jadi isian permukaan besar kecuali panel wine di bawah. |
| **Kuningan** | `brass` | Hanya fitting: ornamen garis rambut, tick diamond pada aturan, satu border label kotak. Tidak pernah teks, tidak pernah tombol. |
| **Wine darah** | `wine` | Permukaan editorial terangkat — panel "terang" yang memuat item unggulan atau epigraf. |

Aturan praktis: **satu hal crimson, satu hal biru, dan kuningan sebagai
garnish per layar.** Bila sebuah tampilan butuh aksen ketiga, ia butuh hierarki
yang lebih baik.

### 2.2 Token semantik (gelap — bawaan)

Rasio kontras diukur terhadap `paper` (#111216) kecuali disebut lain. Semua teks
badan dan meta memenuhi WCAG AA (4.5:1); token teks terendah adalah `ink-faint`
di 5.5:1.

| Token | Nilai | Penggunaan | Rasio |
|---|---|---|---|
| `--color-paper` | `#111216` | Dasar halaman (obsidian) | — |
| `--color-surface` | `#191A20` | Panel, sidebar, sheet | — |
| `--color-paper-muted` | `#1F2128` | Baris terangkat, hover, input | — |
| `--color-parchment` | `#24191D` | Panel wine darah | — |
| `--color-ink` | `#EDE7DA` | Teks primer, judul | 15.2 |
| `--color-ink-muted` | `#ADA69A` | Teks sekunder, standfirst | 7.8 |
| `--color-ink-faint` | `#918B7F` | Meta, folio, placeholder | 5.5 |
| `--color-crimson` | `#702D3B` | Isian aksi primer | 1.9 (isian saja) |
| `--color-crimson-deep` | `#561F2C` | Hover aksi primer | — |
| `--color-crimson-bright` | `#CE7178` | Crimson *teks*, tanda aktif, status live | 5.6 |
| `--color-arcane` | `#263B59` | Isian arcane (badge, terpilih tenang) | — |
| `--color-arcane-deep` | `#1B2A40` | Hover arcane | — |
| `--color-arcane-bright` | `#8FA7DC` | Tautan, focus ring, progres, chrome reader | 7.8 |
| `--color-brass` | `#B39459` | Ornamen, aturan, tick | 6.5 |
| `--color-brass-quiet` | `#8A7A5C` | Label era, teks ornamen redup | 4.6 |
| `--color-border` | `#2A2B33` | Garis rambut (1px, di mana-mana) | — |
| `--color-border-strong` | `#3A3C46` | Penekanan pemisah, border field | — |
| `--color-control` | `#5A5C68` | Border kontrol form (3:1 non-teks) | — |
| `--color-positive` | `#8AAE80` | Kanon, terbit, tersimpan | 7.5 |
| `--color-caution` | `#D2A45E` | Draft, tertunda | 8.2 |
| `--color-alert` | `#E08268` | Error, teks destruktif | 6.7 |
| `--color-onaccent` | `#F3E9EB` | Teks di atas isian crimson/arcane | 8.0 di crimson |

Teks gading di atas isian crimson adalah 8.0:1; di atas isian arcane 9.2:1.
Jangan pernah menaruh `ink-muted` di atas isian aksen — itu pasangan isian,
bukan pasangan teks.

### 2.3 Tema parchment (khusus reader)

Reader immersive menawarkan tema terang "Parchment", karena membaca panjang
dalam gelap tidak selalu diinginkan pembaca. Ini tema **kertas**, bukan
inversi: vellum hangat, tinta hitam, judul wine.

| Token | Nilai |
|---|---|
| `--color-paper` | `#E8E0CE` |
| `--color-surface` | `#F1EBDC` |
| `--color-paper-muted` | `#DCD2BE` |
| `--color-ink` | `#14151A` |
| `--color-ink-muted` | `#3A3830` |
| `--color-ink-faint` | `#5A564B` |
| `--color-crimson` | `#6E2B37` |
| `--color-arcane-bright` | `#243A5E` |
| `--color-border` | `#C9BFA8` |
| `--color-border-strong` | `#B0A48A` |

Diterapkan lewat `[data-theme="parchment"]` pada `<html>`; dibatasi pada layout
reader dan dibersihkan saat keluar.

### 2.4 Alias token lama

Kode komponen v2.0 menyebut `forest`, `moss`, `cobalt`, `brass-decor`.
Penyisiran v2.1 mengganti semua referensi itu di `src/`, jadi tidak ada
komponen yang bergantung padanya lagi. Definisi tetap ada di `index.css`
sebagai penunjuk inert, supaya potongan kode lama atau branch lama tetap
menghasilkan warna yang benar alih-alih transparan:

```
--color-forest        → crimson          (#702D3B)
--color-forest-deep   → crimson-deep     (#561F2C)
--color-moss          → brass-quiet      (#9B8A66)
--color-moss-soft     → #6B5A44
--color-cobalt        → arcane-bright    (#8FA7DC)
--color-cobalt-deep   → #A9BEEA
--color-brass-decor   → brass            (#B39459)
```

Kode baru wajib memakai nama semantik di §2.2. Setiap *isian* yang dulu
memasangkan `bg-forest`/`bg-cobalt` dengan `text-surface` atau `text-paper`
harus memasangkan `text-onaccent` — gelap di atas gelap gagal.

Dua pasangan warna sengaja **tidak** dijadikan token, karena itu milik karya
sampul, bukan antarmuka (lihat §6.5): plat vellum `#D9CFBA` / `#14151A`
(11.8:1) dan plat kuningan `#3A2E20` / `#D8C49A` (7.7:1).

---

## 3. Tipografi

Tiga keluarga font lokal di `public/fonts/`, semuanya variable:

- **Cinzel** (`font-display`) — merek, wordmark, nama universe, aksen editorial.
- **Cormorant Garamond** (`font-reading`) — judul cerita, bab, badan bacaan, kutipan sastra.
- **Inter** (`font-ui`) — kontrol, label, metadata, tabel, chrome antarmuka.

Rentang weight nyata per berkas: Cinzel 400–900, Cormorant 300–700, Inter
100–900. Tidak ada weight di luar rentang itu yang boleh diminta. Tidak ada
berkas italic lokal; `<em>` disintesis browser sebagai oblique, dan keluarga
dipin agar tidak berpindah.

### 3.1 Tangga tipe

Tangga ini ada di `src/index.css` sebagai `@utility`. Komponen memilih satu
rung dan hanya mengatur ukuran; weight, tracking, dan leading datang dari rung,
sehingga heading tidak bisa melenceng satu berkas demi satu berkas.

| Rung | Keluarga | Weight | Line-height | Tracking | Dipakai untuk |
|---|---|---|---|---|---|
| `type-display` | Cinzel | 500 | 1.14 | 0.01em | Masthead pernyataan, wordmark, nama universe, watermark |
| `type-page` | Cormorant | 500 | 1.08 | −0.012em | Judul halaman publik, judul cerita, judul bab |
| `type-section` | Cormorant | 500 | 1.18 | −0.008em | Judul section, judul kartu, judul entri |
| `type-ui-title` | Inter | 600 | 1.2 | −0.012em | H1 halaman workspace, judul form |
| `type-meta` | Inter | 500 | 1.2 | 0.1em, uppercase | Overline, label kotak, folio, metadata tabel |
| `type-num` | Inter | 500 | 1.2 | — (tabular-nums) | Counter, jumlah kata, persen, nomor bab |

### 3.2 Aturan

- Setiap heading memakai `font-reading` secara bawaan; komponen yang ingin
  Cinzel harus memilih `type-display` secara eksplisit.
- Body bawaan `font-ui` (Inter) dengan `font-optical-sizing: auto` — berkas
  Inter membawa sumbu `opsz` 14–32.
- Cormorant berjalan lebih tipis dari serif teks biasa di 400, jadi default
  weight heading adalah **500**. Jangan menyintesis bold.
- Cinzel hanya untuk hal pendek: wordmark, nama universe, aksen. Jangan pernah
  dipakai untuk heading kalimat panjang — ia dekoratif dan lambat dibaca.
- Dua level abu per layar (`ink` + `ink-muted`), plus `ink-faint` untuk meta.
  Abu keempat berarti hierarkinya belum jelas.
- Ukuran baris: badan `max-w-[64ch]`, standfirst `max-w-[56ch]`, kolom bacaan
  34em, deskripsi `max-w-[68ch]`.

---

## 4. Material & Tekstur

Tiga material, dipakai hemat.

**Grain kertas.** Satu lapisan tetap selebar viewport, `pointer-events: none`,
`mix-blend-mode: screen`, opacity ≈ 0.055, dibangun dari tile `feTurbulence`
220px. Ia berada di atas permukaan dan di bawah dialog. Harus *terasa*, bukan
terlihat: bila tangkapan layar terbaca sebagai "bertekstur", ia terlalu kuat.
Dimatikan di bawah `prefers-reduced-transparency` dan saat cetak.

**Ink wash.** Satu vignette radial lembut di belakang komposisi hero. Satu per
halaman, tidak pernah di belakang badan teks, tidak pernah di kartu. Bloom
sengaja dibuat lebih besar dari elemennya lalu dipotong `overflow: clip`, dengan
`mask-image` agar bloom mencapai nol tepat di tepi clip — tanpa jahitan vertikal
keras.

**Garis rambut kuningan.** Aturan 1px dalam warna `border`, dengan `brass`
untuk tick persegi 5px yang diputar di tengah pemisah section
(`rule-ornament`), atau untuk node diamond di timeline. Tidak ada yang lain
berwarna kuningan.

Tanpa gambar latar. Tanpa tekstur fotografi berlapis. Tanpa noise di dalam
wilayah teks yang bisa di-scroll.

---

## 5. Tata Letak

### 5.1 Tiga shell

| Shell | Dipakai oleh | Bentuk |
|---|---|---|
| **Public** | Home, Discover, Stories, Story detail, Creators, Creator profile, Universe overview | Ukuran 1280px, top bar garis rambut, tanpa sidebar, section editorial full-bleed |
| **Workspace** | Dashboard, Library, Creations, Writing Studio, Worldbuilding, Encyclopedia, Timeline, RPG Studio, Profile, Settings | Sidebar 248px (rail 64px di tablet), top bar kontekstual 60px, ukuran 1120px |
| **Immersive** | Story reader | Tanpa chrome kecuali bar mengambang 56px, kolom 760px, pengaturan reader |

Auth memakai shell keempat, minimal, split-screen.

### 5.2 Ritme vertikal

Section dipisah oleh **ruang dan garis rambut**, tidak pernah oleh kartu.
Padding section standar 40–64px; jeda editorial besar (Home, Discover) boleh
96px. Header halaman memakai `pt-32 pb-24` dengan aturan bawah.

### 5.3 Asimetri

Bila sebuah halaman punya kolom primer dan rail sekunder, rasionya
`1fr / 260–320px` dengan jarak 48–64px, dan rail mulai *di bawah* paragraf
pertama, bukan di puncak halaman. Plat sampul boleh menembus sel grid-nya
8–16px. Caption boleh menggantung di kiri objek yang dijelaskannya. Simetri
hanya bawaan untuk pernyataan editorial yang di tengah.

### 5.4 Radius, border, bayangan

Radius 2px (input, tombol, plat) sampai 4px (sheet, dialog). Tidak pernah lebih.
Border selalu 1px. Bayangan hanya untuk yang mengambang — dialog, dropdown,
sampul yang ditarik — dan selalu dalam dan lembut, tidak pernah glow.

---

## 6. Komponen

Semua primitif di `src/components/ui`; komponen arsip tersusun di
`src/components/shared`.

### 6.1 Button

Tinggi 32 / 40 / 48 (44 di mobile untuk sentuh). Radius 3px. Inter 500.

| Varian | Tampilan |
|---|---|
| `primary` | Isian crimson, teks `onaccent`. Hover `crimson-deep`. |
| `outline` | Border 1px `ink`, transparan, teks `ink`. Hover: isian ink, teks paper. |
| `quiet` | Border 1px `border-strong`, isian `surface`. Hover border `ink`. |
| `ghost` | Transparan, `ink-muted`. Hover `paper-muted` + `ink`. |
| `accent` | Border arcane 1px, teks arcane-bright. Hover isian arcane + onaccent. |
| `destructive` | Border alert 1px, teks alert. Hover isian alert + teks paper. |

Tekan: `scale(0.985)` selama 120ms. Fokus: ring arcane 2px, offset 2px.

### 6.2 Label kotak (`.label-box`)

Motif arsip khas, warisan sistem cetak v2.0: tinggi 21px, border 1px
`currentColor`, padding samping 8px, Inter 600 / 10.5px / 0.09em uppercase.
Dipakai untuk cap genre, status kanon, visibilitas, tag folio, dan terminal
breadcrumb. Ini menggantikan pill di mana-mana.

### 6.3 Field

Label 12.5px `ink` → 6px → kontrol → 4px → hint/error. Kontrol: isian `surface`,
border 1px `control`, tinggi 40px, radius 3px. Fokus: border arcane + ring
arcane 1px. Error: border alert + pesan alert 12px dengan `role="alert"`,
diikat lewat `aria-describedby`. Field komposit (toolbar + textarea) membangun
labelnya sendiri, karena `Field` meng-clone satu child.

### 6.4 Card

Sheet `surface` berbingkai garis rambut, radius 4px, tanpa bayangan, padding
20–24px. Varian: `static`, `frame` (border saja), `plain`, `sunken`, `ink`,
`dashed`. Kartu dipakai saat objek benar-benar butuh batas (form, dialog, plat
sampul). Daftar cerita, entri, dan dunia adalah **baris bergaris**, bukan kartu.

### 6.5 Story cover

Tidak ada cover art berupa gambar. Sampul *dikomposisi* sebagai jaket fantasi
gelap: plat tone (wine / arcane / obsidian / brass-quiet / moss), grid aturan
survei, judul Cormorant, penulis dalam micro-caps, cap genre, dan nomor katalog.
Lima tone, masing-masing dengan warna teksnya sendiri, semua AA-checked.

**Motif kontur kartografi.** Digambar sebagai SVG dari hash `story.id`, jadi
buku yang sama selalu mendapat plat yang sama, tanpa aset dan tanpa permintaan
jaringan. Tiga device dipilih dari genre:

- **Topografi** — kontur bersarang di sekitar 1–2 puncak (fantasi, historis)
- **Orbit** — cincin konsentris rapi dengan crosshair (fiksi ilmiah)
- **Grid** — persegi bersarang, kota dilihat dari atas (urban fantasy)

Garis 0.5px, `vectorEffect="non-scaling-stroke"` sehingga tetap 0.5px di spine
24px maupun sampul 420px. Alpha 0.13–0.18 per tone, diwarisi dari `currentColor`
plat sehingga tidak pernah bersaing dengan judul.

Sampul naik 4px saat hover; tidak ada yang lain bergerak.

### 6.6 Universe plate

Plat kartografi 16:9: medan tone, dua aturan survei vertikal, satu horizontal,
inisial besar Cormorant di opacity 20%, cap genre kiri atas, kunci privat kanan
atas. Plat adalah identitas visual sebuah dunia, jadi ia digambar, bukan dikotaki.

### 6.7 Dialog

Radix dialog. Veil `ink/55` (gelap, bukan hitam). Sheet: `surface`, border 1px
`border-strong`, radius 4px, padding 24px, bayangan dalam. Masuk dengan clip
reveal dari tepi atas plus kenaikan 4px selama 220ms; keluar 160ms. Judul
Cormorant 22px; deskripsi 13.5px muted.

### 6.8 Tabs & segmented control

Tab garis bawah: 13px/500, aktif `ink` dengan aturan ink 2px yang membesar dari
kiri selama 150ms. Segmented control: kotak bergabung, border 1px
`border-strong`, segmen aktif isian `ink` dengan teks `paper` (chip kertas —
satu-satunya tempat isian terang benar di ground gelap). Di mobile kontrol
jadi selebar penuh dengan segmen sama.

### 6.9 Dropdown

Trigger render-prop + panel kondisional. Panel `surface`, border 1px
`border-strong`, radius 3px, min 210px, bayangan dalam, clip reveal 180ms.
Baris 32px (44 di mobile), `ink-muted` → `ink` saat hover. Baris destruktif
dalam alert. Menutup saat pointer-down di luar, Escape, dan pemilihan. Item
boleh berupa tautan (`to`) agar middle-click dan keyboard bekerja.

### 6.10 Skeleton, empty, error, loading

- **Skeleton**: blok `paper-muted`, radius 2px, shimmer 1.6s pada opacity
  0.55–1.0. Tidak pernah spinner untuk konten; satu-satunya spinner adalah
  16px di dalam tombol yang sedang submit.
- **EmptyState**: pemberitahuan tercetak yang tenang di antara dua aturan,
  ikon dan CTA opsional. Bukan kotak putus-putus.
- **ErrorState**: aturan alert 2px di margin kiri, wash bernuansa alert, judul
  serif, aksi retry.
- **LoadingState**: varian `covers`, `rows`, `stats`, `prose`.

---

## 7. Arah Halaman

### 7.1 Public Home

> **Perubahan v2.2.** Indeks genre dan panel penutup "About the archive"
> **sudah dihapus**. Genre hanya ada di Discover, yang punya filter lengkap dan
> bisa di-deep-link; tagline penutup sudah dibawa footer global. Struktur yang
> berlaku sekarang:

```
EditorialHeader           masthead + meta hitungan + dua aksi
BookShelf                 rak buku (semua cerita terbit)
Recently published        kartu sampul, maksimal 10
Creators worth following  tiga kreator
Fictional universes       tiga universe
Footer global             tagline + nav + copyright
```

- Masthead: overline kuningan, pernyataan `type-page` 56–68px, standfirst,
  baris meta berisi hitungan, dua aksi.
- Rak sampul: interaksi (drag, panah, keyboard, caption mask-slide)
  dipertahankan, ditambah momentum spring dan tilt mengikuti kursor.
- Baris kreator dan universe bergaris; tanpa kartu.

### 7.2 Discover

Header editorial di tengah, lalu band unggulan (plat sampul 220px di samping
kicker, judul, standfirst, meta, dua aksi), lalu toolbar, lalu grid. Band
unggulan adalah satu-satunya titik terang halaman — ia mendapat ink wash.

Segmented control `Stories / Creators / Worlds` membuat satu halaman bisa
menampilkan tiga jenis entitas. Search, filter genre, dan sort hanya muncul di
mode Stories.

### 7.3 Stories / Creators

Halaman indeks: header, toolbar, lalu konten. Stories memakai grid sampul 5-up
di desktop; creators memakai daftar tipografis dua kolom (plat inisial, nama,
handle, bio, hitungan) dengan pemisah garis rambut, bukan kartu.

Stories mendukung deep-link `?genre=`, jadi URL bisa dibagikan per genre.

### 7.4 Story detail

Masthead asimetris: plat sampul 300px di kiri, kolom editorial di kanan (cap,
judul ukuran display, sinopsis, byline, aksi, baris folio 4 item). Lalu badan
dua kolom: daftar bab (`1fr`) dan rail marginalia (280px) untuk penulis,
universe, tag. Bab adalah baris bergaris dengan nomor folio.

### 7.5 Story reader

Immersive. Kolom 760px, Cormorant `clamp(1.25rem, 1.1rem + 0.55vw, 1.4375rem)`
dengan line-height 1.8, drop cap kuningan di paragraf pertama, aturan progres
arcane 1px dipin di atas. Chrome menyembunyikan diri saat scroll ke bawah.
Pengaturan reader: tema (Obsidian / Parchment) dan ukuran tipe 85–130%. Ini
satu-satunya tempat tema terang ada.

### 7.6 Library

Tiga section bergaris: lanjut membaca (dengan aturan progres 1px di bawah tiap
baris), ditandai, diikuti. Masing-masing punya overline, hitungan, dan garis
rambut.

### 7.7 Creations / Writing Studio

Workspace editorial: baris stat folio, draft sebagai baris bergaris dengan cap
status, terbit sebagai baris ringkas, universe dan kampanye sebagai dua kolom.
Aksi primer selalu "New Story" di header.

### 7.8 Story & chapter editor

Kolom 620–760px. Form metadata dalam sheet `surface`; daftar bab di rail.
Chapter editor adalah permukaan menulis bebas gangguan: strip toolbar (bold,
italic, quote, scene break, jumlah kata live) di atas textarea Cormorant,
dengan baris status simpan di footer. Tanpa chrome di dalam area menulis.

### 7.9 Worldbuilding

Indeks: baris bergaris dengan inisial plat, cap genre, hitungan. World detail:
strip plat sampul (240px), stat folio, tiga pintu navigasi cepat, entri terbaru,
sorotan timeline, cerita tertaut, kampanye.

### 7.10 Encyclopedia

Header dengan toggle tampilan (grid / list) dan "New Entry". Toolbar + tab kanon
dengan hitungan. Tampilan grid: entri sebagai kartu indeks — overline kategori,
judul serif, ringkasan dua baris, cap kanon, tanggal diedit. Tampilan list:
tabel bergaris dengan tanggal tabular. Detail terbuka dalam dialog dengan entri
penuh dan aksi "Open in editor".

### 7.11 Lore editor

Kolom 760px: judul, kategori + kanon, ringkasan dengan counter, lalu badan
panjang dengan toolbar markdown-lite, lalu chip tag. Footer membawa status
simpan dan catatan markdown-lite.

### 7.12 Timeline

Kronologi vertikal editorial: nama era sebagai pemisah section (aturan +
overline kuningan), aturan 1px ke bawah di kiri dengan node diamond 8px —
kuningan untuk kanon, kosong untuk legenda, moss untuk draft. Tanggal dalam
tabular di atas tiap judul. Event baru lewat dialog.

### 7.13 RPG Studio

Rail indeks kampanye (260px) di samping kampanye terpilih: baris cap, judul,
premis, baris setting italic, papan quest, cast, log sesi. Terbaca seperti buku
catatan game master — daftar bergaris, nomor sesi tabular, tanpa kartu.

### 7.14 Auth

Split screen: panel kiri adalah masthead wine gelap dengan grid aturan,
overline, pernyataan Cinzel, standfirst, dan epigraf dengan aturan kuningan;
panel kanan adalah form, disusun sebagai halaman judul (overline → judul
`type-ui-title` → standfirst → form → garis rambut → tautan sekunder). Tanpa
kartu. Panel disembunyikan di bawah `lg`.

### 7.15 Profile & Settings

Profile: plat inisial + nama, form di kolom 520px, hitungan arsip di rail
marginalia. Settings: baris bergaris bersection (membaca & gerak, arsip,
akun) dengan "Reset to seed" yang destruktif.

---

## 8. Gerak (Motion)

**Arah: seimbang.** Gerak menjelaskan perubahan state; ia tidak pernah
berperforma.

| Interaksi | Durasi | Easing |
|---|---|---|
| Hover / fokus warna | 120–160ms | `--ease-editorial` |
| Tekan tombol | 100–140ms | `--ease-editorial` |
| Dropdown buka | 180ms | clip reveal |
| Dialog masuk / keluar | 220 / 160ms | clip + naik 4px |
| Angkat kartu / sampul | 240ms | `--ease-editorial` |
| Caption mask slide | 620ms | `--ease-editorial` |
| Masuk halaman | 340ms | clip reveal di kolom konten |
| Sheet buka (quick-look) | 1150ms | `cubic-bezier(0.42, 0, 0.24, 1)` |
| Sheet tutup | 680ms | `cubic-bezier(0.76, 0, 0.18, 1)` |

Gerak khas, diwarisi dan dijaga:

- **Mask slide.** Teks yang berubah di tempat (caption rak, header halaman saat
  ganti route) meluncur keluar dari mask overflow, bukan fade. Tidak ada opacity
  fade untuk reveal konten.
- **Clip reveal.** Konten halaman dan dialog reveal lewat `clip-path`, sehingga
  halaman terasa *disusun*, bukan dipudarkan.
- **Cover lift.** Plat cerita atau universe naik 4px dan bayangannya mendalam
  saat hover. Satu transform, tanpa loop.
- **Rak buku.** Posisi adalah spring teredam (stiffness 26, critical damping,
  sub-step 1/120s) yang membawa momentum wheel melewati tick terakhir. Buku
  yang menghadap kamera miring mengikuti kursor (`rotateY ±6°`, `rotateX ±4°`),
  diskalakan oleh derajat putaran agar spine di sebelahnya tetap tegak.

Tidak ada animasi kontinu. Tidak ada parallax. Tidak ada sistem buku 3D.

Reduced motion: semua durasi runtuh ke 0.01ms, rak snap, layer grain dibuang.
Preferensi dibaca dari OS dan bisa dipaksa di Settings.

---

## 9. Responsif

| Breakpoint | Shell |
|---|---|
| ≥ 1280 | Sidebar penuh 248px, ukuran 1120–1280px, grid 3–5 kolom |
| 1024–1279 | Sidebar penuh, 2–4 kolom |
| 768–1023 | Sidebar mengecil jadi rail ikon 64px (label disembunyikan, `title` + `aria-label` dipertahankan); grid publik 2–3 kolom |
| < 768 | Sidebar jadi drawer (248px, veil ink, menutup saat navigasi / Escape / veil); grid 1–2 kolom; baris stat jadi rail scroll horizontal; toolbar menumpuk |

Persyaratan: tanpa overflow horizontal di lebar mana pun; target sentuh
minimum 44px di mobile untuk item nav, tombol, dan kontrol form; kolom bacaan
tidak pernah melebihi ukurannya; timeline mempertahankan aturan dan node di
kiri; plat sampul mempertahankan rasio 2:3 atau 16:9 di setiap ukuran.

---

## 10. Aksesibilitas

- Landmark semantik (`header`, `nav`, `main`, `aside`, `footer`) dan satu `h1`
  per halaman; heading tidak pernah melompati level. Komponen yang menggambar
  artwork tidak boleh memancarkan heading.
- Setiap elemen interaktif adalah `button` atau `a` sungguhan. Setiap kontrol
  punya label; kontrol ikon-saja punya `aria-label`.
- Fokus terlihat di semua hal: outline arcane 2px, offset 2px, sebagai bawaan
  global. Komponen yang menggambar ring sendiri keluar secara eksplisit.
- Kontras: badan dan meta ≥ 4.5:1, teks display besar ≥ 3:1, UI non-teks
  (border, fokus, kontrol) ≥ 3:1. Isian aksen hanya berpasangan dengan `onaccent`.
- Live region: caption rak, hitungan hasil filter, status simpan, error form.
- `prefers-reduced-motion` dihormati secara global; toggle di Settings bisa
  memaksanya.
- Tautan "Skip to content" mendahului header di setiap shell.

---

## 11. Peta Token → File

| Urusan | File |
|---|---|
| Palet, tipe, radius, gerak, tekstur, reduced motion | `src/index.css` |
| Button, badge, card, input, dialog, tabs, dropdown, field, skeleton | `src/components/ui/*` |
| Cover, plat, rak, header, baris stat, toolbar, state | `src/components/shared/*` |
| Shell publik / workspace / immersive / auth | `src/layouts/*` |
| Komposisi halaman | `src/pages/*` |
| Data mock dan persistensi | `src/services/mock-api.js` |

---

## 12. Checklist Kualitas

Sebelum sebuah halaman dianggap selesai:

- Satu `h1`, satu titik terang, satu aksi crimson, kuningan hanya garnish.
- Hierarki tipe tetap terbaca bila warnanya dihapus.
- Tidak ada kartu di tempat yang cukup aturan.
- Setiap elemen interaktif terjangkau keyboard dengan focus ring terlihat.
- Tanpa overflow horizontal di 390 / 900 / 1440.
- Loading memakai skeleton; state kosong dan error ditulis, bukan default.
- Copy berbahasa Inggris, spesifik, tanpa pengisi.
