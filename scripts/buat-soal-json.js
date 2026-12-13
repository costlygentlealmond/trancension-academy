#!/usr/bin/env node
// ============================================================
// BUAT-SOAL-JSON — Trancension Academy (TAHAP 1: data soal eksternal)
// ============================================================
// Mengubah file data JS (js/quiz-data.js, js/tutor-data.js) menjadi
// data/soal.json — sumber data tunggal yang nantinya tinggal dipindah
// ke backend (Tahap 2) tanpa mengubah logika game.
//
// PAKAI:
//   node buat-soal-json.js <quiz-data.js> [tutor-data.js] [opsi]
//
// CONTOH (dari folder proyek):
//   node scripts/buat-soal-json.js js/quiz-data.js
//   node scripts/buat-soal-json.js js/quiz-data.js js/tutor-data.js
//   node scripts/buat-soal-json.js js/quiz-data.js -o data/soal.json
//
// OPSI:
//   -o <path>        lokasi keluaran (default: data/soal.json)
//   --kuis <NAMA>    paksa pakai variabel tertentu sebagai data kuis
//                    (mis. --kuis QUIZ_DATA)
//   --tutor <NAMA>   paksa pakai variabel tertentu sebagai data tutor
//
// CARA KERJA:
//   File JS dijalankan di kotak pasir (vm) Node — aman, tidak ada
//   akses jaringan/file — lalu semua variabel data level atas
//   (const/let/var/window.X) dikumpulkan. Variabel yang berisi
//   paket kuis (punya array "questions") otomatis dipilih sebagai
//   data "kuis"; variabel data terbesar dari tutor-data.js menjadi
//   data "tutor".
// ============================================================

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

// ---------- util ----------
function objekBiasa(x) {
    return Object.prototype.toString.call(x) === '[object Object]';
}

function matikan(pesan) {
    console.error('[buat-soal-json] GAGAL: ' + pesan);
    process.exit(1);
}

// Kumpulkan nama kandidat variabel data level atas dari teks sumber.
function kandidatNama(teks) {
    const nama = [];
    const tambah = (n) => { if (n && !nama.includes(n)) nama.push(n); };

    const polaDeklarasi = /(?:^|\n)[ \t]*(?:const|let|var)[ \t]+([A-Za-z_$][\w$]*)[ \t]*=/g;
    const polaWindow = /(?:^|\n)[ \t]*window\.([A-Za-z_$][\w$]*)[ \t]*=/g;
    let m;
    while ((m = polaDeklarasi.exec(teks)) !== null) tambah(m[1]);
    while ((m = polaWindow.exec(teks)) !== null) tambah(m[1]);
    return nama;
}

// Jalankan satu file JS di kotak pasir, kembalikan peta nama -> nilai.
function jalankanFile(jalur) {
    const teks = fs.readFileSync(jalur, 'utf8');
    const namaKandidat = kandidatNama(teks);

    const kodeKumpul = namaKandidat.map((n) => {
        return `    try { var __v = (typeof ${n} !== 'undefined') ? ${n} : undefined;` +
               ` if ((__v === undefined || __v === null) && window.${n} !== undefined) __v = window.${n};` +
               ` hasil[${JSON.stringify(n)}] = __v; } catch (e) {}`;
    }).join('\n');

    const skrip = teks + '\n;(function(){ var hasil = {};\n' + kodeKumpul +
        '\n    __KUMPUL__(hasil);\n})();';

    const sandbox = { window: {}, __KUMPUL__: null };
    let terkumpul = null;
    sandbox.__KUMPUL__ = function (hasil) { terkumpul = hasil; };

    try {
        vm.runInNewContext(skrip, sandbox, { filename: path.basename(jalur), timeout: 8000 });
    } catch (e) {
        matikan(`"${jalur}" tidak bisa dijalankan di kotak pasir → ${e.message}. ` +
            'Pastikan file itu hanyalah DATA (bukan kode yang menyentuh document/fetch).');
    }

    // var/implicit global juga menempel di global kotak pasir — tambahkan
    Object.keys(sandbox).forEach((k) => {
        if (k === 'window' || k === '__KUMPUL__') return;
        if (terkumpul && terkumpul[k] === undefined) terkumpul[k] = sandbox[k];
    });
    if (sandbox.window && typeof sandbox.window === 'object') {
        Object.keys(sandbox.window).forEach((k) => {
            if (terkumpul && terkumpul[k] === undefined) terkumpul[k] = sandbox.window[k];
        });
    }

    // Buang nilai kosong / fungsi
    const keluar = {};
    Object.keys(terkumpul || {}).forEach((k) => {
        const v = terkumpul[k];
        if (v === undefined || v === null || typeof v === 'function') return;
        keluar[k] = v;
    });
    return keluar;
}

// Hitung paket kuis & soal di dalam sebuah nilai (kedalaman apa pun).
function hitungKuis(nilai) {
    let kuis = 0, soal = 0;
    const telusuri = (node) => {
        if (Array.isArray(node)) { node.forEach(telusuri); return; }
        if (!objekBiasa(node)) return;
        if (Array.isArray(node.questions)) {
            kuis += 1;
            soal += node.questions.length;
            return;
        }
        Object.keys(node).forEach((k) => telusuri(node[k]));
    };
    telusuri(nilai);
    return { kuis, soal };
}

// Validasi minimal tiap soal; kembalikan daftar peringatan.
function validasiSoal(dataKuis) {
    const peringatan = [];
    const telusuri = (node, jalur) => {
        if (Array.isArray(node)) { node.forEach((n, i) => telusuri(n, `${jalur}[${i}]`)); return; }
        if (!objekBiasa(node)) return;
        if (Array.isArray(node.questions)) {
            node.questions.forEach((q, i) => {
                const dasar = `${jalur}.soal[${i}]`;
                if (!q || typeof q.question !== 'string' || !q.question.trim()) peringatan.push(dasar + '.question kosong');
                if (!q.options || (objekBiasa(q.options) && Object.keys(q.options).length === 0)) peringatan.push(dasar + '.options kosong');
                if (!q.correct_answer) peringatan.push(dasar + '.correct_answer kosong');
            });
            return;
        }
        Object.keys(node).forEach((k) => telusuri(node[k], jalur + '.' + k));
    };
    telusuri(dataKuis, 'kuis');
    return peringatan;
}

// ---------- argumen CLI ----------
const argv = process.argv.slice(2);
let jalurKuis = null, jalurTutor = null, keluaran = 'data/soal.json';
let paksaKuis = null, paksaTutor = null, pakaiSemua = false;

for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-o') { keluaran = argv[++i]; }
    else if (a === '--kuis') { paksaKuis = argv[++i]; }
    else if (a === '--tutor') { paksaTutor = argv[++i]; }
    else if (a === '--semua') { pakaiSemua = true; }
    else if (!jalurKuis) { jalurKuis = a; }
    else if (!jalurTutor) { jalurTutor = a; }
    else { matikan(`Argumen tidak dikenal: "${a}". Contoh: node buat-soal-json.js js/quiz-data.js -o data/soal.json`); }
}

if (!jalurKuis) {
    console.log([
        '',
        'BUAT-SOAL-JSON — ubah data kuis JS menjadi data/soal.json',
        '',
        'Pakai:  node buat-soal-json.js <quiz-data.js> [tutor-data.js] [opsi]',
        'Contoh: node buat-soal-json.js js/quiz-data.js js/tutor-data.js',
        '        node buat-soal-json.js js/quiz-data.js -o data/soal.json',
        '        node buat-soal-json.js js/quiz-data.js --semua   (ikutkan CONCENTRATIONS, QUEST_XP, dst.)',
        ''
    ].join('\n'));
    process.exit(1);
}

// ---------- proses file kuis ----------
if (!fs.existsSync(jalurKuis)) matikan(`File tidak ditemukan: ${jalurKuis}`);
const kandidatKuis = jalankanFile(jalurKuis);
const daftarKuis = Object.keys(kandidatKuis);
if (!daftarKuis.length) {
    matikan(`Tidak ada variabel data level atas yang terbaca di ${jalurKuis}. ` +
        'Pastikan file memuat mis. "const QUIZ_DATA = { ... }".');
}

let namaTerpilih = paksaKuis;
if (!namaTerpilih) {
    let skorTerbaik = -1;
    daftarKuis.forEach((n) => {
        const s = hitungKuis(kandidatKuis[n]);
        if (s.soal > skorTerbaik) { skorTerbaik = s.soal; namaTerpilih = n; }
    });
}
if (kandidatKuis[namaTerpilih] === undefined) {
    matikan(`Variabel "${namaTerpilih}" tidak ada di ${jalurKuis}. Kandidat: ${daftarKuis.join(', ')}`);
}
const dataKuis = kandidatKuis[namaTerpilih];
const statistikKuis = hitungKuis(dataKuis);
if (statistikKuis.soal === 0) {
    matikan(`Variabel "${namaTerpilih}" tidak memuat array "questions" satupun — ` +
        'bukan data kuis. Cek nama variabel atau pakai opsi --kuis NAMA.');
}

// ---------- proses file tutor (opsional) ----------
let dataTutor = null, namaTutor = null;
if (jalurTutor) {
    if (!fs.existsSync(jalurTutor)) matikan(`File tidak ditemukan: ${jalurTutor}`);
    const kandidatTutor = jalankanFile(jalurTutor);
    const daftarTutor = Object.keys(kandidatTutor);
    namaTutor = paksaTutor;
    if (!namaTutor) {
        // pilih objek biasa "terbesar" (bukan data kuis yang sama isinya)
        let ukuranTerbaik = -1;
        daftarTutor.forEach((n) => {
            const v = kandidatTutor[n];
            if (!objekBiasa(v)) return;
            const ukuran = JSON.stringify(v).length;
            if (ukuran > ukuranTerbaik) { ukuranTerbaik = ukuran; namaTutor = n; }
        });
    }
    if (namaTutor && kandidatTutor[namaTutor] !== undefined) {
        dataTutor = kandidatTutor[namaTutor];
    } else {
        console.warn(`[buat-soal-json] Peringatan: tidak ada variabel data cocok di ${jalurTutor} — kunci "tutor" dilewati. Kandidat: ${daftarTutor.join(', ') || '(kosong)'}`);
    }
}

// ---------- validasi + tulis ----------
const peringatan = validasiSoal(dataKuis);

// Data tambahan (--semua): semua konstanta data lain di file kuis,
// ditulis di bawah nama variabelnya masing-masing (dipakai loader v1.1).
const dataTambahan = {};
if (pakaiSemua) {
    daftarKuis.forEach((n) => {
        if (n === namaTerpilih) return;
        const v = kandidatKuis[n];
        if (objekBiasa(v) || Array.isArray(v)) dataTambahan[n] = v;
    });
}

const hasil = {
    versi: Object.keys(dataTambahan).length ? 2 : 1,
    diperbarui: new Date().toISOString().slice(0, 10),
    kuis: dataKuis
};
Object.keys(dataTambahan).forEach((n) => { hasil[n] = dataTambahan[n]; });
if (dataTutor) hasil.tutor = dataTutor;

fs.mkdirSync(path.dirname(path.resolve(keluaran)), { recursive: true });
fs.writeFileSync(keluaran, JSON.stringify(hasil, null, 2) + '\n', 'utf8');

// ---------- laporan ----------
console.log('============================================================');
console.log('DATA SOAL BERHASIL DIBUAT → ' + path.resolve(keluaran));
console.log('============================================================');
console.log(`Sumber kuis  : ${jalurKuis} → variabel "${namaTerpilih}"`);
if (dataTutor) console.log(`Sumber tutor : ${jalurTutor} → variabel "${namaTutor}"`);
console.log(`Statistik    : ${statistikKuis.kuis} paket kuis, ${statistikKuis.soal} soal`);
if (Object.keys(dataTambahan).length) {
    console.log(`Data tambahan (--semua): ${Object.keys(dataTambahan).join(', ')}`);
}

// Rincian per dunia (level teratas)
if (objekBiasa(dataKuis)) {
    Object.keys(dataKuis).forEach((dunia) => {
        const s = hitungKuis(dataKuis[dunia]);
        if (s.soal > 0) console.log(`  - ${dunia}: ${s.kuis} kuis, ${s.soal} soal`);
    });
}

if (daftarKuis.length > 1 && !Object.keys(dataTambahan).length) {
    const lainnya = daftarKuis.filter((n) => n !== namaTerpilih);
    console.log(`Variabel lain diabaikan: ${lainnya.join(', ')} (pakai --kuis NAMA bila salah pilih, atau --semua utk ikutkan semuanya)`);
}
if (peringatan.length) {
    console.warn(`Peringatan struktur (${peringatan.length}):`);
    peringatan.slice(0, 10).forEach((p) => console.warn('  - ' + p));
    if (peringatan.length > 10) console.warn(`  ... dan ${peringatan.length - 10} lagi`);
}
console.log('');
console.log('Langkah lanjut:');
console.log('  1. Pastikan js/soal-loader.js sudah terpasang di index.html');
console.log('     (tepat SESUDAH <script src="js/quiz-data.js">).');
console.log(`  2. Sesuaikan KONFIG.peta di js/soal-loader.js bila nama variabel bukan quizData${dataTutor ? ' / TUTOR_DATA' : ''}.`);
console.log('  3. Buka lewat server (node server.js), lalu cek console: [Soal v1.1] data/soal.json termuat.');
console.log('');