    // ============================================================
    // MADING TRANCENSION — DATA SEED (mading-data.js)
    // Isi mading: persona pemain, pertanyaan seed, ide, pengumuman.
    // File ini BEBAS kamu edit — ganti nama NPC, tambah soal, dll.
    // ============================================================

    // --- Persona pemain (simulasi komunitas di Tahap 1) ---
    const MADING_NPC = [
        { id: 'npc1', name: 'Rara_Initiate', avatar: { type: 'emoji', value: '🦊' } },
        { id: 'npc2', name: 'Bima_Trader',   avatar: { type: 'emoji', value: '🐯' } },
        { id: 'npc3', name: 'Sari_Creative', avatar: { type: 'emoji', value: '🐼' } },
        { id: 'npc4', name: 'Deni_Analyst',  avatar: { type: 'emoji', value: '🦉' } }
    ];

    // --- Persona Mentor AI (menjawab pertanyaanmu lewat /api/tutor) ---
    const MADING_MENTOR = {
        name: 'Mentor AI Trancension',
        avatar: { type: 'emoji', value: '🤖' },
        isAI: true
    };

    // Pesan cadangan jika AI offline
    const MADING_TEKS_MENTOR_OFFLINE = 'Mentor AI sedang tidak tersedia. Pertanyaanmu tetap terpasang di mading — pemain lain mungkin akan menjawab. Kamu juga bisa membatalkan pertanyaan untuk mengembalikan permata.';

    // --- Pertanyaan seed dari NPC (status terbuka, bisa kamu jawab & dapat permata!) ---
    // Petunjuk: 'world' = marketing | fintech | entrepreneurship | analytics | umum
    const MADING_SEED_TANYA = [
        {
            author: 'npc2',
            world: 'fintech',
            bounty: 20,
            text: 'Guys, aku masih bingung bedanya Payment Gateway sama Payment Processor. Waktu belajar di dunia Fintech rasanya kepleset terus... Boleh minta penjelasan sederhana pakai contoh checkout di toko online? 🙏'
        },
        {
            author: 'npc1',
            world: 'marketing',
            bounty: 20,
            text: 'Aku baru buka toko online dan budget iklan masih NOL. Menurut kalian, strategi traffic organik mana yang paling realistis buat pemula: konten media sosial, SEO, atau kolaborasi sama kreator? Tolong sertakan alasannya ya!'
        },
        {
            author: 'npc3',
            world: 'entrepreneurship',
            bounty: 30,
            text: 'Aku punya 3 ide bisnis digital sekaligus dan bingung mau eksekusi yang mana dulu. Kalau pakai konsep MVP (Minimum Viable Product), gimana caranya menguji ide supaya cepat dan tidak buang-buang uang? Share pengalaman kalian dong.'
        },
        {
            author: 'npc4',
            world: 'analytics',
            bounty: 25,
            text: 'Kalau baru punya toko online, metrik apa saja 3 pertama yang wajib dipantau tiap minggu? Aku takut kejebak scroll dashboard tanpa arah. Tolong sertakan alasan kenapa metrik itu penting ya.'
        },
        {
            author: 'npc1',
            world: 'fintech',
            bounty: 10,
            text: 'Iseng tanya: kalau jadi lender di platform P2P Lending, apa risiko terbesarnya selain gagal bayar? Dan kenapa OJK melarang platform menjanjikan dana 100% kembali?'
        }
    ];

    // --- Ide & kreasi seed ---
    const MADING_SEED_IDE = [
        {
            author: 'npc1',
            world: 'umum',
            text: 'Usul fitur: leaderboard mingguan dengan hadiah permata buat 3 besar, biar makin semangat saling mengajak belajar! Kalau setuju, dukung di bawah 🚀',
            likes: 7
        },
        {
            author: 'npc4',
            world: 'umum',
            text: 'Ide: mode kuis duel 1-lawan-1 — kita bisa menantang pemain lain dan mempertaruhkan permata. Seru kayak arena!',
            likes: 4
        }
    ];

    // --- Pengumuman, berita & event (dari Tim Trancension) ---
    const MADING_SEED_EVENT = [
        {
            tag: 'Info',
            title: 'Mading Trancension Resmi Dibuka!',
            date: 'Hari ini',
            body: 'Selamat datang di mading — papan pengumuman sekaligus ruang bertukar pikiran para learner. Aturan mainnya simpel: (1) Mengajukan pertanyaan = pasang bounty minimal 10 permata. (2) Menjawab pertanyaan pemain lain = menerima permata. (3) Saling menghargai, no spam, no SARA. Yuk ramai-ramai belajar!'
        },
        {
            tag: 'Workshop',
            title: 'Workshop Gratis: Validasi Ide Bisnis Digital dalam 60 Menit',
            date: 'Sabtu depan, 10.00 WIB',
            body: 'Belajar menguji ide bisnis tanpa modal besar lewat metode MVP dan landing page test. Fasilitator: Tim Trancension. Kuota hanya 50 peserta — pantau terus mading ini, link pendaftaran akan dibagikan di sini!'
        },
        {
            tag: 'Berita',
            title: 'Learner Trancension Tembus 1.000+!',
            date: '3 hari lalu',
            body: 'Terima kasih! Komunitas kita terus bertumbuh. Terbaru: dunia Fintech mendapat kuis baru dan fitur kocok posisi jawaban — coba mainkan lagi, rasakan tantangannya, dan kumpulkan permata sebanyak mungkin!'
        },
        {
            tag: 'Seminar',
            title: 'Webinar: Masa Depan Bank Digital & QRIS di ASEAN',
            date: 'Jumat depan, 19.30 WIB',
            body: 'Membahas tren Neobanking, interoperabilitas QRIS lintas negara, dan peluang karier di industri fintech. Gratis untuk seluruh learner. Rekomendasi: tamatkan dulu kuis Sistem Pembayaran Digital biar makin ngefek saat webinar!'
        },
        {
            tag: 'Info',
            title: 'Tips Memaksimalkan Mading',
            date: 'Tips',
            body: 'Permata nggak cuma buat bertanya! Jawab pertanyaan pemain lain yang bounty-nya tinggi, kumpulkan permata sebanyak-banyaknya, dan tunggu kejutan fitur berikutnya di Trancension Academy.'
        }
    ];
