// ============================================================
// MADING TRANCENSION — MESIN (mading.js)
// Tahap 1: single-device (localStorage) + NPC + Mentor AI.
// Tahap 2: migrasi ke database (Supabase) untuk pemain nyata.
// Muat file ini SETELAH mading-data.js, SETELAH tutor.js,
// dan SETELAH efek-ketik.js (untuk efek kata demi kata).
// v1.4 — PENJAGA BOUNTY: badge & chip bounty DIPECAH jadi ikon+angka
//   (dua <span> terpisah) sehingga TIDAK ADA lagi elemen berteks
//   "💎 <angka>" yang bisa dikira penghitung saldo oleh skrip luar
//   (akar bug "bounty ikut saldo"), plus verifikasi berkala 2 dtk yang
//   memulihkan nilai & mencatat pelaku di console bila tetap ditimpa.
// v1.5 — EFEK KETIK: jawaban Mentor AI tampil KATA DEMI KATA (gaya
//   ChatGPT) lewat js/efek-ketik.js; satu jawaban hanya dianimasikan
//   sekali, dan bila efek-ketik.js tidak termuat teks tampil statis.
// ============================================================

// ---------------- KONFIGURASI ----------------
const MADING_KEY = 'trancension_mading_v1';
const MADING_MIN_BOUNTY = 10;                      // bounty minimal (sesuai aturan: 10+ permata)
const MADING_OPSI_BOUNTY = [10, 20, 30, 50];       // pilihan bounty di modal
const MADING_AI_DELAY_MS = 12000;                  // jeda Mentor AI menjawab (12 detik)

const MADING_WORLD_LABEL = {
    marketing:       { ikon: '📣', label: 'Digital Marketing' },
    fintech:         { ikon: '💳', label: 'Fintech' },
    entrepreneurship:{ ikon: '🚀', label: 'Entrepreneurship' },
    analytics:       { ikon: '📊', label: 'Business Analytics' },
    umum:            { ikon: '🌐', label: 'Umum' }
};

// ---------------- STATE MADING ----------------
let madingData = null;
let madingTabAktif = 'tanya';        // 'tanya' | 'ide' | 'event'
let madingModeModal = 'tanya';       // 'tanya' | 'ide'
let madingBountyDipilih = 10;
let madingDetailTerbuka = new Set(); // id kiriman yang sedang dibuka (in-memory)
let madingKetikSudah = new Set();    // v1.5: id jawaban AI yang sudah dianimasikan efek ketik
let madingAISedangJalan = false;

// State Pencarian & Filter Kategori
let madingFilterQuery = '';
let madingFilterWorld = 'all';       // 'all' | 'marketing' | 'fintech' | 'entrepreneurship' | 'analytics' | 'umum'
let madingFilterStatus = 'all';      // 'all' | 'open' | 'answered' | 'closed'
let madingFilterEventTag = 'all';    // 'all' | 'Info' | 'Berita' | 'Workshop' | 'Seminar'

function madingID() {
    return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function madingEsc(t) {
    return String(t == null ? '' : t)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ---------------- JEMBATAN KE GAME v3 — AUTO-DETEKSI ----------------
// Mading tidak mengubah app.js sama sekali. Ia "meraba" sendiri di mana
// data permata tersimpan, dengan 5 lapis strategi (dari yang paling pasti):
//   LAPIS 0  Dompet resmi : window.Dompet dari js/dompet.js — skor 2000,
//                           menang mutlak bila terpasang (paling disarankan)
//   LAPIS 1  Hook manual  : window.TRANCENSION_STATE (opsional, 1 baris di app.js)
//   LAPIS 2  Bentuk save  : pelajari path permata dari save game di localStorage,
//                           lalu cari objek di memori yang bentuknya sama
//   LAPIS 3  Kandidat nama: eval('state' | 'gameState' | ...) — menjangkau
//                           variabel let/const global di file .js lain
//   LAPIS 4  Pindai window: telusuri isi window cari objek pemilik field permata
// Nama field yang dikenali: gems / permata / diamond / coin / kristal / jewel,
// termasuk path bersarang (mis. state.player.gems).
// ====== MULAI JEMBATAN (penanda uji otomatis — jangan hapus) ======

const MADING_KANDIDAT_STATE = ['state', 'gameState', 'gameData', 'playerData',
    'game', 'appState', 'saveState', 'saveData', 'userData', 'player'];
const MADING_REGEX_GEMS = /^(gems?|permata|diamonds?|coins?|kristal|jewels?)$/i;
const MADING_REGEX_GAMEFIELD = /^(name|nama|username|xp|level|hearts?|streak|avatar|gems?|permata|diamonds?|coins?|kristal)/i;
const MADING_KEDALAMAN_SCAN = 4;

let MADING_JALUR = null;        // strategi terpilih (cache; divalidasi ulang tiap akses)
let MADING_GAGAL_HINGGA = 0;    // throttle: jangan pindai ulang terlalu sering saat gagal
let MADING_SUDAH_WARNING = false;

// --- util path: baca & tulis nilai lewat jejak kunci, mis. ['player','gems'] ---
function madingDapatPath(obj, path) {
    let cur = obj;
    for (const k of path) {
        if (!cur || typeof cur !== 'object') return undefined;
        cur = cur[k];
    }
    return cur;
}

function madingSetPath(obj, path, nilai) {
    let cur = obj;
    for (let i = 0; i < path.length - 1; i++) {
        if (!cur || typeof cur !== 'object') return false;
        cur = cur[path[i]];
    }
    if (!cur || typeof cur !== 'object') return false;
    cur[path[path.length - 1]] = nilai;
    return true;
}

// Cari jejak kunci pertama yang menunjuk ANGKA dengan nama mirip permata.
function madingCariPathGems(obj, kedalaman, batas) {
    try {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
        const kunci = Object.keys(obj);
        for (const k of kunci) {
            let v; try { v = obj[k]; } catch (e) { continue; }
            if (typeof v === 'number' && MADING_REGEX_GEMS.test(k)) return [k];
        }
        if (kedalaman >= batas) return null;
        for (const k of kunci) {
            let v; try { v = obj[k]; } catch (e) { continue; }
            if (v && typeof v === 'object' && !Array.isArray(v)) {
                const dalam = madingCariPathGems(v, kedalaman + 1, batas);
                if (dalam) return [k].concat(dalam);
            }
        }
    } catch (e) { /* objek eksotis — lewati */ }
    return null;
}

// LAPIS 2a: pelajari bentuk save game dari localStorage (save = cermin state).
function madingPelajariSave() {
    const coba = (raw) => {
        try {
            const d = JSON.parse(raw);
            if (d && typeof d === 'object') return madingCariPathGems(d, 0, 3);
        } catch (e) { /* bukan JSON — lewati */ }
        return null;
    };
    // 1) kunci yang paling mungkin dulu
    for (const k of ['trancension_save_v1', 'trancension_save', 'trancension']) {
        const p = coba(localStorage.getItem(k));
        if (p) return p;
    }
    // 2) pindai semua kunci lain (kecuali milik mading sendiri)
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (!k || k.indexOf('trancension_mading') === 0) continue;
            const p = coba(localStorage.getItem(k));
            if (p) return p;
        }
    } catch (e) { /* localStorage tidak tersedia */ }
    return null;
}

// Beri skor kecocokan sebuah objek kandidat (makin tinggi makin yakin).
function madingSkorObjek(obj, pathSave) {
    try {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return -1;
        const kunci = Object.keys(obj);
        let adaAngka = false;
        for (const k of kunci) { if (typeof obj[k] === 'number') { adaAngka = true; break; } }
        if (!adaAngka) return -1;
        let skor = 0;
        if (pathSave && typeof madingDapatPath(obj, pathSave) === 'number') skor += 100; // bentuk sama dgn save
        const gemsLangsung = kunci.some(k => typeof obj[k] === 'number' && MADING_REGEX_GEMS.test(k));
        if (gemsLangsung) skor += 40;
        const miripGame = kunci.filter(k => MADING_REGEX_GAMEFIELD.test(k)).length;
        skor += Math.min(miripGame, 4) * 5;
        return skor;
    } catch (e) { return -1; }
}

// Ambil objek state HARI INI sesuai strategi yang tercatat (anti objek basi).
function madingRootDari(j) {
    try {
        if (j.jenis === 'hook') {
            const s = window.TRANCENSION_STATE();
            return (s && typeof s === 'object') ? s : null;
        }
        if (j.jenis === 'nama') {
            const s = eval(j.nama); // langsung: menjangkau let/const global antar file
            return (s && typeof s === 'object') ? s : null;
        }
        if (j.jenis === 'winpath') {
            let cur = window;
            for (const k of j.keys) {
                if (!cur || typeof cur !== 'object') return null;
                cur = cur[k];
            }
            return (cur && typeof cur === 'object') ? cur : null;
        }
    } catch (e) { /* variabel hilang / scope berubah */ }
    return null;
}

// LAPIS 4: telusuri isi window (kedalaman terbatas) mencari pemilik permata.
function madingScanWindow(pathSave) {
    const LEWATI = new Set(['window', 'document', 'self', 'top', 'parent', 'frames',
        'globalThis', 'localStorage', 'sessionStorage', 'navigator', 'location',
        'history', 'performance', 'crypto', 'console', 'caches', 'indexedDB',
        'external', 'visualViewport', 'styleMedia', 'speechSynthesis']);
    let terbaik = null, skorTerbaik = 39; // ambang sama dengan deteksi biasa
    function telusuri(obj, keys, kedalaman) {
        let kunci = [];
        try { kunci = Object.keys(obj); } catch (e) { return; }
        for (const k of kunci) {
            if (LEWATI.has(k) || k.indexOf('webkit') === 0 || k.indexOf('on') === 0) continue;
            let v; try { v = obj[k]; } catch (e) { continue; }
            if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
            if (typeof Element !== 'undefined' && v instanceof Element) continue;
            if (typeof Window !== 'undefined' && v instanceof Window) continue;
            const jalur = keys.concat(k);
            const skor = madingSkorObjek(v, pathSave);
            if (skor > skorTerbaik) {
                skorTerbaik = skor;
                terbaik = { keys: jalur, skor: skor,
                    path: madingCariPathGems(v, 0, 3) || (pathSave || ['gems']) };
            }
            if (kedalaman < MADING_KEDALAMAN_SCAN) telusuri(v, jalur, kedalaman + 1);
        }
    }
    try { telusuri(window, [], 1); } catch (e) { /* aman */ }
    return terbaik;
}

// Orkestrasi 5 lapis deteksi — pilih kandidat dengan skor tertinggi.
function madingDeteksi() {
    const pathSave = madingPelajariSave();
    const kandidat = [];

    // LAPIS 0: dompet resmi dari js/dompet.js (prioritas tertinggi)
    if (window.Dompet && typeof window.Dompet.baca === 'function') {
        kandidat.push({ jenis: 'dompet', skor: 2000 });
    }

    // LAPIS 1: hook manual (skor 1000)
    if (typeof window.TRANCENSION_STATE === 'function') {
        try {
            const s = window.TRANCENSION_STATE();
            if (s && typeof s === 'object') {
                kandidat.push({ jenis: 'hook', skor: 1000, path: madingCariPathGems(s, 0, 3) });
            }
        } catch (e) { /* hook error — lanjut lapis lain */ }
    }

    // LAPIS 3: kandidat nama variabel
    for (const nama of MADING_KANDIDAT_STATE) {
        let o = null;
        try { o = eval(nama); } catch (e) { continue; }
        const skor = madingSkorObjek(o, pathSave);
        if (skor > 0) kandidat.push({ jenis: 'nama', nama: nama, skor: skor, path: madingCariPathGems(o, 0, 3) });
    }

    // LAPIS 4: hasil pindaian window (path permata sudah dihitung saat scan)
    const scan = madingScanWindow(pathSave);
    if (scan) kandidat.push({ jenis: 'winpath', keys: scan.keys, skor: scan.skor, path: scan.path });

    kandidat.sort((a, b) => b.skor - a.skor);
    const pemenang = kandidat[0];
    if (!pemenang || pemenang.skor < 40) return null; // tidak yakin -> jangan nebak

    const j = { jenis: pemenang.jenis };
    if (pemenang.nama) j.nama = pemenang.nama;
    if (pemenang.keys) j.keys = pemenang.keys;
    j.path = pemenang.path || (pathSave || ['gems']);
    // Mode dompet: simpan juga referensi state game (kalau ketemu) agar
    // nama/avatar profil tetap tampil walaupun permata dibaca dari Dompet.
    if (pemenang.jenis === 'dompet') {
        const sk = kandidat.find(k => k.jenis !== 'dompet' && k.skor >= 40);
        if (sk) {
            j.stateRef = { jenis: sk.jenis, path: sk.path || (pathSave || ['gems']) };
            if (sk.nama) j.stateRef.nama = sk.nama;
            if (sk.keys) j.stateRef.keys = sk.keys;
        }
    }
    return j;
}

// Gerbang utama: ambil strategi dari cache, atau deteksi ulang bila basi/gagal.
function madingJalur() {
    if (MADING_JALUR) {
        if (MADING_JALUR.jenis === 'dompet') {
            if (window.Dompet && typeof window.Dompet.baca === 'function') return MADING_JALUR;
            MADING_JALUR = null; // dompet hilang -> deteksi ulang
        } else if (madingRootDari(MADING_JALUR)) {
            return MADING_JALUR;
        } else {
            MADING_JALUR = null; // objek sudah tidak valid -> deteksi ulang
        }
    }
    if (Date.now() < MADING_GAGAL_HINGGA) return null; // baru saja gagal, jangan spam scan
    MADING_JALUR = madingDeteksi();
    if (!MADING_JALUR) {
        MADING_GAGAL_HINGGA = Date.now() + 5000;
        if (!MADING_SUDAH_WARNING) {
            MADING_SUDAH_WARNING = true;
            console.warn(
                '[Mading] Sumber permata TIDAK ditemukan otomatis.\n' +
                '  Solusi paling mudah: pasang js/dompet.js (lihat README v1.3 — 1 file + 1 baris script).\n' +
                '  Diagnosa: klik badge "permata" di header Mading / jalankan __madingCekState() di console.\n' +
                '  Solusi alternatif (1 baris di app.js, SETELAH state dibuat):\n' +
                '  window.TRANCENSION_STATE = function () { return NAMA_STATE_KAMU; };'
            );
        }
    }
    return MADING_JALUR;
}

function madingSimpanGame() {
    ['saveGame', 'simpanGame', 'simpanProgres', 'simpanData', 'saveState', 'simpanSemua'].forEach(fn => {
        try { if (typeof window[fn] === 'function') window[fn](); } catch (e) { /* abaikan */ }
    });
}

function madingRefreshHUD() {
    // 1) Panggil fungsi pembarui top bar milik app.js jika namanya dikenali.
    ['updateHUD', 'renderTopBar', 'updateTopBar', 'updateGems', 'perbaruiHUD',
     'renderHUD', 'refreshHUD', 'updateProfile'].forEach(fn => {
        try { if (typeof window[fn] === 'function') window[fn](); } catch (e) { /* abaikan */ }
    });
    // 2) Fallback: patch langsung angka permata di elemen HUD atas (aman, terbatas).
    madingPatchHudDom();
}

// Fallback DOM: cari angka yang LANGSUNG mengikuti ikon permata di area HUD atas.
function madingPatchHudDom() {
    const nilai = madingBacaGems();
    if (nilai == null) return;
    const re = /(💎|💠|🔷)(\s*)\d+([.,]\d+)?/g;
    const pemilih = 'header, nav, [class*="topbar"], [class*="top-bar"], [class*="navbar"],' +
        ' [class*="header"], [id*="top"], [class*="hud"], [id*="hud"], [class*="gem"],' +
        ' [id*="gem"], [class*="permata"], [id*="permata"], [class*="diamond"], [id*="diamond"]';
    let kandidat;
    try { kandidat = document.querySelectorAll(pemilih + ' *'); } catch (e) { return; }
    kandidat.forEach(el => {
        try {
            if (el.closest && el.closest('#page-mading')) return; // badge mading ditangani sendiri
            if (el.children && el.children.length) return;        // hanya elemen teks murni
            const t = (el.textContent || '').trim();
            if (!t || t.length > 16) return;
            if (re.test(t)) el.textContent = t.replace(re, (m, iko, sp) => iko + sp + nilai);
            else if (/^\d+([.,]\d+)?$/.test(t) &&
                     /(gem|permata|diamond)/i.test((el.id || '') + ' ' + (el.className || ''))) {
                el.textContent = String(nilai);
            }
        } catch (e) { /* abaikan satu elemen bermasalah */ }
    });
}

function madingBacaGems() {
    const baca = () => {
        const j = madingJalur();
        if (!j) return null;
        if (j.jenis === 'dompet') {
            try {
                const vD = window.Dompet.baca();
                return (typeof vD === 'number') ? vD : null;
            } catch (e) { return null; }
        }
        const root = madingRootDari(j);
        if (!root) return null;
        const v = madingDapatPath(root, j.path);
        return (typeof v === 'number') ? v : null;
    };
    let v = baca();
    if (v == null && MADING_JALUR) {
        MADING_JALUR = madingDeteksi(); // path bisa berubah (mis. state diganti app.js)
        v = baca();
    }
    return v;
}

function madingTulisGems(nilai) {
    const j = madingJalur();
    if (!j) return false;
    if (j.jenis === 'dompet') {
        try { if (!window.Dompet.set(nilai, 'Mading')) return false; }
        catch (e) { return false; }
        try { window.dispatchEvent(new CustomEvent('mading:gems', { detail: { gems: nilai } })); } catch (e) { /* abaikan */ }
        return true;
    }
    const root = madingRootDari(j);
    if (!root) return false;
    if (!madingSetPath(root, j.path, nilai)) return false;
    madingSimpanGame();
    madingRefreshHUD();
    try { window.dispatchEvent(new CustomEvent('mading:gems', { detail: { gems: nilai } })); } catch (e) { /* abaikan */ }
    return true;
}

function madingUpdateGemsLabel() {
    const v = madingBacaGems();
    const teks = (v == null) ? '⚠️' : String(v);
    ['madingGemsHeader', 'madingGemsTersedia'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = teks;
    });
}

function madingTambahGems(n) {
    const kini = madingBacaGems();
    if (kini == null) {
        madingUpdateGemsLabel(); // badge mading menandai ⚠️ biar kelihatan
        madingToast('State game tidak ditemukan — klik badge permata di mading 🔍', '⚠️');
        madingDiagnostikState();
        return false;
    }
    if (!madingTulisGems(kini + n)) { madingToast('Gagal menulis permata — cek console', '⚠️'); return false; }
    madingUpdateGemsLabel();
    return true;
}

function madingKurangiGems(n) {
    const kini = madingBacaGems();
    if (kini == null) {
        madingUpdateGemsLabel(); // badge mading menandai ⚠️ biar kelihatan
        madingToast('State game tidak ditemukan — klik badge permata di mading 🔍', '⚠️');
        madingDiagnostikState();
        return false;
    }
    if (kini < n) {
        madingToast('Permata tidak cukup! Jawab dulu pertanyaan pemain lain 💪', '💎');
        return false;
    }
    if (!madingTulisGems(kini - n)) { madingToast('Gagal menulis permata — cek console', '⚠️'); return false; }
    madingUpdateGemsLabel();
    return true;
}

function madingStateGame() {
    const j = madingJalur();
    if (!j) return null;
    // Mode dompet: pakai referensi state game sekunder (kalau ada) untuk profil.
    if (j.jenis === 'dompet') {
        if (!j.stateRef) return null;
        const rootD = madingRootDari(j.stateRef);
        return (rootD && typeof rootD === 'object') ? rootD : null;
    }
    const root = madingRootDari(j);
    if (!root) return null;
    // Kalau permata ada di sub-objek (mis. state.player.gems), profil ada di sub-objek itu.
    const sub = (j.path.length > 1) ? madingDapatPath(root, j.path.slice(0, -1)) : null;
    return (sub && typeof sub === 'object') ? sub : root;
}

function madingSaya() {
    let nama = null;
    let avatar = null;

    // 1) Prioritas tertinggi: profil resmi dari Supabase Auth (Trancension ID)
    if (window.TrancensionAuth && typeof window.TrancensionAuth.getProfile === 'function') {
        const prof = window.TrancensionAuth.getProfile();
        if (prof && prof.display_name) nama = prof.display_name;
    }

    // 2) Baca nama & avatar dari save game lokal (trancension_save_v1)
    try {
        const raw = localStorage.getItem('trancension_save_v1');
        if (raw) {
            const sv = JSON.parse(raw);
            if (!nama && sv && sv.name) nama = sv.name;
            if (sv && sv.avatar) avatar = sv.avatar;
        }
    } catch (e) {}

    // 3) Fallback ke DOM nama profil / state game lama
    if (!nama) {
        const elNama = document.getElementById('heroName') || document.getElementById('sidebarHeroName');
        if (elNama && elNama.textContent && elNama.textContent.trim()) {
            nama = elNama.textContent.trim();
        }
    }
    return { name: nama || 'Learner', avatar: avatar || null, isMe: true };
}

// Diagnosa interaktif: klik badge permata di mading, atau jalankan __madingCekState()
// di console (F12) — hasilnya dijelaskan langkah demi langkah di console.
function madingDiagnostikState() {
    const l = [];
    l.push('== DIAGNOSTIK JEMBATAN PERMATA MADING ==');
    l.push('0) Dompet resmi dompet.js: ' +
        (window.Dompet && typeof window.Dompet.baca === 'function'
            ? 'TERPASANG ✓, isi ' + window.Dompet.baca() + ' permata (sumber utama)'
            : 'tidak terpasang — disarankan pasang js/dompet.js (README v1.3)'));
    l.push('1) Hook manual window.TRANCENSION_STATE: ' +
        (typeof window.TRANCENSION_STATE === 'function' ? 'ADA ✓' : 'tidak ada (opsional)'));
    const kunci = [];
    try { for (let i = 0; i < localStorage.length; i++) kunci.push(localStorage.key(i)); } catch (e) {}
    l.push('2) Kunci localStorage: ' + (kunci.length ? kunci.join(', ') : '(kosong)'));
    const pathSave = madingPelajariSave();
    l.push('   -> path permata di save: ' + (pathSave ? pathSave.join(' > ') : 'TIDAK KETEMU (save belum ada / nama field beda)'));
    const terlihat = [];
    MADING_KANDIDAT_STATE.forEach(n => {
        try {
            const o = eval(n);
            if (o && typeof o === 'object') {
                terlihat.push(n + (madingSkorObjek(o, pathSave) >= 40 ? ' ✓ COCOK' : ' (terlihat, tapi bukan state)'));
            }
        } catch (e) { /* nama ini memang tidak ada */ }
    });
    l.push('3) Variabel kandidat yang terlihat: ' + (terlihat.length ? terlihat.join(', ') : 'TIDAK ADA — state kemungkinan di dalam IIFE/closure/module'));
    const j = madingJalur();
    if (j) {
        l.push('4) HASIL: TERSAMBUNG via ' + j.jenis + (j.nama ? ' ("' + j.nama + '")' : '') +
            ', path permata: ' + j.path.join(' > ') + ', nilai sekarang: ' + madingBacaGems());
    } else {
        l.push('4) HASIL: TIDAK TERSAMBUNG.');
        l.push('   SOLUSI PASTI (1 baris): buka js/app.js, cari variabel state (Ctrl+F "gems" atau "permata"),');
        l.push('   lalu SETELAH baris pembuatan state tambahkan:');
        l.push('     window.TRANCENSION_STATE = function () { return NAMA_STATE_KAMU; };');
    }
    const pesan = l.join('\n');
    console.log('%c' + pesan, 'color:#38bdf8');
    madingToast(j ? 'Jembatan permata tersambung via ' + j.jenis + (j.nama ? ' ("' + j.nama + '")' : '') + ' ✅'
                   : 'Tidak tersambung — buka console (F12) untuk solusinya 🔍', j ? '✅' : '🔍');
    return pesan;
}
window.__madingCekState = madingDiagnostikState;

// ====== AKHIR JEMBATAN ======

// ---------------- SUPABASE CLOUD BRIDGE (TAHAP 2: MULTIPLAYER) ----------------
function madingSB() {
    return (window.TrancensionAuth && typeof window.TrancensionAuth.getClient === 'function')
        ? window.TrancensionAuth.getClient()
        : null;
}

function madingUID() {
    return (window.TrancensionAuth && typeof window.TrancensionAuth.getUserId === 'function')
        ? window.TrancensionAuth.getUserId()
        : null;
}

function madingCloudAktif() {
    return Boolean(madingSB() && madingUID());
}

async function muatMadingCloud(tampilkanToast) {
    const sb = madingSB();
    const uid = madingUID();
    if (!sb || !uid) return false;

    const btn = document.getElementById('madingRefreshBtn');
    if (btn) btn.disabled = true;

    try {
        const [postsRes, ansRes, likesRes] = await Promise.all([
            sb.from('mading_posts').select('*').order('created_at', { ascending: false }).limit(100),
            sb.from('mading_answers').select('*').order('created_at', { ascending: true }).limit(400),
            sb.from('mading_likes').select('post_id').eq('user_id', uid)
        ]);

        if (postsRes.error) throw postsRes.error;
        const likedSet = new Set((likesRes.data || []).map(l => l.post_id));
        const ansByPost = {};
        (ansRes.data || []).forEach(a => {
            if (!ansByPost[a.post_id]) ansByPost[a.post_id] = [];
            ansByPost[a.post_id].push({
                id: a.id,
                userId: a.user_id,
                author: {
                    name: a.author_name || 'Learner',
                    avatar: a.author_avatar || null,
                    isAI: Boolean(a.is_ai)
                },
                text: a.text,
                isAI: Boolean(a.is_ai),
                isBest: Boolean(a.is_best),
                byMe: Boolean(a.user_id && a.user_id === uid),
                createdAt: new Date(a.created_at).getTime()
            });
        });

        const questions = [];
        const ideas = [];
        (postsRes.data || []).forEach(p => {
            const item = {
                id: p.id,
                userId: p.user_id,
                type: p.type,
                author: {
                    name: p.author_name || 'Learner',
                    avatar: p.author_avatar || null
                },
                world: p.world || 'umum',
                text: p.text,
                bounty: p.bounty || 0,
                status: p.status || 'open',
                byMe: p.user_id === uid,
                createdAt: new Date(p.created_at).getTime()
            };
            if (p.type === 'ide') {
                item.likes = p.likes_count || 0;
                item.myLike = likedSet.has(p.id);
                ideas.push(item);
            } else {
                item.answers = ansByPost[p.id] || [];
                questions.push(item);
            }
        });

        const pendingAI = (madingData && Array.isArray(madingData.pendingAI)) ? madingData.pendingAI : [];
        madingData = {
            v: 2,
            cloud: true,
            questions,
            ideas,
            events: MADING_SEED_EVENT.map((ev, i) => ({ ...ev, id: 'seed-e' + i })),
            pendingAI
        };
        renderMading();
        if (tampilkanToast) madingToast('Mading diperbarui dari server!', '🔄');
        return true;
    } catch (e) {
        console.warn('[Mading Cloud] Gagal memuat:', e);
        if (tampilkanToast) madingToast('Gagal menyegarkan Mading', '⚠️');
        return false;
    } finally {
        if (btn) btn.disabled = false;
    }
}

function segarkanMadingCloud() {
    if (madingCloudAktif()) muatMadingCloud(true);
    else { renderMading(); madingToast('Mading disegarkan (mode lokal)', '🔄'); }
}

// ---------------- MUAT & SIMPAN DATA MADING ----------------
function semaiMading() {
    const kini = Date.now();
    const hari = 86400000;
    madingData = {
        v: 1,
        questions: MADING_SEED_TANYA.map((q, i) => ({
            ...q,
            id: 'seed-t' + i,
            author: MADING_NPC.find(n => n.id === q.author) || MADING_NPC[0],
            byMe: false,
            status: 'open',
            answers: [],
            createdAt: kini - Math.round((i + 1) * hari * (1 + i * 0.4))
        })),
        ideas: MADING_SEED_IDE.map((d, i) => ({
            ...d,
            id: 'seed-i' + i,
            author: MADING_NPC.find(n => n.id === d.author) || MADING_NPC[0],
            byMe: false,
            myLike: false,
            createdAt: kini - (i + 2) * hari
        })),
        events: MADING_SEED_EVENT.map((ev, i) => ({ ...ev, id: 'seed-e' + i })),
        pendingAI: []
    };
    simpanMading();
}

function muatMading() {
    try {
        const raw = localStorage.getItem(MADING_KEY);
        if (raw) {
            madingData = JSON.parse(raw);
            if (!madingData || madingData.v !== 1) throw new Error('format lama/rusak');
        } else {
            semaiMading();
        }
    } catch (e) {
        console.warn('[Mading] Data rusak, menanam ulang seed. Penyebab:', e.message);
        semaiMading();
    }
}

function simpanMading() {
    try { localStorage.setItem(MADING_KEY, JSON.stringify(madingData)); }
    catch (e) { console.warn('[Mading] Gagal menyimpan:', e); }
}

// ---------------- HELPER TAMPILAN ----------------
function madingWaktuLalu(ts) {
    const m = Math.floor((Date.now() - ts) / 60000);
    if (m < 1) return 'baru saja';
    if (m < 60) return m + ' menit lalu';
    const j = Math.floor(m / 60);
    if (j < 24) return j + ' jam lalu';
    return Math.floor(j / 24) + ' hari lalu';
}

function madingAvatarHTML(author, ukuran) {
    const cls = ukuran || 'w-9 h-9';
    const a = author && author.avatar;
    const nilai = a && (a.value || a.emoji || a.src);
    if (a && a.type === 'image' && nilai) {
        return `<img src="${madingEsc(nilai)}" alt="avatar" class="${cls} rounded-full object-cover border-2 border-blue-200">`;
    }
    if (a && nilai) {
        return `<div class="${cls} rounded-full bg-blue-50 border-2 border-blue-200 flex items-center justify-center text-lg shrink-0">${madingEsc(nilai)}</div>`;
    }
    const huruf = ((author && author.name) || '?').charAt(0).toUpperCase();
    return `<div class="${cls} rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-sm shrink-0">${madingEsc(huruf)}</div>`;
}

function madingToast(pesan, ikon) {
    const lama = document.getElementById('madingToastEl');
    if (lama) lama.remove();
    const el = document.createElement('div');
    el.id = 'madingToastEl';
    el.className = 'mading-toast';
    el.innerHTML = `<span class="text-xl">${ikon || '📢'}</span><span>${madingEsc(pesan)}</span>`;
    document.body.appendChild(el);
    setTimeout(() => { el.classList.add('mading-toast-hilang'); }, 2600);
    setTimeout(() => { el.remove(); }, 3000);
}

// ---------------- MENTOR AI (via /api/tutor, ada fallback) ----------------
// Catatan adaptasi: kalau payload /api/tutor-mu pakai nama field lain,
// sesuaikan SATU baris body: JSON.stringify({...}) di bawah ini.
async function madingAmbilJawabanAI(pertanyaan, dunia) {
    try {
        const res = await fetch('/api/tutor', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pertanyaan: pertanyaan, world: dunia })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const teks = data.jawaban || data.answer || data.text;
        return (teks && String(teks).trim()) || null;
    } catch (e) {
        // Fallback lokal: pakai mesin retrieval tutor.js kalau tersedia
        try {
            if (typeof jawabLokal === 'function') {
                const l = jawabLokal(pertanyaan);
                const teks = (typeof l === 'string') ? l : (l && l.jawaban);
                return (teks && String(teks).trim()) || null;
            }
        } catch (e2) { /* abaikan */ }
        return null;
    }
}

function jadwalkanJawabanAI(qid) {
    madingData.pendingAI.push({ qid: qid, dueAt: Date.now() + MADING_AI_DELAY_MS });
    simpanMading();
    prosesAntrianAI();
}

async function prosesAntrianAI() {
    if (madingAISedangJalan || !madingData.pendingAI || !madingData.pendingAI.length) return;
    const item = madingData.pendingAI[0];
    if (item.dueAt > Date.now()) return;

    madingAISedangJalan = true;
    const q = madingData.questions.find(x => x.id === item.qid);
    if (!q || q.status !== 'open' || q.answers.some(a => a.isAI)) {
        // Pertanyaan sudah tidak relevan / sudah terjawab AI -> buang dari antrean
        madingData.pendingAI.shift();
    } else {
        const teks = await madingAmbilJawabanAI(q.text, q.world);
        const isiJawaban = teks || MADING_TEKS_MENTOR_OFFLINE;
        if (madingCloudAktif() && madingData.cloud) {
            const sb = madingSB();
            try {
                await sb.from('mading_answers').insert({
                    post_id: q.id,
                    user_id: null,
                    author_name: MADING_MENTOR.name,
                    author_avatar: MADING_MENTOR.avatar || null,
                    text: isiJawaban,
                    is_ai: true
                });
                await sb.from('mading_posts').update({ status: 'answered' }).eq('id', q.id).eq('status', 'open');
            } catch (e) {
                console.warn('[Mading Cloud] Gagal simpan jawaban AI:', e);
            }
            madingData.pendingAI.shift();
            madingToast('Mentor AI menjawab pertanyaanmu! Buka mading ya.', '🤖');
            madingAISedangJalan = false;
            await muatMadingCloud(false);
            return;
        }
        q.answers.push({
            id: madingID(),
            author: MADING_MENTOR,
            text: isiJawaban,
            createdAt: Date.now(),
            isAI: true
        });
        q.status = 'answered';
        madingData.pendingAI.shift();
        madingToast('Mentor AI menjawab pertanyaanmu! Buka mading ya.', '🤖');
    }
    madingAISedangJalan = false;
    simpanMading();
    if (madingTabAktif === 'tanya') renderMading();
}

// ---------------- AKSI: POST / JAWAB / TUTUP ----------------
function bukaModalMading(mode) {
    madingModeModal = mode || 'tanya';
    madingBountyDipilih = 10;
    document.getElementById('madingModalJudul').textContent =
        madingModeModal === 'ide' ? '💡 Bagikan Ide & Kreasi' : '🙋 Ajukan Pertanyaan';
    document.getElementById('madingModalHint').textContent =
        madingModeModal === 'ide'
            ? 'Tulis idemu sejelas mungkin — ide terbaik bisa jadi fitur nyata di Trancension!'
            : 'Pertanyaan yang jelas & spesifik lebih cepat dijawab pemain lain.';
    document.getElementById('madingBountyWrap').style.display = (madingModeModal === 'ide') ? 'none' : '';
    document.getElementById('madingInputTeks').value = '';
    segarkanChipBountyMading();
    madingUpdateGemsLabel();
    const modal = document.getElementById('madingModal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function tutupModalMading() {
    const modal = document.getElementById('madingModal');
    modal.classList.add('hidden');
    modal.classList.remove('flex');
}

function segarkanChipBountyMading() {
    document.querySelectorAll('#madingPilihBounty [data-bounty]').forEach(chip => {
        const aktif = Number(chip.dataset.bounty) === madingBountyDipilih;
        chip.classList.toggle('mading-chip-aktif', aktif);
    });
}

function pilihBountyMading(n) {
    madingBountyDipilih = Number(n);
    segarkanChipBountyMading();
}

async function kirimKirimanMading() {
    const input = document.getElementById('madingInputTeks');
    const teks = (input.value || '').trim();
    if (teks.length < 10) { madingToast('Tulis minimal 10 karakter ya', '✍️'); return; }

    let bounty = 0;
    if (madingModeModal === 'tanya') {
        if (madingBountyDipilih < MADING_MIN_BOUNTY) { madingToast('Bounty minimal ' + MADING_MIN_BOUNTY + ' permata', '💎'); return; }
        if (!madingKurangiGems(madingBountyDipilih)) return; // escrow: dipotong sekarang
        bounty = madingBountyDipilih;
    }

    const dunia = document.getElementById('madingPilihDunia').value || 'umum';
    const saya = madingSaya();

    if (madingCloudAktif()) {
        const sb = madingSB();
        const uid = madingUID();
        try {
            const { data, error } = await sb.from('mading_posts').insert({
                user_id: uid,
                author_name: saya.name || 'Learner',
                author_avatar: saya.avatar || null,
                type: madingModeModal,
                world: dunia,
                text: teks,
                bounty: bounty,
                status: 'open'
            }).select().single();

            if (error) throw error;
            if (window.TrancensionAuth) {
                window.TrancensionAuth.logEvent('mading_post', { type: madingModeModal, world: dunia, bounty });
            }
            tutupModalMading();
            madingTabAktif = (madingModeModal === 'ide') ? 'ide' : 'tanya';
            if (madingModeModal === 'tanya' && data && data.id) {
                madingDetailTerbuka.add(data.id);
                jadwalkanJawabanAI(data.id);
            }
            await muatMadingCloud(false);
            madingToast(
                madingModeModal === 'ide'
                    ? 'Ide terpasang di Mading untuk semua pemain!'
                    : 'Pertanyaan terpasang! ' + bounty + ' permata ditahan (escrow)',
                '📢'
            );
            return;
        } catch (err) {
            if (bounty > 0) madingTambahGems(bounty); // refund jika gagal simpan
            madingToast('Gagal mengirim ke Mading: ' + (err.message || 'coba lagi'), '⚠️');
            return;
        }
    }

    const kiriman = {
        id: madingID(),
        type: madingModeModal,
        author: saya,
        world: dunia,
        text: teks,
        bounty: bounty,
        status: 'open',
        answers: [],
        createdAt: Date.now(),
        byMe: true
    };

    if (madingModeModal === 'ide') {
        kiriman.likes = 0;
        kiriman.myLike = false;
        madingData.ideas.unshift(kiriman);
    } else {
        madingData.questions.unshift(kiriman);
        madingDetailTerbuka.add(kiriman.id);
        jadwalkanJawabanAI(kiriman.id); // Mentor AI akan merespons
    }

    simpanMading();
    tutupModalMading();
    setMadingTab(madingModeModal === 'ide' ? 'ide' : 'tanya');
    madingToast(
        madingModeModal === 'ide'
            ? 'Ide terpasang di mading!'
            : 'Pertanyaan terpasang! ' + bounty + ' permata ditahan (escrow)',
        '📢'
    );
}

function toggleMadingDetail(qid) {
    if (madingDetailTerbuka.has(qid)) madingDetailTerbuka.delete(qid);
    else madingDetailTerbuka.add(qid);
    renderMading();
}

async function kirimJawabanMading(qid) {
    const q = madingData.questions.find(x => x.id === qid);
    if (!q) return;
    const input = document.getElementById('madingJawabInput-' + qid);
    const teks = ((input && input.value) || '').trim();
    if (teks.length < 5) { madingToast('Jawaban minimal 5 karakter', '✍️'); return; }
    if (q.byMe) { madingToast('Tidak bisa menjawab pertanyaanmu sendiri 😅', '🙋'); return; }
    if (q.answers.some(a => a.byMe)) { madingToast('Kamu sudah menjawab pertanyaan ini', '✔️'); return; }
    if (q.status === 'closed' || q.status === 'cancelled') { madingToast('Pertanyaan sudah ditutup', '🔒'); return; }

    const saya = madingSaya();
    if (madingCloudAktif() && madingData.cloud) {
        const sb = madingSB();
        const uid = madingUID();
        try {
            const { error } = await sb.from('mading_answers').insert({
                post_id: qid,
                user_id: uid,
                author_name: saya.name || 'Learner',
                author_avatar: saya.avatar || null,
                text: teks,
                is_ai: false
            });
            if (error) throw error;
            if (window.TrancensionAuth) {
                window.TrancensionAuth.logEvent('mading_answer', { post_id: qid });
            }
            await muatMadingCloud(false);
            madingToast('Jawabanmu terkirim! Tunggu pembuat pertanyaan memilih jawaban terbaik.', '✅');
            return;
        } catch (err) {
            madingToast('Gagal mengirim jawaban: ' + (err.message || 'coba lagi'), '⚠️');
            return;
        }
    }

    const jaw = { id: madingID(), author: saya, text: teks, createdAt: Date.now(), byMe: true };
    q.answers.push(jaw);
    simpanMading();
    renderMading();

    if (q.author && q.author.isNPC) {
        // Simulasi: pemain NPC "menilai" jawabanmu selama 1.5 detik
        madingToast(q.author.name + ' sedang menilai jawabanmu...', '🧐');
        setTimeout(() => {
            jaw.isBest = true;
            q.status = 'answered';
            if (madingTambahGems(q.bounty)) {
                madingToast('Jawabanmu dipilih terbaik oleh ' + q.author.name + '! +' + q.bounty + ' permata', '🎉');
            }
            simpanMading();
            renderMading();
        }, 1500);
    }
}

async function pilihJawabanTerbaikMading(qid, aid) {
    const q = madingData.questions.find(x => x.id === qid);
    if (!q || !q.byMe) return;
    if (q.status === 'closed') { madingToast('Diskusi sudah ditutup sebelumnya', '🔒'); return; }

    if (madingCloudAktif() && madingData.cloud) {
        const sb = madingSB();
        try {
            const { data, error } = await sb.rpc('pick_mading_best_answer', {
                p_post_id: qid,
                p_answer_id: aid
            });
            if (error) throw error;
            if (data && data.refund_bounty > 0) {
                madingTambahGems(data.refund_bounty);
                madingToast('Diskusi ditutup — ' + data.refund_bounty + ' permata kembali ke dompetmu', '💎');
            } else {
                madingToast('Jawaban terbaik dipilih! Hadiah ' + q.bounty + ' permata dikirim ke penjawab 🏆', '🎉');
            }
            await muatMadingCloud(false);
            return;
        } catch (err) {
            madingToast('Gagal memilih jawaban terbaik: ' + (err.message || 'coba lagi'), '⚠️');
            return;
        }
    }
}

async function terimaJawabanMentorMading(qid) {
    const q = madingData.questions.find(x => x.id === qid);
    if (!q || !q.byMe) return;
    if (q.status === 'closed') { madingToast('Diskusi sudah ditutup sebelumnya', '🔒'); return; }
    const jawAI = q.answers.find(a => a.isAI);
    if (!jawAI) { madingToast('Belum ada jawaban Mentor AI', '🤖'); return; }

    if (madingCloudAktif() && madingData.cloud) {
        return pilihJawabanTerbaikMading(qid, jawAI.id);
    }

    jawAI.isBest = true;
    q.status = 'closed';
    madingTambahGems(q.bounty);
    simpanMading();
    renderMading();
    madingToast('Diskusi ditutup — ' + q.bounty + ' permata kembali ke dompetmu', '💎');
}

async function batalkanPertanyaanMading(qid) {
    const q = madingData.questions.find(x => x.id === qid);
    if (!q || !q.byMe) return;
    if (q.status !== 'open' || q.answers.length > 0) {
        madingToast('Pertanyaan yang sudah dijawab tidak bisa dibatalkan', '🔒');
        return;
    }

    if (madingCloudAktif() && madingData.cloud) {
        const sb = madingSB();
        try {
            const { error } = await sb.from('mading_posts').delete().eq('id', qid);
            if (error) throw error;
            madingTambahGems(q.bounty);
            madingDetailTerbuka.delete(qid);
            await muatMadingCloud(false);
            madingToast('Pertanyaan dibatalkan — permata kembali penuh', '↩️');
            return;
        } catch (err) {
            madingToast('Gagal membatalkan: ' + (err.message || 'coba lagi'), '⚠️');
            return;
        }
    }

    madingTambahGems(q.bounty);
    madingData.questions = madingData.questions.filter(x => x.id !== qid);
    madingDetailTerbuka.delete(qid);
    simpanMading();
    renderMading();
    madingToast('Pertanyaan dibatalkan — permata kembali penuh', '↩️');
}

async function dukungIdeMading(qid) {
    const d = madingData.ideas.find(x => x.id === qid);
    if (!d) return;
    if (d.byMe) { madingToast('Tidak bisa mendukung idemu sendiri', '💡'); return; }

    if (madingCloudAktif() && madingData.cloud) {
        const sb = madingSB();
        const uid = madingUID();
        const wasLiked = Boolean(d.myLike);
        // Optimistic UI update
        d.myLike = !wasLiked;
        d.likes = Math.max(0, (d.likes || 0) + (d.myLike ? 1 : -1));
        renderMading();
        try {
            if (wasLiked) {
                const { error } = await sb.from('mading_likes').delete().eq('post_id', qid).eq('user_id', uid);
                if (error) throw error;
            } else {
                const { error } = await sb.from('mading_likes').insert({ post_id: qid, user_id: uid });
                if (error && !String(error.message || '').includes('duplicate')) throw error;
            }
            return;
        } catch (err) {
            // Rollback jika gagal
            d.myLike = wasLiked;
            d.likes = Math.max(0, (d.likes || 0) + (wasLiked ? 1 : -1));
            renderMading();
            madingToast('Gagal memperbarui dukungan', '⚠️');
            return;
        }
    }

    d.myLike = !d.myLike;
    d.likes += d.myLike ? 1 : -1;
    simpanMading();
    renderMading();
}

// ---------------- RENDER & FILTER ----------------
function setMadingTab(tab) {
    madingTabAktif = tab;
    renderMading();
}

function setMadingSearch(val) {
    madingFilterQuery = String(val || '').trim();
    const clearBtn = document.getElementById('madingSearchClear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !madingFilterQuery);
    renderMading();
}

function clearMadingSearch() {
    const input = document.getElementById('madingSearchInput');
    if (input) { input.value = ''; input.focus(); }
    setMadingSearch('');
}

function setMadingWorldFilter(world) {
    madingFilterWorld = world || 'all';
    renderMading();
}

function setMadingStatusFilter(status) {
    madingFilterStatus = status || 'all';
    renderMading();
}

function setMadingEventTagFilter(tag) {
    madingFilterEventTag = tag || 'all';
    renderMading();
}

function resetMadingFilter() {
    madingFilterQuery = '';
    madingFilterWorld = 'all';
    madingFilterStatus = 'all';
    madingFilterEventTag = 'all';
    const input = document.getElementById('madingSearchInput');
    if (input) input.value = '';
    const clearBtn = document.getElementById('madingSearchClear');
    if (clearBtn) clearBtn.classList.add('hidden');
    const statusSel = document.getElementById('madingStatusFilter');
    if (statusSel) statusSel.value = 'all';
    renderMading();
}

function madingAdaFilterAktif() {
    if (madingFilterQuery) return true;
    if (madingTabAktif === 'tanya') return madingFilterWorld !== 'all' || madingFilterStatus !== 'all';
    if (madingTabAktif === 'ide') return madingFilterWorld !== 'all';
    if (madingTabAktif === 'event') return madingFilterEventTag !== 'all';
    return false;
}

function madingCocokQuery(teksBagian) {
    if (!madingFilterQuery) return true;
    const q = madingFilterQuery.toLowerCase();
    return teksBagian.join(' ').toLowerCase().includes(q);
}

function perbaruiKontrolFilterMading(jumlahTampil, jumlahTotal) {
    const worldWrap = document.getElementById('madingWorldFilter');
    const statusSel = document.getElementById('madingStatusFilter');
    const etagWrap = document.getElementById('madingEventTagFilter');
    const metaWrap = document.getElementById('madingFilterMeta');
    const countEl = document.getElementById('madingFilterCount');

    if (worldWrap) worldWrap.classList.toggle('hidden', madingTabAktif === 'event');
    if (statusSel) statusSel.classList.toggle('hidden', madingTabAktif !== 'tanya');
    if (etagWrap) etagWrap.classList.toggle('hidden', madingTabAktif !== 'event');

    document.querySelectorAll('#madingWorldFilter [data-mading-world]').forEach(chip => {
        chip.classList.toggle('mading-chip-aktif', chip.dataset.madingWorld === madingFilterWorld);
    });
    document.querySelectorAll('#madingEventTagFilter [data-mading-etag]').forEach(chip => {
        chip.classList.toggle('mading-chip-aktif', chip.dataset.madingEtag === madingFilterEventTag);
    });

    const aktif = madingAdaFilterAktif();
    if (metaWrap) metaWrap.classList.toggle('hidden', !aktif);
    if (countEl && aktif) {
        countEl.textContent = `Menampilkan ${jumlahTampil} dari ${jumlahTotal} kiriman`;
    }
}

// ---------------- EFEK KETIK v1.5 (jawaban Mentor AI kata demi kata) ----------------
// Membutuhkan js/efek-ketik.js dimuat SEBELUM mading.js. Kalau file itu
// tidak ada, jawaban tetap tampil utuh secara statis (tidak ada error).
function madingJalankanKetik() {
    if (typeof EfekKetik === 'undefined') return;
    document.querySelectorAll('[data-mading-ketik]').forEach(p => {
        const id = p.getAttribute('data-mading-ketik');
        if (!id || madingKetikSudah.has(id)) return; // satu jawaban hanya dianimasikan SEKALI
        madingKetikSudah.add(id);
        EfekKetik.ketik(p, p.getAttribute('data-mading-teks') || p.textContent || '', {
            preOtomatis: false, // <p> mading sudah punya whitespace-pre-line sendiri
            autoGulir: false,   // mading menggulir lewat jendela, bukan wadah chat
            klikSelesai: true
        });
    });
}

function renderMading() {
    // Chip tab
    document.querySelectorAll('#madingTabs [data-mading-tab]').forEach(chip => {
        chip.classList.toggle('mading-chip-aktif', chip.dataset.madingTab === madingTabAktif);
    });

    const konten = document.getElementById('madingKonten');
    if (!konten) return;
    madingUpdateGemsLabel();
    if (madingTabAktif === 'tanya') konten.innerHTML = renderDaftarTanya();
    else if (madingTabAktif === 'ide') konten.innerHTML = renderDaftarIde();
    else konten.innerHTML = renderDaftarEvent();
    madingJalankanKetik(); // v1.5: animasikan jawaban Mentor AI yang baru dirender
    prosesAntrianAI();
}

function renderDaftarTanya() {
    const semua = madingData.questions;
    const daftar = semua.filter(q => {
        if (madingFilterWorld !== 'all' && q.world !== madingFilterWorld) return false;
        if (madingFilterStatus !== 'all' && q.status !== madingFilterStatus) return false;
        const w = MADING_WORLD_LABEL[q.world] || MADING_WORLD_LABEL.umum;
        const jawTeks = (q.answers || []).map(a => a.text).join(' ');
        return madingCocokQuery([q.text, q.author && q.author.name, w.label, jawTeks]);
    });
    perbaruiKontrolFilterMading(daftar.length, semua.length);

    if (!semua.length) {
        return `<div class="mading-card text-center text-slate-400 text-sm">Belum ada pertanyaan. Jadilah yang pertama bertanya! 🙋</div>`;
    }
    if (!daftar.length) {
        return `<div class="mading-card text-center text-slate-400 text-sm space-y-2">
            <p>Tidak ada pertanyaan yang cocok dengan filter saat ini. 🔍</p>
            <button type="button" onclick="resetMadingFilter()" class="mading-btn text-xs">Reset Filter ↺</button>
        </div>`;
    }
    return daftar.map(kartuTanya).join('');
}

function kartuTanya(q) {
    const terbuka = madingDetailTerbuka.has(q.id);
    const w = MADING_WORLD_LABEL[q.world] || MADING_WORLD_LABEL.umum;
    const statusBadge =
        q.status === 'open' ? '<span class="mading-status mading-status-open">Menunggu jawaban</span>' :
        q.status === 'answered' ? '<span class="mading-status mading-status-done">Sudah dijawab</span>' :
        '<span class="mading-status mading-status-closed">Ditutup</span>';

    let tombolAksi = '';
    if (q.byMe) {
        const jawAI = q.answers.find(a => a.isAI);
        if (q.status === 'answered' && jawAI) {
            tombolAksi = `<button onclick="terimaJawabanMentorMading('${q.id}')" class="mading-btn mading-btn-primary">✅ Terima jawaban & ambil ${q.bounty} permata kembali</button>`;
        } else if (q.status === 'open' && q.answers.length === 0) {
            tombolAksi = `<button onclick="batalkanPertanyaanMading('${q.id}')" class="mading-btn">↩️ Batalkan & kembalikan permata</button>`;
        }
    }

    return `
    <div class="mading-card">
        <div class="flex items-start gap-3">
            ${madingAvatarHTML(q.author)}
            <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-sm text-slate-900">${madingEsc(q.author.name)}</span>
                    ${q.byMe ? '<span class="mading-mini-badge">Kamu</span>' : ''}
                    ${q.author.isAI ? '<span class="mading-mini-badge">Mentor AI</span>' : ''}
                    <span class="text-xs text-slate-500">· ${madingWaktuLalu(q.createdAt)}</span>
                </div>
                <p class="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${madingEsc(q.text)}</p>
                <div class="mt-2 flex items-center gap-2 flex-wrap">
                    <span class="mading-tag">${w.ikon} ${w.label}</span>
                    ${statusBadge}
                    <button onclick="toggleMadingDetail('${q.id}')" class="text-xs font-bold text-blue-600 hover:text-blue-800">
                        ${q.answers.length} jawaban ${terbuka ? '▲' : '▼'}
                    </button>
                </div>
            </div>
            ${q.bounty > 0 ? `<div class="mading-bounty" data-bounty-real="${q.bounty}"><span class="mading-bounty-ikon">💎</span> <span class="mading-bounty-nilai">${q.bounty}</span></div>` : ''}
        </div>
        ${terbuka ? renderDetailTanya(q) : ''}
        ${terbuka && tombolAksi ? `<div class="mt-3">${tombolAksi}</div>` : ''}
    </div>`;
}

function renderDetailTanya(q) {
    const jawabanHTML = q.answers.map(a => {
        const bisaPilihTerbaik = q.byMe && q.status !== 'closed' && !a.isBest && !a.isAI && madingCloudAktif();
        return `
        <div class="mading-jawaban ${a.isBest ? 'mading-jawaban-best' : ''}">
            <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2">
                    ${madingAvatarHTML(a.author, 'w-7 h-7')}
                    <span class="text-xs font-bold text-slate-900">${madingEsc(a.author.name)}</span>
                    ${a.isBest ? '<span class="mading-mini-badge">🏆 Jawaban Terbaik</span>' : ''}
                    <span class="text-xs text-slate-500">· ${madingWaktuLalu(a.createdAt)}</span>
                </div>
                ${bisaPilihTerbaik ? `<button type="button" onclick="pilihJawabanTerbaikMading('${q.id}', '${a.id}')" class="mading-btn mading-btn-primary text-[11px] py-1 px-2.5">🏆 Pilih Terbaik (${q.bounty} 💎)</button>` : ''}
            </div>
            ${a.isAI
                ? `<p class="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed" data-mading-ketik="${a.id}" data-mading-teks="${madingEsc(a.text)}">${madingEsc(a.text)}</p>`
                : `<p class="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${madingEsc(a.text)}</p>`}
        </div>`;
    }).join('');

    const sudahJawab = q.answers.some(a => a.byMe);
    const bolehJawab = !q.byMe && !sudahJawab && q.status !== 'closed';

    return `
    <div class="mt-3 pt-3 border-t border-slate-200 space-y-2">
        ${jawabanHTML || '<p class="text-xs text-slate-500">Belum ada jawaban — jadi yang pertama dan rebut permata!</p>'}
        ${bolehJawab ? `
        <div class="flex gap-2 items-start mt-2">
            <textarea id="madingJawabInput-${q.id}" rows="2" placeholder="Tulis jawabanmu di sini..."
                class="mading-input flex-1"></textarea>
            <button onclick="kirimJawabanMading('${q.id}')" class="mading-btn mading-btn-primary">Kirim</button>
        </div>` : ''}
        ${q.byMe && q.status === 'open' && q.answers.length === 0 ? '<p class="text-xs text-slate-500">⏳ Mentor AI sedang menyusun jawaban...</p>' : ''}
    </div>`;
}

function renderDaftarIde() {
    const semua = madingData.ideas;
    const daftar = semua.filter(d => {
        if (madingFilterWorld !== 'all' && d.world !== madingFilterWorld) return false;
        const w = MADING_WORLD_LABEL[d.world] || MADING_WORLD_LABEL.umum;
        return madingCocokQuery([d.text, d.author && d.author.name, w.label]);
    });
    perbaruiKontrolFilterMading(daftar.length, semua.length);

    if (!semua.length) {
        return `<div class="mading-card text-center text-slate-400 text-sm">Belum ada ide. Bagikan idemu sekarang! 💡</div>`;
    }
    if (!daftar.length) {
        return `<div class="mading-card text-center text-slate-400 text-sm space-y-2">
            <p>Tidak ada ide yang cocok dengan pencarian/kategori ini. 🔍</p>
            <button type="button" onclick="resetMadingFilter()" class="mading-btn text-xs">Reset Filter ↺</button>
        </div>`;
    }
    return daftar.map(d => {
        const w = MADING_WORLD_LABEL[d.world] || MADING_WORLD_LABEL.umum;
        return `
        <div class="mading-card">
            <div class="flex items-start gap-3">
                ${madingAvatarHTML(d.author)}
                <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-bold text-sm text-slate-900">${madingEsc(d.author.name)}</span>
                        ${d.byMe ? '<span class="mading-mini-badge">Kamu</span>' : ''}
                        <span class="text-xs text-slate-500">· ${madingWaktuLalu(d.createdAt)}</span>
                    </div>
                    <p class="mt-1.5 text-sm text-slate-700 whitespace-pre-line leading-relaxed">${madingEsc(d.text)}</p>
                    <div class="mt-2 flex items-center gap-2 flex-wrap">
                        <span class="mading-tag">${w.ikon} ${w.label}</span>
                        <button onclick="dukungIdeMading('${d.id}')"
                            class="mading-btn-like ${d.myLike ? 'mading-btn-like-aktif' : ''}">
                            👍 Dukung · ${d.likes}
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    }).join('');
}

function renderDaftarEvent() {
    const warnaTag = { Info: 'sky', Berita: 'emerald', Workshop: 'amber', Seminar: 'violet' };
    const semua = madingData.events;
    const daftar = semua.filter(ev => {
        if (madingFilterEventTag !== 'all' && ev.tag !== madingFilterEventTag) return false;
        return madingCocokQuery([ev.title, ev.body, ev.tag, ev.date]);
    });
    perbaruiKontrolFilterMading(daftar.length, semua.length);

    if (!daftar.length) {
        return `<div class="mading-card text-center text-slate-400 text-sm space-y-2">
            <p>Tidak ada info/event yang cocok dengan filter ini. 🔍</p>
            <button type="button" onclick="resetMadingFilter()" class="mading-btn text-xs">Reset Filter ↺</button>
        </div>`;
    }
    return daftar.map(ev => {
        const warna = warnaTag[ev.tag] || 'slate';
        return `
        <div class="mading-card">
            <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="mading-tag mading-tag-${warna}">${madingEsc(ev.tag)}</span>
                <span class="text-xs text-slate-500">📅 ${madingEsc(ev.date)}</span>
            </div>
            <h3 class="mt-2 font-bold text-slate-900 leading-snug">${madingEsc(ev.title)}</h3>
            <p class="mt-1.5 text-sm text-slate-600 whitespace-pre-line leading-relaxed">${madingEsc(ev.body)}</p>
        </div>`;
    }).join('');
}

// ---------------- NAVIGASI HALAMAN (shim universal) ----------------
// Mading tidak menyentuh app.js: ia menyembunyikan halaman lain sementara
// dan MEMULIHKAN tampilan aslinya persis saat pemain pindah via nav lama.
function bukaMading() {
    document.querySelectorAll('[id^="page-"]').forEach(el => {
        if (el.id === 'page-mading') return;
        if (!el.dataset.madingTertutup) {
            el.dataset.madingPrevDisplay = el.style.display || '';
            el.classList.add('hidden');
            el.style.display = 'none';
            el.dataset.madingTertutup = '1';
        }
    });
    const p = document.getElementById('page-mading');
    if (p) {
        p.classList.remove('hidden');
        p.style.removeProperty('display');
        p.classList.add('mading-aktif');
    }
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach(n => n.classList.remove('active'));
    document.querySelectorAll('[data-mading-nav]').forEach(n => n.classList.add('active'));
    if (madingCloudAktif()) muatMadingCloud(false);
    else renderMading();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

(function pasangPerisaiMading() {
    if (window.__MADING_PERISAI_AKTIF) return; // anti pemuatan dobel
    window.__MADING_PERISAI_AKTIF = true;
    document.addEventListener('click', (e) => {
        const nav = e.target.closest('.nav-item, .bottom-nav-item');
        if (!nav || nav.hasAttribute('data-mading-nav')) return;
        // 1) Pulihkan halaman lain persis seperti sebelum mading dibuka
        document.querySelectorAll('[data-mading-tertutup]').forEach(el => {
            el.style.display = el.dataset.madingPrevDisplay || '';
            el.classList.remove('hidden');
            delete el.dataset.madingTertutup;
        });
        // 2) Tutup mading
        const p = document.getElementById('page-mading');
        if (p) {
            p.classList.add('hidden');
            p.style.display = 'none';
            p.classList.remove('mading-aktif');
        }
        document.querySelectorAll('[data-mading-nav]').forEach(n => n.classList.remove('active'));
    }, true); // capture: berjalan sebelum handler nav milik app
})();

// ---------------- PENJAGA BOUNTY (v1.4) ----------------
// Lapis terakhir: tiap 2 dtk verifikasi nilai SEMUA badge/chip bounty.
// Nilai kebenaran diambil dari atribut data (bukan dari tampilan), jadi
// pemulihan selalu tepat. Bila ada skrip asing menimpa -> pulihkan + catat.
let madingPerbaikanBounty = 0;

function pulihkanBountyMading(el, real) {
    const angka = el.querySelector('.mading-bounty-nilai, .mading-chip-nilai');
    if (angka) { angka.textContent = real; return; }
    // struktur hilang (ditimpa utuh oleh skrip asing) -> bangun ulang
    const chip = el.classList.contains('mading-chip');
    el.textContent = '';
    const ikon = document.createElement('span');
    ikon.className = chip ? 'mading-chip-ikon' : 'mading-bounty-ikon';
    ikon.textContent = '💎';
    const ang = document.createElement('span');
    ang.className = chip ? 'mading-chip-nilai' : 'mading-bounty-nilai';
    ang.textContent = real;
    el.appendChild(ikon);
    el.appendChild(document.createTextNode(' '));
    el.appendChild(ang);
}

function periksaBountyMading() {
    try {
        document.querySelectorAll('.mading-bounty[data-bounty-real], #madingPilihBounty [data-bounty]').forEach(el => {
            const real = el.getAttribute('data-bounty-real') || el.getAttribute('data-bounty');
            if (real == null) return;
            const kini = (el.textContent || '').replace(/\s+/g, ' ').trim();
            const benar = ('💎 ' + real).replace(/\s+/g, ' ').trim();
            if (kini !== benar) {
                madingPerbaikanBounty++;
                console.warn('[Mading v1.4] ⚠️ Nilai bounty DITIMPA skrip asing: "' + kini +
                    '" -> dipulihkan ke "' + benar + '" (perbaikan ke-' + madingPerbaikanBounty +
                    '). Bila pesan ini berulang terus, screenshot console & laporkan!');
                pulihkanBountyMading(el, real);
            }
        });
    } catch (e) { /* aman */ }
}

// ---------------- INISIALISASI ----------------
(function madingInit() {
    // ANTI-DOBEL: mading.js yang dimuat dua kali membuat dua mesin + dua
    // interval Mentor AI -> perilaku aneh (termasuk permata berkurang ganda).
    if (window.__MADING_MESIN_AKTIF) {
        console.warn('[Mading] mading.js dilemuat LEBIH DARI SEKALI — salinan tambahan DIABAIKAN. ' +
            'Hapus tag <script src="js/mading.js"> yang dobel di index.html.');
        return;
    }
    window.__MADING_MESIN_AKTIF = true;
    muatMading();
    window.addEventListener('trancension:auth-ready', () => {
        muatMadingCloud(false);
    });
    setInterval(prosesAntrianAI, 4000); // cek antrean Mentor AI tiap 4 dtk (aman dari refresh)
    prosesAntrianAI();
    setInterval(periksaBountyMading, 2000); // v1.4: penjaga bounty — verifikasi tiap 2 dtk
    periksaBountyMading();
    console.log('%c📢 Mading Trancension v2.0 siap! (Supabase Multiplayer + penjaga bounty + efek ketik)', 'color:#2563EB;font-weight:bold');
})();