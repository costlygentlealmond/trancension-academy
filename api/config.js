// ============================================================
// VERCEL SERVERLESS — GET /api/config
// Mengirim konfigurasi publik Supabase (URL + ANON KEY) dari
// Environment Variables agar tidak pernah hardcoded di frontend.
// ============================================================

module.exports = (req, res) => {
    const supabaseUrl = (process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
    const configured = Boolean(
        supabaseUrl &&
        supabaseAnonKey &&
        !supabaseUrl.includes('paste_') &&
        !supabaseAnonKey.includes('paste_')
    );

    res.status(200).json({
        configured,
        supabaseUrl: configured ? supabaseUrl : '',
        supabaseAnonKey: configured ? supabaseAnonKey : ''
    });
};
