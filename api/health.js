// Endpoint: GET /api/health — untuk indikator status di UI Tutor
const { MODEL, apiKeyTerpasang } = require('./_rag.js');

module.exports = async (req, res) => {
    res.status(200).json({
        ok: true,
        model: MODEL,
        apiKeyTerpasang: apiKeyTerpasang()
    });
};
