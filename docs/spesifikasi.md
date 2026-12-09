Spesifikasi Teknis & Desain: Website Portofolio Pribadi Interaktif (Tema Graf)

1. Ringkasan Proyek

Nama Proyek: Website Portofolio Pribadi — Interactive Knowledge Graph (Muhammad Zaky Amani)

Tujuan Utama: Menampilkan rekam jejak akademik, prestasi Competitive Programming & Matematika, pengalaman mengajar/kepanitiaan, serta keahlian teknis dalam bentuk jaringan graf interaktif yang memvisualisasikan keterkaitan antar pencapaian.

Target Audiens: Perekrut Magang/Kerja (Software Engineering, Quantitative, Problem Setter), Dosen/Peneliti, dan Komunitas Competitive Programming.

Konsep & Gaya Visual: Node-and-Edge Graph UI (terinspirasi dari Obsidian Graph View dan struktur data graf/pohon algoritma). Menggunakan kanvas interaktif berlatar gelap (Dark Mode utama) dengan simpul bercahaya halus, garis penghubung (edges), dan simulasi fisika force-directed.

2. Arsitektur Informasi & Pemetaan Data CV (Graf)

Seluruh data dari CV Muhammad Zaky Amani dipetakan menjadi simpul (nodes) dan relasi (edges) di atas kanvas interaktif:

A. Root Node (Pusat)

ID: zaky-amani

Label: Muhammad Zaky Amani

Subtitle: Informatics Engineering Student @ ITB | Competitive Programmer & Math Enthusiast

Metadata Drawer:

Email: mzakyrice@gmail.com

LinkedIn: linkedin.com/in/zaky-amani

Lokasi: Bandung, Indonesia

B. Cluster Nodes (5 Kategori Utama)

Terhubung langsung ke Root Node:

Education (Pendidikan)

Experience (Pengalaman & Organisasi)

Honors & Awards (Prestasi & Beasiswa)

Skills & Interests (Keahlian & Minat)

Contact (Kontak & Tautan)

C. Leaf / Detail Nodes (Berdasarkan Data CV)

1. Cluster: Education

itb — Institut Teknologi Bandung (Agustus 2025 – Sekarang, Bandung)

Detail: Bachelor of Informatics Engineering | GPA: 3.90 / 4.00

alkausar — SMAS Insan Cendekia Al Kausar (Juli 2022 – Mei 2025, Kab. Sukabumi)

Detail: Jurusan IPA (Natural Science)

2. Cluster: Experience

itb-ct — Computational Thinking Problemsetter (ITB) (Sept 2026 – Sekarang, Bandung)

arkavidia-11 — Competitive Programming Staff (ARKAVIDIA 11.0) (Sept 2026 – Sekarang, Bandung)

impact-itb — Competition Staff (IMPACT ITB) (Maret 2026 – Juli 2026, Bandung)

Detail: Menyusun soal logika (problem setter) dan menjadi juri untuk kompetisi tingkat SMA.

iup-tutor — Mathematics Tutor (ITB IUP Prep) (Mei 2026)

Detail: Mengajar matematika untuk persiapan ujian masuk ITB International Undergraduate Program.

bpa-steik — Academic Staff (BPA STEI-K 25) (Nov 2025 – Juni 2026, Kab. Sumedang)

Detail: Mengajar rekan angkatan untuk mata kuliah Calculus 1 dan Discrete Mathematics, serta menyusun solusi kalkulus untuk shared drive akademik.

astar-courses — Mathematics Tutor (A Star Courses) (Feb 2026 – April 2026, Remote)

Detail: Mengajar materi Pengetahuan Kuantitatif UTBK serta mengoreksi dan meninjau kunci jawaban Penalaran Umum UTBK.

3. Cluster: Honors & Awards

icpc-2026 — ICPC Asia Jakarta 2026: Peringkat 30 (7th Nationally)

inc-2026 — Indonesia National Contest (INC) 2026: Peringkat 21

borneo-hack — BorNEO HackWknd 2026: Peringkat 19

bakti-bca — Bakti BCA Scholarship Awardee

osn-math — OSN Matematika Tingkat Kabupaten 2023: Juara 1 (1st Place)

logika-ui — Mathematics Individual Contest LOGIKA UI 2024: Top 16

kmnr-19 — Kompetisi Matematika Nalaria Realistik 19 (2024): Medali Perak (Silver Medal)

4. Cluster: Skills & Interests

Bahasa Pemrograman & Tools: C++, C, Python, GitHub

Minat Utama (Interests): Competitive Programming, Mathematics (Kalkulus, Matematika Diskrit, Logika)

Bahasa: English (Full Professional Proficiency)

D. Keterkaitan Lintas Kategori (Cross-Linking Edges)

Keunggulan utama tema graf adalah memperlihatkan korelasi nyata antar pengalaman, keahlian, dan prestasi Anda:

Competitive Programming terhubung ke: C++, ICPC Asia Jakarta 2026, INC 2026, ARKAVIDIA 11.0, dan Computational Thinking Problemsetter.

Mathematics terhubung ke: IMPACT ITB, BPA STEI-K 25, A Star Courses, ITB IUP Math Tutor, OSN Matematika 2023, LOGIKA UI 2024, dan KMNR 19.

Python & GitHub terhubung ke: BorNEO HackWknd 2026 dan Institut Teknologi Bandung.

Institut Teknologi Bandung terhubung ke: Bakti BCA Scholarship, GPA 3.90/4.00, ARKAVIDIA 11.0, IMPACT ITB, dan BPA STEI-K 25.

3. Antarmuka Pengguna (UI) & Komponen Overlay

Top-Left HUD (Identitas & Pencarian):

Badge nama Muhammad Zaky Amani + indikator status ("Informatics Engineering @ ITB • GPA 3.90").

Search Bar / Command Palette (Ctrl+K): Pencarian cepat node (misal ketik "ICPC", "C++", atau "Arkavidia") untuk langsung mengarahkan kamera ke node tersebut.

Top-Right Controls:

View Switcher: Beralih antara Mode Graf (Interaktif) dan Mode CV Klasik (Terstruktur) agar perekrut dapat membaca ringkasan dalam format linear standar jika diperlukan.

Theme Toggle: Dark Mode (nuansa algorithmic/dark slate) dan Light Mode (nuansa kertas bersih).

Unduh CV: Tombol unduh langsung file PDF Muhammad_Zaky_Amani_CV.pdf.

Bottom-Left Filter & Mini Controls:

Filter cluster (tampilkan semua, atau fokus hanya pada Prestasi, Pengalaman, atau Keahlian).

Tombol Zoom In, Zoom Out, dan Reset Graph.

Side Panel / Drawer (Detail Konten):

Panel glassmorphism di sisi kanan yang muncul saat sebuah node diklik, menampilkan jabatan/prestasi, periode waktu, lokasi, deskripsi poin per poin dari CV, serta daftar node lain yang terhubung (Connected Nodes).

4. Fitur Interaktif & Pengalaman Pengguna (UX)

Force-Directed Physics: Simulasi fisika ringan di mana node dengan koneksi terbanyak (seperti Mathematics, Competitive Programming, dan ITB) memiliki radius simpul yang sedikit lebih besar secara proporsional.

Neighbor Highlighting (Efek Hover): Mengarahkan kursor ke C++ akan langsung menyorot ICPC Asia Jakarta 2026, INC 2026, dan ARKAVIDIA 11.0, sementara simpul lain meredup.

Shortest Path Finder (Fitur Bonus Tema Algoritma): Fitur interaktif kecil di mana pengunjung bisa memilih dua node (misal dari OSN Matematika 2023 ke ICPC Asia Jakarta 2026) dan melihat jalur terpendek (BFS/Dijkstra highlight) yang menghubungkan perjalanan Anda!

Kontak Cepat: Klik pada node Contact membuka kartu dengan tombol salin email (mzakyrice@gmail.com) sekali klik dan tautan langsung ke LinkedIn.

5. Rekomendasi Tech Stack

Framework Frontend: Next.js (React) atau Vite + React + TypeScript.

Engine Visualisasi Graf: react-force-graph-2d (ringan, mendukung kustomisasi gambar/teks di atas HTML5 Canvas, dan mulus di 60 FPS).

Styling & Animasi: Tailwind CSS + Framer Motion (untuk transisi Side Panel dan Command Palette).

Ikon: Lucide React.

Data Layer: File terstruktur graphData.ts berisi array nodes dan links berdasarkan data CV di atas.

Deployment: Vercel atau GitHub Pages.

6. Struktur Repository (Project Architecture)

Struktur folder berikut dirancang agar modular, memisahkan logika graf/algoritma dari komponen UI dan data CV Anda (menggunakan pendekatan Vite + React + TypeScript atau Next.js App Router):

portfolio/
├── public/
│   ├── cv/
│   │   └── Muhammad_Zaky_Amani_CV.pdf   # File PDF CV untuk tombol unduh
│   ├── og-image.png                     # Preview thumbnail saat link dibagikan
│   └── favicon.ico
├── src/
│   ├── components/
│   │   ├── graph/
│   │   │   ├── GraphCanvas.tsx          # Wrapper utama react-force-graph-2d & custom canvas renderer
│   │   │   ├── GraphControls.tsx        # Kontrol zoom, reset kamera, & filter cluster (Bottom-Left)
│   │   │   └── PathFinderModal.tsx      # UI pemilih 2 node untuk visualisasi Shortest Path (BFS)
│   │   ├── hud/
│   │   │   ├── TopNavbar.tsx            # Identitas HUD, View Switcher, Theme Toggle, & Download CV
│   │   │   ├── CommandPalette.tsx       # Pencarian cepat node dengan shortcut Ctrl+K
│   │   │   └── NodeDetailDrawer.tsx     # Side panel detail CV & daftar connected nodes saat node diklik
│   │   └── classic/
│   │       └── ClassicResumeView.tsx    # Tampilan CV linear standar (alternatif aksesibilitas/mobile)
│   ├── data/
│   │   ├── graphNodes.ts                # Daftar seluruh simpul (Root, Cluster, Leaf dari CV)
│   │   ├── graphLinks.ts                # Daftar relasi hierarki & cross-linking edges
│   │   └── profileMeta.ts               # Metadata kontak, ringkasan profil, & konfigurasi warna cluster
│   ├── hooks/
│   │   ├── useGraphInteraction.ts       # State management hover, neighbor highlight, & selected node
│   │   ├── useWindowSize.ts             # Responsivitas dimensi HTML5 Canvas
│   │   └── useTheme.ts                  # Pengaturan Dark/Light mode untuk UI & warna canvas
│   ├── utils/
│   │   ├── shortestPath.ts              # Implementasi algoritma BFS untuk mencari jalur terpendek antar node
│   │   └── graphHelpers.ts              # Kalkulasi derajat simpul (degree) untuk ukuran radius dinamis
│   ├── types/
│   │   └── graph.ts                     # Definisi TypeScript interface (GraphNode, GraphLink, ClusterType)
│   ├── App.tsx                          # Root layout yang menggabungkan Kanvas Graf, HUD, & Drawer
│   ├── main.tsx                         # Entry point aplikasi
│   └── index.css                        # Konfigurasi Tailwind CSS & custom scrollbar/glassmorphism
├── .gitignore
├── index.html                           # Meta tags SEO & title halaman
├── package.json
├── tailwind.config.js
├── tsconfig.json
└── README.md                            # Dokumentasi cara menjalankan & memperbarui data graf


Penjelasan Direktori Utama

src/data/: Tempat tunggal (single source of truth) untuk seluruh isi CV Anda. Jika ke depan Anda menambah prestasi atau pengalaman baru, Anda cukup memperbarui graphNodes.ts dan graphLinks.ts tanpa menyentuh kode visualisasi.

src/utils/shortestPath.ts: Modul khusus yang mengimplementasikan Breadth-First Search (BFS) di atas adjacency list graf portofolio untuk mendukung fitur interaktif pencarian jalur terpendek antar dua node.

src/components/graph/: Berisi komponen rendering HTML5 Canvas dan kontrol interaksi kamera.

src/components/hud/: Lapisan antarmuka mengambang (overlay) di atas kanvas agar pengalaman eksplorasi tetap bersih dan responsif.

7. Kebutuhan Non-Fungsional

Performa 60 FPS: Rendering graf menggunakan HTML5 <canvas> agar interaksi drag, pan, dan zoom berjalan tanpa lag.

Responsif & Mobile-Friendly: Mendukung gestur sentuh (pinch-to-zoom) di ponsel serta menyediakan tombol cepat untuk beralih ke Mode CV Klasik di layar kecil.

Aksesibilitas & SEO: Mendukung navigasi keyboard (Ctrl+K, panah, Esc), mode reduced motion, serta struktur HTML semantik agar profil Muhammad Zaky Amani mudah terindeks oleh Google.