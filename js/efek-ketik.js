// ============================================================
// EFEK KETIK v1.0 — TEKS MUNCUL KATA DEMI KATA (gaya ChatGPT)
// Trancension Academy — Tutor AI Bisnis Digital & Mentor AI Mading.
//
// Cara pakai cepat:
//   1) Manual (paling rapi)  : di tutor.js, ganti `el.textContent = jawaban`
//      menjadi              : EfekKetik.ketik(el, jawaban);
//   2) Otomatis (tanpa edit tutor.js):
//        EfekKetik.pasangOtomatis({
//            wadah: '#page-tutor',
//            pemilihPesanAI: '.pesan-ai',   // selector paragraf/gelembung jawaban AI
//            minKarakter: 30
//        });
//
// Muat file ini SEBELUM mading.js (dan sebelum tutor.js memakainya).
// Tanpa dependensi. Aman dimuat di semua halaman.
// ============================================================

(function () {
    if (window.__EFEK_KETIK_AKTIF) {
        console.warn('[EfekKetik] efek-ketik.js dimuat lebih dari sekali — salinan tambahan DIABAIKAN.');
        return;
    }
    window.__EFEK_KETIK_AKTIF = true;

    // ---------------- KONFIGURASI DEFAULT ----------------
    const DEFAULT = {
        mode: 'teks',        // 'teks' = tulis via textContent (paling aman)
                             // 'html' = escape dulu, lalu \n jadi <br> (aman dari injeksi)
        msPerKata: 55,       // kecepatan dasar antar kata (ms)
        jedaTanda: 240,      // jeda ekstra setelah akhir kalimat ( . ! ? … )
        jedaKoma: 110,       // jeda ekstra setelah tanda ( , ; : )
        jedaBaris: 320,      // jeda ekstra saat pindah baris
        jedaAwal: 160,       // jeda sebelum kata pertama (kesan "sedang berpikir")
        adaptif: true,       // jawaban panjang otomatis dipercepat sedikit
        kursor: true,        // kursor berkedip selama mengetik
        preOtomatis: true,   // mode 'teks': pasang class pre-wrap agar baris baru tampil
        autoGulir: true,     // wadah chat ikut menggulir ke bawah selama mengetik
        gulirWadah: null,    // paksa wadah gulir (elemen / selector) — kosong = deteksi otomatis
        klikSelesai: true    // klik/ketuk elemen = teks langsung tampil penuh
    };
    const KELAS_KURSOR = 'efek-ketik-kursor';
    const KELAS_PRE = 'efek-ketik-pre';

    // ---------------- UTIL ----------------
    function esc(t) {
        return String(t)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    // Pecah teks jadi token: ["Halo ", "dunia,", "\n", ...]
    // Spasi menempel pada kata di depannya agar ritme tetap stabil.
    function pecahToken(teks) {
        return teks.match(/\S+\s*|\s+/g) || [];
    }

    function pastikanCss() {
        try {
            if (document.getElementById('efekKetikCss')) return;
            const st = document.createElement('style');
            st.id = 'efekKetikCss';
            st.textContent =
                '.' + KELAS_KURSOR + '{display:inline-block;width:.55em;color:currentColor;opacity:.85;' +
                'animation:efekKetikKedip .9s steps(1,end) infinite}' +
                '@keyframes efekKetikKedip{50%{opacity:0}}' +
                '.' + KELAS_PRE + '{white-space:pre-wrap}';
            (document.head || document.documentElement).appendChild(st);
        } catch (e) { /* lingkungan tanpa DOM penuh — abaikan */ }
    }

    function cariWadahGulir(el, o) {
        if (o.gulirWadah) {
            try { return typeof o.gulirWadah === 'string' ? document.querySelector(o.gulirWadah) : o.gulirWadah; }
            catch (e) { return null; }
        }
        try {
            let n = el.parentElement;
            while (n) {
                let oy = '';
                if (typeof getComputedStyle === 'function') oy = (getComputedStyle(n).overflowY || '');
                else if (n.style && n.style.overflowY) oy = n.style.overflowY;
                if (/(auto|scroll)/.test(oy) && n.scrollHeight > n.clientHeight + 4) return n;
                n = n.parentElement;
            }
        } catch (e) { /* aman */ }
        return null;
    }

    function buatKursor() {
        const s = document.createElement('span');
        s.className = KELAS_KURSOR;
        s.textContent = '▍';
        return s;
    }

    // ---------------- INTI ----------------
    function ketik(el, teks, opsi) {
        const o = Object.assign({}, DEFAULT, opsi || {});
        pastikanCss();

        if (!el) {
            console.warn('[EfekKetik] ketik(): elemen tujuan kosong — dilewati.');
            return null;
        }
        // Anti dobel: kalau elemen ini sedang dianimasikan, hentikan dulu.
        if (el.__efekKetik && el.__efekKetik.sedangJalan) el.__efekKetik.batal();

        const semua = pecahToken(String(teks == null ? '' : teks));
        const jumlahKata = semua.reduce((n, t) => n + (/^\S/.test(t) ? 1 : 0), 0);
        const faktor = o.adaptif ? Math.min(1, Math.max(0.35, 120 / Math.max(1, jumlahKata))) : 1;
        const modeHTML = (o.mode === 'html');
        let selesai = false, i = 0, buffer = '', timer = null, penyelesai = null;
        const janji = new Promise(r => { penyelesai = r; });

        const wadahGulir = o.autoGulir ? cariWadahGulir(el, o) : null;
        if (!modeHTML && o.preOtomatis && el.classList) {
            try { el.classList.add(KELAS_PRE); } catch (e) { /* aman */ }
        }

        // Bersihkan isi lama & siapkan penampung teks + kursor
        try { el.textContent = ''; } catch (e) { /* aman */ }
        const nodeTeks = modeHTML ? null : document.createTextNode('');
        if (nodeTeks) { try { el.appendChild(nodeTeks); } catch (e) { /* aman */ } }
        const kursor = o.kursor ? buatKursor() : null;
        if (kursor) { try { el.appendChild(kursor); } catch (e) { /* aman */ } }

        function tulis(token) {
            if (modeHTML) {
                const m = token.match(/^\S+/);
                const kata = m ? m[0] : '';
                const sisa = token.slice(kata.length);
                buffer += esc(kata) + sisa.replace(/\n/g, '<br>');
                try { el.innerHTML = buffer; } catch (e) { /* aman */ }
                if (kursor) { try { el.appendChild(kursor); } catch (e) { /* aman */ } }
            } else {
                buffer += token;
                nodeTeks.data = buffer;
            }
            if (wadahGulir) {
                try {
                    const sisaBawah = wadahGulir.scrollHeight - wadahGulir.scrollTop - wadahGulir.clientHeight;
                    if (sisaBawah < 160) wadahGulir.scrollTop = wadahGulir.scrollHeight; // hanya bila user memang di bawah
                } catch (e) { /* aman */ }
            }
        }

        function jedaToken(token) {
            let t = o.msPerKata * faktor;
            const m = token.match(/^\S+/);
            const kata = m ? m[0] : '';
            if (/\n/.test(token)) t += o.jedaBaris;
            else if (/[.!?…]['")\]]*$/.test(kata)) t += o.jedaTanda;
            else if (/[,:;]['")\]]*$/.test(kata)) t += o.jedaKoma;
            return t * (0.75 + Math.random() * 0.5); // getar kecil agar terasa hidup
        }

        function akhiri(status) {
            if (selesai) return;
            selesai = true;
            if (timer) { clearTimeout(timer); timer = null; }
            try { if (kursor && kursor.parentElement) kursor.parentElement.removeChild(kursor); } catch (e) { /* aman */ }
            try { el.removeEventListener('click', langsungPenuh); } catch (e) { /* aman */ }
            if (penyelesai) penyelesai({ status: status, teks: String(teks == null ? '' : teks) });
        }

        function langsungPenuh() {
            if (selesai) return;
            while (i < semua.length) tulis(semua[i++]);
            akhiri('dipaksa');
        }

        function langkah() {
            if (selesai) return;
            if (i >= semua.length) { akhiri('selesai'); return; }
            tulis(semua[i]);
            const jeda = jedaToken(semua[i]);
            i++;
            timer = setTimeout(langkah, jeda);
        }

        if (o.klikSelesai) { try { el.addEventListener('click', langsungPenuh); } catch (e) { /* aman */ } }

        const kontrol = {
            janji: janji,
            get sedangJalan() { return !selesai; },
            batal: function () { akhiri('dibatalkan'); },
            selesaikanSekarang: langsungPenuh
        };
        el.__efekKetik = kontrol;

        if (!semua.length) { akhiri('selesai'); return kontrol; }
        timer = setTimeout(langkah, o.jedaAwal);
        return kontrol;
    }

    // ---------------- MODE OTOMATIS (halaman Tutor AI tanpa edit tutor.js) ----------------
    function pasangOtomatis(konfig) {
        const k = Object.assign({
            wadah: '#page-tutor',   // elemen/selector area chat tutor
            pemilihPesanAI: '',     // selector pesan/paragraf jawaban AI (sangat disarankan)
            selTeks: '',            // opsional: selector paragraf teks DI DALAM pesan AI
            minKarakter: 1,         // pesan lebih pendek dari ini tidak dianimasikan
            opsiKetik: {}           // opsi tambahan untuk ketik()
        }, konfig || {});

        if (typeof MutationObserver === 'undefined') {
            console.warn('[EfekKetik] MutationObserver tidak tersedia — pasangOtomatis dilewati.');
            return null;
        }
        const wadah = (typeof k.wadah === 'string') ? document.querySelector(k.wadah) : k.wadah;
        if (!wadah) {
            console.warn('[EfekKetik] Wadah tidak ditemukan:', k.wadah, '— pasangOtomatis batal.');
            return null;
        }

        function animasikan(target) {
            if (!target || target.nodeType !== 1) return;
            if (target.getAttribute && target.getAttribute('data-efek-ketik')) return; // sudah diproses
            if (target.setAttribute) target.setAttribute('data-efek-ketik', '1');
            const teks = String(target.textContent == null ? '' : target.textContent).trim();
            if (teks.length < k.minKarakter) return; // pesan pendek (mis. "Mengetik...") dibiarkan
            if (target.children && target.children.length > 0) {
                console.warn('[EfekKetik] Elemen pesan AI berisi elemen lain — arahkan pemilihPesanAI/selTeks ke paragraf teksnya. Dilewati:', target);
                return;
            }
            EfekKetik.ketik(target, teks, k.opsiKetik);
        }

        function prosesPenambahan(node) {
            if (!node || node.nodeType !== 1) return;
            let daftar = [];
            if (k.pemilihPesanAI) {
                try {
                    if (node.matches && node.matches(k.pemilihPesanAI)) daftar.push(node);
                    else if (node.querySelectorAll) daftar = Array.prototype.slice.call(node.querySelectorAll(k.pemilihPesanAI));
                } catch (e) { return; }
            } else {
                daftar = [node];
            }
            daftar.forEach(t => {
                let target = t;
                if (k.selTeks && t.querySelector) {
                    try { target = t.querySelector(k.selTeks) || t; } catch (e) { /* pakai t */ }
                }
                animasikan(target);
            });
        }

        const mo = new MutationObserver(daftarMutasi => {
            (daftarMutasi || []).forEach(m => {
                if (m.type === 'childList' && m.addedNodes) {
                    Array.prototype.forEach.call(m.addedNodes, prosesPenambahan);
                }
            });
        });
        try { mo.observe(wadah, { childList: true, subtree: true }); }
        catch (e) { console.warn('[EfekKetik] Gagal mengamati wadah:', e && e.message); return null; }

        console.log('[EfekKetik] Mode otomatis aktif pada:', k.wadah);
        return mo;
    }

    // ---------------- PUBLIKASI ----------------
    const EfekKetik = {
        __versi: '1.0',
        ketik: ketik,
        pasangOtomatis: pasangOtomatis
    };
    window.EfekKetik = EfekKetik;
    console.log('%c⌨️ EfekKetik v1.0 aktif — teks AI muncul kata demi kata. Pakai: EfekKetik.ketik(el, teks)', 'color:#a78bfa;font-weight:bold');
})();
