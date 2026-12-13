// ============================================================
// TRANCENSION ACADEMY — SUPER ADMIN DASHBOARD (js/admin.js)
// Hanya bisa diakses oleh akun dengan profiles.role = 'super_admin'
// (dijaga ketat oleh Supabase RLS di sisi database).
// ============================================================

(function () {
    'use strict';

    const COLOR_MODE_KEY = 'trancension_color_mode';
    let sb = null;
    let adminProfile = null;
    let activeTab = 'players';

    let allPlayers = [];
    let allLogs = [];
    let allPosts = [];
    let selectedPlayerIdForLogs = null;

    function el(id) { return document.getElementById(id); }

    function esc(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function formatWIB(iso) {
        if (!iso) return '—';
        try {
            const d = new Date(iso);
            return d.toLocaleString('id-ID', {
                timeZone: 'Asia/Jakarta',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
            }) + ' WIB';
        } catch (e) {
            return String(iso);
        }
    }

    function todayWIBKey() {
        return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
    }

    function dateWIBKey(iso) {
        if (!iso) return '';
        try {
            return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
        } catch (e) { return ''; }
    }

    function applyTheme(mode) {
        const isDark = mode === 'dark';
        if (isDark) document.documentElement.dataset.colorMode = 'dark';
        else delete document.documentElement.dataset.colorMode;
        try { localStorage.setItem(COLOR_MODE_KEY, isDark ? 'dark' : 'light'); } catch (e) {}
        const btn = el('adminThemeBtn');
        if (btn) btn.textContent = isDark ? '☀️' : '🌙';
    }

    function showSection(name) {
        ['adminLoadingState', 'adminLoginGate', 'adminDeniedState', 'adminMain'].forEach(id => {
            const node = el(id);
            if (node) node.classList.toggle('hidden', id !== name);
        });
        const isMain = name === 'adminMain';
        if (el('adminRefreshBtn')) el('adminRefreshBtn').classList.toggle('hidden', !isMain);
        if (el('adminLogoutBtn')) el('adminLogoutBtn').classList.toggle('hidden', !isMain);
    }

    function setTab(tab) {
        activeTab = tab;
        document.querySelectorAll('[data-admin-tab]').forEach(btn => {
            btn.classList.toggle('mading-chip-aktif', btn.dataset.adminTab === tab);
        });
        ['players', 'logs', 'mading'].forEach(t => {
            const sec = el('tab-' + t);
            if (sec) sec.classList.toggle('hidden', t !== tab);
        });
    }

    function formatMetadata(eventType, meta) {
        if (!meta || typeof meta !== 'object' || Object.keys(meta).length === 0) return '—';
        if (eventType === 'quest_complete' || eventType === 'replay_complete') {
            const parts = [];
            if (meta.quest_id) parts.push('Quest ' + meta.quest_id);
            if (meta.world) parts.push(meta.world);
            if (meta.xp != null) parts.push('+' + meta.xp + ' XP');
            if (meta.gems) parts.push('+' + meta.gems + ' 💎');
            if (meta.max_combo >= 2) parts.push('Combo ' + meta.max_combo + 'x');
            return parts.join(' • ');
        }
        if (eventType === 'level_up') return 'Naik ke Level ' + (meta.new_level || '?');
        if (eventType === 'shop_buy') return 'Item: ' + (meta.item_id || '?') + ' (' + (meta.price || 0) + ' 💎)';
        if (eventType === 'daily_claim') return 'Misi ' + (meta.quest_id || '') + ' (+' + (meta.gems || 0) + ' 💎, +' + (meta.xp || 0) + ' XP)';
        if (eventType === 'mading_post') return (meta.type || 'post') + ' • ' + (meta.world || 'umum') + (meta.bounty ? ' • ' + meta.bounty + ' 💎' : '');
        if (eventType === 'link_account') return (meta.email || '') + (meta.pending_confirm ? ' (menunggu konfirmasi)' : ' (aktif)');
        if (eventType === 'login') return meta.email || meta.method || 'Trancension ID';
        if (eventType === 'register_guest') return 'Daftar baru: ' + (meta.display_name || '');
        return JSON.stringify(meta);
    }

    function eventBadgeClass(ev) {
        if (ev === 'quest_complete' || ev === 'level_up' || ev === 'daily_claim') return 'mading-tag mading-tag-emerald';
        if (ev === 'shop_buy' || ev === 'mading_post' || ev === 'mading_answer') return 'mading-tag mading-tag-amber';
        if (ev === 'login' || ev === 'link_account' || ev === 'register_guest') return 'mading-tag mading-tag-sky';
        return 'mading-tag';
    }

    function updateKpis() {
        const total = allPlayers.length;
        const linked = allPlayers.filter(p => p.is_linked).length;
        const today = todayWIBKey();
        const activeToday = allPlayers.filter(p => dateWIBKey(p.last_seen_at) === today).length;
        const totalQuests = allPlayers.reduce((n, p) => n + (p.completed_count || 0), 0);
        const totalXp = allPlayers.reduce((n, p) => n + (p.total_xp || 0), 0);

        if (el('kpiTotalPlayers')) el('kpiTotalPlayers').textContent = total.toLocaleString('id-ID');
        if (el('kpiLinkedSub')) el('kpiLinkedSub').textContent = `${linked} tertaut Trancension ID`;
        if (el('kpiActiveToday')) el('kpiActiveToday').textContent = activeToday.toLocaleString('id-ID');
        if (el('kpiTotalQuests')) el('kpiTotalQuests').textContent = totalQuests.toLocaleString('id-ID');
        if (el('kpiTotalXpSub')) el('kpiTotalXpSub').textContent = `${totalXp.toLocaleString('id-ID')} Total XP gabungan`;
        if (el('kpiTotalLogs')) el('kpiTotalLogs').textContent = allLogs.length.toLocaleString('id-ID');
        if (el('kpiMadingSub')) el('kpiMadingSub').textContent = `${allPosts.length} kiriman Mading`;
    }

    function getFilteredPlayers() {
        const q = (el('playerSearch') ? el('playerSearch').value : '').trim().toLowerCase();
        const filter = el('playerFilter') ? el('playerFilter').value : 'all';
        const sort = el('playerSort') ? el('playerSort').value : 'recent';

        let list = allPlayers.filter(p => {
            if (filter === 'linked' && !p.is_linked) return false;
            if (filter === 'guest' && p.is_linked) return false;
            if (filter === 'admin' && p.role !== 'super_admin') return false;
            if (q) {
                const hay = `${p.display_name || ''} ${p.email || ''} ${p.id || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        list = list.slice().sort((a, b) => {
            if (sort === 'xp') return (b.total_xp || 0) - (a.total_xp || 0);
            if (sort === 'level') return (b.level || 1) - (a.level || 1) || (b.total_xp || 0) - (a.total_xp || 0);
            if (sort === 'quests') return (b.completed_count || 0) - (a.completed_count || 0);
            if (sort === 'newest') return new Date(b.created_at) - new Date(a.created_at);
            return new Date(b.last_seen_at) - new Date(a.last_seen_at);
        });
        return list;
    }

    function renderPlayers() {
        const tbody = el('playersTableBody');
        if (!tbody) return;
        const list = getFilteredPlayers();
        if (!list.length) {
            tbody.innerHTML = '<tr><td colspan="9" class="py-8 text-center text-xs text-slate-500">Tidak ada pemain yang cocok dengan filter ini.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map(p => {
            const roleBadge = p.role === 'super_admin'
                ? '<span class="mading-tag mading-tag-violet ml-1">Super Admin</span>'
                : '';
            const akunInfo = p.is_linked
                ? `<span class="text-xs font-bold text-emerald-700">Trancension ID</span><span class="block text-[11px] text-slate-500">${esc(p.email || '')}</span>`
                : `<span class="text-xs font-semibold text-amber-800">Akun Perangkat</span>`;

            return `
                <tr class="hover:bg-slate-50">
                    <td class="py-3 pr-3">
                        <span class="font-bold text-slate-900">${esc(p.display_name)}</span>${roleBadge}
                        <span class="block text-[11px] text-slate-500">Daftar: ${esc(formatWIB(p.created_at))}</span>
                    </td>
                    <td class="py-3 px-3">${akunInfo}</td>
                    <td class="py-3 px-3 font-extrabold text-blue-700">Lv ${p.level}</td>
                    <td class="py-3 px-3 font-bold text-slate-800">${(p.total_xp || 0).toLocaleString('id-ID')}</td>
                    <td class="py-3 px-3 font-bold text-amber-700">💎 ${p.gems || 0}</td>
                    <td class="py-3 px-3 font-semibold text-slate-700">🔥 ${p.streak || 0}</td>
                    <td class="py-3 px-3 font-semibold text-slate-700">${p.completed_count || 0}</td>
                    <td class="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">${esc(formatWIB(p.last_seen_at))}</td>
                    <td class="py-3 pl-3 text-right">
                        <button type="button" data-view-logs="${esc(p.id)}" class="mading-btn text-xs py-1 px-2.5">Lihat Log</button>
                    </td>
                </tr>`;
        }).join('');
    }

    function getFilteredLogs() {
        const q = (el('logSearch') ? el('logSearch').value : '').trim().toLowerCase();
        const ev = el('logEventFilter') ? el('logEventFilter').value : 'all';

        return allLogs.filter(l => {
            if (selectedPlayerIdForLogs && l.user_id !== selectedPlayerIdForLogs) return false;
            if (ev !== 'all' && l.event_type !== ev) return false;
            if (q) {
                const detail = formatMetadata(l.event_type, l.metadata);
                const hay = `${l.display_name || ''} ${l.event_type || ''} ${detail}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }

    function renderLogs() {
        const tbody = el('logsTableBody');
        if (!tbody) return;
        const clearBtn = el('clearLogPlayerFilter');
        if (clearBtn) {
            clearBtn.classList.toggle('hidden', !selectedPlayerIdForLogs);
            if (selectedPlayerIdForLogs) {
                const found = allPlayers.find(p => p.id === selectedPlayerIdForLogs);
                clearBtn.textContent = `Filter: ${found ? found.display_name : 'Pemain'} ✕`;
            }
        }

        const list = getFilteredLogs();
        if (!list.length) {
            tbody.innerHTML = '<tr><td colspan="4" class="py-8 text-center text-xs text-slate-500">Belum ada catatan aktivitas untuk filter ini.</td></tr>';
            return;
        }

        tbody.innerHTML = list.map(l => `
            <tr class="hover:bg-slate-50">
                <td class="py-2.5 pr-3 text-xs font-semibold text-slate-600 whitespace-nowrap">${esc(formatWIB(l.created_at))}</td>
                <td class="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">${esc(l.display_name || 'Learner')}</td>
                <td class="py-2.5 px-3"><span class="${eventBadgeClass(l.event_type)}">${esc(l.event_type)}</span></td>
                <td class="py-2.5 pl-3 text-xs text-slate-700">${esc(formatMetadata(l.event_type, l.metadata))}</td>
            </tr>`).join('');
    }

    function renderMadingModeration() {
        const wrap = el('adminMadingList');
        if (!wrap) return;
        if (!allPosts.length) {
            wrap.innerHTML = '<p class="text-xs text-slate-500 text-center py-6">Belum ada kiriman Mading di database.</p>';
            return;
        }

        wrap.innerHTML = allPosts.map(p => `
            <div class="mading-card flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div class="space-y-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="font-bold text-sm text-slate-900">${esc(p.author_name || 'Learner')}</span>
                        <span class="mading-tag">${esc(p.type === 'ide' ? 'Ide' : 'Tanya')}</span>
                        <span class="mading-tag mading-tag-sky">${esc(p.world || 'umum')}</span>
                        ${p.bounty > 0 ? `<span class="mading-bounty text-xs">💎 ${p.bounty}</span>` : ''}
                        <span class="text-xs text-slate-500">${esc(formatWIB(p.created_at))}</span>
                    </div>
                    <p class="text-sm text-slate-700 whitespace-pre-line">${esc(p.text)}</p>
                    <p class="text-[11px] text-slate-500">Status: <b>${esc(p.status)}</b> • Likes: <b>${p.likes_count || 0}</b></p>
                </div>
                <button type="button" data-delete-post="${esc(p.id)}"
                        class="bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold text-xs px-3 py-1.5 rounded-lg shrink-0">
                    Hapus Kiriman
                </button>
            </div>`).join('');
    }

    function downloadCSV(filename, headers, rows) {
        const escapeCell = v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
        const lines = [headers.map(escapeCell).join(',')];
        rows.forEach(r => lines.push(r.map(escapeCell).join(',')));
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    async function loadDashboardData() {
        const btn = el('adminRefreshBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Memuat...'; }

        try {
            const [profRes, progRes, logsRes, postsRes] = await Promise.all([
                sb.from('profiles').select('*').order('last_seen_at', { ascending: false }).limit(500),
                sb.from('user_progress').select('user_id, level, xp, total_xp, gems, streak, completed_count, updated_at').limit(500),
                sb.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(500),
                sb.from('mading_posts').select('*').order('created_at', { ascending: false }).limit(200)
            ]);

            if (profRes.error) throw profRes.error;
            const progMap = {};
            (progRes.data || []).forEach(u => { progMap[u.user_id] = u; });

            allPlayers = (profRes.data || []).map(p => {
                const u = progMap[p.id] || {};
                return {
                    ...p,
                    level: u.level || 1,
                    xp: u.xp || 0,
                    total_xp: u.total_xp || 0,
                    gems: u.gems || 0,
                    streak: u.streak || 0,
                    completed_count: u.completed_count || 0
                };
            });
            allLogs = logsRes.data || [];
            allPosts = postsRes.data || [];

            updateKpis();
            renderPlayers();
            renderLogs();
            renderMadingModeration();

            if (el('adminLastUpdated')) {
                el('adminLastUpdated').textContent = 'Terakhir dimuat: ' + formatWIB(new Date().toISOString());
            }
        } catch (err) {
            alert('Gagal memuat data Super Admin: ' + (err.message || err));
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = '↻ Segarkan'; }
        }
    }

    async function verifyAndEnter(session) {
        if (!session || !session.user) {
            showSection('adminLoginGate');
            return;
        }
        const { data: prof, error } = await sb
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .maybeSingle();

        if (error || !prof || prof.role !== 'super_admin') {
            if (el('adminDeniedMsg')) {
                const label = (prof && (prof.email || prof.display_name)) || session.user.email || 'Akun Perangkat';
                el('adminDeniedMsg').textContent = `Akun "${label}" memiliki role "${(prof && prof.role) || 'learner'}". Hanya akun ber-role super_admin yang dapat membuka halaman ini.`;
            }
            showSection('adminDeniedState');
            return;
        }

        adminProfile = prof;
        if (el('adminWhoAmI')) {
            el('adminWhoAmI').textContent = `Masuk sebagai ${prof.display_name} (${prof.email || 'Super Admin'})`;
        }
        showSection('adminMain');
        await loadDashboardData();
    }

    async function init() {
        applyTheme(localStorage.getItem(COLOR_MODE_KEY) === 'dark' ? 'dark' : 'light');

        if (el('adminThemeBtn')) {
            el('adminThemeBtn').addEventListener('click', () => {
                const isDark = document.documentElement.dataset.colorMode === 'dark';
                applyTheme(isDark ? 'light' : 'dark');
            });
        }

        document.querySelectorAll('[data-admin-tab]').forEach(btn => {
            btn.addEventListener('click', () => setTab(btn.dataset.adminTab));
        });

        if (el('adminRefreshBtn')) el('adminRefreshBtn').addEventListener('click', loadDashboardData);
        if (el('playerSearch')) el('playerSearch').addEventListener('input', renderPlayers);
        if (el('playerFilter')) el('playerFilter').addEventListener('change', renderPlayers);
        if (el('playerSort')) el('playerSort').addEventListener('change', renderPlayers);
        if (el('logSearch')) el('logSearch').addEventListener('input', renderLogs);
        if (el('logEventFilter')) el('logEventFilter').addEventListener('change', renderLogs);
        if (el('clearLogPlayerFilter')) {
            el('clearLogPlayerFilter').addEventListener('click', () => {
                selectedPlayerIdForLogs = null;
                renderLogs();
            });
        }

        if (el('playersTableBody')) {
            el('playersTableBody').addEventListener('click', (e) => {
                const btn = e.target.closest('[data-view-logs]');
                if (!btn) return;
                selectedPlayerIdForLogs = btn.dataset.viewLogs;
                setTab('logs');
                renderLogs();
            });
        }

        if (el('adminMadingList')) {
            el('adminMadingList').addEventListener('click', async (e) => {
                const btn = e.target.closest('[data-delete-post]');
                if (!btn) return;
                if (!confirm('Hapus kiriman Mading ini secara permanen?')) return;
                const { error } = await sb.from('mading_posts').delete().eq('id', btn.dataset.deletePost);
                if (error) { alert('Gagal menghapus: ' + error.message); return; }
                await loadDashboardData();
            });
        }

        if (el('exportPlayersCsvBtn')) {
            el('exportPlayersCsvBtn').addEventListener('click', () => {
                const list = getFilteredPlayers();
                downloadCSV(
                    `trancension-pemain-${todayWIBKey()}.csv`,
                    ['Nama', 'Email', 'Status', 'Role', 'Level', 'Total XP', 'Permata', 'Streak', 'Quest Selesai', 'Waktu Daftar (WIB)', 'Terakhir Aktif (WIB)'],
                    list.map(p => [
                        p.display_name, p.email || '', p.is_linked ? 'Trancension ID' : 'Perangkat', p.role,
                        p.level, p.total_xp, p.gems, p.streak, p.completed_count,
                        formatWIB(p.created_at), formatWIB(p.last_seen_at)
                    ])
                );
            });
        }

        if (el('exportLogsCsvBtn')) {
            el('exportLogsCsvBtn').addEventListener('click', () => {
                const list = getFilteredLogs();
                downloadCSV(
                    `trancension-datalog-${todayWIBKey()}.csv`,
                    ['Waktu (WIB)', 'Pemain', 'Event', 'Detail'],
                    list.map(l => [formatWIB(l.created_at), l.display_name || 'Learner', l.event_type, formatMetadata(l.event_type, l.metadata)])
                );
            });
        }

        const doSignOut = async () => {
            if (sb) await sb.auth.signOut();
            showSection('adminLoginGate');
        };
        if (el('adminLogoutBtn')) el('adminLogoutBtn').addEventListener('click', doSignOut);
        if (el('adminSwitchAccountBtn')) el('adminSwitchAccountBtn').addEventListener('click', doSignOut);

        if (el('adminLoginForm')) {
            el('adminLoginForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const errBox = el('adminLoginErr');
                const submitBtn = el('adminLoginSubmit');
                if (errBox) errBox.classList.add('hidden');
                if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Memeriksa...'; }
                try {
                    const { data, error } = await sb.auth.signInWithPassword({
                        email: (el('adminEmail').value || '').trim(),
                        password: el('adminPass').value || ''
                    });
                    if (error) throw error;
                    await verifyAndEnter(data.session);
                } catch (err) {
                    if (errBox) {
                        errBox.textContent = err.message === 'Invalid login credentials' ? 'Email atau password salah.' : (err.message || 'Gagal masuk.');
                        errBox.classList.remove('hidden');
                    }
                } finally {
                    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Masuk ke Panel'; }
                }
            });
        }

        try {
            const res = await fetch('/api/config');
            const cfg = await res.json();
            if (!cfg.configured || typeof window.supabase === 'undefined') {
                if (el('adminDeniedMsg')) el('adminDeniedMsg').textContent = 'Konfigurasi Supabase belum terpasang di server.';
                showSection('adminDeniedState');
                return;
            }
            sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
            const { data } = await sb.auth.getSession();
            await verifyAndEnter(data && data.session);
        } catch (err) {
            if (el('adminDeniedMsg')) el('adminDeniedMsg').textContent = 'Gagal menghubungkan ke server: ' + err.message;
            showSection('adminDeniedState');
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
