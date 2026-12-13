// ============================================================
// TRANCENSION ACADEMY — AI Tutor Bisnis Digital (tutor.js)
// [v7] Port dari mesin Streamlit (Python) ke JavaScript murni:
//      stopwords -> kata kunci -> skor relevansi -> potongan paragraf
// CATATAN JUJUR: ini retrieval-based tutor (mencari & menampilkan
// materi terbaik), bukan LLM yang merangkai kalimat sendiri.
// ============================================================

// ---------- STOPWORDS (port dari versi Python) ----------
const TUTOR_STOPWORDS = new Set([
    "yang", "dan", "di", "ke", "dari", "pada", "dengan", "untuk", "dalam",
    "adalah", "itu", "ini", "atau", "apa", "bagaimana", "mengapa",
    "sebutkan", "jelaskan", "tentang", "suatu", "sebuah", "secara",
    "merupakan", "dapat", "akan", "sebagai", "oleh", "lebih", "juga",
    "tidak", "tersebut"
]);

// ---------- DOM ----------
const tutorChatLog = document.getElementById('tutorChatLog');
const tutorForm = document.getElementById('tutorForm');
const tutorInput = document.getElementById('tutorInput');
const tutorChips = document.getElementById('tutorChips');
const tutorScope = document.getElementById('tutorScope');

// ---------- PORT LOGIKA PYTHON ----------

function bersihkanTeks(teks) {
    teks = teks.toLowerCase();
    teks = teks.replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ");
    teks = teks.replace(/\s+/g, " ");
    return teks.trim();
}

function ambilKataKunci(pertanyaan) {
    return bersihkanTeks(pertanyaan)
        .split(" ")
        .filter(k => k.length > 2 && !TUTOR_STOPWORDS.has(k));
}

function hitungRelevansi(pertanyaan, isi) {
    const kataKunci = ambilKataKunci(pertanyaan);
    if (kataKunci.length === 0) return 0;

    const teksDatabase = bersihkanTeks(isi);

    // "Counter" versi JS: frekuensi tiap kata
    const frekuensi = new Map();
    for (const kata of teksDatabase.split(' ')) {
        if (!kata) continue;
        frekuensi.set(kata, (frekuensi.get(kata) || 0) + 1);
    }

    let skor = 0;
    for (const kata of kataKunci) {
        if (frekuensi.has(kata)) {
            let jumlah = frekuensi.get(kata);
            if (jumlah > 10) jumlah = 10; // cap, sama seperti versi Python
            skor += jumlah;
        }
    }

    // Bonus jika pertanyaan muncul persis di materi
    if (teksDatabase.includes(bersihkanTeks(pertanyaan))) skor += 20;

    return skor;
}

function cariMateri(pertanyaan) {
    const scope = tutorScope ? tutorScope.value : 'all';
    const docs = (typeof KNOWLEDGE_BASE !== 'undefined' ? KNOWLEDGE_BASE : [])
        .filter(d => scope === 'all' || d.world === scope);

    return docs
        .map(d => ({ ...d, skor: hitungRelevansi(pertanyaan, d.isi) }))
        .filter(d => d.skor > 0)
        .sort((a, b) => b.skor - a.skor);
}

function ambilPotonganRelevan(pertanyaan, isi, maksimal = 1800) {
    const kataKunci = ambilKataKunci(pertanyaan);
    const paragraf = isi.split(/\n\s*\n/);

    const hasil = [];
    for (const p of paragraf) {
        const teks = bersihkanTeks(p);
        const skor = kataKunci.reduce((n, kata) => n + (teks.includes(kata) ? 1 : 0), 0);
        if (skor > 0) hasil.push({ skor, paragraf: p.trim() });
    }
    hasil.sort((a, b) => b.skor - a.skor);

    let jawaban = '';
    for (const h of hasil) {
        if (jawaban.length + h.paragraf.length <= maksimal) {
            jawaban += h.paragraf + '\n\n';
        }
    }

    if (!jawaban) jawaban = isi.slice(0, maksimal);
    return jawaban.trim();
}

// ---------- RENDER CHAT ----------

function escapeHTML(str) {
    return String(str == null ? '' : str)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function nl2br(escaped) {
    return escaped.replace(/\n/g, '<br>');
}

// ---------- FORMATTER MARKDOWN AMAN (XSS-safe) ----------
function formatInlineMarkdown(escapedLine) {
    return escapedLine
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
        .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
}

function renderTutorMarkdown(rawText) {
    const safe = escapeHTML(rawText).replace(/\r\n/g, '\n');
    const lines = safe.split('\n');
    const out = [];
    let listType = null; // 'ul' | 'ol'
    let paraBuf = [];

    const flushPara = () => {
        if (!paraBuf.length) return;
        out.push(`<p>${paraBuf.map(formatInlineMarkdown).join('<br>')}</p>`);
        paraBuf = [];
    };
    const closeList = () => {
        if (!listType) return;
        out.push(`</${listType}>`);
        listType = null;
    };

    for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) {
            flushPara();
            closeList();
            continue;
        }
        const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
            flushPara();
            closeList();
            out.push(`<h4>${formatInlineMarkdown(headingMatch[1])}</h4>`);
            continue;
        }
        const ulMatch = trimmed.match(/^[-*•]\s+(.+)$/);
        if (ulMatch) {
            flushPara();
            if (listType !== 'ul') {
                closeList();
                listType = 'ul';
                out.push('<ul>');
            }
            out.push(`<li>${formatInlineMarkdown(ulMatch[1])}</li>`);
            continue;
        }
        const olMatch = trimmed.match(/^\d+[.)]\s+(.+)$/);
        if (olMatch) {
            flushPara();
            if (listType !== 'ol') {
                closeList();
                listType = 'ol';
                out.push('<ol>');
            }
            out.push(`<li>${formatInlineMarkdown(olMatch[1])}</li>`);
            continue;
        }
        closeList();
        paraBuf.push(trimmed);
    }
    flushPara();
    closeList();
    return out.join('');
}

function stripMarkdownForTyping(rawText) {
    return String(rawText == null ? '' : rawText)
        .replace(/^#{1,3}\s+/gm, '')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/`([^`]+)`/g, '$1');
}

function worldBadge(worldId) {
    const c = (typeof CONCENTRATIONS !== 'undefined')
        ? CONCENTRATIONS.find(x => x.id === worldId) : null;
    return c ? `${c.flag} ${c.name}` : 'Materi Umum';
}

function scrollChat() {
    tutorChatLog.scrollTop = tutorChatLog.scrollHeight;
}

function addUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'msg msg-user';
    div.textContent = text; // textContent = aman dari injeksi HTML
    tutorChatLog.appendChild(div);
    scrollChat();
}

function addTutorMessage(html) {
    const div = document.createElement('div');
    div.className = 'msg msg-tutor';
    div.innerHTML = html; // html dibangun dari konten yang sudah di-escape
    tutorChatLog.appendChild(div);
    scrollChat();
    return div;
}

/**
 * Tampilkan jawaban AI Tutor dengan efek ketik kata-demi-kata +
 * formatting Markdown otomatis begitu pengetikan selesai (atau diklik).
 */
function addTutorMarkdownMessage(rawText, sourceHtml, onDone) {
    const div = document.createElement('div');
    div.className = 'msg msg-tutor';

    const body = document.createElement('div');
    body.className = 'tutor-md';
    div.appendChild(body);

    const srcEl = document.createElement('div');
    if (sourceHtml) {
        srcEl.innerHTML = sourceHtml;
        srcEl.classList.add('hidden');
        div.appendChild(srcEl);
    }

    tutorChatLog.appendChild(div);
    scrollChat();

    const finishRender = () => {
        body.classList.remove('efek-ketik-pre');
        body.innerHTML = renderTutorMarkdown(rawText);
        if (sourceHtml) srcEl.classList.remove('hidden');
        scrollChat();
        if (typeof onDone === 'function') onDone();
    };

    if (typeof EfekKetik !== 'undefined' && typeof EfekKetik.ketik === 'function') {
        const ctrl = EfekKetik.ketik(body, stripMarkdownForTyping(rawText), {
            msPerKata: 38,
            jedaTanda: 140,
            jedaKoma: 70,
            jedaBaris: 180,
            jedaAwal: 80,
            gulirWadah: tutorChatLog,
            klikSelesai: true
        });
        if (ctrl && ctrl.selesai) {
            ctrl.selesai.then(finishRender);
            return div;
        }
    }

    finishRender();
    return div;
}

function formatJawaban(doc, jawaban) {
    return `<div class="tutor-md">${renderTutorMarkdown(jawaban)}</div>
        <p class="msg-source">Sumber: ${escapeHTML(doc.nama)} • ${worldBadge(doc.world)}</p>`;
}

// ---------- SARAN FOLLOW-UP QUESTION OTOMATIS ----------
const TUTOR_ASKED_HISTORY = new Set();

function renderTutorChips(list, isFollowUp) {
    if (!tutorChips) return;
    const label = isFollowUp
        ? '<span class="w-full text-[11px] font-bold text-gray-400">💡 Pertanyaan lanjutan:</span>'
        : '';
    const cls = isFollowUp ? 'chip chip-followup' : 'chip';
    tutorChips.innerHTML = label + list.map(q =>
        `<button type="button" class="${cls}">${escapeHTML(q)}</button>`
    ).join('');
}

function generateFollowUpQuestions(pertanyaan, sumber) {
    const suggestions = [];
    const world = sumber && sumber.world ? sumber.world : (tutorScope ? tutorScope.value : 'all');
    const topicName = (sumber && sumber.nama)
        ? sumber.nama.replace(/^(Modul|Materi)\s*\d*[:\-\s]*/i, '').trim()
        : '';

    const keywords = ambilKataKunci(pertanyaan);
    const focusTerm = topicName || (keywords.length ? keywords.slice(0, 2).join(' ') : 'materi ini');

    const templates = [
        `Berikan contoh kasus nyata dari ${focusTerm}`,
        `Apa kesalahan umum pemula saat menerapkan ${focusTerm}?`,
        `Bagaimana cara mengukur keberhasilan ${focusTerm}?`
    ];

    for (const t of templates) {
        if (!TUTOR_ASKED_HISTORY.has(t.toLowerCase())) suggestions.push(t);
        if (suggestions.length >= 2) break;
    }

    // Tambahkan 1-2 topik terkait dari basis pengetahuan di dunia yang sama
    if (typeof KNOWLEDGE_BASE !== 'undefined' && Array.isArray(KNOWLEDGE_BASE)) {
        const relatedDocs = KNOWLEDGE_BASE.filter(d =>
            (world === 'all' || d.world === world) &&
            (!sumber || d.nama !== sumber.nama)
        );
        for (const doc of relatedDocs) {
            const q = `Jelaskan singkat tentang ${doc.nama}`;
            if (!TUTOR_ASKED_HISTORY.has(q.toLowerCase())) {
                suggestions.push(q);
                if (suggestions.length >= 4) break;
            }
        }
    }

    // Isi sisa slot dari saran umum bila masih kurang
    for (const fallback of TUTOR_SUGGESTIONS) {
        if (suggestions.length >= 4) break;
        if (!TUTOR_ASKED_HISTORY.has(fallback.toLowerCase()) && !suggestions.includes(fallback)) {
            suggestions.push(fallback);
        }
    }

    return suggestions.slice(0, 4);
}

function addRelatedMessages(pertanyaan, related) {
    let html = '<p class="font-bold text-sm mb-1">📚 Materi terkait:</p>';
    related.forEach(r => {
        const potongan = nl2br(escapeHTML(ambilPotonganRelevan(pertanyaan, r.isi, 800)));
        html += `
            <details class="related-details">
                <summary>${r.nama} • ${worldBadge(r.world)}</summary>
                <p class="mt-2 text-sm leading-relaxed">${potongan}</p>
            </details>`;
    });
    addTutorMessage(html);
}

// ---------- ALUR TANYA JAWAB [v8: AI-first + fallback lokal] ----------

let tutorBusy = false;
let aiAvailable = false;

// Cek status server AI (dipanggil sekali saat halaman dibuka)
async function cekStatusAI() {
    const el = document.getElementById('tutorStatus');
    try {
        const res = await fetch('/api/health');
        const data = await res.json();
        aiAvailable = data.ok && data.apiKeyTerpasang;
        if (el) {
            el.textContent = aiAvailable
                ? `🟢 Mode AI aktif (${data.model})`
                : '🟡 Server berjalan, tapi API key belum diisi di .env';
            el.classList.remove('hidden');
        }
    } catch (e) {
        // Server tidak jalan (mis. dibuka via file://) → mode offline
        if (el) {
            el.textContent = '🟡 Mode Offline — jawaban dari materi lokal';
            el.classList.remove('hidden');
        }
    }
}

// Jalur AI: kirim pertanyaan ke server → Gemini merangkai jawaban
async function tanyaAI(pertanyaan, typing) {
    const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pertanyaan })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Server error');

    typing.remove();
    const sourceHtml = (data.sumber)
        ? `<p class="msg-source">Sumber materi: ${escapeHTML(data.sumber.nama)} • ${worldBadge(data.sumber.world)} • 🤖 via ${escapeHTML(data.model)}</p>`
        : `<p class="msg-source">🤖 via ${escapeHTML(data.model)}</p>`;

    addTutorMarkdownMessage(data.jawaban, sourceHtml, () => {
        renderTutorChips(generateFollowUpQuestions(pertanyaan, data.sumber), true);
    });
}

// Jalur lokal: retrieval murni (fallback — persis perilaku lama + efek ketik & follow-up)
function jawabLokal(pertanyaan, typing) {
    if (typing && typing.remove) typing.remove();
    const hasil = cariMateri(pertanyaan);

    if (hasil.length === 0) {
        addTutorMessage(
            'Hmm, saya belum menemukan materi yang cocok untuk pertanyaan itu. 🤔<br>' +
            'Coba kata kunci yang lebih spesifik — misalnya <i>SEO</i>, <i>payment gateway</i>, <i>MVP</i>, atau <i>conversion rate</i>.'
        );
        renderTutorChips(TUTOR_SUGGESTIONS, false);
        return;
    }

    const utama = hasil[0];
    const jawaban = ambilPotonganRelevan(pertanyaan, utama.isi, 1800);
    const sourceHtml = `<p class="msg-source">Sumber: ${escapeHTML(utama.nama)} • ${worldBadge(utama.world)}</p>`;
    addTutorMarkdownMessage(jawaban, sourceHtml, () => {
        if (hasil.length > 1) addRelatedMessages(pertanyaan, hasil.slice(1, 4));
        renderTutorChips(generateFollowUpQuestions(pertanyaan, utama), true);
    });
}

function handleAsk(pertanyaan) {
    if (tutorBusy) return;
    tutorBusy = true;

    TUTOR_ASKED_HISTORY.add(pertanyaan.trim().toLowerCase());
    if (typeof window.trackDailyExplore === 'function') {
        window.trackDailyExplore();
    }

    addUserMessage(pertanyaan);
    const typing = addTutorMessage('<span class="typing">🤖 Tutor sedang berpikir…</span>');

    const selesai = () => { tutorBusy = false; };

    if (aiAvailable) {
        tanyaAI(pertanyaan, typing)
            .catch(() => jawabLokal(pertanyaan, typing)) // server AI gagal → fallback
            .finally(selesai);
    } else {
        setTimeout(() => {
            jawabLokal(pertanyaan, typing);
            selesai();
        }, 320);
    }
}

// ---------- INISIALISASI ----------

const TUTOR_SUGGESTIONS = [
    'Apa itu SEO?',
    'Apa itu payment gateway?',
    'Apa itu MVP?',
    'Apa itu conversion rate?',
    'Apa itu content pillar?'
];

(function initTutor() {
    cekStatusAI();
    renderTutorChips(TUTOR_SUGGESTIONS, false);

    tutorChips.addEventListener('click', function (e) {
        const chip = e.target.closest('.chip');
        if (!chip || tutorBusy) return;
        handleAsk(chip.textContent);
    });

    tutorForm.addEventListener('submit', function (e) {
        e.preventDefault();
        const q = tutorInput.value.trim();
        if (!q) return;
        tutorInput.value = '';
        handleAsk(q);
    });

    // Pesan sambutan
    const jumlahMateri = (typeof KNOWLEDGE_BASE !== 'undefined') ? KNOWLEDGE_BASE.length : 0;
    addTutorMessage(
        `Halo! 👋 Saya <b>AI Tutor Bisnis Digital</b>.<br>` +
        `Tanyakan apa saja seputar materi belajar — saya menjawab dari <b>${jumlahMateri} dokumen</b> basis pengetahuan lokal &amp; AI. Klik gelembung saat mengetik untuk langsung menampilkan teks penuh. 📚`
    );
})();

// Jembatan dari Modal Kuis ("Tanya AI Tutor tentang soal ini")
window.askTutorQuestion = function (pertanyaan, world) {
    if (!pertanyaan) return;
    if (tutorScope && world && Array.from(tutorScope.options).some(o => o.value === world)) {
        tutorScope.value = world;
    }
    if (tutorBusy) {
        if (tutorInput) { tutorInput.value = pertanyaan; tutorInput.focus(); }
        return;
    }
    handleAsk(pertanyaan);
};