// ============================================================
// RAG "OTAK" BERSAMA (api/_rag.js)
// Dipakai oleh api/tutor.js (produksi Vercel) DAN server.js (lokal).
// File berawalan "_" tidak dijadikan endpoint oleh Vercel.
// ============================================================

const { KNOWLEDGE_BASE } = require('../js/tutor-data.js');

const MODEL = 'gemini-2.0-flash';

// ---------- Cek kunci ----------
function apiKeyTerpasang() {
    const k = process.env.GEMINI_API_KEY;
    return Boolean(k) && !k.includes('paste_kunci');
}

// ---------- RETRIEVAL (port dari Streamlit-mu) ----------
const STOPWORDS = new Set([
    "yang","dan","di","ke","dari","pada","dengan","untuk","dalam","adalah",
    "itu","ini","atau","apa","bagaimana","mengapa","sebutkan","jelaskan",
    "tentang","suatu","sebuah","secara","merupakan","dapat","akan","sebagai",
    "oleh","lebih","juga","tidak","tersebut"
]);

function bersihkanTeks(teks) {
    return teks.toLowerCase()
        .replace(/[^a-zA-ZÀ-ÿ0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function ambilKataKunci(pertanyaan) {
    return bersihkanTeks(pertanyaan).split(" ")
        .filter(k => k.length > 2 && !STOPWORDS.has(k));
}

function hitungRelevansi(pertanyaan, isi) {
    const kataKunci = ambilKataKunci(pertanyaan);
    if (kataKunci.length === 0) return 0;

    const teksDb = bersihkanTeks(isi);
    const frekuensi = new Map();
    for (const k of teksDb.split(' ')) {
        if (k) frekuensi.set(k, (frekuensi.get(k) || 0) + 1);
    }

    let skor = 0;
    for (const k of kataKunci) {
        if (frekuensi.has(k)) skor += Math.min(frekuensi.get(k), 10);
    }
    if (teksDb.includes(bersihkanTeks(pertanyaan))) skor += 20;
    return skor;
}

function cariMateri(pertanyaan) {
    return KNOWLEDGE_BASE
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
        const skor = kataKunci.reduce((n, k) => n + (teks.includes(k) ? 1 : 0), 0);
        if (skor > 0) hasil.push({ skor, paragraf: p.trim() });
    }
    hasil.sort((a, b) => b.skor - a.skor);

    let jawaban = '';
    for (const h of hasil) {
        if (jawaban.length + h.paragraf.length <= maksimal) jawaban += h.paragraf + "\n\n";
    }
    if (!jawaban) jawaban = isi.slice(0, maksimal);
    return jawaban.trim();
}

// ---------- GENERATION ----------
function bangunPrompt(pertanyaan, konteks) {
    return `Kamu adalah "AI Tutor" Trancension Academy, platform pembelajaran bisnis digital bergaya game.

ATURAN WAJIB:
1. Jawab HANYA berdasarkan KONTEKS MATERI di bawah. Jika konteks tidak memuat jawabannya, katakan dengan jujur bahwa materi itu belum tersedia, lalu sarankan topik yang tersedia (SEO, Content Marketing, Digital Advertising, Sistem Pembayaran, Wealthtech, Regtech, Lean Startup, Business Model Canvas, Metrik Bisnis).
2. Bahasa Indonesia, ramah dan memotivasi, maksimal ±150 kata.
3. Gunakan analogi sederhana bila membantu pemahaman.
4. JANGAN mengarang fakta di luar konteks.

KONTEKS MATERI:
"""
 ${konteks}
"""

PERTANYAAN SISWA: ${pertanyaan}`;
}

/**
 * Alur lengkap: retrieve -> prompt -> Gemini.
 * Melempar Error dengan pesan ramah jika gagal.
 * @returns {Promise<{jawaban: string, sumber: {nama:string, world:string}|null}>}
 */
async function prosesTutor(pertanyaan) {
    // TAHAP 1: cari materi paling relevan
    const hasil = cariMateri(pertanyaan);
    let konteks = '(Tidak ada materi yang cocok di basis pengetahuan.)';
    let sumber = null;
    if (hasil.length > 0) {
        sumber = { nama: hasil[0].nama, world: hasil[0].world };
        konteks = ambilPotonganRelevan(pertanyaan, hasil[0].isi, 1800);
    }

    // TAHAP 2: minta Gemini merangkai jawaban dari konteks
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{ parts: [{ text: bangunPrompt(pertanyaan, konteks) }] }],
            generationConfig: { temperature: 0.7, maxOutputTokens: 512 }
        })
    });

    if (!response.ok) {
        const errText = await response.text();
        console.error('Gemini error:', response.status, errText);
        if (response.status === 429) throw new Error('Kuota API sedang habis. Coba lagi beberapa saat.');
        if (response.status === 400 || response.status === 403) throw new Error('API key tidak valid. Periksa GEMINI_API_KEY.');
        throw new Error(`Gagal menghubungi layanan AI (status ${response.status}).`);
    }

    const data = await response.json();
    const jawaban = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!jawaban) throw new Error('AI tidak mengembalikan jawaban.');

    return { jawaban: jawaban.trim(), sumber };
}

module.exports = { MODEL, apiKeyTerpasang, prosesTutor };