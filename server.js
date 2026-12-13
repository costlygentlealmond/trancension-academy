// ============================================================
// TRANCENSION ACADEMY — SERVER LOKAL (opsional, untuk uji coba)
// Logika RAG kini tinggal di api/_rag.js agar dipakai bersama
// oleh Vercel (produksi) dan file ini (lokal).
// Jalankan: node server.js  →  http://localhost:3000
// ============================================================

require('dotenv').config();
const express = require('express');
const { MODEL, apiKeyTerpasang, prosesTutor } = require('./api/_rag.js');

const app = express();
const PORT = 3000;

app.use(express.json());

// [KEAMANAN] Blokir akses langsung ke file sensitif
app.use((req, res, next) => {
    if (req.path === '/.env' || req.path === '/package.json' || req.path === '/server.js') {
        return res.status(403).send('Forbidden');
    }
    next();
});

// Sajikan file web statis
app.use(express.static(__dirname, { dotfiles: 'ignore' }));

app.get('/api/health', (req, res) => {
    res.json({ ok: true, model: MODEL, apiKeyTerpasang: apiKeyTerpasang() });
});

app.get('/api/config', (req, res) => {
    const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
    const configured = Boolean(
        supabaseUrl &&
        supabaseAnonKey &&
        !supabaseUrl.includes('paste_') &&
        !supabaseAnonKey.includes('paste_')
    );
    res.json({
        configured,
        supabaseUrl: configured ? supabaseUrl : '',
        supabaseAnonKey: configured ? supabaseAnonKey : ''
    });
});

app.post('/api/tutor', async (req, res) => {
    const pertanyaan = ((req.body && req.body.pertanyaan) || '').trim();
    if (!pertanyaan) return res.status(400).json({ error: 'Pertanyaan kosong.' });

    if (!apiKeyTerpasang()) {
        return res.status(500).json({ error: 'API key belum diatur. Isi file .env lalu restart server.' });
    }

    try {
        const hasil = await prosesTutor(pertanyaan);
        res.json({ mode: 'ai', model: MODEL, ...hasil });
    } catch (err) {
        console.error(err);
        res.status(502).json({ error: err.message || 'Gagal menghubungi layanan AI.' });
    }
});

app.listen(PORT, () => {
    console.log('==============================================');
    console.log('🎓 Server LOKAL berjalan (mode produksi: Vercel)');
    console.log(`   Buka: http://localhost:${PORT}`);
    console.log(`   API key : ${apiKeyTerpasang() ? '✅ terpasang' : '❌ belum diisi di .env'}`);
    console.log('==============================================');
});
