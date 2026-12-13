// ============================================================
// DOMPET PERMATA TRANCENSION (dompet.js) v1.5
// ------------------------------------------------------------
// Dompet permata RESMI untuk seluruh game + Mading, plus
// AUTO-REWARD kuis: jawaban benar = +2 permata, kuis/level
// selesai = +8 permata. Tanpa perlu mengubah app.js.
//
// CARA KERJA:
//  1. Menyimpan saldo di kunci localStorage sendiri
//     (trancension_dompet_v1) -> tidak akan tertimpa save app.js.
//  2. Saat pertama kali dijalankan, mencoba "belajar" saldo awal
//     dari save game (field gems/permata/diamond/...). Kalau tidak
//     ketemu, saldo awal = 10 (sama dengan HUD lama).
//  3. Mengamati layar kuis (MutationObserver) + membungkus fungsi
//     pemeriksa jawaban yang dikenalnya -> saat mendeteksi feedback
//     "Benar/Correct" langsung memberi +2 permata (ada toast).
//  4. Menyinkronkan SEMUA angka permata di HUD atas (mis. #gemsText)
//     dan badge permata Mading, lalu menyebar event 'mading:gems'
//     dan 'dompet:ubah'.
//  5. PENJAGA HUD (v1.2): setiap kali app.js menulis ulang HUD-nya
//     (mis. saat pindah slide kuis — penyebab "permata muncul lalu
//     hilang"), dompet menulis balik angka yang benar dalam ±40 ms.
//     Tidak lagi menunggu interval 3 detik.
//  6. ASURANSI SALDO (v1.2): tiap kali menyimpan, saldo dicerminkan ke
//     2 kunci cadangan (localStorage + sessionStorage). Bila kunci
//     utama hilang (mis. app.js memanggil localStorage.clear() saat
//     "Game baru dimulai"), saldo dipulihkan otomatis dari cadangan.
//  7. PENJAGA v2 (v1.3): elemen HUD yang pernah dikenali DIKUNCI beserta
//     bentuknya (angka polos / 💎+angka) dan dikembalikan permanen apa
//     pun yang app.js tulis ulang (0, "-", teks lain, bahkan elemen yang
//     dipecah jadi anak ikon+angka). Pemindaian mendalam juga mencari
//     HUD dari id/class "diamond"/"jewel"/"kristal" — kata kunci yang
//     sebelumnya TERLEWAT (penyebab "diamond diterima lalu langsung
//     menghilang": saldo aman, tapi HUD tak pernah tersentuh sehingga
//     yang terlihat hanya toast yang otomatis hilang 2,6 dtk).
//  8. SUMBER TERSAMBUNG (v1.4): saldo dompet juga DITULIS BALIK ke field
//     permata milik state game app.js (objeknya ditemukan otomatis: hook
//     manual -> kandidat nama variabel -> bentuk save di localStorage).
//     Akibatnya HUD yang dirender app.js sendiri sudah berisi angka yang
//     benar — perang render berakhir dari AKARnya; penjaga HUD tinggal
//     jaring pengaman.
//  9. RIWAYAT & KOREKSI (v1.4): setiap perubahan saldo dicatat (waktu,
//     dari -> ke, sumber) dan setiap penulisan asing app.js yang dikoreksi
//     penjaga juga direkam. Lihat: Dompet.info(), Dompet.riwayat(),
//     Dompet.koreksi(). Saat boot, versi + saldo ditampilkan sebagai toast.
// 10. REKONSILIASI (v1.5) — AKHIR PERANG DUA DOMPET: dompet kini
//     MEMBANDINGKAN isinya dengan permata di state/save game app.js lalu
//     MENGADOPSI NILAI TERTINGGI. Reward milik app.js yang tak sempat
//     terdeteksi auto-reward DIADOPSI, dan saldo dompet TIDAK PERNAH
//     diturunkan oleh nilai basi. Dijalankan saat boot, berkala, sebelum
//     baca/ubah saldo, dan tiap penjaga mengoreksi HUD. Efeknya:
//     permata reward TETAP NEMPEL, badge Mading ikut angka HUD atas,
//     bounty Mading dihitung dari saldo nyata. Tulis-turun yang disengaja
//     (pasang/refund bounty Mading lewat set()/kurangi()) tetap dihormati.
// 11. ZONA BEBAS (v1.6) — PERBAIKAN "BOUNTY DINAMIS": pemindai v1.3–v1.5
//     keliru mengunci SEMUA teks berformat "💎 <angka>" — termasuk chip
//     pilihan bounty di modal (💎 10/20/30/50) dan badge bounty di kartu
//     postingan — lalu PENJAGA menuliskannya dengan SALDO (jadinya 💎 70
//     semua & "berubah-ubah"). Kini: elemen ber-tanda bounty/chip adalah
//     ZONA BEBAS yang tidak boleh disentuh dompet; pemindai mendalam hanya
//     mengunci elemen ber-penanda permata (id/class/title memuat kata
//     gem/permata/diamond/jewel/kristal/hud); ID HUD resmi selalu sah.
//     Elemen dengan atribut data-dompet-lewat juga di-skip (katup manual).
    //     CATATAN: data bounty yang tersimpan SELALU benar — v1.5 hanya merusak
    //     tampilan, bukan escrow/reward.
    // 12. RESET GAME (v1.7) — PERBAIKAN "PERMATA TIDAK KEMBALI KE 0 SETELAH
    //     RESET": kombinasi asuransi saldo (pulih dari cadangan) + rekonsiliasi
    //     nilai-tertinggi + tulis-balik ke state membuat saldo 80 kebal tombol
    //     reset app.js. Kini dompet MENDETEKSI RESET lewat 2 sinyal:
    //     (a) SIDIK JARI SAVE GAME — hash isi save dgn field permata dinolkan;
    //         kalau sidik BERUBAH (save baru dibuat setelah reset) DAN permata
    //         save lebih RENDAH dari saldo -> adopsi nilai save (0), bukan
    //         bangkitkan angka lama;
    //     (b) KUNCI DOMPET DIHAPUS PIHAK LUAR (localStorage.clear() tombol
    //         reset) — dompet TIDAK lagi buta memulihkan dari cadangan, tapi
    //         mengecek dulu kondisi game yang sebenarnya (state/save) lalu
    //         mengikuti game bila lebih rendah.
    //     Cermin cadangan ditulis ULANG dgn nilai baru sehingga tidak ada lagi
    //     angka 80 yang tertinggal di mana pun. API: Dompet.reset() — reset
    //     manual ke 0 (atau Dompet.reset(10)); bisa dipanggil dari tombol reset
    //     app.js: if (window.Dompet) Dompet.reset();
    // 13. GUARD RESET (v1.8) — perbaikan kasus nyata: reset app.js hanya
    //     removeItem(SAVE_KEY) + reload (kunci dompet TIDAK terhapus), dan
    //     save baru {gems:0} baru ditulis saat DOMContentLoaded — SETELAH
    //     dompet boot. Tulis-balik boot v1.7 kemudian mencemari save baru
    //     dengan angka 80 SEBELUM deteksi reset berjalan -> bukti reset
    //     terhapus -> saldo "kebal reset". Perbaikan: (a) pertimbangkanReset()
    //     dipasang sebagai GUARD di SEMUA jalur tulis dompet ke sumber
    //     (tulis balik state, cermin ke save) — dompet TIDAK PERNAH menulis
    //     ke save/state yang berubah identitas & lebih rendah; ia mengadopsi
    //     nilai sumber (0) alih-alih mencemari; (b) cekResetGame() dijalankan
    //     PALING AWAL saat boot (sebelum selaraskan/sinkron); (c) KANDIDAT_
    //     STATE += 'currentUser'/'user' (nama state asli app.js Trancension).
    //     Hook app.js yang benar (di dalam resetGame, bukan top-level):
    //       if (window.Dompet) window.Dompet.reset();
    //
    // PENTING: muat file ini SEBELUM mading.js:
//   <script src="js/dompet.js"></script>
//   <script src="js/mading-data.js"></script>
//   <script src="js/mading.js"></script>
//
// API konsol (F12):
//   Dompet.baca()                  -> saldo sekarang
//   Dompet.tambah(5, 'hadiah')     -> +5 permata
//   Dompet.kurangi(5, 'toko')      -> -5 permata (false bila kurang)
    //   Dompet.set(50)                 -> set nilai persis
    //   Dompet.reset()                 -> RESET: saldo jadi 0 (atau
    //                                     Dompet.reset(10) = jadi 10)  (v1.7)
    //   Dompet.info()                  -> laporan status lengkap (+riwayat)
//   Dompet.riwayat()               -> riwayat perubahan saldo (v1.4)
//   Dompet.koreksi()               -> rekam jejak koreksi penjaga HUD (v1.4)
//   Dompet.autoReward = false      -> matikan auto-reward
//   Dompet.konfig.rewardBenar = 5  -> ubah nilai reward
// ============================================================
(function () {
    'use strict';

    // ---- ANTI-DOBEL: kalau dompet sudah ada, jangan buat instance kedua. ----
    // Dua dompet terpisah = penyebab klasik "permata masuk lalu hilang":
    // salinan lama punya saldo basi lalu menimpa tampilan/hitungan.
    if (typeof window !== 'undefined' && window.Dompet && window.Dompet.__versi) {
        console.warn('[Dompet] dompet.js dilemuat LEBIH DARI SEKALI — salinan kedua DIABAIKAN. ' +
            'Hapus tag <script src="js/dompet.js"> yang dobel di index.html.');
        return;
    }

    // ---------------- KONFIGURASI ----------------
    const KUNCI_DOMPET = 'trancension_dompet_v1';
    // Cermin cadangan saldo (asuransi bila kunci utama dihapus/rusak)
    const KUNCI_CADANGAN = 'trancension_dompet_v1_cadangan';
    const KUNCI_CADANGAN_SESI = 'trancension_dompet_v1_cadangan_sesi';
    const KUNCI_SAVE_CANDIDAT = ['trancension_save_v1', 'trancension_save', 'trancension'];
    const REGEX_GEMS = /^(gems?|permata|diamonds?|coins?|kristal|jewels?)$/i;
    const DEFAULT_AWAL = 10;              // saldo awal bila tidak ada yang bisa dipelajari

    const KONFIG = {
        rewardBenar: 2,                   // +2 permata tiap jawaban benar
        rewardSelesai: 8,                 // +8 bonus kuis/level selesai
        cooldownBenar: 1000,              // jeda minimal antar reward "benar" (ms)
        cooldownSelesai: 30000,           // jeda minimal antar reward "selesai" (ms)
        sinkronInterval: 2000             // jaga-jaga: sinkron HUD berkala (ms)
    };

    // Kandidat nama variabel state game di app.js (untuk sinkron sumber v1.4).
    // v1.8: + "currentUser"/"user" — app.js Trancension memakai "currentUser"
    // (let top-level, terbaca via direct eval setelah app.js dimuat).
    const KANDIDAT_STATE = ['state', 'gameState', 'gameData', 'playerData',
        'game', 'appState', 'saveState', 'saveData', 'userData', 'player',
        'currentUser', 'user'];

    // Teks feedback SALAH dicek DULUAN (anti false-positive pada
    // pesan seperti "Salah! Jawaban yang benar: B").
    const RE_SALAH = /salah|kurang tepat|belum tepat|tidak tepat|hampir tepat|coba lagi|incorrect|wrong/i;
    // Teks feedback BENAR — WAJIB di awal kalimat (boleh diawali emoji).
    // Pola di-anchoring supaya statistik seperti "5 benar" / "Jawaban yang
    // benar: B" tidak ikut dihitung sebagai jawaban benar.
    const RE_BENAR = /^(✅|🎉|👏|💪|🔥|⭐|🌟)?\s*(kamu\s+)?(jawaban(ku|mu|nya|\s+anda|\s+kamu)?\s*(adalah\s*)?)?(benar|correct|tepat|hebat|keren|pintar|mantap|luar biasa|bravo)\b/i;
    // Teks layar hasil/kuis selesai (harus ada kata kunci sebelum "selesai").
    const RE_SELESAI = /(kuis|level|lesson|quiz|misi|bab|modul|pembelajaran|dunia)\s*(telah\s*)?(sudah\s*)?(selesai|tuntas|complete)/i;

    // ---------------- STATE ----------------
    let nilai = null;
    let autoReward = true;
    let terakhirBenar = 0;
    let terakhirSelesai = 0;
    let teksTerakhir = '';
    let teksTerakhirPada = 0;
    let observerTerpasang = false;
    let sinkronTerjadwal = null; // timer debounce penjaga HUD
    // PENJAGA v2: daftar elemen HUD yang pernah dikenali + bentuk aslinya.
    const terkunci = new Set();
    const bentukTerkunci = new WeakMap(); // el -> {jenis:'angka'|'emoji', awal, prefix}
    let hudTerlihat = 0; // statistik utk Dompet.info()
    // RIWAYAT (v1.4): jejak perubahan saldo + koreksi penjaga -> diagnosa cepat.
    const riwayat = [];
    const koreksi = [];
    let penjagaKoreksi = 0;
    // SUMBER STATE (v1.4): objek state game tempat saldo ditulis balik.
    let sumberState = null;        // { root, path, nama }
    let sumberGagalHingga = 0;     // throttle deteksi ulang saat gagal
    let sumberSinkronPada = 0;     // throttle tulis balik (min 500 ms)
    let sumberTerjadwal = null;    // debounce tulis balik setelah koreksi HUD
    // REKONSILIASI (v1.5)
    let adopsiCekTerakhir = 0;     // throttle pengecekan sumber (anti berat)
    let adopsiTerakhir = 0;        // waktu adopsi terakhir (anti-dobel reward)
    let jumlahRekonsiliasi = 0;    // statistik untuk Dompet.info()
    // DETEKSI RESET GAME (v1.7)
    let sidikTerakhir = null;      // sidik save game saat tulisan terakhir
    let sidikCache = { fp: null, raw: null, pada: 0 }; // cache sidikSave() (anti berat)
    let resetCekPada = 0;          // throttle cekResetGame()
    let jumlahReset = 0;           // statistik reset terdeteksi untuk info()

    // Timer aman: di Node (uji otomatis) timer di-unref agar proses bisa keluar.
    function amanTimer(t) { if (t && typeof t.unref === 'function') t.unref(); return t; }

    // ---------------- UTIL ----------------
    // Cari NILAI permata terbesar di antara semua field mirip permata
    // (mis. coins: 0 tapi gems: 12 -> ambil 12, bukan 0).
    function cariGemsDiObjek(obj, kedalaman, batas) {
        try {
            if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
            let terbaik = null;
            for (const k of Object.keys(obj)) {
                if (typeof obj[k] === 'number' && REGEX_GEMS.test(k)) {
                    if (terbaik == null || obj[k] > terbaik) terbaik = obj[k];
                }
            }
            if (terbaik != null) return terbaik;
            if (kedalaman >= batas) return null;
            for (const k of Object.keys(obj)) {
                const v = obj[k];
                if (v && typeof v === 'object' && !Array.isArray(v)) {
                    const dalam = cariGemsDiObjek(v, kedalaman + 1, batas);
                    if (typeof dalam === 'number' && (terbaik == null || dalam > terbaik)) {
                        terbaik = dalam;
                    }
                }
            }
            return terbaik;
        } catch (e) { /* objek eksotis — lewati */ }
        return null;
    }

    // Seed pertama kali: pelajari saldo dari save game (kalau ada field permata).
    function cariGemsDiSave() {
        const cariDi = (raw) => {
            try { return cariGemsDiObjek(JSON.parse(raw), 0, 3); } catch (e) { return null; }
        };
        for (const k of KUNCI_SAVE_CANDIDAT) {
            let v = null;
            try { v = cariDi(localStorage.getItem(k)); } catch (e) { /* localStorage tidak ada */ }
            if (typeof v === 'number') return v;
        }
        try {
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k || k.indexOf('trancension') !== 0 || k === KUNCI_DOMPET ||
                    k.indexOf('mading') !== -1) continue;
                const v = cariDi(localStorage.getItem(k));
                if (typeof v === 'number') return v;
            }
        } catch (e) { /* aman */ }
        return null;
    }

    // ---------------- DETEKSI RESET GAME (v1.7) ----------------
    // Hash string pendek (djb2) — cukup untuk membandingkan "ubah/tidak".
    function hashSingkat(s) {
        let h = 5381;
        for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
        return String(h >>> 0);
    }
    // Nolkan semua field mirip permata (gems/coins/...) pada salinan kerja:
    // perubahan SALDO saja tidak boleh mengubah sidik — yang dicari adalah
    // perubahan PROGRES/STRUKTUR save (ciri game baru hasil reset).
    function nolkanGems(obj, kedalaman) {
        try {
            if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return obj;
            if (kedalaman > 3) return obj;
            Object.keys(obj).forEach((k) => {
                const v = obj[k];
                if (typeof v === 'number' && REGEX_GEMS.test(k)) obj[k] = 0;
                else if (v && typeof v === 'object' && !Array.isArray(v)) nolkanGems(v, kedalaman + 1);
            });
        } catch (e) { /* aman */ }
        return obj;
    }
    // Sidik jari save game di localStorage (kunci sama dgn tulisSaveLs).
    // null = tidak ada save yang bisa disidik. Cache divalidasi dgn TEKS
    // RAW save: bila save ditulis ulang (reset!), hash langsung dihitung
    // ulang — tidak pernah membaca kondisi lama.
    function sidikSave() {
        const kini = Date.now();
        try {
            const periksa = (raw) => {
                try {
                    const d = JSON.parse(raw);
                    if (!d || typeof d !== 'object') return null;
                    return hashSingkat(JSON.stringify(nolkanGems(d, 0)));
                } catch (e) { return null; }
            };
            let raw = null;
            for (const k of KUNCI_SAVE_CANDIDAT) {
                raw = localStorage.getItem(k);
                if (raw != null) break;
            }
            if (raw == null) {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (!k || k.indexOf('trancension') !== 0 || k === KUNCI_DOMPET ||
                        k.indexOf('cadangan') !== -1 || k.indexOf('mading') !== -1) continue;
                    raw = localStorage.getItem(k);
                    if (raw != null) break;
                }
            }
            if (raw == null) { sidikCache = { fp: null, raw: null, pada: kini }; return null; }
            if (sidikCache.fp !== null && sidikCache.raw === raw &&
                kini - sidikCache.pada < 800) return sidikCache.fp;
            const fp = periksa(raw);
            sidikCache = { fp: fp, raw: raw, pada: kini };
            return fp;
        } catch (e) { return null; }
    }

    // Baca cermin cadangan (dipakai bila kunci utama hilang/rusak).
    function bacaCadangan() {
        try {
            const r = localStorage.getItem(KUNCI_CADANGAN);
            if (r != null) {
                const d = JSON.parse(r);
                if (d && Number.isFinite(d.gems)) {
                    return { gems: Math.max(0, Math.round(d.gems)),
                             sidik: (typeof d.sidik === 'string') ? d.sidik : null,
                             sumber: 'cadangan localStorage' };
                }
            }
        } catch (e) { /* rusak — lewati */ }
        try {
            if (typeof sessionStorage !== 'undefined' && sessionStorage) {
                const r = sessionStorage.getItem(KUNCI_CADANGAN_SESI);
                if (r != null) {
                    const d = JSON.parse(r);
                    if (d && Number.isFinite(d.gems)) {
                        return { gems: Math.max(0, Math.round(d.gems)),
                                 sidik: (typeof d.sidik === 'string') ? d.sidik : null,
                                 sumber: 'cadangan sesi tab' };
                    }
                }
            }
        } catch (e) { /* rusak / sesi tak tersedia — lewati */ }
        return null;
    }

    function muat() {
        try {
            const raw = localStorage.getItem(KUNCI_DOMPET);
            if (raw != null) {
                const d = JSON.parse(raw);
                if (d && typeof d.gems === 'number') {
                    nilai = d.gems;
                    if (typeof d.sidik === 'string') sidikTerakhir = d.sidik; // v1.7
                    return;
                }
            }
        } catch (e) { /* data rusak -> seed ulang */ }
        // Kunci utama HILANG/RUSAK (mis. app.js memanggil localStorage.clear()
        // saat log "Game baru dimulai") -> pulihkan DULU dari cermin cadangan,
        // SEBELUM belajar dari save game (save yang baru dibuat ulang bisa
        // saja bernilai 0 dan menurunkan saldo).
        // v1.7 KECUALI: bila save game sudah BERUBAH (sidik beda) dan permata
        // save lebih RENDAH, berarti yang terjadi adalah RESET GAME — adopsi
        // save yang segar (0), jangan bangkitkan angka lama dari cadangan.
        const cad = bacaCadangan();
        if (cad) {
            const fpKini = sidikSave();
            const saveG = cariGemsDiSave();
            if (cad.sidik && fpKini && fpKini !== cad.sidik &&
                typeof saveG === 'number' && saveG < cad.gems) {
                lakukanReset(saveG, 'boot: save game berubah & lebih rendah (' +
                    saveG + ' < ' + cad.gems + ' dari cadangan)');
                return;
            }
            nilai = cad.gems;
            if (typeof cad.sidik === 'string') sidikTerakhir = cad.sidik;
            simpan();
            catatRiwayat('pulih', nilai, cad.sumber);
            console.warn('[Dompet] Kunci dompet hilang — saldo DIPULIHKAN dari ' +
                cad.sumber + ': ' + nilai + ' permata.');
            toast('Saldo dipulihkan: ' + nilai + ' permata', '🛡️');
            return;
        }
        const dariSave = cariGemsDiSave();
        // ANTI-NOL: saldo awal TIDAK PERNAH di bawah nilai bawaan (10).
        // Save game yang berisi gems: 0 (state kosong) tidak boleh membuat
        // dompet mulai dari nol.
        const dasar = (typeof dariSave === 'number') ? dariSave : 0;
        nilai = Math.max(dasar, DEFAULT_AWAL);
        simpan();
        catatRiwayat('-', nilai, 'dompet baru');
        console.log('[Dompet] Dompet baru dibuat: ' + nilai + ' permata' +
            (typeof dariSave === 'number' && dariSave > DEFAULT_AWAL
                ? ' (dipelajari dari save game)'
                : ' (nilai awal bawaan)'));
    }

    function simpan() {
        let raw = null;
        try {
            // v1.7: simpan juga SIDIK save game saat ini sebagai garis dasar
            // deteksi reset (payload versi 2; payload lama tetap terbaca).
            const fp = sidikSave();
            if (typeof fp === 'string') sidikTerakhir = fp;
            raw = JSON.stringify({ gems: nilai, versi: 2, sidik: fp || null });
            localStorage.setItem(KUNCI_DOMPET, raw);
            // Verifikasi baca-balik: mode privat / storage penuh kadang gagal diam-diam.
            if (localStorage.getItem(KUNCI_DOMPET) !== raw) {
                console.warn('[Dompet] PERINGATAN: saldo tidak tersimpan benar ' +
                    '(mode privat browser / penyimpanan penuh?). Permata bisa hilang saat refresh!');
            }
        } catch (e) {
            console.warn('[Dompet] Gagal menyimpan ke localStorage: ' + (e && e.message));
            return;
        }
        // ASURANSI SALDO: cermin ke 2 kunci cadangan. sessionStorage TIDAK
        // ikut terhapus oleh localStorage.clear() dari app.js dan tetap
        // hidup sepanjang tab terbuka (termasuk saat F5).
        try { localStorage.setItem(KUNCI_CADANGAN, raw); } catch (e) { /* penuh — abaikan */ }
        try {
            if (typeof sessionStorage !== 'undefined' && sessionStorage) {
                sessionStorage.setItem(KUNCI_CADANGAN_SESI, raw);
            }
        } catch (e) { /* sesi tidak tersedia — abaikan */ }
    }

    // ---------------- RIWAYAT (v1.4) ----------------
    function waktuSingkat() {
        try {
            const d = new Date(); const p = (x) => String(x).padStart(2, '0');
            return p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
        } catch (e) { return '?'; }
    }
    function catatRiwayat(dari, ke, sumber) {
        try {
            riwayat.unshift({ waktu: waktuSingkat(), dari: dari, ke: ke, sumber: sumber || '-' });
            if (riwayat.length > 12) riwayat.pop();
        } catch (e) { /* aman */ }
    }
    function catatKoreksi(tertulis, dipulihkan) {
        penjagaKoreksi++;
        try {
            koreksi.unshift({ waktu: waktuSingkat(),
                tertulis: String(tertulis).slice(0, 24), dipulihkan: String(dipulihkan) });
            if (koreksi.length > 5) koreksi.pop();
        } catch (e) { /* aman */ }
    }

    // ---------------- SUMBER STATE (v1.4) ----------------
    // Cari jejak kunci PERTAMA yang menunjuk angka bernama mirip permata.
    function cariPathGems(obj, kedalaman, batas) {
        try {
            if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
            for (const k of Object.keys(obj)) {
                if (typeof obj[k] === 'number' && REGEX_GEMS.test(k)) return [k];
            }
            if (kedalaman >= batas) return null;
            for (const k of Object.keys(obj)) {
                const v = obj[k];
                if (v && typeof v === 'object' && !Array.isArray(v)) {
                    const dalam = cariPathGems(v, kedalaman + 1, batas);
                    if (dalam) return [k].concat(dalam);
                }
            }
        } catch (e) { /* aman */ }
        return null;
    }
    function dapatPath(obj, path) {
        let cur = obj;
        for (const k of path) {
            if (!cur || typeof cur !== 'object') return undefined;
            cur = cur[k];
        }
        return cur;
    }
    function setPath(obj, path, v) {
        let cur = obj;
        for (let i = 0; i < path.length - 1; i++) {
            if (!cur || typeof cur !== 'object') return false;
            cur = cur[path[i]];
        }
        if (!cur || typeof cur !== 'object') return false;
        cur[path[path.length - 1]] = v;
        return true;
    }
    // Pelajari path permata dari save game di localStorage (cermin state).
    function pelajariSavePath() {
        const coba = (raw) => {
            try { const d = JSON.parse(raw); return (d && typeof d === 'object') ? cariPathGems(d, 0, 3) : null; }
            catch (e) { return null; }
        };
        try {
            for (const k of KUNCI_SAVE_CANDIDAT) {
                const p = coba(localStorage.getItem(k));
                if (p) return p;
            }
            for (let i = 0; i < localStorage.length; i++) {
                const k = localStorage.key(i);
                if (!k || k.indexOf('trancension') !== 0 || k === KUNCI_DOMPET ||
                    k.indexOf('cadangan') !== -1 || k.indexOf('mading') !== -1) continue;
                const p = coba(localStorage.getItem(k));
                if (p) return p;
            }
        } catch (e) { /* aman */ }
        return null;
    }
    // v1.5: cermin saldo ke save game di localStorage (bila tak ada state
    // hidup). Hanya menulis bila save memang punya field permata; field
    // lain dibiarkan utuh. Tujuannya supaya rekonsiliasi berkala tidak
    // membangkitkan kembali bounty yang sengaja dibelanjakan.
    function tulisSaveLs() {
        try {
            const periksa = (raw) => {
                try { const d = JSON.parse(raw); return (d && typeof d === 'object') ? cariPathGems(d, 0, 3) : null; }
                catch (e) { return null; }
            };
            let target = null, path = null;
            for (const k of KUNCI_SAVE_CANDIDAT) {
                const raw = localStorage.getItem(k);
                if (raw == null) continue;
                path = periksa(raw);
                if (path) { target = k; break; }
            }
            if (!target) {
                for (let i = 0; i < localStorage.length; i++) {
                    const k = localStorage.key(i);
                    if (!k || k.indexOf('trancension') !== 0 || k === KUNCI_DOMPET ||
                        k.indexOf('cadangan') !== -1 || k.indexOf('mading') !== -1) continue;
                    const raw = localStorage.getItem(k);
                    path = periksa(raw);
                    if (path) { target = k; break; }
                }
            }
            if (!target || !path) return false;
            const d = JSON.parse(localStorage.getItem(target));
            if (!setPath(d, path, nilai)) return false;
            localStorage.setItem(target, JSON.stringify(d));
            return true;
        } catch (e) { return false; }
    }
    // Temukan objek state game HIDUP di memori (pemilik field permata).
    function deteksiSumberState() {
        const pathSave = pelajariSavePath();
        try { // LAPIS A: hook manual 1 baris (opsional, dari README)
            if (typeof window.TRANCENSION_STATE === 'function') {
                const s = window.TRANCENSION_STATE();
                if (s && typeof s === 'object') {
                    const p = cariPathGems(s, 0, 3) || pathSave;
                    if (p) return { root: s, path: p, nama: 'hook' };
                }
            }
        } catch (e) { /* hook error — lanjut */ }
        for (const nama of KANDIDAT_STATE) { // LAPIS B: kandidat nama variabel
            let o = null;
            try { o = eval(nama); } catch (e) { continue; }
            if (!o || typeof o !== 'object' || Array.isArray(o)) continue;
            const p = cariPathGems(o, 0, 3) || pathSave;
            if (p) return { root: o, path: p, nama: nama };
        }
        return null;
    }
    function ambilSumber() {
        if (sumberState) {
            try {
                if (sumberState.root && typeof sumberState.root === 'object' &&
                    typeof dapatPath(sumberState.root, sumberState.path) === 'number') return sumberState;
            } catch (e) { /* aman */ }
            sumberState = null; // basi -> deteksi ulang
        }
        if (Date.now() < sumberGagalHingga) return null;
        sumberState = deteksiSumberState();
        if (!sumberState) sumberGagalHingga = Date.now() + 4000;
        return sumberState;
    }
    // ---------------- GUARD RESET (v1.8) — ANTI-CEMAR SAVE BARU ----------------
    // Tanda tangan reset: sidik save sekarang BEDA dari sidik saat tulisan
    // terakhir dompet, DAN permata sumber (state hidup / save) LEBIH RENDAH
    // dari saldo. Dipanggil sebelum SETIAP tulis-balik dompet ke sumber:
    // bila terdeteksi reset, dompet MENGADOPSI nilai sumber (0) — bukan
    // menulis angka lama ke save baru. (Di v1.7, tulis-balik boot mencemari
    // save baru dgn angka 80 SEBELUM deteksi reset berjalan -> bukti reset
    // terhapus -> saldo "kebal reset". Inilah akar bug yang dilaporkan.)
    function pertimbangkanReset(alasan) {
        if (nilai == null || !sidikTerakhir) return false;
        const fpKini = sidikSave();
        if (!fpKini || fpKini === sidikTerakhir) return false;
        let g = null, nama = '';
        const s = ambilSumber();
        if (s) {
            try {
                const v = dapatPath(s.root, s.path);
                if (typeof v === 'number' && isFinite(v) && v >= 0) { g = v; nama = 'state "' + s.nama + '"'; }
            } catch (e) { /* aman */ }
        }
        if (g == null) {
            const v = cariGemsDiSave();
            if (typeof v === 'number' && isFinite(v) && v >= 0) { g = v; nama = 'save game'; }
        }
        if (g == null || g >= nilai) return false; // bukan reset (mis. level naik)
        lakukanReset(g, alasan + ' — ' + nama + ' lebih rendah (' + g + ' < ' +
            nilai + '), save berubah identitas');
        return true;
    }
    // Tulis saldo balik ke state game + minta app.js menyimpan. Setelah
    // tersambung, render HUD milik app.js sendiri memuat angka yang benar.
    // mode 'tulis' = penurunan yang DISENGAJA (set()/kurangi: bounty Mading)
    // -> tidak boleh diadopsi balik. Mode lain (boot/tick/koreksi/ubah+)
    // -> bila sumber lebih kaya, ADOPSI dulu (reward app.js tak hilang).
    function sinkronkanSumber(paksa, mode) {
        if (nilai == null || typeof window === 'undefined') return false;
        const kini = Date.now();
        if (!paksa && kini - sumberSinkronPada < 500) return false;
        const tulisTurun = (mode === 'tulis');
        const s = ambilSumber();
        sumberSinkronPada = kini;
        if (s) {
            try {
                const vLama = dapatPath(s.root, s.path);
                if (vLama === nilai) return true; // sudah benar
                // REKONSILIASI: state lebih kaya & ini bukan penurunan sengaja
                if (!tulisTurun && typeof vLama === 'number' && isFinite(vLama) &&
                    vLama >= 0 && Math.round(vLama) > nilai) {
                    const dari = nilai;
                    nilai = Math.min(999999, Math.round(vLama));
                    simpan(); jumlahRekonsiliasi++; adopsiTerakhir = kini;
                    catatRiwayat(dari, nilai, 'REKONSILIASI dari state "' + s.nama + '"');
                    console.log('[Dompet v1.5] REKONSILIASI: ' + dari + ' -> ' + nilai +
                        ' permata (diadopsi dari state "' + s.nama + '")');
                    sinkronHud(true);
                    return true;
                }
                // v1.8 GUARD RESET: bila sumber baru saja di-reset (identitas
                // save berubah + nilai lebih rendah), adopsi nilai sumber —
                // JANGAN menuliskan angka lama ke game yang baru dimulai.
                if (pertimbangkanReset('tulis balik ke sumber dibatalkan')) return true;
                if (!setPath(s.root, s.path, nilai)) return false;
                ['saveGame', 'simpanGame', 'simpanProgres', 'simpanData', 'saveState', 'simpanSemua'].forEach(fn => {
                    try { if (typeof window[fn] === 'function') window[fn](); } catch (e) { /* abaikan */ }
                });
                return true;
            } catch (e) { return false; }
        }
        // Tidak ada state hidup -> selaraskan dari save game di localStorage:
        // save lebih kaya = reward app.js yang terlewat -> ADOPSI (jangan
        // menulis turun), lalu bila dompet lebih kaya -> cermin ke save.
        let g = null;
        try { g = cariGemsDiSave(); } catch (e) { /* aman */ }
        if (typeof g === 'number' && isFinite(g) && g >= 0) {
            const calon = Math.min(999999, Math.round(g));
            if (calon > nilai && !tulisTurun) {
                const dari = nilai;
                nilai = calon;
                simpan(); jumlahRekonsiliasi++; adopsiTerakhir = kini;
                catatRiwayat(dari, nilai, 'REKONSILIASI dari save game');
                console.log('[Dompet v1.5] REKONSILIASI: ' + dari + ' -> ' + nilai +
                    ' permata (diadopsi dari save game — reward yang sempat terlewat)');
                sinkronHud(true);
                return true;
            }
            // v1.8 GUARD RESET (jalur save): save yang berubah identitas dan
            // lebih rendah = game baru hasil reset — jangan dicemari angka lama.
            if (pertimbangkanReset('cermin ke save dibatalkan')) return true;
            return tulisSaveLs();
        }
        return false;
    }
    function jadwalkanSumber() {
        if (sumberTerjadwal) return;
        sumberTerjadwal = amanTimer(setTimeout(() => {
            sumberTerjadwal = null;
            selaraskanDariSumber('koreksi HUD', true); // v1.5: adopsi dulu bila state lebih kaya
            if (sinkronkanSumber(true)) sinkronHud();
        }, 300));
    }

    // ---------------- REKONSILIASI (v1.5) — NILAI TERTINGGI MENANG ----------------
    // Mengobati: "permata diterima lalu menghilang", badge Mading mentok 0,
    // reward bounty jadi 0. Penyebabnya dompet (kunci sendiri) dan state
    // game app.js (save sendiri) saling menimpa dengan angka masing-masing.
    // Aturan baru: bila sumber (state hidup app.js ATAU save game di
    // localStorage) berisi permata LEBIH BANYAK, adopsi angka itu. Dompet
    // tidak pernah menurunkan diri hanya karena sumber sedang basi, dan
    // penulisan-turun yang disengaja (bounty Mading) tidak dibatalkan.
    function selaraskanDariSumber(alasan, paksa) {
        if (nilai == null || typeof window === 'undefined') return false;
        const kini = Date.now();
        if (!paksa && kini - adopsiCekTerakhir < 250) return false; // throttle
        adopsiCekTerakhir = kini;
        let calon = null, nama = '';
        const s = ambilSumber(); // LAPIS hidup: objek state di memori app.js
        if (s) {
            try {
                const v = dapatPath(s.root, s.path);
                if (typeof v === 'number' && isFinite(v) && v >= 0) {
                    calon = v; nama = 'state "' + s.nama + '"';
                }
            } catch (e) { /* aman */ }
        }
        if (calon == null) { // LAPIS LS: save game di localStorage
            const v = cariGemsDiSave();
            if (typeof v === 'number' && isFinite(v) && v >= 0) {
                calon = v; nama = 'save game';
            }
        }
        if (calon == null) return false;
        calon = Math.min(999999, Math.round(calon)); // pengaman nilai eksotis
        if (calon <= nilai) return false;             // hanya ke ATAS, tak pernah turun
        const dari = nilai;
        nilai = calon;
        simpan();
        jumlahRekonsiliasi++;
        adopsiTerakhir = kini;
        catatRiwayat(dari, nilai, 'REKONSILIASI dari ' + nama + (alasan ? ' (' + alasan + ')' : ''));
        console.log('[Dompet v1.5] REKONSILIASI: ' + dari + ' -> ' + nilai +
            ' permata (diadopsi dari ' + nama + ' — reward yang sempat terlewat)');
        sinkronHud(true);
        return true;
    }

    // ---------------- RESET GAME (v1.7) ----------------
    // Eksekusi reset saldo: nilai diganti, SEMUA cermin cadangan ditulis
    // ULANG dgn nilai baru (tidak ada lagi angka lama yang tertinggal di
    // sessionStorage), state/save ikut ditulis turun (penurunan disengaja).
    function lakukanReset(ke, alasan) {
        const dari = nilai;
        nilai = Math.max(0, Math.round(typeof ke === 'number' && isFinite(ke) ? ke : 0));
        try { localStorage.removeItem(KUNCI_CADANGAN); } catch (e) { /* aman */ }
        try {
            if (typeof sessionStorage !== 'undefined' && sessionStorage) {
                sessionStorage.removeItem(KUNCI_CADANGAN_SESI);
            }
        } catch (e) { /* aman */ }
        simpan(); // tulis nilai baru + sidik save yang SEGAR sebagai garis dasar
        jumlahReset++;
        catatRiwayat(dari, nilai, 'RESET GAME: ' + alasan);
        console.warn('[Dompet v1.8] RESET GAME: saldo ' + dari + ' -> ' + nilai +
            ' permata (' + alasan + ').');
        toast('Game di-reset — saldo mulai dari ' + nilai + ' permata', '🔄');
        sinkronHud(true);
        sinkronkanSumber(true, 'tulis'); // tulis turun = penurunan disengaja
        return nilai;
    }

    // Deteksi reset saat halaman tetap terbuka (tanpa reload). Dua sinyal:
    //   A) SIDIK SAVE BERUBAH + permata save < saldo -> game baru hasil reset.
    //      (perubahan saldo saja TIDAK mengubah sidik — field permata dinolkan)
    //   B) KUNCI DOMPET DIHAPUS PIHAK LUAR (localStorage.clear()) -> cek
    //      kondisi game sebenarnya; bila lebih rendah, ikuti game — BUKAN
    //      memulihkan angka lama dari cadangan (perilaku lama v1.2).
    function cekResetGame(paksa) {
        if (nilai == null) return;
        const kini = Date.now();
        if (!paksa && kini - resetCekPada < 1500) return; // panggilan boot/API: paksa=true
        resetCekPada = kini;

        // --- Sinyal A: sidik save berubah (save ditulis ulang app.js) ---
        // (v1.8: logika terpusat di pertimbangkanReset — dipakai juga oleh
        // semua jalur tulis supaya pencemaran save baru tidak mungkin)
        if (pertimbangkanReset('deteksi berkala')) return;
        if (sidikTerakhir) {
            const fpKini = sidikSave();
            if (fpKini && fpKini !== sidikTerakhir) sidikTerakhir = fpKini; // bukan reset -> resync
        }

        // --- Sinyal B: kunci dompet dihapus pihak luar ---
        let utamaAda = true, cadanganAda = true;
        try {
            utamaAda = localStorage.getItem(KUNCI_DOMPET) != null;
            cadanganAda = localStorage.getItem(KUNCI_CADANGAN) != null;
        } catch (e) { return; }
        if (utamaAda && cadanganAda) return; // semua utuh
        let g = null, nama = '';
        const s = ambilSumber();
        if (s) {
            try {
                const v = dapatPath(s.root, s.path);
                if (typeof v === 'number' && isFinite(v) && v >= 0) { g = v; nama = 'state "' + s.nama + '"'; }
            } catch (e) { /* aman */ }
        }
        if (g == null) {
            const v = cariGemsDiSave();
            if (typeof v === 'number' && isFinite(v) && v >= 0) { g = v; nama = 'save game'; }
        }
        if (g != null && g < nilai) {
            lakukanReset(g, 'kunci dompet dihapus pihak luar + ' + nama +
                ' lebih rendah (' + g + ' < ' + nilai + ')');
            return;
        }
        // Bukan reset (mis. gangguan tulis) -> pulihkan kunci dari nilai ingatan
        simpan();
    }

    // ---------------- HUD ----------------
    // Kenali & tulis angka permata pada satu elemen. Mengembalikan:
    //   true    -> ditulis (nilai berubah)
    //   'cocok' -> dikenali sebagai penghitung permata, teks sudah benar
    //   false   -> bukan penghitung permata
    // Setiap elemen yang Dikenali langsung DIKUNCI (terkunci) beserta
    // bentuknya -> penjaga v2 akan mengembalikannya selamanya.

    // ---------------- v1.6: ZONA BEBAS DOMPET ----------------
    // Angka permata yang merupakan GAMEPLAY (pilihan bounty di modal,
    // badge bounty kartu postingan, dsb.) BUKAN penghitung saldo.
    const ID_HUD = ['gemsText', 'gemsCount', 'hudGems', 'gemCount', 'gemText',
        'gemsDisplay', 'gemValue', 'diamondText', 'diamondCount', 'diamondsText',
        'diamonds', 'hudDiamond', 'hudDiamonds', 'madingGemsHeader', 'madingGemsTersedia'];
    const POLA_ZONA_BEJAS = /bounty|chip/i;

    function namaKelas(el) {
        try {
            if (typeof el.className === 'string') return el.className;
            if (el.className && el.className.baseVal !== undefined) return el.className.baseVal; // SVG
        } catch (e) { /* aman */ }
        return '';
    }

    // true = JANGAN disentuh (angka gameplay / bukan penghitung saldo).
    function bukanHud(el) {
        try {
            if (!el || el.nodeType !== 1) return false;
            if (ID_HUD.indexOf(el.id) !== -1) return false; // HUD resmi selalu sah
            if (POLA_ZONA_BEJAS.test(el.id || '') || POLA_ZONA_BEJAS.test(namaKelas(el))) return true;
            if (el.closest && el.closest('[data-bounty],[data-dompet-lewat],' +
                    '#madingPilihBounty,.mading-bounty,.mading-chip')) return true;
        } catch (e) { /* aman */ }
        return false;
    }

    // true = elemen (atau induknya ≤3 tingkat) membawa penanda permata —
    // hanya itu yang boleh dikunci oleh pemindaian mendalam.
    function adaKonteksGem(el) {
        try {
            let n = el;
            for (let i = 0; i < 3 && n && n.nodeType === 1; i++) {
                if (/gem|permata|diamond|jewel|kristal|hud/i.test((n.id || '') + ' ' + namaKelas(n))) return true;
                const judul = n.getAttribute ? (n.getAttribute('title') || '') : '';
                if (/permata|gem|diamond/i.test(judul)) return true;
                n = n.parentElement;
            }
        } catch (e) { /* aman */ }
        return false;
    }

    function setAngka(el, konteksGem) {
        try {
            if (bukanHud(el)) return false; // v1.6: zona bebas (bounty/chip) tidak disentuh
            if (!el || (el.children && el.children.length)) return false; // hanya elemen teks murni
            const t = (el.textContent || '').trim();
            if (!t || t.length > 24) return false;
            let teksBaru = null;
            let bentuk = null;
            const mEmoji = t.match(/(💎|💠|🔷)(\s*)-?\d+([.,]\d+)?/);
            if (/^\d+([.,]\d+)?$/.test(t)) {
                teksBaru = String(nilai);
                bentuk = { jenis: 'angka' };
            } else if (mEmoji) {
                teksBaru = t.replace(/(💎|💠|🔷)(\s*)-?\d+([.,]\d+)?/,
                    (m, iko, sp) => iko + sp + nilai);
                bentuk = {
                    jenis: 'emoji',
                    awal: t.slice(0, mEmoji.index || 0),
                    prefix: mEmoji[1] + (mEmoji[2] || ' ')
                };
            } else if (/^(💎|💠|🔷)(\s*)(-|–|—)$/.test(t)) {
                // "💎 -" / "💎—" : ikon permata + nilai kosong -> jelas penghitung permata
                const md = t.match(/^(💎|💠|🔷)(\s*)/);
                const pre = md ? md[1] + (md[2] || ' ') : '💎 ';
                teksBaru = pre + nilai;
                bentuk = { jenis: 'emoji', awal: '', prefix: pre };
            } else if (/^(-|–|—|\?)?$/.test(t) &&
                (konteksGem || /gem|permata|diamond|jewel|kristal/i.test(
                    (el.id || '') + ' ' + (el.className || '')))) {
                // placeholder "-" / kosong pada elemen yang jelas penghitung permata
                teksBaru = String(nilai);
                bentuk = { jenis: 'angka' };
            }
            if (teksBaru == null) return false;
            // KUNCI elemen (juga saat teks sudah benar) supaya penjaga
            // mengenalinya selamanya, bukan hanya saat ini.
            try { bentukTerkunci.set(el, bentuk); terkunci.add(el); } catch (e) { /* aman */ }
            // ANTI-LOOP PENJAGA: kalau teks sudah benar, JANGAN ditulis ulang.
            // Menulis ulang akan memicu observer (diri sendiri / mading.js)
            // dan menciptakan reaksi berantai tanpa akhir.
            if (teksBaru === t) return 'cocok';
            el.textContent = teksBaru;
            return true;
        } catch (e) { /* aman */ }
        return false;
    }

    // paksaAcara=true -> event dompet:ubah/mading:gems tetap disebar
    // meski tak ada teks HUD yang berubah (dipakai ubah()/set()).
    function sinkronHud(paksaAcara) {
        if (typeof document === 'undefined' || nilai == null) return false;
        const sudah = [];
        let berubah = 0;
        let terlihat = 0;
        try {
            ID_HUD.forEach((id) => {
                const el = document.getElementById(id);
                if (el && sudah.indexOf(el) === -1 && !terkunci.has(el)) {
                    const r = setAngka(el);
                    if (r) {
                        terlihat++;
                        if (r === true) { sudah.push(el); berubah++; }
                    }
                }
            });
            const lain = document.querySelectorAll(
                '[id*="gem" i],[id*="permata" i],[class*="gem" i],[class*="permata" i],' +
                '[id*="diamond" i],[class*="diamond" i],[id*="jewel" i],[class*="jewel" i],' +
                '[id*="kristal" i],[class*="kristal" i]');
            for (let i = 0; i < lain.length && sudah.length < 10; i++) {
                if (sudah.indexOf(lain[i]) === -1 && !terkunci.has(lain[i])) {
                    const r = setAngka(lain[i]);
                    if (r) {
                        terlihat++;
                        if (r === true) { sudah.push(lain[i]); berubah++; }
                    }
                }
            }
        } catch (e) { /* aman */ }
        // PENJAGA v2: elemen yang pernah dikenali dijaga PERMANEN — apa pun
        // yang app.js tulis ulang (0, "-", teks lain, elemen dipecah jadi
        // anak), kembalikan bentuk semula dgn saldo yang benar.
        try {
            const daftar = Array.from(terkunci);
            for (let i = 0; i < daftar.length; i++) {
                const el = daftar[i];
                if (el.isConnected === false) { terkunci.delete(el); continue; } // sudah ditanggalkan
                if (bukanHud(el)) { // v1.6: ternyata angka gameplay -> lepaskan kunci
                    terkunci.delete(el); bentukTerkunci.delete(el); continue;
                }
                if (el.children && el.children.length) { berubah += perbaikiAnak(el, 0); continue; }
                const b = bentukTerkunci.get(el);
                if (!b) { terkunci.delete(el); continue; }
                const target = b.jenis === 'emoji'
                    ? (b.awal || '') + b.prefix + nilai
                    : String(nilai);
                terlihat++;
                if ((el.textContent || '').trim() !== target) {
                    catatKoreksi((el.textContent || '').trim(), target);
                    el.textContent = target;
                    berubah++;
                    jadwalkanSumber(); // app.js baru menulis angka basi -> perbaiki sumbernya juga
                }
            }
        } catch (e) { /* aman */ }
        hudTerlihat = terlihat;
        // Acara hanya disebar bila ADA perubahan nyata (atau dipaksa) —
        // mencegah reaksi berantai mading.js <-> penjaga HUD.
        if (berubah > 0 || paksaAcara) {
            try {
                window.dispatchEvent(new CustomEvent('dompet:ubah', { detail: { gems: nilai } }));
            } catch (e) { /* aman */ }
            try {
                window.dispatchEvent(new CustomEvent('mading:gems', { detail: { gems: nilai } }));
            } catch (e) { /* aman */ }
        }
        return berubah > 0;
    }

    // Elemen terkunci yang kini BERANAK (app.js memecah ikon & angka jadi
    // <span> terpisah) — perbaiki anak pembawa angka, lalu kunci anak itu.
    function perbaikiAnak(el, kedalaman) {
        let n = 0;
        try {
            if (kedalaman > 4) return 0;
            const anak = el.children || [];
            for (let i = 0; i < anak.length && i < 20; i++) {
                const c = anak[i];
                if (c.children && c.children.length) { n += perbaikiAnak(c, kedalaman + 1); continue; }
                const t = (c.textContent || '').trim();
                if (!t || t.length > 24) continue;
                if (/^\d+([.,]\d+)?$/.test(t) || /(💎|💠|🔷)(\s*)-?\d+/.test(t) ||
                    /^(💎|💠|🔷)(\s*)(-|–|—)$/.test(t) || /^(-|–|—)$/.test(t)) {
                    if (setAngka(c, true) === true) n++;
                }
            }
        } catch (e) { /* aman */ }
        return n;
    }

    // PINDAI MENDALAM: sekali jalan menyisir halaman mencari elemen
    // berformat ikon permata (💎 12 / 💎 -) WALAU id/class-nya tidak
    // mirip gem sekalipun — lalu menguncinya selamanya.
    function pindaiMendalam() {
        if (typeof document === 'undefined' || !document.body || nilai == null) return;
        try {
            const sumber = (document.body &&
                typeof document.body.getElementsByTagName === 'function')
                ? document.body : document;
            const semua = sumber.getElementsByTagName('*');
            const batas = Math.min(semua.length, 1500);
            for (let i = 0; i < batas; i++) {
                const el = semua[i];
                if (el.children && el.children.length) continue;
                const t = (el.textContent || '').trim();
                if (!t || t.length > 24) continue;
                if (/(💎|💠|🔷)(\s*)-?\d+([.,]\d+)?/.test(t) ||
                    /^(💎|💠|🔷)(\s*)(-|–|—)$/.test(t)) {
                    if (!adaKonteksGem(el)) continue; // v1.6: tanpa penanda permata = angka gameplay, BIARKAN
                    setAngka(el);
                }
            }
        } catch (e) { /* aman */ }
    }

    // PENJAGA HUD: dipanggil dari observer tiap app.js mengubah DOM.
    // Debounce 40 ms -> HUD dikoreksi nyaris seketika (bukan 3 dtk lagi).
    function jadwalkanSinkron() {
        if (sinkronTerjadwal) return;
        sinkronTerjadwal = amanTimer(setTimeout(() => {
            sinkronTerjadwal = null;
            sinkronHud();
        }, 40));
    }

    // ---------------- TOAST ----------------
    function toast(pesan, ikon) {
        if (typeof document === 'undefined') return;
        try {
            let wadah = document.getElementById('dompetToastWadah');
            if (!wadah) {
                wadah = document.createElement('div');
                wadah.id = 'dompetToastWadah';
                wadah.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);' +
                    'bottom:96px;z-index:99999;display:flex;flex-direction:column;gap:8px;' +
                    'align-items:center;pointer-events:none;';
                (document.body || document.documentElement).appendChild(wadah);
            }
            const el = document.createElement('div');
            el.style.cssText = 'background:#1e293b;color:#fff;padding:10px 18px;' +
                'border-radius:999px;font-size:0.9rem;font-weight:600;' +
                'box-shadow:0 8px 24px rgba(0,0,0,.35);opacity:0;transition:opacity .25s,' +
                'transform .25s;transform:translateY(8px);white-space:nowrap;';
            el.textContent = (ikon ? ikon + ' ' : '') + pesan;
            wadah.appendChild(el);
            if (typeof requestAnimationFrame === 'function') {
                requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
            } else { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; }
            amanTimer(setTimeout(() => {
                el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
                amanTimer(setTimeout(() => { try { el.remove(); } catch (e) { /* aman */ } }, 300));
            }, 2600));
        } catch (e) { /* DOM belum siap — abaikan */ }
    }

    // ---------------- API UTAMA ----------------
    function baca() {
        if (nilai == null) muat();
        selaraskanDariSumber(); // v1.5: bacaan selalu segar (throttle 250 ms di dalam)
        return nilai;
    }

    function ubah(delta, alasan, tanpaHeal) {
        if (nilai == null) muat();
        // v1.5: selaraskan dulu ke saldo nyata — KECUALI jalur auto-reward
        // (tanpaHeal) supaya reward dompet tidak terjadi dobel dengan
        // reward bawaan app.js (keduanya menambah dari basis yang sama).
        if (!tanpaHeal) selaraskanDariSumber('pra-ubah' + (alasan ? ' ' + alasan : ''));
        if (nilai == null) return false;
        if (typeof delta !== 'number' || !isFinite(delta) || delta === 0) return false;
        const dari = nilai;
        nilai = Math.max(0, Math.round(nilai + delta));
        simpan(); sinkronHud(true);
        // kenaikan: boleh adopsi bila state lebih kaya; penurunan: tulis turun
        // apa adanya (bounty) — keduanya tetap wajib tersambung ke sumber.
        sinkronkanSumber(true, delta > 0 ? undefined : 'tulis');
        catatRiwayat(dari, nilai, alasan || ((delta > 0 ? '+' : '') + delta));
        if (delta > 0) toast('+' + delta + ' permata' + (alasan ? ' — ' + alasan : ''), '💎');
        else toast(delta + ' permata' + (alasan ? ' — ' + alasan : ''), '💎');
        console.log('[Dompet] ' + (delta > 0 ? '+' : '') + delta + ' -> ' + nilai +
            (alasan ? ' (' + alasan + ')' : ''));
        return true;
    }

    // tanpaHeal=true: jalur auto-reward — dompet menambah dari basis yang
    // sama dengan app.js, hasilnya otomatis konvergen tanpa dobel.
    function tambah(n, alasan) { return ubah(Math.abs(n), alasan, true); }

    function kurangi(n, alasan) {
        if (nilai == null) muat();
        selaraskanDariSumber('cek saldo'); // v1.5: cek kemampuan bayar pakai saldo nyata
        if (nilai == null) return false;
        if (nilai < n) return false;
        return ubah(-Math.abs(n), alasan, true); // setelah heal, tulis turun apa adanya
    }

    function set(v, alasan) {
        if (typeof v !== 'number' || !isFinite(v)) return false;
        if (nilai == null) muat();
        selaraskanDariSumber('pra-set' + (alasan ? ' ' + alasan : '')); // v1.5: dasarkan pada saldo nyata
        const dari = nilai;
        nilai = Math.max(0, Math.round(v));
        simpan(); sinkronHud(true); sinkronkanSumber(true, 'tulis'); // set() = tulis absolut; penurunan disengaja
        catatRiwayat(dari, nilai, alasan || 'set');
        if (alasan) console.log('[Dompet] set ' + nilai + ' (' + alasan + ')');
        return true;
    }

    // ---------------- AUTO-REWARD ----------------
    // Inti pendeteksi: satu teks feedback, diproses dengan aturan:
    //   1) layar selesai  -> +8   2) teks salah -> abaikan   3) teks benar -> +2
    function prosesTeks(teks) {
        if (!autoReward || nilai == null) return false;
        if (!teks) return false;
        teks = String(teks).trim();
        if (!teks || teks.length > 400) return false;
        const now = Date.now();
        if (teks === teksTerakhir && now - teksTerakhirPada < 2500) return false; // dedup
        teksTerakhir = teks; teksTerakhirPada = now;
        // CATATAN v1.5: tidak perlu guard anti-dobel di sini — auto-reward
        // dan reward app.js menambah dari BASIS YANG SAMA (dompet tersinkron
        // dengan state game), sehingga hasilnya otomatis konvergen tanpa
        // dobel; guard justru membuka jendela hilangnya reward.

        if (RE_SELESAI.test(teks)) {
            if (now - terakhirSelesai > KONFIG.cooldownSelesai) {
                terakhirSelesai = now;
                tambah(KONFIG.rewardSelesai, 'Kuis selesai!');
                return true;
            }
            return false;
        }
        if (RE_SALAH.test(teks)) return false;
        if (RE_BENAR.test(teks) && now - terakhirBenar > KONFIG.cooldownBenar) {
            terakhirBenar = now;
            tambah(KONFIG.rewardBenar, 'Jawaban benar!');
            return true;
        }
        return false;
    }

    // Jangan mengamati konten yang "mengandung kata benar" tapi bukan kuis.
    function abaikanNode(n) {
        try {
            const el = (n && n.nodeType === 1) ? n : (n && n.parentElement);
            if (el && el.closest &&
                el.closest('#page-mading,#madingModal,#page-tutor,#page-profile,#dompetToastWadah')) {
                return true;
            }
        } catch (e) { /* aman */ }
        return false;
    }

    function pasangObserver() {
        if (observerTerpasang || typeof MutationObserver === 'undefined' ||
            typeof document === 'undefined') return;
        try {
            const ob = new MutationObserver((muts) => {
                jadwalkanSinkron(); // PENJAGA HUD: ada tulisan baru -> verifikasi seketika
                for (const m of muts) {
                    if (m.type === 'characterData' && m.target) {
                        if (!abaikanNode(m.target)) prosesTeks(m.target.textContent);
                    } else if (m.addedNodes && m.addedNodes.length) {
                        for (const n of m.addedNodes) {
                            if (!n || abaikanNode(n)) continue;
                            if (n.nodeType === 1 || n.nodeType === 3) prosesTeks(n.textContent);
                        }
                    }
                }
            });
            ob.observe(document.body || document.documentElement,
                { childList: true, subtree: true, characterData: true });
            observerTerpasang = true;
        } catch (e) { /* browser lama — auto-reward via bungkus fungsi saja */ }
    }

    function cariElemenFeedback() {
        const sel = ['#feedback', '#feedbackText', '#feedbackKuis', '#hasil', '#result',
            '#resultText', '#slideFeedback', '#quizFeedback', '.feedback', '.hasil-kuis'];
        for (const s of sel) {
            try {
                const el = document.querySelector(s);
                if (el && (el.textContent || '').trim()) return el;
            } catch (e) { /* aman */ }
        }
        return null;
    }

    // Lapis kedua: bungkus fungsi pemeriksa jawaban yang dikenal, lalu
    // periksa teks feedback 120 ms setelah dipanggil.
    const KANDIDAT_FN = ['checkAnswer', 'periksaJawaban', 'cekJawaban', 'jawabSoal',
        'submitAnswer', 'kirimJawaban', 'checkJawaban', 'evaluateAnswer', 'nilaiJawaban',
        'periksa', 'pilihJawaban', 'selectAnswer', 'pilihOpsi', 'pilihOpsiKuis'];

    function pasangWrapFn() {
        if (typeof window === 'undefined') return;
        KANDIDAT_FN.forEach((nama) => {
            let asli;
            try { asli = window[nama]; } catch (e) { return; }
            if (typeof asli !== 'function' || asli.__dompetWrap) return;
            const berbungkus = function () {
                const hasil = asli.apply(this, arguments);
                amanTimer(setTimeout(() => {
                    try {
                        const el = cariElemenFeedback();
                        if (el) prosesTeks(el.textContent);
                    } catch (e) { /* aman */ }
                }, 120));
                return hasil;
            };
            berbungkus.__dompetWrap = true;
            try { window[nama] = berbungkus; } catch (e) { /* aman */ }
        });
    }

    // ---------------- INFO / DIAGNOSA ----------------
    function info() {
        const l = [];
        l.push('== DOMPET PERMATA (dompet.js v' + (Dompet.__versi || '1.8') + ') ==');
        l.push('1) Isi dompet: ' + baca() + ' permata  (kunci: ' + KUNCI_DOMPET + ')');
        l.push('2) Auto-reward: ' + (autoReward ? 'AKTIF (+' + KONFIG.rewardBenar +
            ' jawaban benar, +' + KONFIG.rewardSelesai + ' kuis selesai)' : 'MATI'));
        l.push('3) Penjaga HUD (anti-timpa app.js): ' + (observerTerpasang ?
            'AKTIF ✓ — angka permata langsung dikembalikan bila ditimpa' :
            'CADANGAN interval ' + KONFIG.sinkronInterval + ' ms (observer tak tersedia)'));
        l.push('4) Asuransi saldo: cermin "' + KUNCI_CADANGAN + '" + sessionStorage' +
            ' (pulih otomatis bila kunci utama dibersihkan)');
        l.push('5) Elemen HUD permata: ' + hudTerlihat + ' terlihat, ' + terkunci.size +
            ' DIJAGA. Penjaga mengoreksi tulisan asing ' + penjagaKoreksi + 'x' +
            (koreksi.length ? ' — terakhir: app.js menulis "' + koreksi[0].tertulis +
            '", dipulihkan "' + koreksi[0].dipulihkan + '" (' + koreksi[0].waktu + ')' : ''));
        l.push('6) Sumber state game: ' + (sumberState
            ? 'TERSAMBUNG via "' + sumberState.nama + '" (path: ' + sumberState.path.join(' > ') +
              ') — saldo ikut ditulis ke state app.js ✓'
            : 'belum ketemu (penjaga HUD tetap aktif; opsional: window.TRANCENSION_STATE)') +
            ' | REKONSILIASI v1.5: ' + jumlahRekonsiliasi + 'x adopsi nilai tertinggi' +
            ' | RESET v1.8: ' + jumlahReset + 'x terdeteksi (sidik save: ' +
            (sidikTerakhir ? 'ada' : '-') + ')');
        l.push('7) Riwayat saldo (terbaru dulu): ' + (riwayat.length
            ? riwayat.slice(0, 5).map(r => r.waktu + ' ' + r.dari + ' -> ' + r.ke + ' [' + r.sumber + ']').join(' | ')
            : '(masih kosong)'));
        l.push('8) Ubah nilai reward: Dompet.konfig.rewardBenar = 5;  Matikan: Dompet.autoReward = false');
        const pesan = l.join('\n');
        console.log('%c' + pesan, 'color:#f59e0b');
        toast('Dompet: ' + baca() + ' permata', '💎');
        return pesan;
    }

    // ---------------- INISIALISASI ----------------
    const Dompet = {
        __versi: '1.8',
        baca: baca,
        tambah: tambah,
        kurangi: kurangi,
        set: set,
        reset: function (v, alasan) { // v1.7 — reset manual (0, atau angka lain)
            if (nilai == null) muat();
            return lakukanReset(v, 'manual: Dompet.reset(' + v + ')' + (alasan ? ' — ' + alasan : ''));
        },
        cekReset: function () { return cekResetGame(true); }, // v1.7/1.8 — paksa pemeriksaan reset manual
        sinkronHud: sinkronHud,
        pindaiMendalam: pindaiMendalam, // internal — pindai halaman cari HUD permata
        prosesTeks: prosesTeks,   // internal — dipakai juga oleh uji otomatis
        riwayat: () => riwayat.slice(),   // v1.4 — riwayat perubahan saldo
        koreksi: () => koreksi.slice(),   // v1.4 — rekam jejak koreksi penjaga
        sinkronSumber: sinkronkanSumber,  // v1.4 — tulis balik saldo ke state game
        selaras: selaraskanDariSumber,    // v1.5 — paksa rekonsiliasi manual (nilai tertinggi)
        info: info,
        konfig: KONFIG
    };
    Object.defineProperty(Dompet, 'autoReward', {
        get: () => autoReward,
        set: (v) => { autoReward = !!v; }
    });

    try { window.Dompet = Dompet; } catch (e) { /* bukan browser — abaikan */ }

    if (nilai == null) muat();
    cekResetGame(true); // v1.8 — deteksi reset DULU (paksa, tanpa throttle), sebelum selaraskan/sinkron apa pun
    sinkronHud();
    selaraskanDariSumber('boot', true); // v1.5 — adopsi reward yang sudah ada di state/save app.js
    sinkronkanSumber(true); // v1.4 — sambungkan state game sedini mungkin
    pasangObserver();
    pasangWrapFn();

    // HUD kadang dirender app.js SETELAH script ini (DOMContentLoaded) —
    // jadi sinkronkan lagi di beberapa titik + jaga-jaga berkala.
    amanTimer(setTimeout(() => { selaraskanDariSumber('boot ulang', true); sinkronHud(); }, 800));
    amanTimer(setTimeout(() => { selaraskanDariSumber('boot ulang', true); if (sinkronkanSumber(true)) sinkronHud(); }, 1000));
    amanTimer(setTimeout(pindaiMendalam, 1200)); // cari HUD "diamond" dkk. di seluruh halaman
    amanTimer(setTimeout(() => { selaraskanDariSumber('boot akhir', true); sinkronHud(); pasangWrapFn(); pindaiMendalam(); sinkronkanSumber(true); }, 2500));
    amanTimer(setTimeout(() => { // v1.4 — kalau sampai 3 dtk tak ada HUD permata, beri tahu
        if (hudTerlihat === 0) toast('HUD permata belum terdeteksi — jalankan Dompet.info() di console', '⚠️');
    }, 3000));
    try {
        window.addEventListener('load', () => { sinkronHud(); pasangWrapFn(); pindaiMendalam(); });
    } catch (e) { /* aman */ }
    let detak = 0;
    amanTimer(setInterval(() => {
        detak++;
        cekResetGame(); // v1.7 — deteksi reset game (throttle 1,5 dtk di dalam)
        sinkronHud();
        if (detak % 5 === 0) { pindaiMendalam(); selaraskanDariSumber('berkala'); sinkronkanSumber(); } // jaga-jaga ±10 dtk
    }, KONFIG.sinkronInterval));

    toast('Dompet v' + Dompet.__versi + ' aktif — saldo ' + nilai + ' permata', '💎');
    console.log('[Dompet v' + Dompet.__versi + '] Aktif ✓ — jawaban benar +' + KONFIG.rewardBenar +
        ' permata, kuis selesai +' + KONFIG.rewardSelesai +
        ', PENJAGA HUD v2 + REKONSILIASI NILAI TERTINGGI (' + (sumberState ? 'state "' + sumberState.nama + '" ✓' : 'via save game') + ').' +
        ' Dua dompet tidak lagi bertengkar. ZONA BEBAS v1.6: bounty & chip permata tidak disentuh penjaga.' +
        ' RESET GAME v1.8: permata kembali ke 0 saat game di-reset + GUARD anti-cemar save baru.' +
        ' Cek: Dompet.info() / Dompet.riwayat()');
})();