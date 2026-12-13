// ============================================================
// TRANCENSION ACADEMY — DATABASE DUNIA & KUIS
// [v5] Multi-konsentrasi (World System) + jalur belajar Duolingo
// ============================================================

// ---------- PETA DUNIA (KONSINTRASI) ----------
// quests = urutan node dalam path. Node berikutnya terbuka
// otomatis setelah node sebelumnya diselesaikan.
const CONCENTRATIONS = [
    {
        id: "marketing",
        name: "Digital Marketing",
        flag: "📊",
        theme: "marketing",
        tagline: "SEO, Konten & Media Sosial",
        units: [
            { title: "Unit 1", subtitle: "Fundamentals Pemasaran Digital", quests: ["q1", "q2", "q3"] },
            { title: "Unit 2", subtitle: "SEO Teknis & Strategi Konten", quests: ["q4", "q5", "q6", "q7"] },
            { title: "Unit 3", subtitle: "Ujian Akhir: Strategi Terpadu", quests: ["q8"] }
        ]
    },
    {
        id: "fintech",
        name: "Fintech",
        flag: "🏦",
        theme: "fintech",
        tagline: "Keuangan Digital & Teknologi Finansial",
        units: [
            { title: "Unit 1", subtitle: "Fundamental Inovasi Layanan Keuangan", quests: ["f1"] },
            { title: "Unit 2", subtitle: "Arsitektur Sistem Pembayaran Digital", quests: ["f2"] },
            { title: "Unit 3", subtitle: "Lanskap Investasi Online & WealthTech", quests: ["f3"] },
            { title: "Unit 4", subtitle: "Manajemen Risiko Finansial Berbasis Algoritma", quests: ["f4"] },
            { title: "Unit 5", subtitle: "Kepatuhan Hukum & Regulasi Keuangan Digital", quests: ["f5"] }
        ]
    },
    {
        id: "entrepreneurship",
        name: "Digital Entrepreneurship",
        flag: "🚀",
        theme: "entrepreneurship",
        tagline: "Startup & Bisnis Digital",
        units: [
            { title: "Unit 1", subtitle: "Validasi Ide Bisnis", quests: ["e1"] },
            { title: "Unit 2", subtitle: "Business Model Canvas (BMC)", quests: ["e2"] },
            { title: "Unit 3", subtitle: "Product-Market Fit & Growth", quests: ["e3"] },
            { title: "Unit 4", subtitle: "Unit Economics & Keuangan Startup", quests: ["e4"] },
            { title: "Unit 5", subtitle: "Ujian Akhir: Pitching & Pendanaan", quests: ["e5"] }
        ]
    },
    {
        id: "analytics",
        name: "Business Analytics",
        flag: "📈",
        theme: "analytics",
        tagline: "Data & Pengambilan Keputusan",
        units: [
            { title: "Unit 1", subtitle: "Berpikir dengan Data", quests: ["a1"] },
            { title: "Unit 2", subtitle: "A/B Testing & Eksperimen", quests: ["a2"] },
            { title: "Unit 3", subtitle: "Cohort & Retention Analysis", quests: ["a3"] },
            { title: "Unit 4", subtitle: "Visualisasi Data & Dashboard KPI", quests: ["a4"] },
            { title: "Unit 5", subtitle: "Ujian Akhir: Keputusan Berbasis Data", quests: ["a5"] }
        ]
    }
];

// ---------- XP PER QUEST (dipisah agar soal tak perlu disentuh) ----------
const QUEST_XP = {
    q1: 20, q2: 25, q3: 30, q4: 50, q5: 40, q6: 45, q7: 40, q8: 100,
    f1: 40, f2: 45, f3: 45, f4: 50, f5: 50,
    e1: 40, e2: 45, e3: 45, e4: 50, e5: 75,
    a1: 40, a2: 45, a3: 45, a4: 50, a5: 75
};

// ============================================================
// BANK SOAL — Soal q1 s.d. q8 TIDAK DIUBAH dari versi sebelumnya
// ============================================================

const quizData = {
    "q1": {
        title: "Kuis: Keyword Research 101",
        questions: [
            {
                slide_number: 1,
                question: "Keyword 'beli sepatu running murah' termasuk dalam tipe keyword...",
                options: { "A": "Informational", "B": "Transactional", "C": "Navigational", "D": "Geografis" },
                correct_answer: "B",
                clue: "Perhatikan kata 'beli'. Orang yang mengetiknya sedang ingin MELAKUKAN transaksi, atau sekadar ingin tahu sesuatu?",
                explanation: "Keyword transaksional mengandung niat beli yang jelas (kata 'beli', 'harga', 'diskon'). Orangnya sudah berada di tahap akhir funnel dan jauh lebih mungkin melakukan pembelian — inilah keyword paling berharga untuk konversi.",
                funFact: "Fakta unik: keyword transaksional punya conversion rate 2–5x lebih tinggi daripada keyword informational — karena orangnya sudah siap membayar!"
            },
            {
                slide_number: 2,
                question: "Keyword yang diketik untuk menuju situs tertentu (contoh: 'instagram login') disebut...",
                options: { "A": "Transactional", "B": "Informational", "C": "Navigational", "D": "Commercial" },
                correct_answer: "C",
                clue: "Bayangkan keyword ini seperti mengetik alamat kantor di GPS — orangnya sudah tahu mau ke mana, ia hanya butuh jalur tercepat menuju satu tujuan spesifik.",
                explanation: "Keyword navigational dipakai saat pengguna ingin menuju website atau halaman spesifik yang sudah mereka kenal (mis. 'youtube login', 'shopee'). Bisnis justru mengincar keyword navigational bermerk — artinya orang mencari MEREKA secara langsung.",
                funFact: "Tahukah kamu? Sekitar 15% pencarian di Google setiap harinya adalah pencarian yang BELUM PERNAH diketik siapa pun sebelumnya!"
            },
            {
                slide_number: 3,
                type: "tf",
                question: "Benar atau Salah: Keyword long-tail (seperti 'sepatu lari pria anti slip untuk maraton') biasanya memiliki persaingan lebih rendah dan niat beli lebih spesifik dibanding keyword pendek ('sepatu').",
                correct_answer: "BENAR",
                clue: "Makin panjang dan spesifik pencarian seseorang, makin jelas pula apa yang sedang mereka cari — dan biasanya lebih sedikit pesaing yang menargetkannya.",
                explanation: "Benar! Long-tail keyword punya volume pencarian lebih kecil per frasa, tetapi persaingannya jauh lebih rendah dan tingkat konversinya jauh lebih tinggi karena niat pencari sudah sangat spesifik.",
                funFact: "Lebih dari 70% total pencarian di internet sebenarnya berasal dari kombinasi long-tail keywords!"
            }
        ]
    },
    "q2": {
        title: "Kuis: The Marketing Funnel",
        questions: [
            {
                slide_number: 1,
                question: "Tahap 'TOFU' (Top of Funnel) berfokus untuk...",
                options: {
                    "A": "Menghasilkan penjualan langsung",
                    "B": "Membangun kesadaran (Awareness)",
                    "C": "Membuat audiens mempertimbangkan produk",
                    "D": "Menjaga loyalitas pelanggan"
                },
                correct_answer: "B",
                clue: "Visualisasikan corongnya: orang di bagian PALING ATAS baru saja mengenalmu. Apa yang paling masuk akal dilakukan pada orang yang baru kenal — langsung menjual, atau memperkenalkan diri?",
                explanation: "TOFU adalah tahap awareness. Audiens belum kenal brand-mu, jadi tujuannya membangun kesadaran dan kepercayaan awal lewat konten edukatif/hiburan berjangkauan luas. Menjual di tahap ini justru membuat audiens kabur.",
                funFact: "Istilah 'marketing funnel' dipopulerkan oleh E. St. Elmo Lewis pada tahun 1898 — konsep ini sudah berusia lebih dari 120 tahun!"
            },
            {
                slide_number: 2,
                question: "Konten apa yang paling cocok untuk tahap 'MOFU' (Middle of Funnel)?",
                options: {
                    "A": "Iklan viral TikTok",
                    "B": "Halaman 'Pricing' / Harga",
                    "C": "Studi kasus atau webinar",
                    "D": "Postingan blog 'Apa itu...'"
                },
                correct_answer: "C",
                clue: "Orang di tengah corong sudah tertarik tapi masih RAGU. Kira-kira mereka butuh sesuatu yang bersifat bukti dan pembelajaran mendalam, atau malah hiburan ringan?",
                explanation: "MOFU adalah tahap consideration. Audiens sedang membandingkan solusi, jadi konten pemberi bukti dan wawasan mendalam — studi kasus, webinar, perbandingan produk — paling efektif menggeser mereka menuju keputusan.",
                funFact: "Fakta: mayoritas marketer B2B menilai studi kasus sebagai konten paling ampuh untuk mengubah prospek jadi pelanggan."
            },
            {
                slide_number: 3,
                type: "order",
                question: "Urutkan perjalanan pelanggan di Marketing Funnel dari paling atas hingga menjadi pelanggan setia!",
                steps: [
                    "TOFU — Membangun kesadaran (Awareness)",
                    "MOFU — Mempertimbangkan solusi (Consideration)",
                    "BOFU — Mengambil keputusan beli (Conversion)",
                    "Retention — Menjaga loyalitas & pembelian ulang"
                ],
                clue: "Mulai dari tahap orang baru kenal brand (TOFU), lalu mempertimbangkan (MOFU), memutuskan beli (BOFU), hingga bertahan setia (Retention).",
                explanation: "Urutan funnel yang tepat: TOFU (kenal) → MOFU (pertimbang) → BOFU (beli) → Retention (loyal). Setiap tahap membutuhkan jenis konten dan pesan yang berbeda!",
                funFact: "Biaya mempertahankan pelanggan lama rata-rata 5x lebih murah dibandingkan mengakuisisi pelanggan baru dari nol!"
            }
        ]
    },
    "q3": {
        title: "Kuis: Platform Fundamentals",
        questions: [
            {
                slide_number: 1,
                question: "Platform mana yang umumnya lebih berfokus pada konten visual estetik dan 'aspirational'?",
                options: { "A": "TikTok", "B": "LinkedIn", "C": "Instagram", "D": "Facebook" },
                correct_answer: "C",
                clue: "Pikirkan platform yang identik dengan feed estetik, foto lifestyle, dan konten yang memicu reaksi 'wow, keren!' — bukan platform teks profesional atau video cepat.",
                explanation: "Instagram dibangun di atas estetika visual: grid rapi, foto berkualitas, konten aspirasional. Bandingkan: TikTok unggul di video cepat & autentik, LinkedIn di konten profesional B2B, Facebook di komunitas. Memilih platform = mencocokkan format konten dengan budaya platformnya.",
                funFact: "Fakta unik: Instagram awalnya bernama 'Burbn' — aplikasi check-in lokasi! Fitur fotonya justru paling disukai user, akhirnya seluruh aplikasi di-pivot jadi platform foto."
            }
        ]
    },
    "q4": {
        title: "Kuis: On-Page SEO Basics",
        questions: [
            {
                slide_number: 1,
                question: "Elemen on-page mana yang paling menentukan keputusan klik di hasil pencarian?",
                options: { "A": "Warna tombol CTA", "B": "Tag judul (Title Tag)", "C": "Jumlah followers", "D": "Panjang nama domain" },
                correct_answer: "B",
                clue: "Ingat saat kamu melihat halaman hasil Google: ada judul biru besar, URL, dan deskripsi kecil. Elemen mana yang PERTAMA membentuk kesan sebelum kamu memutuskan klik?",
                explanation: "Title tag adalah judul biru besar di hasil pencarian — elemen pertama yang dibaca pengguna sebelum memutuskan klik. Title yang mengandung keyword dan menarik langsung mendongkrak CTR, yang menjadi sinyal positif bagi ranking.",
                funFact: "Tahukah kamu? Google hanya menampilkan sekitar 50–60 karakter title tag. Lebih dari itu? Judulmu dipotong jadi '...' — taruh keyword utama di awal!"
            },
            {
                slide_number: 2,
                question: "Panjang ideal meta description agar tidak terpotong di Google adalah...",
                options: { "A": "10–20 karakter", "B": "50–60 karakter", "C": "150–160 karakter", "D": "300–500 karakter" },
                correct_answer: "C",
                clue: "Terlalu pendek = ruang promosi terbuang. Terlalu panjang = terpotong jadi '...'. Google memberi ruang cukup untuk 1–2 kalimat penuh.",
                explanation: "Meta description ideal ±150–160 karakter agar tampil utuh di halaman hasil pencarian. Meski bukan faktor ranking langsung, deskripsi yang menarik meningkatkan CTR — dan CTR yang tinggi memberi sinyal relevansi ke Google.",
                funFact: "Ironi SEO: meta description TIDAK memengaruhi ranking langsung — tapi memengaruhi CTR, dan CTR tinggi justru mendongkrak ranking. Jadi tetap wajib ditulis menarik!"
            }
        ]
    },
    "q5": {
        title: "Kuis: Content Ideation Mastery",
        questions: [
            {
                slide_number: 1,
                question: "Apa yang dimaksud dengan 'content pillar'?",
                options: {
                    "A": "Pilar dekorasi studio foto",
                    "B": "Jenis iklan berbayar di media sosial",
                    "C": "Tema-tema utama yang menjadi fondasi seluruh konten",
                    "D": "Software penjadwalan posting"
                },
                correct_answer: "C",
                clue: "Analogi arsitektur: pilar adalah struktur utama yang menopang seluruh bangunan. Dalam konten, 'pilar' merujuk pada struktur tema — bukan alat, bukan format iklan.",
                explanation: "Content pillar adalah 3–5 tema besar yang menjadi fondasi seluruh konten sebuah brand. Dengan pilar yang jelas, ide konten jadi terarah, pesan brand konsisten, dan audiens tahu kamu ahli dalam apa.",
                funFact: "Brand besar biasanya punya 3–5 content pillar saja. Contoh: Nike berputar di sekitar 'atlet', 'inovasi', dan 'inspirasi' — nggak lebih!"
            },
            {
                slide_number: 2,
                question: "Sumber ide konten yang paling sehat dan berkelanjutan adalah...",
                options: {
                    "A": "Menyalin konten kompetitor mentah-mentah",
                    "B": "Riset keyword dan mendengarkan pertanyaan audiens",
                    "C": "Posting apa saja asal rajin",
                    "D": "Menunggu ide datang sendiri"
                },
                correct_answer: "B",
                clue: "Ide 'berkelanjutan' berarti tidak akan pernah habis. Sumber mana yang tak akan habis: pertanyaan nyata dari audiens, atau meniru orang lain?",
                explanation: "Riset keyword + mendengarkan pertanyaan audiens (komentar, forum, FAQ) adalah sumber ide tanpa batas karena selalu ada pertanyaan baru. Menyalin kompetitor membuatmu selalu selangkah di belakang; menunggu inspirasi membuat kalender konten kacau.",
                funFact: "Strategi 'They Ask, You Answer' terbukti membangun trust lebih cepat — karena kontenmu langsung menjawab kebingungan nyata audiens."
            }
        ]
    },
    "q6": {
        title: "Kuis: Technical SEO Basics",
        questions: [
            {
                slide_number: 1,
                question: "Yang dimaksud 'page speed' dalam SEO teknikal adalah...",
                options: {
                    "A": "Kecepatan penulis membuat artikel",
                    "B": "Waktu yang dibutuhkan halaman untuk dimuat",
                    "C": "Kecepatan internet penyedia layanan",
                    "D": "Jumlah gambar per halaman"
                },
                correct_answer: "B",
                clue: "Fokus pada kata 'speed' dari sudut pandang pengunjung: berapa lama ia harus MENUNGGU sebelum halaman bisa dibaca?",
                explanation: "Page speed adalah durasi yang dibutuhkan halaman untuk termuat dan siap diakses. Ini faktor ranking sekaligus pengalaman pengguna: lebih dari separuh pengunjung mobile meninggalkan situs yang loading lebih dari 3 detik.",
                funFact: "Angka yang mengejutkan: lebih dari separuh pengunjung mobile langsung kabur jika website loading lebih dari 3 detik. Lambat = selesai."
            },
            {
                slide_number: 2,
                question: "Mengapa website wajib 'mobile-friendly'?",
                options: {
                    "A": "Supaya terlihat mahal dan premium",
                    "B": "Karena laptop sudah jarang digunakan",
                    "C": "Karena Google menggunakan mobile-first indexing",
                    "D": "Sebenarnya tidak wajib"
                },
                correct_answer: "C",
                clue: "Google tidak menilai dari 'tampilan premium'. Pikirkan: dari perangkat apa mayoritas orang membuka website hari ini — dan bagaimana Google menyesuaikan diri?",
                explanation: "Sejak 2019 Google memakai mobile-first indexing: versi MOBILE-lah yang di-crawl dan dinilai lebih dulu. Website berantakan di HP = berantakan di mata Google, sebagus apa pun tampilan desktop-mu.",
                funFact: "Sejak 2019, Google MENILAI versi mobile-mu DULU, bukan desktop. Website jelek di HP = jelek di mata Google."
            }
        ]
    },
    "q7": {
        title: "Kuis: Social Media Content Calendar",
        questions: [
            {
                slide_number: 1,
                question: "Manfaat utama content calendar adalah...",
                options: {
                    "A": "Otomatis menambah followers",
                    "B": "Konsistensi posting dan perencanaan yang terukur",
                    "C": "Menghemat biaya iklan",
                    "D": "Menghapus komentar negatif"
                },
                correct_answer: "B",
                clue: "Apa fungsi utama kalender di dunia nyata? Ia tidak mengerjakan apa pun secara otomatis — ia memastikan sesuatu terjadi SECARA TERATUR dan terencana.",
                explanation: "Content calendar menjamin konsistensi dan perencanaan: kamu tahu kapan posting apa, konten musiman tidak terlewat, dan tim tidak panik mencari ide mendadak. Konsistensi inilah yang dipercaya algoritma dan dinantikan audiens.",
                funFact: "Konsistensi mengalahkan frekuensi: posting 3x seminggu teratur jauh lebih efektif daripada 10x sehari lalu menghilang sebulan!"
            },
            {
                slide_number: 2,
                question: "Sesuai 'rule of thirds', komposisi konten yang sehat adalah...",
                options: {
                    "A": "100% konten promosi",
                    "B": "90% promosi, 10% edukasi",
                    "C": "Tidak perlu komposisi khusus",
                    "D": "1/3 value, 1/3 interaksi, 1/3 promosi"
                },
                correct_answer: "D",
                clue: "Nama aturannya 'rule of THIRDS' — petunjuknya sudah ada di angkanya: konten dibagi menjadi tiga bagian yang seimbang.",
                explanation: "Rule of thirds membagi konten menjadi ⅓ value (edukasi/solusi), ⅓ interaksi (tanya-jawab, cerita), dan ⅓ promosi. Komposisi ini menjaga audiens tidak merasa terus-menerus dijual — penyebab utama orang unfollow.",
                funFact: "Ternyata 'rule of thirds' diadopsi dari dunia FOTOGRAFI — komposisi sepertiga membuat mata audiens berhenti dari scrolling. Seni dan marketing saudara!"
            }
        ]
    },
    "q8": {
        title: "👑 BOSS: Capstone Strategi Digital",
        questions: [
            {
                slide_number: 1,
                question: "Langkah PERTAMA menyusun strategi digital untuk bisnis baru adalah...",
                options: {
                    "A": "Riset audiens dan menetapkan tujuan (SMART goal)",
                    "B": "Langsung memasang iklan di semua platform",
                    "C": "Membeli followers agar terlihat kredibel",
                    "D": "Mendesain ulang logo"
                },
                correct_answer: "A",
                clue: "Umpamakan perang: jenderal hebat tidak langsung menyerang. Ia memetakan medan dan menetapkan target terlebih dahulu sebelum bergerak.",
                explanation: "Strategi selalu dimulai dari riset audiens + tujuan SMART (Specific, Measurable, Achievable, Relevant, Time-bound). Tanpa ini, semua taktik — iklan, konten, desain — hanyalah tebakan mahal tanpa arah.",
                funFact: "SMART = Specific, Measurable, Achievable, Relevant, Time-bound. Kerangka legendaris ini diperkenalkan George T. Doran di jurnal Management Review tahun 1981!"
            },
            {
                slide_number: 2,
                question: "Metrik paling relevan untuk mengukur kesuksesan BISNIS (bukan vanity metric) adalah...",
                options: {
                    "A": "Jumlah likes per posting",
                    "B": "Jumlah views story",
                    "C": "Jumlah emoji di komentar",
                    "D": "Conversion rate"
                },
                correct_answer: "D",
                clue: "Likes, views, dan emoji mengukur POPULARITAS. Pertanyaannya: metrik mana yang mengukur tindakan nyata — orang melakukan aksi bernilai bisnis (membeli, mendaftar)?",
                explanation: "Conversion rate mengukur persentase orang yang melakukan aksi bernilai bisnis: membeli, mendaftar, download. Likes dan views adalah vanity metrics — terlihat bagus tapi tidak otomatis membayar tagihan.",
                funFact: "Rata-rata conversion rate e-commerce dunia hanya 2–3%. Angka kecil yang benar-benar berbicara."
            },
            {
                slide_number: 3,
                question: "Urutan funnel yang benar untuk meluncurkan produk baru adalah...",
                options: {
                    "A": "TOFU → MOFU → BOFU",
                    "B": "BOFU → TOFU",
                    "C": "MOFU saja cukup",
                    "D": "Acak asal jalan"
                },
                correct_answer: "A",
                clue: "Seperti hubungan manusia: kenalan → dekat → percaya → komitmen. Corong pemasaran mengikuti pola psikologis yang sama, dari kenal menuju beli.",
                explanation: "Peluncuran yang sehat mengalir TOFU (kenalkan masalah & brand) → MOFU (bangun kepercayaan dengan bukti) → BOFU (penawaran & CTA). Hard-sell di awal seperti melamar nikah di kencan pertama: hampir selalu ditolak.",
                funFact: "Meluncurkan produk dengan urutan funnel yang benar bisa menggandakan conversion. Hard-sell ke orang yang belum kenal kamu itu seperti melamar nikah di kencan pertama! 💍😅"
            }
        ]
    },

    // ============================================================
    // [BARU] KUIS DUNIA LAIN — sengaja 1 quest (2 slide) dulu,
    // agar ringan. Tambahkan f2, e2, a2 dst. nanti.
    // ============================================================
        "f1": {
        title: "Kuis: Inovasi Layanan Keuangan",
        questions: [
            {
                slide_number: 1,
                question: "Apa esensi utama dari kehadiran Financial Technology (Fintech) dalam mendisrupsi model bisnis perbankan tradisional?",
                options: {
                    "A": "Menggantikan seluruh kantor cabang fisik bank dengan mesin ATM pintar di setiap area perkotaan.",
                    "B": "Membongkar (unbundling) dan memodernisasi fungsi transaksi keuangan tradisional agar lebih efisien, fleksibel, dan terjangkau.",
                    "C": "Mewajibkan seluruh transaksi pembayaran internasional menggunakan mata uang kripto tunggal.",
                    "D": "Mengalihkan seluruh fungsi pengawasan perbankan nasional kepada perusahaan rintisan (startup).",
                },
                correct_answer: "B",
                clue: "Pikirkan konsep 'unbundling' — Fintech tidak membangun ulang seluruh bank dari nol, melainkan memilah dan mengoptimalkan fungsi-fungsi spesifik secara digital.",
                explanation: "Fintech mendisrupsi bank konvensional dengan memisahkan (unbundle) berbagai jenis transaksi keuangan (seperti pembayaran, pinjaman, investasi) dan menyajikannya secara digital, cepat, transparan, serta berbiaya rendah. Langkah ini memotong birokrasi kaku yang selama ini membebani bank tradisional.",
                funFact: "Meski populer dalam dekade terakhir, istilah 'Fintech' sebenarnya pertama kali tercatat pada tahun 1971 untuk menggambarkan teknologi sistem back-end di bank-bank besar!"
            },
            {
                slide_number: 2,
                question: "Dalam skema Peer-to-Peer (P2P) Lending, apa peran hakiki dari perusahaan penyelenggara platform Fintech?",
                options: {
                    "A": "Menyerap dana masyarakat dalam bentuk deposito lalu menyalurkannya kembali sebagai kredit bank.",
                    "B": "Bertindak sebagai fasilitator pasar digital yang mempertemukan pemberi dana (lender) dan penerima dana (borrower).",
                    "C": "Menjamin 100% dana investasi pasti kembali tanpa ada risiko kerugian.",
                    "D": "Membeli aset properti secara langsung untuk disewakan kepada publik.",
                },
                correct_answer: "B",
                clue: "Perhatikan istilah 'Peer-to-Peer' — platform bertindak sebagai jembatan/marketplace antara dua pihak.",
                explanation: "Penyelenggara P2P Lending tidak bertindak sebagai lembaga penyerap tabungan masyarakat, melainkan sebagai fasilitator marketplace teknologi yang mempertemukan pihak yang membutuhkan dana (borrower) dengan pihak yang ingin memberikan pendanaan (lender).",
                funFact: "Di Indonesia, industri P2P Lending berizin OJK mencatatkan outstanding pembiayaan yang tumbuh pesat hingga menembus angka Rp80,07 triliun pada awal 2025!"
            },
            {
                slide_number: 3,
                question: "Pada awal perkembangannya, Fintech dikenal melakukan 'unbundling' terhadap layanan bank konvensional. Namun dalam evolusi Neobanking saat ini, muncul fenomena 're-bundling'. Apakah yang dimaksud dengan fenomena 're-bundling' ini dalam strategi bisnis Neobanking?",
                options: {
                    "A": "Neobanking membeli kembali gedung-gedung cabang fisik bank konvensional yang telah ditutup.",
                    "B": "Neobanking menyatukan kembali berbagai produk keuangan digital yang sempat terpisah ke dalam satu platform ekosistem tunggal yang terintegrasi.",
                    "C": "Neobanking menyerahkan seluruh pengelolaan data transaksi nasabah kepada bank sentral.",
                    "D": "Neobanking mewajibkan nasabah menggabungkan rekening bank konvensional dengan akun P2P Lending dalam satu kartu fisik.",
                },
                correct_answer: "B",
                clue: "Perhatikan kata 're-bundling' (mengemas kembali). Setelah Fintech memecah layanan bank menjadi aplikasi-aplikasi spesifik, Neobank berupaya menyatukannya kembali secara digital.",
                explanation: "Fenomena unbundling terjadi saat startup fintech mengambil satu fungsi spesifik bank (seperti transfer atau pinjaman). Namun untuk meningkatkan retention dan Lifetime Value (LTV) pelanggan, Neobank melakukan re-bundling dengan menyediakan ekosistem finansial lengkap (tabungan, investasi, asuransi, pembayaran) dalam satu platform digital tanpa beban infrastruktur fisik.",
                funFact: "Konsep 'creative destruction' dari ekonom Joseph Schumpeter sering digunakan oleh pakar fintech untuk menggambarkan bagaimana Neobank merombak ulang dan menyusun kembali layanan keuangan langsung di sekeliling kebutuhan pengguna!"
            },
            {
                slide_number: 4,
                question: "Secara struktur keuangan, perbedaan paling fundamental antara penyaluran kredit oleh Bank Konvensional dan penyaluran dana melalui P2P Lending terletak pada pengalihan risiko neraca (balance sheet risk). Pernyataan manakah yang paling tepat menjelaskan hal tersebut?",
                options: {
                    "A": "Bank konvensional menanggung risiko kredit pada neracanya sendiri (on-balance sheet), sedangkan P2P Lending bertindak sebagai marketplace di mana risiko kredit dialihkan langsung ke pemberi dana (off-balance sheet).",
                    "B": "P2P Lending wajib mencatatkan seluruh pinjaman peminjam sebagai aset tetap di dalam neraca perusahaan penyelenggara.",
                    "C": "Bank konvensional tidak mencatatkan kredit yang disalurkan ke dalam neraca karena dijamin penuh oleh bank sentral.",
                    "D": "P2P Lending menanggung seluruh kerugian pinjaman macet menggunakan modal disetor penyelenggara sebelum meminta dana lender.",
                },
                correct_answer: "A",
                clue: "Fokus pada istilah 'on-balance sheet' (risiko di neraca lembaga) vs 'off-balance sheet' (risiko di luar neraca lembaga/langsung ke pemodal).",
                explanation: "Bank konvensional adalah lembaga intermediasi penuh yang mengambil risiko kredit ke dalam neracanya (on-balance sheet) dan membayar kewajiban bunga pasti kepada deposan. Sebaliknya, P2P Lending adalah platform fasilitator/marketplace di mana dana mengalir dari lender ke borrower secara langsung (off-balance sheet), sehingga risiko wanprestasi/gagal bayar sepenuhnya menjadi porsi risiko yang ditanggung oleh lender.",
                funFact: "Karena bersifat off-balance sheet, platform P2P Lending dilarang oleh regulasi OJK (seperti POJK 10/2022) untuk bertindak sebagai penjamin pinjaman langsung atau menghimpun dana di rekening pribadi/operasionalnya!"
            },
            {
                slide_number: 5,
                question: "Maturity Transformation adalah fungsi klasik bank mengubah simpanan jangka pendek menjadi pinjaman jangka panjang. Mengapa Neobank murni digital tanpa kantor cabang berisiko mengalami 'Digital Bank Run' yang jauh lebih cepat dan masif dibanding bank konvensional saat terjadi krisis kepercayaan?",
                options: {
                    "A": "Sebab nasabah Neobank diwajibkan mencetak buku tabungan fisik sebelum melakukan penarikan dana.",
                    "B": "Sebab kemudahan akses aplikasi 24/7, ketiadaan friksi fisik, dan keterhubungan nasabah via media sosial memungkinkan pemindahan dana masif dalam hitungan menit.",
                    "C": "Sebab Neobank tidak dilindungi oleh lembaga penjamin simpanan resmi di negara mana pun.",
                    "D": "Sebab seluruh dana nasabah di Neobank dikunci dalam instrumen investasi berjangka 10 tahun.",
                },
                correct_answer: "B",
                clue: "Bandingkan kepanikan antrean fisik di depan pintu bank konvensional versus kemudahan memindahkan saldo lewat beberapa ketukan di layar smartphone secara real-time.",
                explanation: "Neobank beroperasi di lingkungan tanpa friksi fisik (frictionless). Saat isu ketidakstabilan berembus cepat di media sosial, nasabah yang tech-savvy dapat memindahkan seluruh dananya secara serentak dalam hitungan menit melalui smartphone tanpa terhambat jam buka cabang fisik, memicu fenomena Digital Bank Run.",
                funFact: "Peristiwa jatuhnya Silicon Valley Bank (SVB) pada tahun 2023 menjadi contoh nyata fenomena Digital Bank Run modern, di mana puluhan miliar dolar AS ditarik nasabah hanya dalam waktu 24 jam via aplikasi digital!"
            }
        ]
    },
    "f2": {
        title: "Kuis: Sistem Pembayaran Digital",
        questions: [
            {
                slide_number: 1,
                question: "Ketika seorang konsumen berbelanja di platform e-commerce dan memilih metode pembayaran, komponen arsitektur apakah yang bertindak sebagai pintu gerbang (gateway) aman untuk memproses dan mengotorisasi data transaksi tersebut?",
                options: {
                    "A": "Payment Gateway",
                    "B": "Web Browser",
                    "C": "Core Banking System lokal milik merchant",
                    "D": "Social Media Feed",
                },
                correct_answer: "A",
                clue: "Kata kuncinya adalah 'Gateway' — pintu gerbang penghubung antara situs e-commerce, pelanggan, dan jaringan pemroses pembayaran (bank/PJP).",
                explanation: "Payment Gateway adalah infrastruktur perangkat lunak yang mengotorisasi dan memproses transaksi pembayaran secara aman antara platform e-commerce (merchant) dan Penyedia Jasa Pembayaran (PJP) atau bank. Payment Gateway memastikan data sensitif terenkripsi saat dikirimkan.",
                funFact: "PayPal, yang diluncurkan pada tahun 1998 oleh Elon Musk dan rekan-rekannya, merupakan salah satu pionir global Payment Gateway & sistem pembayaran digital terbesar di dunia!"
            },
            {
                slide_number: 2,
                question: "Bank Indonesia menetapkan QRIS (Quick Response Code Indonesian Standard) sebagai standar tunggal kode QR pembayaran di Indonesia. Apa tujuan utama dari pembentukan standar nasional ini?",
                options: {
                    "A": "Mewajibkan merchant memasang puluhan stiker QR dari setiap aplikasi penyedia pembayaran yang berbeda.",
                    "B": "Memastikan interoperabilitas sehingga satu kode QR yang sama dapat dipindai oleh aplikasi pembayaran digital manapun (interoperable).",
                    "C": "Mengganti fungsi nomor ponsel pengguna menjadi nomor rekening bank konvensional secara paksa.",
                    "D": "Membatasi transaksi QR hanya boleh dilakukan di toko grosir besar di area perkotaan.",
                },
                correct_answer: "B",
                clue: "Sebelum ada QRIS, satu toko bisa dipenuhi stiker QR berbeda-beda. Dengan QRIS, konsep utamanya adalah: 'Satu QR Code untuk semua aplikasi'.",
                explanation: "Sebelum QRIS diluncurkan pada 17 Agustus 2019, setiap penyedia aplikasi pembayaran menggunakan format QR yang eksklusif dan terfragmentasi. QRIS hadir sebagai standar nasional agar seluruh aplikasi PJP (bank maupun e-wallet) dapat saling terhubung dan memindai stiker QR yang sama (interoperable).",
                funFact: "QRIS secara resmi wajib diterapkan oleh seluruh Penyedia Jasa Pembayaran sejak 31 Desember 2019 dan kini telah diadopsi oleh puluhan juta merchant UMKM di seluruh Indonesia!"
            },
            {
                slide_number: 3,
                question: "Di supermarket besar, kasir menginput total belanjaan Anda ke mesin EDC. Layar mesin kemudian menampilkan kode QRIS baru yang sudah berisi angka tepat tagihan Anda, sehingga Anda tinggal memindai tanpa perlu mengetik nominal. Metode QRIS ini disebut...",
                options: {
                    "A": "QRIS MPM Statis",
                    "B": "QRIS MPM Dinamis",
                    "C": "QRIS Manual Cash Out",
                    "D": "QRIS Offline Voucher",
                },
                correct_answer: "B",
                clue: "Kodenya dihasilkan secara real-time dari perangkat/mesin ('Dinamis') dan sudah menyertakan angka tagihan secara otomatis.",
                explanation: "QRIS MPM Dinamis ditampilkan melalui perangkat elektronik seperti mesin EDC atau layar smartphone. Nominal transaksi diinput terlebih dahulu oleh merchant, sehingga pembeli cukup memindai dan langsung mengonfirmasi pembayaran dengan memasukkan PIN.",
                funFact: "Keunggulan QRIS MPM Dinamis adalah menghilangkan risiko kesalahan ketik nominal (human error) oleh pembeli, sehingga sangat cocok untuk bisnis ritel bervolume transaksi tinggi!"
            },
            {
                slide_number: 4,
                question: "Dalam alur pemrosesan transaksi kartu kredit/debet melalui Payment Gateway, terdapat dua tahap krusial yaitu 'Authorization' dan 'Settlement'. Apakah perbedaan teknis utama antara kedua tahap ini?",
                options: {
                    "A": "Authorization memindahkan dana fisik antar-bank, sedangkan Settlement mengecek batas kredit.",
                    "B": "Authorization memblokir dan memverifikasi ketersediaan dana di bank penerbit (Issuing Bank) secara real-time, sedangkan Settlement adalah proses pemindahan dana riil dari Issuing Bank ke rekening merchant (Acquirer).",
                    "C": "Authorization terjadi setelah barang diterima pembeli di rumah, sedangkan Settlement terjadi sebelum transaksi dibuat.",
                    "D": "Authorization dilakukan oleh pembeli secara manual, sedangkan Settlement dilakukan oleh penyedia jasa kurir pengiriman.",
                },
                correct_answer: "B",
                clue: "Authorization = 'pemeriksaan & pencadangan saldo/plafon' secara real-time; Settlement = 'eksekusi pemindahan dana' yang umumnya dilakukan secara batch pada akhir hari.",
                explanation: "Authorization bertugas memverifikasi keabsahan kartu dan mencadangkan/memblokir saldo pelanggan di Issuing Bank secara real-time saat checkout. Sementara Settlement adalah proses pembukuan akhir di mana dana benar-benar dipindahkan dari Issuing Bank ke rekening Merchant (Acquirer).",
                funFact: "Proses otorisasi transaksi kartu secara global rata-rata hanya membutuhkan waktu 1 hingga 3 detik melalui jaringan pemrosesan pembayaran!"
            },
            {
                slide_number: 5,
                question: "Saat koneksi internet terputus di tengah pemrosesan HTTP POST pada Payment API e-commerce, sistem klien secara otomatis melakukan pengiriman ulang (retry). Mekanisme arsitektural manakah yang paling efektif mencegah terjadinya penagihan ganda (double charge) pada akun nasabah?",
                options: {
                    "A": "Klien wajib mengubah alamat IP server secara acak setiap kali melakukan retry transaksi.",
                    "B": "Penerapan Idempotency Key unik pada header HTTP request, di mana server memeriksa cache/database terdistribusi dan mengembalikan hasil transaksi awal jika key yang sama terdeteksi.",
                    "C": "Server mematikan koneksi basis data selama 5 menit setiap kali menerima request dari IP yang sama.",
                    "D": "Klien menghapus seluruh cookie dan session data pengguna sebelum melakukan request ulang.",
                },
                correct_answer: "B",
                clue: "Konsep 'Idempotens' — mengeksekusi operasi berulang kali dengan kunci yang sama akan menghasilkan state akhir yang sama persis tanpa duplikasi efek samping.",
                explanation: "Idempotency Key (biasanya UUIDv4) dikirimkan dalam header HTTP (misal: Idempotency-Key). Begitu server Payment Gateway menerima request, server memeriksa storage terdistribusi (seperti Redis). Jika key tersebut pernah diproses, server langsung mengembalikan respons yang tersimpan dari eksekusi pertama tanpa memicu pendebetan ulang.",
                funFact: "Standar SNAP API Bank Indonesia merekomendasikan penggunaan Idempotency Key dan Nonce acak untuk menjamin keamanan serta konsistensi transaksi elektronik nasional!"
            }
        ]
    },
    "f3": {
        title: "Kuis: Investasi Online & WealthTech",
        questions: [
            {
                slide_number: 1,
                question: "Istilah 'Robo-Advisor' semakin populer dalam aplikasi investasi online. Apakah definisi paling tepat dari Robo-Advisor?",
                options: {
                    "A": "Robot fisik yang ditempatkan di galeri investasi untuk melayani pendaftaran nasabah secara tatap muka.",
                    "B": "Layanan berbasis algoritma dan Machine Learning yang mengotomatisasi perencanaan serta pengelolaan portofolio investasi berdasarkan profil risiko pengguna.",
                    "C": "Petugas layanan pelanggan (customer service) manusia yang membalas pesan pengguna selama 24 jam.",
                    "D": "Perangkat lunak ilegal untuk memanipulasi pergerakan harga saham di bursa efek.",
                },
                correct_answer: "B",
                clue: "Kata 'Robo' melambangkan otomatisasi algoritma cerdas, sedangkan 'Advisor' berarti penasihat alokasi portofolio.",
                explanation: "Robo-Advisor adalah platform berbasis algoritma cerdas yang menganalisis profil risiko, usia, dan tujuan keuangan investor untuk merancang serta mengelola portofolio investasi secara otomatis. Layanan ini menggantikan peran penasihat keuangan tradisional dengan biaya pengolahan (management fee) yang lebih efisien.",
                funFact: "Istilah 'Robo-Advisor' mungkin terdengar seperti karakter fiksi ilmiah, namun sebenarnya merujuk pada algoritma matematika efisien yang mampu mengarahkan alokasi dana secara otomatis!"
            },
            {
                slide_number: 2,
                question: "Pepatah terkenal dalam dunia investasi 'Don't put all your eggs in one basket' (Jangan letakkan semua telur dalam satu keranjang) mengilustrasikan prinsip dasar...",
                options: {
                    "A": "Pemusatan modal hanya pada satu saham terpopuler.",
                    "B": "Diversifikasi portofolio untuk menyebar dan memitigasi risiko kerugian.",
                    "C": "Penarikan seluruh simpanan dari rekening bank untuk disimpan di rumah.",
                    "D": "Pembelian aset berisiko tinggi tanpa melakukan analisis terlebih dahulu.",
                },
                correct_answer: "B",
                clue: "Menyebar alokasi dana ke beberapa instrumen atau sektor berbeda agar jika satu sektor turun, aset lainnya dapat menopang.",
                explanation: "Prinsip diversifikasi mengajarkan investor untuk menyebar modalnya ke berbagai jenis instrumen (seperti kombinasi saham, obligasi, dan reksa dana) atau sektor industri yang berbeda. Tujuannya adalah mengurangi risiko kerugian total apabila salah satu aset mengalami penurunan harga.",
                funFact: "Dalam teori portofolio modern (MPT), diversifikasi dianggap sebagai satu-satunya 'free lunch' dalam dunia finansial karena dapat menurunkan risiko tanpa harus mengorbankan ekspektasi imbal hasil!"
            },
            {
                slide_number: 3,
                question: "Pada aplikasi trading saham ritel, pengguna dapat memilih tipe instruksi transaksi. Apakah perbedaan operasional paling mendasar antara instruksi 'Market Order' dan 'Limit Order'?",
                options: {
                    "A": "Market Order mengeksekusi transaksi secara instan pada harga terbaik yang tersedia di orderbook saat itu, sedangkan Limit Order mengeksekusi transaksi hanya pada batas harga spesifik yang ditentukan pengguna.",
                    "B": "Market Order hanya dapat diakses saat pasar tutup, sedangkan Limit Order aktif sepanjang hari.",
                    "C": "Market Order membebaskan biaya komisi broker, sedangkan Limit Order mengenakan biaya ganda.",
                    "D": "Market Order membatasi pembelian maksimal 1 lot, sedangkan Limit Order tidak memiliki batasan lot.",
                },
                correct_answer: "A",
                clue: "Market Order mengutamakan kepastian & kecepatan eksekusi harga riil; Limit Order mengutamakan kontrol presisi atas batas harga.",
                explanation: "Market Order memprioritaskan kecepatan eksekusi dengan langsung mencocokkan instruksi pada harga penawaran/permintaan terbaik yang tersedia di orderbook bursa. Sebaliknya, Limit Order memprioritaskan kontrol harga, di mana order hanya akan match jika harga pasar menyentuh atau melampaui batas harga (limit price) yang dipasang investor.",
                funFact: "Pada saham berlikuiditas rendah, penggunaan Market Order dalam jumlah besar berisiko memicu 'Slippage', di mana harga eksekusi rata-rata menjadi jauh lebih mahal atau murah dari yang diperkirakan!"
            },
            {
                slide_number: 4,
                question: "Seorang investor mengalokasikan dana Rp1.000.000 secara rutin setiap tanggal 25 setiap bulan untuk membeli instrumen reksa dana/saham tanpa memedulikan apakah kondisi bursa sedang menguat atau melemah. Strategi apakah yang sedang diterapkan?",
                options: {
                    "A": "Market Timing Strategy",
                    "B": "Dollar-Cost Averaging (DCA)",
                    "C": "Day-Trading Momentum Strategy",
                    "D": "Short-Selling Margin Strategy",
                },
                correct_answer: "B",
                clue: "Kata kuncinya adalah 'disiplin berkala dengan nominal tetap' tanpa perlu menebak puncak atau dasar harga pasar.",
                explanation: "Dollar-Cost Averaging (DCA) adalah strategi investasi dengan menyetor jumlah modal yang sama pada interval waktu yang konsisten. DCA secara otomatis membeli lebih banyak unit saat harga turun dan lebih sedikit unit saat harga naik, sehingga merata-ratakan harga pokok pembelian (average cost) tanpa perlu menebak arah pasar (timing the market).",
                funFact: "Data historis bursa menunjukkan bahwa lebih dari 90% investor ritel yang mencoba melakukan 'Market Timing' (menebak waktu terbaik pasar) justru mencatatkan kinerja di bawah investor yang menerapkan DCA secara disiplin!"
            },
            {
                slide_number: 5,
                question: "Banyak aplikasi trading ritel memanfaatkan elemen 'Gamification' (seperti konfeti virtual, push notification agresif, dan papan peringkat/leaderboard). Berdasarkan kajian psikologi keuangan (behavioral finance), dampak destruktif apakah yang ditimbulkan gamifikasi ini terhadap perilaku investor ritel?",
                options: {
                    "A": "Mendorong investor untuk menyimpan dana dalam bentuk tabungan deposito jangka panjang.",
                    "B": "Memicu overtrading, transaksi spekulatif berfrekuensi tinggi (noise trading), dan keputusan emosional (FOMO) yang secara signifikan menggerus imbal hasil akumulatif akibat biaya transaksi dan slippage.",
                    "C": "Menghilangkan seluruh risiko volatilitas harga di pasar modal.",
                    "D": "Memaksa pengguna untuk selalu membaca laporan keuangan auditan sebelum membeli saham.",
                },
                correct_answer: "B",
                clue: "Efek dopamin dari fitur permainan merangsang pengguna untuk bertransaksi lebih sering dari yang seharusnya (overactive trading).",
                explanation: "Gamifikasi mengeksploitasi pemicu psikologis dopamin dengan mengemas transaksi keuangan berisiko seperti permainan interaktif. Dampaknya, investor ritel terjebak dalam overtrading dan noise trading (bertransaksi berdasarkan emosi/tren singkat bukan nilai fundamental), yang terbukti secara empiris menurunkan imbal hasil portofolio akibat akumulasi spread, slippage, dan kerugian emosional.",
                funFact: "Lembaga pengawas FINRA di Amerika Serikat mengenakan sanksi denda puluhan juta dolar kepada beberapa aplikasi trading ritel karena terbukti menggunakan fitur gamifikasi yang mendorong perilaku investasi destruktif pada pengguna pemula!"
            }
        ]
    },
    "f4": {
        title: "Kuis: Manajemen Risiko Berbasis AI",
        questions: [
            {
                slide_number: 1,
                question: "Dalam industri finansial modern, apa perbedaan utama antara sistem Credit Scoring konvensional perbankan dan AI Credit Scoring berbasis Big Data?",
                options: {
                    "A": "Credit Scoring konvensional membagikan pinjaman secara acak tanpa analisa risiko keuangan.",
                    "B": "AI Credit Scoring mengolah data alternatif (seperti riwayat e-commerce, jejak e-wallet, dan pola perilaku digital) dengan algoritma Machine Learning untuk menilai kelayakan calon debitur unbanked.",
                    "C": "AI Credit Scoring mewajibkan calon debitur menyerahkan jaminan sertifikat tanah fisik secara langsung.",
                    "D": "Credit Scoring konvensional menggunakan wawancara robot fisik di kantor cabang bank.",
                },
                correct_answer: "B",
                clue: "Pikirkan kata 'Data Alternatif' — jejak digital nontradisional yang ditinggalkan pengguna saat beraktivitas di aplikasi smartphone.",
                explanation: "AI Credit Scoring memanfaatkan algoritma Machine Learning untuk menganalisis data alternatif (seperti transaksi belanja e-commerce, pembayaran tagihan, dan saldo e-wallet). Hal ini memungkinkan penilaian risiko kredit secara adaptif bagi masyarakat yang belum memiliki histori perbankan formal (unbanked/underbanked).",
                funFact: "Otoritas Jasa Keuangan (OJK) secara aktif mendorong pengembangan Innovative Credit Scoring berbasis AI untuk memperluas akses pembiayaan yang inklusif bagi UMKM di Indonesia!"
            },
            {
                slide_number: 2,
                question: "Bagaimanakah sistem Deteksi Penipuan (Fraud Detection) berbasis AI dalam sistem pembayaran digital dapat bekerja secara real-time saat transaksi berlangsung?",
                options: {
                    "A": "Mengirimkan surat fisik konfirmasi ke rumah nasabah setiap minggu.",
                    "B": "Memanfaatkan algoritma Machine Learning untuk memantau pola perilaku harian pengguna dan secara otomatis menandai (flag) transaksi yang mengalami anomali atau kejanggalan.",
                    "C": "Mewajibkan nasabah datang ke kantor cabang bank terdekat untuk setiap transaksi e-wallet.",
                    "D": "Mematikan seluruh jaringan aplikasi pembayaran secara otomatis jika nilai transaksi di atas Rp100.000.",
                },
                correct_answer: "B",
                clue: "Fokus pada 'Anomali Perilaku' — AI mempelajari kebiasaan belanja Anda dan langsung curiga jika ada transaksi di lokasi atau nominal yang sangat tidak biasa.",
                explanation: "Sistem AI Fraud Detection memantau dan menganalisis pola transaksi (seperti lokasi geografis, perangkat, jam transaksi, dan nominal). Jika terjadi transaksi di luar pola normal (anomali), sistem akan langsung menghentikan atau meminta otentikasi ganda secara real-time.",
                funFact: "Sistem AI Fraud Detection modern di industri finansial mampu menganalisis ratusan indikator perilaku dan transaksi dalam waktu kurang dari 50 milidetik saat transaksi berjalan!"
            },
            {
                slide_number: 3,
                question: "Saat melakukan pembukaan akun perbankan digital melalui e-KYC, sistem memanfaatkan fitur 'Liveness Detection'. Apakah fungsi utama dari Liveness Detection ini?",
                options: {
                    "A": "Memastikan bahwa calon nasabah yang sedang dipindai wajahnya adalah manusia hidup nyata secara real-time, bukan foto cetak, rekaman video, atau topeng silikon.",
                    "B": "Mengukur detak jantung nasabah menggunakan sensor kamera smartphone.",
                    "C": "Mengharuskan nasabah melakukan gerakan senam wajah selama 10 menit di depan layar.",
                    "D": "Mengukur tingkat kebahagiaan nasabah saat mendaftar aplikasi finansial.",
                },
                correct_answer: "A",
                clue: "Perhatikan kata 'Liveness' (subjek hidup) — memverifikasi kehadiran fisik subjek langsung untuk mencegah penipuan berbasis foto statis atau rekaman video.",
                explanation: "Liveness Detection adalah modul e-KYC yang memverifikasi bahwa pemindaian biometrik dilakukan oleh subjek manusia hidup secara langsung saat itu. Fitur ini dirancang khusus untuk memitigasi serangan spoofing (seperti penggunaan foto cetak, rekaman video, atau topeng silikon 3D).",
                funFact: "Regulasi e-KYC ketat dari bank sentral (seperti Bank Negara Malaysia) mewajibkan pengujian 'Breakthrough Testing' untuk memastikan Liveness Detection mampu menangkal manipulasi teknologi DeepFake!"
            },
            {
                slide_number: 4,
                question: "Saat seorang nasabah biasa bertransaksi di Jakarta tiba-tiba terdeteksi melakukan pemindahan saldo Rp50 juta dari perangkat dan lokasi IP di luar negeri dalam rentang waktu 5 menit, sistem Real-Time Fraud Detection akan memicu tindakan...",
                options: {
                    "A": "Mengabaikan transaksi dan membiarkan saldo berpindah tanpa verifikasi.",
                    "B": "Memblokir sementara transaksi atau meminta otentikasi ganda (Step-Up Authentication/MFA) karena terdeteksi sinyal anomali perilaku (behavioral anomaly).",
                    "C": "Menutup akun bank nasabah secara permanen tanpa pemberitahuan.",
                    "D": "Mengubah mata uang transaksi menjadi Euro secara otomatis.",
                },
                correct_answer: "B",
                clue: "Pikirkan respon protektif sistem: menghentikan kecurigaan anomali secara instan dengan meminta pembuktian identitas tambahan (Multi-Factor Authentication).",
                explanation: "Sistem Fraud Detection real-time membandingkan atribut transaksi (lokasi geofencing, IP address, device ID, dan pola waktu) dengan profil histori pengguna. Jika terdeteksi anomali ekstrem (velocity anomaly atau impossible travel), sistem secara otomatis memicu Step-Up MFA atau memblokir sementara transaksi untuk melindungi saldo nasabah.",
                funFact: "Algoritma Fraud Detection modern memanfaatkan konsep 'Velocity Checks' yang mengukur kecepatan perpindahan lokasi geografis antar-transaksi; jika jarak antar-transaksi tidak masuk akal secara fisik, sinyal kecurigaan langsung aktif!"
            },
            {
                slide_number: 5,
                question: "Secara teknis kuantitatif, bagaimanakah metode SHAP (SHapley Additive exPlanations) bekerja dalam membedah model ensemble 'Black-Box' seperti XGBoost pada sistem AI Credit Scoring?",
                options: {
                    "A": "SHAP menghapus variabel yang memiliki nilai korelatif rendah dan menggantinya dengan angka acak.",
                    "B": "SHAP mengkalkulasi kontribusi marginal (Shapley values) dari setiap fitur data alternatif terhadap deviasi prediksi kredit dari rata-rata ekspektasi model, berdasarkan teori permainan kooperatif.",
                    "C": "SHAP mengubah seluruh data numerik menjadi dokumen teks naratif yang hanya bisa dibaca oleh auditor manusia.",
                    "D": "SHAP mengunci algoritma agar hanya mengeksekusi satu pohon keputusan (single decision tree) saat evaluasi.",
                },
                correct_answer: "B",
                clue: "SHAP mengadopsi konsep Shapley values dari teori permainan kooperatif untuk mengukur kontribusi aditif tiap fitur data.",
                explanation: "SHAP mengukur kontribusi marginal dari setiap variabel (seperti riwayat e-commerce, pola pembayaran e-wallet) terhadap hasil prediksi skor kredit. Berbasis teori permainan kooperatif, SHAP memberikan bobot kontribusi aditif yang konsisten, sehingga alasan penolakan atau penerimaan kredit dapat dipertanggungjawabkan secara matematis kepada regulator dan nasabah.",
                funFact: "Nilai Shapley awalnya dirancang oleh ekonom Lloyd Shapley pada tahun 1953 untuk membagi hasil permainan secara adil—inovasi yang membawanya meraih Hadiah Nobel Ekonomi pada tahun 2012!"
            }
        ]
    },
    "f5": {
        title: "Kuis: Regulasi Keuangan Digital",
        questions: [
            {
                slide_number: 1,
                question: "Otoritas Jasa Keuangan (OJK) menerapkan mekanisme 'Regulatory Sandbox' bagi para inovator fintech. Apakah fungsi utama dari Regulatory Sandbox ini?",
                options: {
                    "A": "Ruang uji coba terbatas yang aman bagi penyelenggara fintech untuk menguji teknologi dan model bisnis baru sebelum diterbitkan regulasi dan izin operasional penuh.",
                    "B": "Program sanksi pidana bagi perusahaan rintisan teknologi yang belum membayar pajak.",
                    "C": "Gedung pusat penyimpanan brankas uang tunai fisik milik pemerintah.",
                    "D": "Ujian kompetensi tertulis yang wajib diikuti oleh seluruh direksi bank konvensional.",
                },
                correct_answer: "A",
                clue: "Pikirkan kata 'Sandbox' (kotak pasir) — area bermain yang aman dan terisolasi bagi eksperimen teknologi tanpa membahayakan ekosistem keuangan secara luas.",
                explanation: "Regulatory Sandbox adalah ruang uji coba berbatas waktu yang disediakan oleh OJK untuk mengevaluasi keandalan teknologi, model bisnis, dan mitigasi risiko inovasi fintech. Mekanisme ini memungkinkan regulator mempelajari risiko teknologi baru sekaligus memberikan kepastian hukum bagi inovator.",
                funFact: "Konsep Regulatory Sandbox pertama kali dipelopori oleh Financial Conduct Authority (FCA) di Inggris pada tahun 2015 dan kini diadopsi oleh puluhan negara di seluruh dunia!"
            },
            {
                slide_number: 2,
                question: "Di Indonesia, pengaturan dan pengawasan sektor keuangan digital terbagi antara OJK dan Bank Indonesia. Manakah pembagian wewenang yang paling tepat antara kedua otoritas tersebut?",
                options: {
                    "A": "OJK mengawasi pasar modal dan fintech lending/ITSK, sedangkan Bank Indonesia mengawasi sistem pembayaran digital (e-money, QRIS, payment gateway) serta kebijakan makroprudensial.",
                    "B": "Bank Indonesia mengawasi seluruh aplikasi e-commerce, sedangkan OJK mengawasi media sosial.",
                    "C": "OJK bertugas mencetak uang kertas Rupiah, sedangkan Bank Indonesia mengawasi pinjaman online.",
                    "D": "Kedua lembaga tersebut tidak memiliki wewenang mengawasi sektor keuangan digital.",
                },
                correct_answer: "A",
                clue: "Fokus pada peran masing-masing: OJK = Lembaga Jasa Keuangan & Inovasi Teknologi Sektor Keuangan (ITSK); Bank Indonesia = Sistem Pembayaran & Kebijakan Moneter.",
                explanation: "OJK berwewenang mengawasi kegiatan jasa keuangan seperti P2P lending, crowdfunding, dan ITSK. Sementara Bank Indonesia berfokus pada kelancaran dan keamanan sistem pembayaran (seperti standar QRIS, e-wallet, dan payment gateway) serta menjaga stabilitas nilai Rupiah.",
                funFact: "Kolaborasi harmonis antara BI dan OJK diwujudkan dalam integrasi sistem seperti standar SNAP API dan pembentukan Satgas PASTI untuk memberantas keuangan ilegal!"
            },
            {
                slide_number: 3,
                question: "Setiap penyelenggara layanan keuangan digital wajib menerapkan kebijakan Anti-Money Laundering (AML) / Pencegahan Tindak Pidana Pencucian Uang (TPPU). Apakah fokus utama dari kebijakan AML ini?",
                options: {
                    "A": "Mencegah dan mendeteksi pemanfaatan platform keuangan digital sebagai sarana untuk menyembunyikan atau menyamarkan dana hasil kejahatan.",
                    "B": "Mengharuskan nasabah mencuci uang kertas mereka dengan cairan disinfektan sebelum disetor.",
                    "C": "Mewajibkan seluruh transaksi pembayaran digital menggunakan mata uang asing.",
                    "D": "Memotong saldo tabungan nasabah secara otomatis setiap akhir bulan.",
                },
                correct_answer: "A",
                clue: "Money Laundering = Pencucian Uang (proses mengubah 'uang haram' hasil kejahatan agar tampak seperti uang sah/legal).",
                explanation: "Kebijakan AML/CFT mewajibkan fintech memantau, mencatat, dan melaporkan transaksi mencurigakan (Suspicious Transaction Report) kepada otoritas intelijen keuangan (seperti PPATK) guna mencegah kejahatan keuangan dan pendanaan terorisme.",
                funFact: "Di tingkat internasional, pedoman kepatuhan AML/CFT dikoordinasikan oleh lembaga FATF (Financial Action Task Force) yang menetapkan standar pengawasan risiko keuangan global!"
            },
            {
                slide_number: 4,
                question: "Sesuai Undang-Undang Perlindungan Data Pribadi (UU PDP No. 27/2022), manakah hak subjek data pribadi yang memungkinkan pengguna meminta penyelenggara fintech menghapus seluruh data pribadinya jika persetujuan (consent) telah ditarik kembali?",
                options: {
                    "A": "Hak Penghapusan dan Pemusnahan Data (Right to Erasure / Right to be Forgotten)",
                    "B": "Hak Memikat Pembeli (Right to Monopolize)",
                    "C": "Hak Mengubah Suku Bunga Pinjaman (Right to Interest)",
                    "D": "Hak Mengambil Alih Kepemilikan Perusahaan (Right to Hostile Takeover)",
                },
                correct_answer: "A",
                clue: "Dikenal secara internasional sebagai 'Right to Erasure' atau 'Right to be Forgotten' dalam GDPR dan UU PDP.",
                explanation: "UU PDP menjamin hak subjek data untuk mengakhiri pemrosesan, menghapus, atau memusnahkan data pribadinya (Right to Erasure) dari sistem Pengendali Data Pribadi apabila data tersebut tidak lagi relevan atau persetujuan pengguna telah ditarik kembali.",
                funFact: "UU PDP Indonesia memberikan masa transisi kepatuhan selama 2 tahun bagi seluruh instansi dan perusahaan untuk menyesuaikan seluruh infrastruktur data mereka sebelum sanksi denda administratif dipraktikkan penuh!"
            },
            {
                slide_number: 5,
                question: "Undang-Undang Pengembangan dan Penguatan Sektor Keuangan (UU P2SK) memperkuat kelembagaan Satgas PASTI (Satuan Tugas Pemberantasan Aktivitas Keuangan Ilegal). Manakah tindakan represif hukum yang berhak dilakukan oleh Satgas PASTI terhadap entitas pinjol/investasi ilegal?",
                options: {
                    "A": "Memblokir situs web, aplikasi, dan rekening bank entitas ilegal, serta melimpahkan berkas perkara ke kepolisian untuk penyidikan pidana.",
                    "B": "Mengambil alih kepemilikan saham perusahaan ilegal untuk dibagikan kepada pengurus Satgas.",
                    "C": "Mewajibkan seluruh korban investasi ilegal untuk membayar biaya penyidikan kepada negara.",
                    "D": "Menghentikan seluruh jaringan telepon seluler di seluruh wilayah Indonesia.",
                },
                correct_answer: "A",
                clue: "Satgas PASTI menggabungkan otoritas OJK, BI, Kemenkominfo, Kepolisian, dan Kejaksaan untuk tindakan pemblokiran cepat dan penindakan pidana.",
                explanation: "Berdasarkan UU P2SK, Satgas PASTI memiliki wewenang lintas lembaga untuk memblokir domain situs, aplikasi di toko aplikasi, mengunci rekening bank pelaku kejahatan keuangan ilegal, serta mengoordinasikan penindakan pidana bersama Kepolisian dan Kejaksaan Agung.",
                funFact: "Sejak dibentuk, Satgas PASTI telah memblokir lebih dari 8.000 entitas keuangan ilegal (pinjol ilegal dan investasi bodong) demi melindungi masyarakat dari kerugian triliunan Rupiah!"
            }
        ]
    },
    "e1": {
        title: "Kuis: Validasi Ide Bisnis Digital",
        questions: [
            {
                slide_number: 1,
                question: "Dalam dunia startup, apa yang dimaksud dengan MVP?",
                options: {
                    "A": "Most Valuable Player — kontributor terbaik tim",
                    "B": "Produk paling mahal dan lengkap di pasar",
                    "C": "Versi paling sederhana dari produk untuk menguji asumsi pasar",
                    "D": "Dokumen rencana bisnis setebal mungkin"
                },
                correct_answer: "C",
                clue: "Dalam konteks startup, MVP identik dengan kata 'minimum'. Tujuannya menguji ide dengan biaya & waktu PALING KECIL — bukan membuat produk sempurna.",
                explanation: "MVP (Minimum Viable Product) adalah versi produk paling sederhana yang cukup untuk menguji asumsi inti terhadap pengguna nyata. Filosofinya: jangan bangun gedung 30 lantai sebelum tahu apakah orang mau menyewa satu kamarnya.",
                funFact: "Dropbox memvalidasi idenya hanya dengan VIDEO DEMO MVP — produknya belum jadi! Hasilnya: ribuan orang mendaftar waiting list dalam semalam."
            },
            {
                slide_number: 2,
                question: "Siklus Lean Startup yang benar adalah...",
                options: {
                    "A": "Build → Measure → Learn",
                    "B": "Sell → Build → Ignore",
                    "C": "Guess → Spend → Launch",
                    "D": "Plan → Plan → Plan"
                },
                correct_answer: "A",
                clue: "Kuncinya eksperimen cepat yang berulang: buat sesuatu, ukur respons pasar nyata, pelajari hasilnya — lalu puter lagi.",
                explanation: "Siklus Build-Measure-Learn adalah jantung Lean Startup: bangun asumsi jadi eksperimen, ukur data nyata dari pengguna, pelajari, lalu putuskan bertahan (persevere) atau berubah arah (pivot). Startup gagal seringkali karena membangun terlalu lama tanpa pernah mengukur.",
                funFact: "Istilah 'pivot' yang sekarang melekat di dunia startup dipopulerkan Eric Ries lewat buku The Lean Startup (2011)!"
            },
            {
                slide_number: 3,
                type: "order",
                question: "Urutkan langkah validasi ide startup secara ramping (Lean) dari awal hingga keputusan akhir!",
                steps: [
                    "Rumuskan hipotesis masalah pelanggan",
                    "Bangun MVP paling sederhana",
                    "Ukur perilaku & umpan balik pengguna nyata",
                    "Putuskan Persevere (lanjut) atau Pivot (ubah arah)"
                ],
                clue: "Jangan langsung buat produk sebelum tahu masalahnya — mulai dari hipotesis masalah, bangun MVP, ukur data, baru putuskan pivot/lanjut.",
                explanation: "Validasi ramping selalu dimulai dari hipotesis masalah → MVP → pengukuran data nyata → keputusan Persevere atau Pivot berdasarkan bukti.",
                funFact: "Zappos memvalidasi ide toko sepatu online-nya dengan memotret sepatu di toko lokal dan baru membelinya kalau ada yang memesan — tanpa stok gudang sama sekali!"
            }
        ]
    },
    "e2": {
        title: "Kuis: Business Model Canvas",
        questions: [
            {
                slide_number: 1,
                question: "Blok inti di Business Model Canvas yang menjelaskan alasan pelanggan memilih produkmu dibanding kompetitor adalah...",
                options: {
                    "A": "Key Partners",
                    "B": "Value Proposition",
                    "C": "Cost Structure",
                    "D": "Key Resources"
                },
                correct_answer: "B",
                clue: "Cari blok yang menjawab pertanyaan: 'Nilai atau solusi unik apa yang kita tawarkan untuk menyelesaikan masalah pelanggan?'",
                explanation: "Value Proposition (Proposisi Nilai) adalah jantung BMC — ia merangkum manfaat unik yang membuat pelanggan rela membayar produkmu daripada alternatif lain.",
                funFact: "Business Model Canvas diciptakan oleh Alexander Osterwalder & Yves Pigneur pada 2008 dan kini dipakai jutaan startup hingga perusahaan Fortune 500!"
            },
            {
                slide_number: 2,
                question: "Model pendapatan 'Freemium' (seperti Spotify atau Canva) bekerja dengan cara...",
                options: {
                    "A": "Menjual produk hanya sekali bayar seumur hidup",
                    "B": "Menyediakan fitur dasar gratis, lalu menawarkan fitur premium berbayar",
                    "C": "Mengharuskan semua pengguna membayar sebelum mencoba",
                    "D": "Mengambil komisi dari setiap transaksi barang fisik"
                },
                correct_answer: "B",
                clue: "Gabungan kata 'Free' + 'Premium' — pengguna masuk tanpa hambatan, lalu upgrade ketika butuh fitur lebih.",
                explanation: "Freemium menurunkan biaya akuisisi karena pengguna bisa mencoba produk secara gratis. Sebagian kecil pengguna aktif kemudian meng-upgrade ke paket berbayar untuk fitur lanjutan.",
                funFact: "Di banyak produk SaaS freemium, tingkat konversi 2%–5% dari pengguna gratis ke berbayar sudah dianggap sangat sehat!"
            },
            {
                slide_number: 3,
                question: "Dalam BMC, aplikasi mobile, website, dan mitra reseller yang dipakai mengantarkan produk ke pelanggan masuk ke blok...",
                options: {
                    "A": "Channels",
                    "B": "Key Activities",
                    "C": "Customer Segments",
                    "D": "Revenue Streams"
                },
                correct_answer: "A",
                clue: "Bayangkan 'saluran' atau jembatan yang menghubungkan Value Proposition-mu hingga sampai ke tangan pelanggan.",
                explanation: "Channels mencakup seluruh titik sentuh komunikasi, distribusi, dan penjualan — mulai dari iklan, website, aplikasi, hingga toko atau mitra distribusi.",
                funFact: "Mengubah Channel distribusi saja (misalnya dari toko fisik ke direct-to-consumer online) bisa memangkas biaya operasional hingga puluhan persen!"
            }
        ]
    },
    "e3": {
        title: "Kuis: Product-Market Fit & Growth",
        questions: [
            {
                slide_number: 1,
                question: "Sinyal terkuat bahwa sebuah startup telah mencapai Product-Market Fit (PMF) adalah...",
                options: {
                    "A": "Logo dan desain aplikasi terlihat sangat modern",
                    "B": "Pelanggan terus kembali memakai produk dan merekomendasikannya secara organik",
                    "C": "Startup berhasil memasang iklan di banyak baliho kota",
                    "D": "Jumlah fitur aplikasi lebih banyak dari kompetitor"
                },
                correct_answer: "B",
                clue: "PMF bukan soal seberapa keras kamu mendorong produk, melainkan seberapa kuat pasar MENARIK produkmu.",
                explanation: "Saat PMF tercapai, retensi pengguna tinggi dan pertumbuhan word-of-mouth terjadi alami karena produk benar-benar memecahkan masalah penting. Menurut tes Sean Ellis, jika >= 40% pengguna 'sangat kecewa' bila produk hilang, PMF sudah dekat.",
                funFact: "Istilah Product-Market Fit dipopulerkan Marc Andreessen — ia menyebutnya 'satu-satunya hal yang benar-benar penting' bagi startup tahap awal."
            },
            {
                slide_number: 2,
                question: "Apa fungsi utama North Star Metric bagi tim startup?",
                options: {
                    "A": "Menghitung total gaji karyawan tiap bulan",
                    "B": "Menjadi satu metrik utama yang menyelaraskan seluruh tim pada nilai inti bagi pelanggan",
                    "C": "Mengganti laporan keuangan tahunan perusahaan",
                    "D": "Mengukur jumlah rapat internal per minggu"
                },
                correct_answer: "B",
                clue: "Seperti bintang utara bagi pelaut — satu kompas bersama agar produk, marketing, dan operasional berjalan ke arah yang sama.",
                explanation: "North Star Metric menangkap nilai inti yang diterima pelanggan sekaligus mendorong pertumbuhan jangka panjang (mis. 'Malam terpesan' untuk Airbnb, atau 'Waktu dengar' untuk Spotify).",
                funFact: "Facebook di masa awal memakai North Star sederhana: '7 teman dalam 10 hari pertama' — pengguna yang mencapainya jauh lebih betah bertahan!"
            },
            {
                slide_number: 3,
                question: "Program 'Ajak teman, sama-sama dapat saldo Rp20.000' adalah contoh mekanisme...",
                options: {
                    "A": "Referral / Viral Growth Loop",
                    "B": "Cold Calling",
                    "C": "Hard Selling",
                    "D": "Price Dumping"
                },
                correct_answer: "A",
                clue: "Pengguna lama otomatis membawa pengguna baru, lalu pengguna baru itu mengajak teman lagi — membentuk siklus berulang.",
                explanation: "Referral growth loop memanfaatkan pengguna yang sudah puas sebagai kanal akuisisi baru dengan insentif dua arah (double-sided incentive), sehingga biaya akuisisi lebih efisien daripada iklan semata.",
                funFact: "Dropbox tumbuh 3.900% dalam 15 bulan berkat program referral sederhana: beri bonus ruang penyimpanan gratis bagi pengajak dan yang diajak!"
            }
        ]
    },
    "e4": {
        title: "Kuis: Unit Economics Startup",
        questions: [
            {
                slide_number: 1,
                question: "Jika CAC (Customer Acquisition Cost) sebuah startup adalah Rp100.000 dan LTV (Lifetime Value) pelanggan adalah Rp350.000, bagaimana kondisinya?",
                options: {
                    "A": "Tidak sehat karena biaya akuisisi terlalu mahal",
                    "B": "Sehat karena rasio LTV:CAC di atas patokan ideal 3:1",
                    "C": "Bangkrut karena LTV harus selalu lebih kecil dari CAC",
                    "D": "Tidak bisa dinilai karena CAC tidak berhubungan dengan LTV"
                },
                correct_answer: "B",
                clue: "Bandingkan pendapatan seumur hidup pelanggan (LTV) dengan biaya mendapatkannya (CAC): 350.000 ÷ 100.000 = 3,5x.",
                explanation: "Patokan klasik unit economics SaaS/bisnis digital yang sehat adalah rasio LTV:CAC minimal 3:1. Artinya setiap Rp1 yang dikeluarkan untuk mengakuisisi pelanggan menghasilkan minimal Rp3 sepanjang masa berlangganannya.",
                funFact: "Jika rasio LTV:CAC terlalu tinggi (mis. 10:1), investor kadang justru menilai startup terlalu pelit berinvestasi di pemasaran dan berisiko disalip kompetitor!"
            },
            {
                slide_number: 2,
                question: "Startup memiliki kas Rp600 juta dan net burn rate Rp100 juta per bulan. Berapa lama 'runway'-nya?",
                options: {
                    "A": "3 bulan",
                    "B": "6 bulan",
                    "C": "10 bulan",
                    "D": "12 bulan"
                },
                correct_answer: "B",
                clue: "Rumus runway sangat sederhana: Total Kas ÷ Net Burn Rate bulanan.",
                explanation: "Runway = Rp600 juta ÷ Rp100 juta/bulan = 6 bulan. Runway menunjukkan berapa lama startup bisa bertahan sebelum kas habis jika tidak ada pemasukan tambahan atau pendanaan baru.",
                funFact: "Founder berpengalaman biasanya mulai menggalang pendanaan baru saat runway tersisa 9–12 bulan, karena proses fundraising rata-rata memakan waktu 3–6 bulan!"
            },
            {
                slide_number: 3,
                question: "Mengapa 'gross margin' yang tinggi sangat disukai pada bisnis digital/software?",
                options: {
                    "A": "Karena biaya reproduksi untuk tiap pengguna baru sangat kecil sehingga mudah diskalakan",
                    "B": "Karena perusahaan software tidak perlu membayar pajak",
                    "C": "Karena produk software tidak memerlukan tim marketing",
                    "D": "Karena harga jual software selalu paling murah"
                },
                correct_answer: "A",
                clue: "Bandingkan menjual 1.000 kopi fisik vs 1.000 lisensi aplikasi: mana yang biaya produksinya nyaris tidak naik per pelanggan tambahan?",
                explanation: "Software memiliki biaya marjinal mendekati nol (server/cloud per user sangat kecil), menghasilkan gross margin 70%–85%. Ini membuat bisnis sangat skalabel ketika jumlah pelanggan tumbuh cepat.",
                funFact: "Inilah alasan valuasi perusahaan SaaS sering berkali-kali lipat lebih tinggi dari bisnis ritel tradisional dengan omzet yang sama!"
            }
        ]
    },
    "e5": {
        title: "👑 BOSS: Pitching & Pendanaan Startup",
        questions: [
            {
                slide_number: 1,
                question: "Urutan tahap pendanaan startup yang paling umum dari paling awal adalah...",
                options: {
                    "A": "Series B → Seed → Pre-Seed → IPO",
                    "B": "Pre-Seed → Seed → Series A → Series B",
                    "C": "IPO → Series A → Seed → Bootstrapping",
                    "D": "Series A → Pre-Seed → Series C → Seed"
                },
                correct_answer: "B",
                clue: "Mulai dari tahap 'benih' (seed) untuk validasi ide & MVP, lalu naik ke huruf A, B, C saat mulai ekspansi.",
                explanation: "Pre-Seed dan Seed fokus pada validasi ide, tim inti, dan MVP menuju PMF. Series A digunakan untuk mengoptimalkan model bisnis & skalabilitas, sedangkan Series B+ untuk ekspansi pasar besar-besaran.",
                funFact: "Banyak startup sukses seperti Mailchimp dan Basecamp memilih 'bootstrapping' (tumbuh dari profit sendiri tanpa VC) dan tetap mencapai valuasi miliaran dolar!"
            },
            {
                slide_number: 2,
                question: "Dalam Pitch Deck 10 slide untuk investor, elemen apa yang WAJIB muncul paling awal agar investor langsung paham urgensi bisnismu?",
                options: {
                    "A": "Daftar hobi para founder",
                    "B": "Masalah nyata (Problem) dan Solusi yang ditawarkan",
                    "C": "Rincian dekorasi kantor masa depan",
                    "D": "Struktur organisasi 5 tahun lagi"
                },
                correct_answer: "B",
                clue: "Investor menilai ratusan deck tiap minggu — dalam 2 menit pertama mereka ingin tahu: masalah besar apa yang kamu pecahkan?",
                explanation: "Alur pitch deck efektif dimulai dari Problem → Solution → Market Size → Traction → Business Model → Team → Financial Ask. Tanpa masalah yang jelas dan menyakitkan, solusi secanggih apa pun sulit meyakinkan investor.",
                funFact: "Rata-rata investor hanya menghabiskan waktu sekitar 3 menit 44 detik untuk membaca satu pitch deck sebelum memutuskan lanjut meeting atau tidak!"
            },
            {
                slide_number: 3,
                question: "Jika sebuah startup mendapat investasi Rp2 miliar dengan valuasi post-money Rp10 miliar, berapa persen kepemilikan (equity) investor tersebut?",
                options: {
                    "A": "10%",
                    "B": "20%",
                    "C": "25%",
                    "D": "50%"
                },
                correct_answer: "B",
                clue: "Persentase equity = Dana Investasi ÷ Valuasi Post-Money.",
                explanation: "Rp2 miliar ÷ Rp10 miliar = 20%. Memahami perbedaan valuasi pre-money (sebelum dana masuk, Rp8 miliar) dan post-money (setelah dana masuk, Rp10 miliar) sangat krusial agar founder tidak kehilangan kendali terlalu cepat.",
                funFact: "Kesalahan paling umum founder pemula saat negosiasi term sheet adalah tertukar antara valuasi pre-money dan post-money!"
            },
            {
                slide_number: 4,
                type: "case",
                scenario: "Startup edutech kamu memiliki sisa kas Rp400 juta dengan burn rate Rp100 juta/bulan (runway 4 bulan). Retensi pengguna aktif 60% (tinggi), tetapi pertumbuhan pengguna baru melambat karena anggaran iklan dibatasi.",
                question: "Keputusan strategis mana yang PALING tepat untuk menyelamatkan sekaligus menumbuhkan startup ini?",
                options: {
                    "A": "Habiskan sisa Rp400 juta untuk iklan TV besar-besaran bulan ini",
                    "B": "Pangkas burn rate ke pos non-esensial, manfaatkan retensi tinggi lewat program referral organik, dan segera mulai fundraising/bridge round",
                    "C": "Menambah 10 karyawan baru agar terlihat besar di mata investor",
                    "D": "Menunggu sampai kas tinggal Rp20 juta baru menghubungi investor"
                },
                correct_answer: "B",
                clue: "Runway 4 bulan sudah zona kritis — kamu perlu memperpanjang napas kas, memanfaatkan kekuatan produkmu (retensi 60%), dan segera mengamankan pendanaan.",
                explanation: "Dengan runway 4 bulan, efisiensi burn rate memperpanjang napas operasional, retensi 60% adalah bukti traksi kuat untuk referral berbiaya rendah sekaligus modal pitching ke investor segera.",
                funFact: "Investor jauh lebih tertarik mendanai startup yang punya retensi tinggi dan disiplin kas dibanding startup yang hanya membakar uang untuk iklan!"
            }
        ]
    },
    "a1": {
        title: "Kuis: Berpikir dengan Data",
        questions: [
            {
                slide_number: 1,
                question: "Jenis analitik yang menjawab pertanyaan 'Apa yang TERJADI?' disebut...",
                options: {
                    "A": "Predictive Analytics",
                    "B": "Descriptive Analytics",
                    "C": "Prescriptive Analytics",
                    "D": "Diagnostic Analytics"
                },
                correct_answer: "B",
                clue: "Perhatikan kata kerjanya: 'mendeskripsikan' = menceritakan sesuatu yang SUDAH LEWAT lewat angka, grafik, dan laporan.",
                explanation: "Ada 4 tingkatan analitik: Descriptive (apa yang terjadi), Diagnostic (mengapa terjadi), Predictive (apa yang akan terjadi), dan Prescriptive (apa yang sebaiknya dilakukan). Descriptive adalah fondasi — kamu tak bisa memprediksi masa depan jika tak paham masa lalu.",
                funFact: "Perusahaan berbasis data (data-driven) diklaim jauh lebih besar peluangnya mengakuisisi pelanggan dan mempertahankannya dibanding kompetitor yang mengandalkan firasat!"
            },
            {
                slide_number: 2,
                question: "Manakah yang BUKAN termasuk vanity metric?",
                options: {
                    "A": "Jumlah followers",
                    "B": "Jumlah page views",
                    "C": "Conversion rate",
                    "D": "Jumlah likes"
                },
                correct_answer: "C",
                clue: "Uji satu pertanyaan: apakah metrik ini menunjukkan AKSI nyata bernilai bisnis (membeli, mendaftar) — atau sekadar popularitas penampilan?",
                explanation: "Conversion rate mengukur persentase pengunjung yang melakukan aksi bernilai (beli, daftar, download) — langsung terhubung ke pendapatan. Followers, views, dan likes terasa membanggakan tapi bisa tinggi tanpa menghasilkan uang sepeser pun.",
                funFact: "Konsep 'vanity vs actionable metrics' dipopulerkan oleh buku Lean Analytics — wajib baca calon founder & marketer berbasis data!"
            },
            {
                slide_number: 3,
                type: "tf",
                question: "Benar atau Salah: Jika dua metrik bergerak naik secara bersamaan di grafik, itu otomatis membuktikan metrik pertama adalah penyebab naiknya metrik kedua.",
                correct_answer: "SALAH",
                clue: "Ingat perbedaan antara 'korelasi' (bergerak bersamaan) dan 'kausalitas' (sebab-akibat langsung).",
                explanation: "Salah! Korelasi tidak otomatis berarti kausalitas (correlation ≠ causation). Bisa jadi ada faktor ketiga (seperti musim liburan atau promo besar) yang memengaruhi keduanya sekaligus.",
                funFact: "Untuk membuktikan kausalitas secara kuat di produk digital, analis menggunakan eksperimen terkontrol seperti A/B Testing!"
            }
        ]
    },
    "a2": {
        title: "Kuis: A/B Testing & Eksperimen",
        questions: [
            {
                slide_number: 1,
                question: "Agar hasil A/B testing halaman checkout valid dan mudah disimpulkan, aturan paling penting adalah...",
                options: {
                    "A": "Mengubah warna tombol, harga, dan tata letak sekaligus dalam satu varian",
                    "B": "Menguji satu variabel perubahan utama pada satu waktu terhadap grup kontrol",
                    "C": "Menghentikan tes begitu 5 orang pertama mengklik tombol",
                    "D": "Menampilkan Varian A hanya di pagi hari dan Varian B hanya di malam hari"
                },
                correct_answer: "B",
                clue: "Jika kamu mengubah 4 hal sekaligus dan konversi naik, bagaimana kamu tahu perubahan mana yang sebenarnya berhasil?",
                explanation: "A/B testing yang baik membandingkan versi Kontrol (A) dan Varian (B) secara acak pada periode waktu yang sama dengan satu perubahan fokus, sehingga sebab-akibatnya jelas.",
                funFact: "Google pernah menguji 41 gradasi warna biru berbeda untuk tautan iklannya — eksperimen itu dikabarkan menghasilkan tambahan pendapatan $200 juta per tahun!"
            },
            {
                slide_number: 2,
                question: "Apa arti 'Statistical Significance' (signifikansi statistik) dalam A/B testing?",
                options: {
                    "A": "Desain varian baru disukai oleh manajer produk",
                    "B": "Perbedaan hasil antara Varian A dan B sangat kecil kemungkinannya terjadi karena kebetulan semata",
                    "C": "Tes sudah berjalan minimal 1 jam",
                    "D": "Semua pengguna pasti memilih Varian B"
                },
                correct_answer: "B",
                clue: "Signifikansi statistik (biasanya 95%, p < 0,05) memastikan kemenangan sebuah varian benar-benar nyata, bukan sekadar 'hoki' sampel kecil.",
                explanation: "Dengan tingkat kepercayaan 95%, artinya hanya ada peluang 5% bahwa selisih konversi muncul secara acak. Mengambil keputusan sebelum mencapai signifikansi statistik sering membuat tim meluncurkan fitur yang sebenarnya tidak berdampak.",
                funFact: "Di perusahaan seperti Booking.com dan Netflix, ribuan A/B test berjalan bersamaan setiap hari — bahkan urutan gambar thumbnail film ikut diuji!"
            },
            {
                slide_number: 3,
                question: "Varian B menang tipis setelah 2 hari (baru 40 pengunjung). Apa tindakan analis data yang paling tepat?",
                options: {
                    "A": "Langsung rilis Varian B ke 100% pengguna",
                    "B": "Lanjutkan tes hingga ukuran sampel (sample size) & durasi minimal terpenuhi",
                    "C": "Hapus data hari pertama agar hasilnya terlihat lebih bagus",
                    "D": "Batalkan eksperimen dan kembali menebak"
                },
                correct_answer: "B",
                clue: "40 pengunjung terlalu kecil dan 2 hari belum mencakup perbedaan perilaku hari kerja vs akhir pekan.",
                explanation: "Menghentikan tes terlalu dini ('peeking problem') adalah jebakan klasik analitik. Idealnya A/B test berjalan minimal 1–2 siklus mingguan penuh sampai jumlah sampel yang dihitung sebelumnya tercapai.",
                funFact: "Banyak studi menunjukkan 70%–80% eksperimen A/B di perusahaan teknologi berakhir seri atau gagal — justru dari situlah mereka hemat biaya dari fitur yang tak efektif!"
            }
        ]
    },
    "a3": {
        title: "Kuis: Cohort & Retention Analysis",
        questions: [
            {
                slide_number: 1,
                question: "Apa yang dimaksud dengan 'Cohort' dalam analisis bisnis?",
                options: {
                    "A": "Kelompok pengguna yang berbagi karakteristik atau waktu bergabung yang sama",
                    "B": "Daftar kompetitor utama di pasar",
                    "C": "Total seluruh pengunjung website sepanjang masa",
                    "D": "Biaya iklan per seribu tayangan"
                },
                correct_answer: "A",
                clue: "Contohnya: semua pengguna yang mendaftar di bulan Januari dikelompokkan bersama lalu dipantau perilaku retensinya dari bulan ke bulan.",
                explanation: "Cohort analysis mengelompokkan pengguna berdasarkan kesamaan (mis. bulan daftar atau kanal akuisisi) sehingga kamu bisa melihat apakah kualitas retensi pengguna baru membaik atau memburuk dari waktu ke waktu.",
                funFact: "Tanpa cohort analysis, pertumbuhan jumlah pengguna baru yang deras bisa menutupi masalah serius: pengguna lama diam-diam kabur semua ('leaky bucket')!"
            },
            {
                slide_number: 2,
                question: "Sebuah layanan SaaS memulai bulan dengan 500 pelanggan aktif dan kehilangan 25 pelanggan di akhir bulan. Berapa Churn Rate bulanan-nya?",
                options: {
                    "A": "2%",
                    "B": "5%",
                    "C": "10%",
                    "D": "25%"
                },
                correct_answer: "B",
                clue: "Churn Rate = (Jumlah Pelanggan Berhenti ÷ Pelanggan Awal Periode) × 100%.",
                explanation: "25 ÷ 500 = 0,05 atau 5%. Semakin rendah churn rate, semakin tinggi retensi dan semakin lama pelanggan bertahan menghasilkan pendapatan berulang (recurring revenue).",
                funFact: "Menurut riset Bain & Company, meningkatkan retensi pelanggan sebesar 5% saja dapat mendongkrak profit bisnis antara 25% hingga 95%!"
            },
            {
                slide_number: 3,
                question: "Pada grafik Retention Curve, tanda produk memiliki daya lekat (stickiness) yang kuat adalah ketika kurva...",
                options: {
                    "A": "Terus turun tajam hingga menyentuh 0%",
                    "B": "Melandai (flattening) di atas 0% setelah beberapa minggu/bulan",
                    "C": "Selalu berada di 100% tanpa satu pun pengguna pergi",
                    "D": "Berbentuk acak tanpa pola"
                },
                correct_answer: "B",
                clue: "Wajar jika sebagian pengguna baru pergi di awal — yang penting apakah ada inti pengguna setia yang tetap bertahan stabil dalam jangka panjang?",
                explanation: "Kurva retensi yang melandai (flattens) menunjukkan ada segmen pengguna yang benar-benar menemukan nilai jangka panjang dari produk. Sebaliknya, kurva yang terus turun ke 0% berarti produk gagal mempertahankan siapa pun.",
                funFact: "Memperbaiki pengalaman 5 menit pertama (onboarding) sering menjadi cara tercepat mengangkat seluruh garis kurva retensi ke atas!"
            }
        ]
    },
    "a4": {
        title: "Kuis: Visualisasi Data & Dashboard KPI",
        questions: [
            {
                slide_number: 1,
                question: "Jenis grafik apa yang PALING tepat untuk menampilkan tren penjualan bulanan selama 12 bulan terakhir?",
                options: {
                    "A": "Pie Chart (Diagram Lingkaran)",
                    "B": "Line Chart (Grafik Garis)",
                    "C": "Scatter Plot",
                    "D": "Word Cloud"
                },
                correct_answer: "B",
                clue: "Data berurutan berdasarkan waktu (time-series) paling mudah dibaca arah naik-turunnya dengan garis bersambung.",
                explanation: "Line chart secara intuitif menunjukkan perubahan, tren, dan pola musiman dari waktu ke waktu. Pie chart sebaiknya hanya untuk proporsi sederhana (maks. 4–5 kategori), bukan tren waktu.",
                funFact: "Otak manusia memproses informasi visual sekitar 60.000 kali lebih cepat dibanding membaca tabel angka mentah — itulah kekuatan data storytelling!"
            },
            {
                slide_number: 2,
                question: "Mengapa sebuah dashboard eksekutif sebaiknya hanya menampilkan 5–7 KPI utama, bukan 40 metrik sekaligus?",
                options: {
                    "A": "Karena layar komputer tidak muat",
                    "B": "Agar pengambil keputusan fokus pada sinyal terpenting tanpa tenggelam dalam noise",
                    "C": "Karena Excel hanya mendukung 7 grafik",
                    "D": "Agar tim data tidak perlu bekerja keras"
                },
                correct_answer: "B",
                clue: "Prinsip dashboard yang baik: dalam 5 detik pertama melihat layar, pimpinan harus langsung tahu apakah bisnis sedang sehat atau ada masalah.",
                explanation: "Terlalu banyak metrik memicu 'analysis paralysis'. Dashboard eksekutif harus fokus pada KPI yang terhubung langsung ke target bisnis, sementara metrik detail operasional ditaruh di tampilan drill-down.",
                funFact: "Desainer informasi legendaris Edward Tufte menyebut elemen hiasan grafik yang tidak menambah informasi sebagai 'chartjunk'!"
            },
            {
                slide_number: 3,
                question: "Manakah praktik terbaik saat menyajikan angka KPI di dashboard agar langsung memberi konteks?",
                options: {
                    "A": "Menampilkan angka saja tanpa perbandingan (mis. '1.200 transaksi')",
                    "B": "Menyertakan perbandingan periode sebelumnya atau target (mis. '1.200 transaksi, +15% vs bulan lalu')",
                    "C": "Memotong sumbu Y agar kenaikan 1% terlihat seperti naik 10x lipat",
                    "D": "Menggunakan 12 warna pelangi berbeda di satu grafik"
                },
                correct_answer: "B",
                clue: "Angka '1.200 transaksi' sendirian tidak memberi tahu apakah itu prestasi hebat atau penurunan drastis — ia butuh pembanding!",
                explanation: "Angka tanpa konteks tidak bisa ditindaklanjuti. Menyertakan benchmark (target, MoM, YoY) langsung menjelaskan performa. Sementara memotong sumbu Y pada bar chart justru menyesatkan audiens.",
                funFact: "Grafik dengan sumbu Y yang terpotong adalah salah satu teknik visualisasi paling sering dipakai untuk membesar-besarkan perbedaan kecil!"
            }
        ]
    },
    "a5": {
        title: "👑 BOSS: Keputusan Bisnis Berbasis Data",
        questions: [
            {
                slide_number: 1,
                question: "Data menunjukkan penjualan es krim dan jumlah kasus sengatan matahari naik bersamaan di bulan Juli. Kesimpulan yang BENAR adalah...",
                options: {
                    "A": "Makan es krim menyebabkan sengatan matahari",
                    "B": "Keduanya berkorelasi karena faktor ketiga (cuaca panas), bukan hubungan sebab-akibat langsung",
                    "C": "Toko es krim harus ditutup untuk mencegah sengatan matahari",
                    "D": "Data tersebut pasti salah hitung"
                },
                correct_answer: "B",
                clue: "Ingat kaidah emas analitik: 'Correlation does not imply causation' — dua hal bergerak bareng belum tentu yang satu menyebabkan yang lain.",
                explanation: "Faktor ketiga (confounding variable) di sini adalah suhu panas musim kemarau/panas. Dalam bisnis, membedakan korelasi dan kausalitas mencegah perusahaan membuang anggaran pada faktor yang sebenarnya tidak memicu penjualan.",
                funFact: "Situs terkenal 'Spurious Correlations' mengumpulkan korelasi konyol nyata — misalnya konsumsi keju per kapita yang grafiknya nyaris identik dengan jumlah gelar doktor teknik sipil!"
            },
            {
                slide_number: 2,
                question: "Traffic toko online naik 40% bulan ini, tetapi total transaksi justru turun 10%. Langkah analitik PERTAMA yang paling tepat adalah...",
                options: {
                    "A": "Langsung menambah anggaran iklan 2x lipat",
                    "B": "Membedah funnel konversi per tahap & segmen sumber traffic untuk menemukan titik bocor (drop-off)",
                    "C": "Mengganti seluruh produk di katalog",
                    "D": "Mengabaikannya karena traffic sudah naik"
                },
                correct_answer: "B",
                clue: "Masalahnya bukan di jumlah pengunjung (TOFU), melainkan di apa yang terjadi SETELAH mereka masuk — lakukan Diagnostic Analytics!",
                explanation: "Dengan memecah funnel (Landing → Produk → Keranjang → Checkout → Bayar) dan sumber traffic, kamu bisa tahu apakah traffic baru tidak relevan atau ada bug/kendala di halaman pembayaran.",
                funFact: "Menurut Baymard Institute, rata-rata 70% keranjang belanja online ditinggalkan sebelum bayar — sering kali hanya karena biaya ongkir tak terduga atau form checkout terlalu panjang!"
            },
            {
                slide_number: 3,
                question: "Untuk memprioritaskan 5 ide perbaikan produk berdasarkan data, framework RICE menilai setiap ide berdasarkan...",
                options: {
                    "A": "Revenue, Income, Cost, Expense",
                    "B": "Reach, Impact, Confidence, Effort",
                    "C": "Risk, Idea, Control, Execution",
                    "D": "Rank, Index, Click, Engagement"
                },
                correct_answer: "B",
                clue: "Skor = (Seberapa banyak orang terdampak × Seberapa besar dampaknya × Seberapa yakin datanya) ÷ Seberapa besar usahanya.",
                explanation: "RICE (Reach, Impact, Confidence, Effort) membantu tim produk & analis memilih inisiatif berdampak tinggi dengan usaha paling masuk akal secara objektif, bukan sekadar mengikuti suara paling keras di ruang rapat (HiPPO).",
                funFact: "Istilah 'HiPPO' di dunia analitik adalah singkatan dari 'Highest Paid Person's Opinion' — kebiasaan mengambil keputusan berdasarkan jabatan, bukan data!"
            },
            {
                slide_number: 4,
                type: "case",
                scenario: "Di aplikasi e-commerce kamu, data funnel menunjukkan: 10.000 orang melihat produk → 3.000 menambah ke keranjang → 2.400 masuk halaman checkout → hanya 360 yang menyelesaikan pembayaran (drop 85% di checkout, padahal minggu lalu drop hanya 40%).",
                question: "Berdasarkan data funnel tersebut, investigasi prioritas PERTAMA yang harus dilakukan adalah...",
                options: {
                    "A": "Mengubah warna banner promo di halaman depan",
                    "B": "Memeriksa error teknis payment gateway, metode bayar, atau lonjakan ongkir di halaman checkout",
                    "C": "Mengurangi jumlah produk yang dijual di aplikasi",
                    "D": "Mengganti foto profil media sosial perusahaan"
                },
                correct_answer: "B",
                clue: "Lihat di titik mana kebocoran ekstrem (85%) tiba-tiba terjadi minggu ini: tepat di tahap Checkout → Pembayaran!",
                explanation: "Drop mendadak dari 40% menjadi 85% di tahap pembayaran hampir pasti menandakan hambatan langsung di halaman checkout (bug integrasi pembayaran, voucher gagal, atau biaya tak terduga). Memperbaiki titik bocor terbesar memberi dampak pendapatan paling cepat.",
                funFact: "Satu bug kecil di tombol 'Bayar Sekarang' pada browser mobile pernah membuat sebuah e-commerce kehilangan jutaan rupiah per jam sampai ketahuan lewat alert funnel!"
            }
        ]
    }
};

// ============================================================
// [BARU v9] SISTEM KEAHLIAN — kuis → pilar & sub-keahlian
// Pilar: analytics | creativity | strategy | technical
// CATATAN: menambah kuis baru? Daftarkan juga di sini + QUEST_XP.
// ============================================================

const SKILL_PILLARS = {
    analytics:  { label: 'Analytics',  icon: '📊', specialistTitle: 'Data-Driven Growth Marketer', color: '#F59E0B' },
    creativity: { label: 'Creativity', icon: '🎨', specialistTitle: 'Chief Creative Officer',      color: '#06B6D4' },
    strategy:   { label: 'Strategy',   icon: '♟️', specialistTitle: 'Digital Startup Founder',     color: '#8B5CF6' },
    technical:  { label: 'Technical',  icon: '⚙️', specialistTitle: 'Fintech Specialist',          color: '#10B981' }
};

const BALANCED_TITLE = 'Full-Stack Digital Business Strategist';
const STARTER_TITLE  = 'Digital Business Strategist';

const QUEST_SKILL_MAP = {
    q1: { pts: { creativity: 5 },  subs: [ { name: 'SEO & Keyword', pillar: 'creativity', pts: 5 } ] },
    q2: { pts: { creativity: 5 },  subs: [ { name: 'Content & Funnel', pillar: 'creativity', pts: 5 } ] },
    q3: { pts: { creativity: 5 },  subs: [ { name: 'Social Media', pillar: 'creativity', pts: 5 } ] },
    q4: { pts: { creativity: 5 },  subs: [ { name: 'SEO & Keyword', pillar: 'creativity', pts: 5 } ] },
    q5: { pts: { creativity: 5 },  subs: [ { name: 'Content & Funnel', pillar: 'creativity', pts: 5 } ] },
    q6: { pts: { technical: 5 },   subs: [ { name: 'SEO Teknis', pillar: 'technical', pts: 5 } ] },
    q7: { pts: { creativity: 5 },  subs: [ { name: 'Social Media', pillar: 'creativity', pts: 5 } ] },
    q8: {
        pts: { analytics: 5, creativity: 5, strategy: 10, technical: 5 },
        subs: [
            { name: 'Strategi Terpadu',      pillar: 'strategy',   pts: 10 },
            { name: 'Analisis Bisnis',       pillar: 'analytics',  pts: 5 },
            { name: 'Konten Strategis',      pillar: 'creativity', pts: 5 },
            { name: 'Teknologi Pendukung',   pillar: 'technical',  pts: 5 }
        ]
    },
    f1: { pts: { technical: 10 }, subs: [
            { name: 'Inovasi Layanan Keuangan',   pillar: 'technical', pts: 5 },
            { name: 'P2P Lending & SCF',          pillar: 'technical', pts: 5 } ] },
    f2: { pts: { technical: 10 }, subs: [
            { name: 'Payment Gateway & E-Wallet', pillar: 'technical', pts: 5 },
            { name: 'QRIS & Pembayaran Nasional', pillar: 'technical', pts: 5 } ] },
    f3: { pts: { technical: 10 }, subs: [
            { name: 'WealthTech & Robo-Advisor',  pillar: 'technical', pts: 5 },
            { name: 'Investasi & Pasar Modal',    pillar: 'technical', pts: 5 } ] },
    f4: { pts: { technical: 10 }, subs: [
            { name: 'AI Credit Scoring',          pillar: 'technical', pts: 5 },
            { name: 'Deteksi Fraud & Risiko',     pillar: 'technical', pts: 5 } ] },
    f5: { pts: { technical: 10 }, subs: [
            { name: 'Regulasi & Kepatuhan',       pillar: 'technical', pts: 5 },
            { name: 'Perlindungan Data & AML',    pillar: 'technical', pts: 5 } ] },
    e1: {
        pts: { strategy: 10 },
        subs: [
            { name: 'Lean Startup & MVP',    pillar: 'strategy', pts: 5 },
            { name: 'Validasi Pasar',        pillar: 'strategy', pts: 5 }
        ]
    },
    e2: {
        pts: { strategy: 10 },
        subs: [
            { name: 'Business Model Canvas', pillar: 'strategy', pts: 5 },
            { name: 'Model Pendapatan',      pillar: 'strategy', pts: 5 }
        ]
    },
    e3: {
        pts: { strategy: 5, analytics: 5 },
        subs: [
            { name: 'Product-Market Fit',    pillar: 'strategy',  pts: 5 },
            { name: 'Growth & North Star',   pillar: 'analytics', pts: 5 }
        ]
    },
    e4: {
        pts: { strategy: 5, analytics: 5 },
        subs: [
            { name: 'Unit Economics',        pillar: 'analytics', pts: 5 },
            { name: 'Keuangan Startup',      pillar: 'strategy',  pts: 5 }
        ]
    },
    e5: {
        pts: { strategy: 10, creativity: 5 },
        subs: [
            { name: 'Pendanaan & Valuasi',   pillar: 'strategy',   pts: 10 },
            { name: 'Pitching & Storytelling', pillar: 'creativity', pts: 5 }
        ]
    },
    a1: {
        pts: { analytics: 10 },
        subs: [
            { name: 'Statistik & Data',      pillar: 'analytics', pts: 5 },
            { name: 'Metrik Bisnis',         pillar: 'analytics', pts: 5 }
        ]
    },
    a2: {
        pts: { analytics: 10 },
        subs: [
            { name: 'A/B Testing',           pillar: 'analytics', pts: 5 },
            { name: 'Signifikansi Statistik', pillar: 'analytics', pts: 5 }
        ]
    },
    a3: {
        pts: { analytics: 10 },
        subs: [
            { name: 'Cohort Analysis',       pillar: 'analytics', pts: 5 },
            { name: 'Retensi & Churn',       pillar: 'analytics', pts: 5 }
        ]
    },
    a4: {
        pts: { analytics: 5, creativity: 5 },
        subs: [
            { name: 'Dashboard KPI',         pillar: 'analytics',  pts: 5 },
            { name: 'Visualisasi Data',      pillar: 'creativity', pts: 5 }
        ]
    },
    a5: {
        pts: { analytics: 10, strategy: 5 },
        subs: [
            { name: 'Diagnostic Analytics',  pillar: 'analytics', pts: 10 },
            { name: 'Prioritas RICE',        pillar: 'strategy',  pts: 5 }
        ]
    }
};