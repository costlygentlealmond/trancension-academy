// ============================================================
// SOAL LOADER — Trancension Academy (TAHAP 1: data soal eksternal)
// Versi 1.1 — file ini TIDAK butuh library apa pun.
// ============================================================
// TUGAS:
//   Menarik data soal dari data/soal.json (via fetch) lalu
//   MENGABUNGKANNYA ke variabel global data yang sudah dipakai
//   app.js/tutor.js (quizData, CONCENTRATIONS, dst.) secara
//   IN-PLACE: referensi objeknya tidak diganti, hanya ISINYA yang
//   diperbarui — sehingga app.js/tutor.js TIDAK PERLU DIUBAH.
//
// CARA PAKAI (di index.html, urutan penting):
//   <script src="js/quiz-data.js"></script>   <- TETAP ADA (fallback aman)
//   <script src="js/soal-loader.js"></script> <- BARU, tepat sesudahnya
//
// KONFIG SUDAH DICOCOKKAN DGN PROYEK INI (v1.1):
//   js/quiz-data.js memuat const quizData (15 kuis), CONCENTRATIONS,
//   QUEST_XP, SKILL_PILLARS, QUEST_SKILL_MAP — semua dipetakan di
//   KONFIG.peta bawah. Bila suatu saat nama variabel berubah,
//   cukup sesuaikan peta itu.
//
// YANG AMAN DIJAMIN:
//   - Bila fetch gagal (dibuka via file://, JSON belum ada, atau
//     koneksi putus) -> game TETAP JALAN dengan data dari
//     quiz-data.js; hanya muncul peringatan di console.
//   - Bila quiz-data.js tidak termuat pun, loader membuat global
//     baru dari JSON, jadi data tetap hidup.
//
// API di console (untuk pengembangan):
//   SOAL_LOADER.info()        -> status pemuatan terakhir
//   SOAL_LOADER.muatUlang()   -> tarik ulang data/soal.json TANPA
//                                reload halaman (setelah edit JSON)
//   window.SOAL_DATA          -> isi data kuis yang sedang aktif
//   window.SOAL_SIAP          -> Promise status muat (resolve, tidak pernah reject)
//   event 'soal:siap' / 'soal:gagal' -> dispatch di window dgn detail
// ============================================================

(function () {
    'use strict';

    // --- Anti dobel: bila loader sudah jalan, jangan pasang dua kali ---
    if (window.__SOAL_LOADER_AKTIF__) {
        console.warn('[Soal] soal-loader.js terdeteksi sudah aktif — pemasangan kedua diabaikan.');
        return;
    }
    window.__SOAL_LOADER_AKTIF__ = true;

    var VERSI = '1.1';

    // ============================================================
    // KONFIG — sesuaikan di sini
    // ============================================================
    var KONFIG = {
        // Lokasi file JSON relatif terhadap index.html
        sumberJson: 'data/soal.json',

        // Peta data: kunci di soal.json -> nama variabel global tujuan.
        // Dicocokkan dgn js/quiz-data.js asli (v1.1): quizData = inti soal,
        // CONCENTRATIONS = peta dunia/quest, QUEST_XP = reward XP,
        // SKILL_PILLARS & QUEST_SKILL_MAP = sistem skill.
        // 'tutor' menunggu kunci JSON "tutor" (dari tutor-data.js, opsional;
        // bila belum ada di soal.json, entri ini diabaikan diam-diam).
        peta: [
            { kunci: 'kuis',            namaGlobal: ['quizData'] },
            { kunci: 'CONCENTRATIONS',  namaGlobal: ['CONCENTRATIONS'] },
            { kunci: 'QUEST_XP',        namaGlobal: ['QUEST_XP'] },
            { kunci: 'SKILL_PILLARS',   namaGlobal: ['SKILL_PILLARS'] },
            { kunci: 'QUEST_SKILL_MAP', namaGlobal: ['QUEST_SKILL_MAP'] },
            { kunci: 'tutor',           namaGlobal: ['TUTOR_DATA'] }
        ],

        // muatUlang() menambah ?t=... agar browser tidak menyajikan cache lama
        cacheBust: true,

        logAktif: true
    };

    function log() {
        if (!KONFIG.logAktif) return;
        var arg = Array.prototype.slice.call(arguments);
        console.log.apply(console, ['[Soal v' + VERSI + ']'].concat(arg));
    }
    function peringatkan() {
        var arg = Array.prototype.slice.call(arguments);
        console.warn.apply(console, ['[Soal v' + VERSI + ']'].concat(arg));
    }

    // --- Utilitas dasar ---
    function objekBiasa(x) {
        return Object.prototype.toString.call(x) === '[object Object]';
    }
    function salinDalam(x) {
        // Salinan utuh utk data JSON (aman: JSON murni)
        return JSON.parse(JSON.stringify(x));
    }

    // Gabungkan sumber KE DALAM target tanpa mengganti referensi target.
    // - array vs array   -> isi diganti utuh secara in-place (panjang ikut
    //                       menyesuaikan: hapus dunia di JSON = benar-benar hilang)
    // - object vs object -> telusuri lebih dalam (in-place)
    // - skalar / campuran-> nilai target diganti nilai sumber
    function gabungDalam(target, sumber) {
        Object.keys(sumber).forEach(function (k) {
            var s = sumber[k];
            if (Array.isArray(target[k]) && Array.isArray(s)) {
                var t = target[k];
                t.length = s.length;
                for (var i = 0; i < s.length; i++) t[i] = s[i];
            } else if (objekBiasa(target[k]) && objekBiasa(s)) {
                gabungDalam(target[k], s);
            } else {
                target[k] = s;
            }
        });
        return target;
    }

    // Ambil referensi global walau dideklarasikan dgn const/let (tidak
    // menempel di window) — lewat indirect eval di lingkup global.
    function ambilRefGlobal(nama) {
        try {
            if (window[nama] !== undefined && window[nama] !== null) return window[nama];
        } catch (e) { /* abaikan */ }
        try {
            var ref = (0, eval)('(' + nama + ')');
            if (ref !== undefined && ref !== null) return ref;
        } catch (e) { /* nama belum ada — wajar */ }
        return undefined;
    }

    // ============================================================
    // VALIDASI + STATISTIK — jalan di atas data kuis apa pun bentuknya
    // ============================================================
    function periksaData(sumberData) {
        var statistik = { dunia: 0, kuis: 0, soal: 0 };
        var peringatan = [];

        statistik.dunia = Object.keys(sumberData).length;

        function telusuriKuis(node, jalur) {
            if (!objekBiasa(node) && !Array.isArray(node)) return;
            if (Array.isArray(node.questions)) {
                // node = satu paket kuis
                statistik.kuis += 1;
                statistik.soal += node.questions.length;
                node.questions.forEach(function (q, i) {
                    if (!q || typeof q.question !== 'string' || !q.question.trim()) {
                        peringatan.push(jalur + '.soal[' + i + '].question kosong/tidak ada');
                    }
                    if (!q.options || (objekBiasa(q.options) && Object.keys(q.options).length === 0)) {
                        peringatan.push(jalur + '.soal[' + i + '].options kosong/tidak ada');
                    }
                    if (!q.correct_answer) {
                        peringatan.push(jalur + '.soal[' + i + '].correct_answer kosong/tidak ada');
                    }
                });
                return;
            }
            Object.keys(node).forEach(function (k) {
                telusuriKuis(node[k], jalur + '.' + k);
            });
        }
        Object.keys(sumberData).forEach(function (k) {
            telusuriKuis(sumberData[k], k);
        });

        return { statistik: statistik, peringatan: peringatan };
    }

    // ============================================================
    // MUAT + GABUNG
    // ============================================================
    var muatKe = 0;

    function muat(alasan) {
        muatKe += 1;
        var url = KONFIG.sumberJson;
        if (KONFIG.cacheBust && alasan !== 'boot') {
            url += (url.indexOf('?') === -1 ? '?' : '&') + 't=' + Date.now();
        }
        var mulai = (window.performance && performance.now) ? performance.now() : Date.now();

        return fetch(url, { cache: 'no-store' })
            .then(function (res) {
                if (!res.ok) {
                    throw new Error('HTTP ' + res.status + ' untuk ' + url);
                }
                return res.text();
            })
            .then(function (teks) {
                var data;
                try {
                    data = JSON.parse(teks);
                } catch (e) {
                    throw new Error('JSON tidak valid di ' + url + ' → ' + e.message);
                }

                var ringkasanDipakai = [];
                KONFIG.peta.forEach(function (entri) {
                    var isi = data[entri.kunci];
                    if (isi === undefined && entri.kunci === 'kuis' && objekBiasa(data)) {
                        // Toleransi: JSON tanpa pembungkus "kuis" — pakai seluruh isinya
                        isi = data;
                        peringatkan('soal.json tidak punya kunci "' + entri.kunci + '" — seluruh isi JSON dipakai sebagai data kuis.');
                    }
                    if (!isi || typeof isi !== 'object') return; // kunci belum ada -> lewati diam-diam

                    var hasilPeriksa = periksaData(isi);
                    hasilPeriksa.peringatan.forEach(function (p) { peringatkan('Struktur:', p); });

                    var namaTertaut = [];
                    entri.namaGlobal.forEach(function (nama) {
                        var ref = ambilRefGlobal(nama);
                        if (objekBiasa(ref) || Array.isArray(ref)) {
                            // Global SUDAH ADA (dari quiz-data.js) -> gabung in-place,
                            // referensi tetap -> app.js yang sudah memegang referensi
                            // otomatis melihat data baru.
                            gabungDalam(ref, salinDalam(isi));
                            namaTertaut.push(nama + ' (digabung)');
                        } else {
                            // Global BELUM ADA -> buat baru di window.
                            try {
                                window[nama] = salinDalam(isi);
                                namaTertaut.push(nama + ' (dibuat)');
                            } catch (e) {
                                peringatkan('Gagal membuat global ' + nama + ':', e.message);
                            }
                        }
                    });

                    if (namaTertaut.length) {
                        var st = hasilPeriksa.statistik;
                        var info = st.kuis > 0
                            ? ' [' + st.kuis + ' kuis / ' + st.soal + ' soal]'
                            : ' (tergabung)';
                        ringkasanDipakai.push(entri.kunci + ' → ' + namaTertaut.join(', ') + info);
                    }
                    if (entri.kunci === 'kuis') window.SOAL_DATA = salinDalam(isi);
                });

                var durasi = Math.round(((window.performance && performance.now) ? performance.now() : Date.now()) - mulai);
                var detail = {
                    ok: true,
                    alasan: alasan,
                    durasiMs: durasi,
                    percobaanKe: muatKe,
                    statistik: ringkasanDipakai
                };

                if (ringkasanDipakai.length) {
                    log('data/soal.json termuat (' + durasi + ' ms) — ' + ringkasanDipakai.join(' | '));
                } else {
                    log('data/soal.json termuat, tetapi tidak ada kunci data yang dikenali (' +
                        Object.keys(data).join(', ') + '). Periksa KONFIG.peta di js/soal-loader.js.');
                    detail.ok = false;
                    detail.penyebab = 'kunci-tak-dikenali';
                }

                window.SOAL_SIAP = window.SOAL_SIAP || Promise.resolve();
                selesaiSoalSiap(detail);
                window.dispatchEvent(new CustomEvent('soal:siap', { detail: detail }));
                return detail;
            })
            .catch(function (err) {
                var detail = {
                    ok: false,
                    alasan: alasan,
                    percobaanKe: muatKe,
                    penyebab: err && err.message ? err.message : String(err)
                };
                peringatkan('GAGAL memuat ' + KONFIG.sumberJson + ' (' + detail.penyebab + ').',
                    'Game tetap jalan memakai data fallback dari file JS lama.',
                    'Petunjuk: buka lewat server (node server.js / python -m http.server),',
                    'bukan langsung via file:// — fetch() diblokir browser pada file://.');
                window.SOAL_SIAP = window.SOAL_SIAP || Promise.resolve();
                selesaiSoalSiap(detail);
                window.dispatchEvent(new CustomEvent('soal:gagal', { detail: detail }));
                return detail;
            });
    }

    // window.SOAL_SIAP: Promise yang SELALU resolve (tidak pernah reject)
    var penyelesaiSiap = null;
    window.SOAL_SIAP = new Promise(function (selesai) { penyelesaiSiap = selesai; });
    function selesaiSoalSiap(detail) {
        if (penyelesaiSiap) { penyelesaiSiap(detail); penyelesaiSiap = null; }
    }

    // ============================================================
    // API PUBLIK
    // ============================================================
    window.SOAL_LOADER = {
        __versi: VERSI,
        konfig: KONFIG,
        muatUlang: function () { return muat('muatUlang'); },
        muat: muat,
        info: function () {
            return {
                versi: VERSI,
                sumberJson: KONFIG.sumberJson,
                peta: KONFIG.peta,
                soalDataAktif: window.SOAL_DATA ? 'terpasang' : 'belum ada',
                percobaan: muatKe
            };
        }
    };

    // --- Jalan otomatis saat file termuat ---
    muat('boot');
})();