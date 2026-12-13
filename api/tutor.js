// Endpoint: POST /api/tutor — menerima { pertanyaan }, mengembalikan jawaban AI
const { apiKeyTerpasang, prosesTutor } = require('./_rag.js');

module.exports = async (req, res) => {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method tidak diizinkan.' });
    }

    const pertanyaan = ((req.body && req.body.pertanyaan) || '').trim();
    if (!pertanyaan) return res.status(400).json({ error: 'Pertanyaan kosong.' });

    if (!apiKeyTerpasang()) {
        return res.status(500).json({ error: 'API key belum diatur di Vercel (Environment Variables).' });
    }

    try {
        const hasil = await prosesTutor(pertanyaan);
        res.status(200).json({ mode: 'ai', ...hasil });
    } catch (err) {
        console.error(err);
        res.status(502).json({ error: err.message || 'Gagal menghubungi layanan AI.' });
    }
};

// Beri waktu hingga 30 detik (aman untuk cold start + respons Gemini)
module.exports.maxDuration = 30;