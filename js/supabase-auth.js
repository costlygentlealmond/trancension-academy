// ============================================================
// TRANCENSION ACADEMY — SUPABASE AUTH, CLOUD SYNC & DATALOG
// Gaya Supercell ID ("Trancension ID"):
//   1. Mulai baru cukup pakai Nama (Supabase Anonymous Auth)
//   2. Tautkan Email + Password kapan saja (user_id tetap sama)
//   3. Login Trancension ID di perangkat lain -> progres cloud muat otomatis
//   4. Semua aktivitas terekam diam-diam ke activity_logs (timestamp server)
// ============================================================

(function (global) {
    'use strict';

    const SAVE_KEY = 'trancension_save_v1';
    const OWNER_KEY = 'trancension_save_owner';
    let sb = null;
    let currentSession = null;
    let currentProfile = null;
    let syncTimer = null;
    let configured = false;
    let cloudHydrated = false; // GUARD: jangan pernah tulis ke cloud sebelum data cloud selesai dimuat!

    function el(id) { return document.getElementById(id); }

    function setAuthError(msg) {
        const box = el('authErrorBox');
        if (!box) return;
        if (!msg) { box.classList.add('hidden'); box.textContent = ''; return; }
        box.textContent = msg;
        box.classList.remove('hidden');
    }

    function setLinkFeedback(msg, isOk) {
        const box = el('linkAccountFeedback');
        if (!box) return;
        if (!msg) { box.classList.add('hidden'); box.textContent = ''; return; }
        box.textContent = msg;
        box.classList.remove('hidden', 'text-emerald-700', 'text-rose-700');
        box.classList.add(isOk ? 'text-emerald-700' : 'text-rose-700');
    }

    function showAuthOverlay(show) {
        const overlay = el('authOverlay');
        if (!overlay) return;
        overlay.classList.toggle('hidden', !show);
        document.body.classList.toggle('overflow-hidden', show);
    }

    function switchAuthTab(tab) {
        const isLogin = tab === 'login';
        const tabNew = el('authTabNew');
        const tabLogin = el('authTabLogin');
        const formNew = el('authFormNew');
        const formLogin = el('authFormLogin');

        if (tabNew) tabNew.classList.toggle('auth-tab-active', !isLogin);
        if (tabLogin) tabLogin.classList.toggle('auth-tab-active', isLogin);
        if (formNew) formNew.classList.toggle('hidden', isLogin);
        if (formLogin) formLogin.classList.toggle('hidden', !isLogin);
        setAuthError('');
    }

    function updateAccountUI() {
        const linked = Boolean(currentProfile && currentProfile.is_linked);
        const email = (currentProfile && currentProfile.email) || '';
        const role = (currentProfile && currentProfile.role) || 'learner';

        const statusBadge = el('accountStatusBadge');
        const statusDesc = el('accountStatusDesc');
        const openLinkBtn = el('openLinkAccountBtn');
        const sidebarLinkBtn = el('sidebarLinkBtn');
        const sidebarLinkLabel = el('sidebarLinkLabel');
        const sidebarAdminLink = el('sidebarAdminLink');
        const profileAdminLink = el('profileAdminLink');
        const isSuperAdmin = role === 'super_admin';

        if (sidebarAdminLink) sidebarAdminLink.classList.toggle('hidden', !isSuperAdmin);
        if (profileAdminLink) profileAdminLink.classList.toggle('hidden', !isSuperAdmin);

        if (statusBadge) {
            statusBadge.textContent = linked ? 'Trancension ID Aktif' : 'Akun Perangkat (Belum Ditautkan)';
            statusBadge.className = linked
                ? 'inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-300'
                : 'inline-flex items-center text-xs font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300';
        }
        if (statusDesc) {
            statusDesc.textContent = linked
                ? `Tertaut ke ${email}${role === 'super_admin' ? ' • Super Admin' : ''}. Progresmu tersimpan aman di cloud dan bisa dibuka di perangkat lain.`
                : 'Tautkan Email & Password agar progres XP, permata, dan pencapaianmu aman dan bisa dibuka dari HP atau laptop lain.';
        }
        if (openLinkBtn) openLinkBtn.classList.toggle('hidden', linked);
        if (sidebarLinkLabel) {
            sidebarLinkLabel.textContent = linked ? 'Trancension ID ✓' : 'Tautkan Akun';
        }
        if (sidebarLinkBtn) {
            sidebarLinkBtn.title = linked ? `Tertaut: ${email}` : 'Tautkan Trancension ID (Email & Password)';
        }
    }

    async function loadOrCreateProfile(user, fallbackName) {
        const { data, error } = await sb
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();

        if (!error && data) {
            currentProfile = data;
            // Perbarui last_seen_at diam-diam
            sb.from('profiles')
                .update({ last_seen_at: new Date().toISOString() })
                .eq('id', user.id)
                .then(() => {});
            return data;
        }

        const displayName = (fallbackName || (user.user_metadata && user.user_metadata.display_name) || 'Learner').trim().slice(0, 24) || 'Learner';
        const isLinked = Boolean(user.email && !user.is_anonymous);
        const row = {
            id: user.id,
            display_name: displayName,
            email: user.email || null,
            is_linked: isLinked,
            role: 'learner',
            last_seen_at: new Date().toISOString()
        };

        const { data: inserted, error: insErr } = await sb
            .from('profiles')
            .upsert(row, { onConflict: 'id' })
            .select()
            .single();

        if (insErr) console.warn('[Supabase] Gagal buat profile:', insErr.message);
        currentProfile = inserted || row;
        return currentProfile;
    }

    function bacaSaveLokal() {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
    }

    function skorProgres(s) {
        if (!s || typeof s !== 'object') return -1;
        const quests = Array.isArray(s.quests) ? s.quests.length : 0;
        const totalXp = typeof s.totalXp === 'number' ? s.totalXp : (s.xp || 0);
        return quests * 10000 + totalXp;
    }

    async function syncProgressNow(saveData) {
        if (!sb || !currentSession || !currentSession.user || !saveData) return;
        clearTimeout(syncTimer);
        try {
            const payload = {
                user_id: currentSession.user.id,
                level: saveData.level || 1,
                xp: saveData.xp || 0,
                total_xp: saveData.totalXp || 0,
                gems: saveData.gems || 0,
                streak: saveData.streak || 0,
                completed_count: Array.isArray(saveData.quests) ? saveData.quests.length : 0,
                save_json: saveData,
                updated_at: new Date().toISOString()
            };
            await sb.from('user_progress').upsert(payload, { onConflict: 'user_id' });
            localStorage.setItem(OWNER_KEY, currentSession.user.id);
        } catch (e) {
            console.warn('[Supabase] Gagal sync progres:', e);
        }
    }

    async function hydrateCloudProgress(userId, displayName, preferCloudStrictly) {
        cloudHydrated = false;
        const { data, error } = await sb
            .from('user_progress')
            .select('save_json, gems')
            .eq('user_id', userId)
            .maybeSingle();

        const cloudSave = (!error && data && data.save_json && Object.keys(data.save_json).length > 0)
            ? Object.assign({}, data.save_json)
            : null;
        const localOwner = localStorage.getItem(OWNER_KEY);
        const localSave = (localOwner === userId) ? bacaSaveLokal() : null;

        // Pilih sumber kebenaran:
        // - Saat login akun (preferCloudStrictly = true): selalu pakai data cloud milik akun tersebut.
        // - Saat reload di perangkat & akun yang sama: pilih yang progresnya lebih tinggi agar tidak pernah mundur.
        let chosen = null;
        let shouldPushLocal = false;

        if (cloudSave && (!localSave || preferCloudStrictly || skorProgres(cloudSave) >= skorProgres(localSave))) {
            chosen = cloudSave;
        } else if (localSave) {
            chosen = localSave;
            shouldPushLocal = true;
        }

        if (chosen) {
            if (displayName) chosen.name = displayName;
            localStorage.setItem(SAVE_KEY, JSON.stringify(chosen));
            localStorage.setItem(OWNER_KEY, userId);
            // PENTING: muat ke memori app.js DULU sebelum Dompet.set() agar
            // dompet-v15.js tidak menimpa localStorage dengan state kosong lama!
            if (typeof global.reloadFromStorage === 'function') {
                global.reloadFromStorage();
            }
            if (global.Dompet && typeof global.Dompet.set === 'function' && typeof chosen.gems === 'number') {
                global.Dompet.set(chosen.gems);
            }
            // Pastikan save lengkap tetap utuh di localStorage & UI sinkron
            localStorage.setItem(SAVE_KEY, JSON.stringify(chosen));
            if (typeof global.reloadFromStorage === 'function') {
                global.reloadFromStorage();
            }
            cloudHydrated = true;
            if (shouldPushLocal) await syncProgressNow(chosen);
            return true;
        }

        // Belum ada data cloud maupun lokal untuk user ini -> buat profil bersih lalu push awal
        if (typeof global.resetAndApplyFreshUser === 'function') {
            global.resetAndApplyFreshUser(displayName || 'Learner');
        } else if (typeof global.applyAuthName === 'function' && displayName) {
            global.applyAuthName(displayName);
        }
        cloudHydrated = true;
        const fresh = bacaSaveLokal();
        if (fresh) await syncProgressNow(fresh);
        return false;
    }

    async function logEvent(eventType, metadata) {
        if (!sb || !currentSession || !currentSession.user) return;
        try {
            await sb.from('activity_logs').insert({
                user_id: currentSession.user.id,
                display_name: (currentProfile && currentProfile.display_name) || 'Learner',
                event_type: eventType,
                metadata: metadata || {}
            });
        } catch (e) {
            console.warn('[Datalog] Gagal merekam event:', e);
        }
    }

    function syncProgress(saveData) {
        if (!cloudHydrated || !sb || !currentSession || !currentSession.user || !saveData) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
            syncProgressNow(saveData);
        }, 500);
    }

    async function syncProfileName(newName) {
        if (!sb || !currentSession || !currentSession.user || !newName) return;
        if (currentProfile) currentProfile.display_name = newName;
        try {
            await sb.from('profiles')
                .update({ display_name: newName, last_seen_at: new Date().toISOString() })
                .eq('id', currentSession.user.id);
        } catch (e) {
            console.warn('[Supabase] Gagal update nama:', e);
        }
    }

    async function startWithName(name) {
        const cleanName = String(name || '').trim().slice(0, 24);
        if (cleanName.length < 2) {
            setAuthError('Masukkan nama minimal 2 karakter ya.');
            return;
        }
        setAuthError('');
        const btn = el('authStartBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Membuat akun...'; }

        try {
            const { data, error } = await sb.auth.signInAnonymously({
                options: { data: { display_name: cleanName } }
            });
            if (error) throw error;

            currentSession = data.session;
            // Bersihkan sisa save lokal lama agar pengguna baru mulai bersih
            cloudHydrated = false;
            localStorage.removeItem(SAVE_KEY);
            localStorage.setItem(OWNER_KEY, data.user.id);
            if (global.Dompet && typeof global.Dompet.reset === 'function') global.Dompet.reset();

            await loadOrCreateProfile(data.user, cleanName);
            if (typeof global.resetAndApplyFreshUser === 'function') {
                global.resetAndApplyFreshUser(cleanName);
            }
            cloudHydrated = true;
            const initialSave = bacaSaveLokal();
            if (initialSave) await syncProgressNow(initialSave);
            await logEvent('register_guest', { display_name: cleanName });
            updateAccountUI();
            showAuthOverlay(false);
            window.dispatchEvent(new CustomEvent('trancension:auth-ready'));
            if (global.Mascot) global.Mascot.react('greet', { name: cleanName });
        } catch (err) {
            const msg = (err && err.message) || 'Gagal memulai sesi.';
            if (msg.toLowerCase().includes('anonymous')) {
                setAuthError('Anonymous Sign-Ins belum diaktifkan di Supabase. Buka Authentication → Providers → aktifkan Anonymous Sign-Ins.');
            } else {
                setAuthError(msg);
            }
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Mulai Belajar'; }
        }
    }

    async function loginWithEmail(email, password) {
        const cleanEmail = String(email || '').trim();
        if (!cleanEmail || !password) {
            setAuthError('Email dan password wajib diisi.');
            return;
        }
        setAuthError('');
        const btn = el('authLoginBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Masuk...'; }

        try {
            const { data, error } = await sb.auth.signInWithPassword({
                email: cleanEmail,
                password: password
            });
            if (error) throw error;

            currentSession = data.session;
            const prof = await loadOrCreateProfile(data.user);
            await hydrateCloudProgress(data.user.id, prof.display_name, true);
            await logEvent('login', { method: 'trancension_id', email: cleanEmail });
            updateAccountUI();
            showAuthOverlay(false);
            window.dispatchEvent(new CustomEvent('trancension:auth-ready'));
            if (global.Mascot) global.Mascot.react('greet', { name: prof.display_name });
        } catch (err) {
            const msg = (err && err.message) || 'Email atau password salah.';
            setAuthError(msg === 'Invalid login credentials' ? 'Email atau password tidak cocok.' : msg);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Masuk & Lanjutkan Progres'; }
        }
    }

    async function linkAccount(email, password) {
        const cleanEmail = String(email || '').trim();
        if (!cleanEmail || !cleanEmail.includes('@')) {
            setLinkFeedback('Masukkan alamat email yang valid.', false);
            return;
        }
        if (!password || password.length < 6) {
            setLinkFeedback('Password minimal 6 karakter.', false);
            return;
        }
        setLinkFeedback('');
        const btn = el('submitLinkAccountBtn');
        if (btn) { btn.disabled = true; btn.textContent = 'Menautkan...'; }

        try {
            const { data: updData, error } = await sb.auth.updateUser({
                email: cleanEmail,
                password: password
            });
            if (error) throw error;

            const needConfirm = Boolean(
                updData && updData.user && !updData.user.email && updData.user.new_email
            );

            await sb.from('profiles')
                .update({
                    email: cleanEmail,
                    is_linked: !needConfirm,
                    last_seen_at: new Date().toISOString()
                })
                .eq('id', currentSession.user.id);

            if (currentProfile) {
                currentProfile.email = cleanEmail;
                currentProfile.is_linked = !needConfirm;
            }
            // Flush instan progres saat ini ke cloud begitu akun ditautkan!
            const latestSave = bacaSaveLokal();
            if (latestSave) {
                if (global.Dompet && typeof global.Dompet.baca === 'function') {
                    latestSave.gems = global.Dompet.baca();
                }
                await syncProgressNow(latestSave);
            }
            await logEvent('link_account', { email: cleanEmail, pending_confirm: needConfirm });
            updateAccountUI();
            if (global.SFX) global.SFX.claim();

            if (needConfirm) {
                setLinkFeedback(
                    'Link verifikasi dikirim ke ' + cleanEmail + '! Buka inbox/spam dan klik link konfirmasi SEBELUM keluar agar kamu bisa login kembali.',
                    true
                );
            } else {
                setLinkFeedback('Trancension ID aktif! Kamu sekarang bisa login dari perangkat mana pun.', true);
                setTimeout(() => closeLinkModal(), 2000);
            }
        } catch (err) {
            setLinkFeedback((err && err.message) || 'Gagal menautkan akun.', false);
        } finally {
            if (btn) { btn.disabled = false; btn.textContent = 'Tautkan Trancension ID'; }
        }
    }

    async function logout() {
        const linked = Boolean(currentProfile && currentProfile.is_linked);
        const pesan = linked
            ? 'Keluar dari Trancension ID? Progresmu sudah tersimpan di cloud dan bisa diakses lagi saat login.'
            : 'Akunmu belum ditautkan ke Trancension ID! Jika keluar sekarang, progres di perangkat ini tidak bisa diakses lagi. Yakin ingin keluar?';
        if (!confirm(pesan)) return;

        // Pastikan progres terakhir tersimpan penuh ke cloud sebelum keluar
        const latestSave = bacaSaveLokal();
        if (latestSave && cloudHydrated) {
            if (global.Dompet && typeof global.Dompet.baca === 'function') {
                latestSave.gems = global.Dompet.baca();
            }
            await syncProgressNow(latestSave);
        }
        await logEvent('logout', { is_linked: linked });
        try { await sb.auth.signOut(); } catch (e) {}
        cloudHydrated = false;
        localStorage.removeItem(SAVE_KEY);
        localStorage.removeItem(OWNER_KEY);
        if (global.Dompet && typeof global.Dompet.reset === 'function') global.Dompet.reset();
        location.reload();
    }

    function openLinkModal() {
        if (currentProfile && currentProfile.is_linked) {
            if (typeof global.showPage === 'function') global.showPage('profile');
            return;
        }
        setLinkFeedback('');
        const modal = el('linkAccountModal');
        if (modal) modal.classList.remove('hidden');
    }

    function closeLinkModal() {
        const modal = el('linkAccountModal');
        if (modal) modal.classList.add('hidden');
    }

    async function init() {
        // Pasang event listener form Auth & Modal Tautkan Akun
        const tabNew = el('authTabNew');
        const tabLogin = el('authTabLogin');
        const goLoginLink = el('authGoLoginLink');
        const goRegisterLink = el('authGoRegisterLink');
        const formNew = el('authFormNew');
        const formLogin = el('authFormLogin');
        const openLinkBtn = el('openLinkAccountBtn');
        const sidebarLinkBtn = el('sidebarLinkBtn');
        const closeLinkBtn = el('closeLinkAccountBtn');
        const linkForm = el('linkAccountForm');
        const logoutBtn = el('logoutBtn');
        const sidebarLogoutBtn = el('sidebarLogoutBtn');

        if (tabNew) tabNew.addEventListener('click', () => switchAuthTab('new'));
        if (tabLogin) tabLogin.addEventListener('click', () => switchAuthTab('login'));
        if (goLoginLink) goLoginLink.addEventListener('click', () => switchAuthTab('login'));
        if (goRegisterLink) goRegisterLink.addEventListener('click', () => switchAuthTab('new'));
        if (formNew) {
            formNew.addEventListener('submit', (e) => {
                e.preventDefault();
                startWithName(el('authNameInput') ? el('authNameInput').value : '');
            });
        }
        if (formLogin) {
            formLogin.addEventListener('submit', (e) => {
                e.preventDefault();
                loginWithEmail(
                    el('authEmailInput') ? el('authEmailInput').value : '',
                    el('authPasswordInput') ? el('authPasswordInput').value : ''
                );
            });
        }
        if (openLinkBtn) openLinkBtn.addEventListener('click', openLinkModal);
        if (sidebarLinkBtn) sidebarLinkBtn.addEventListener('click', openLinkModal);
        if (closeLinkBtn) closeLinkBtn.addEventListener('click', closeLinkModal);
        if (linkForm) {
            linkForm.addEventListener('submit', (e) => {
                e.preventDefault();
                linkAccount(
                    el('linkEmailInput') ? el('linkEmailInput').value : '',
                    el('linkPasswordInput') ? el('linkPasswordInput').value : ''
                );
            });
        }
        if (logoutBtn) logoutBtn.addEventListener('click', logout);
        if (sidebarLogoutBtn) sidebarLogoutBtn.addEventListener('click', logout);

        // Ambil konfigurasi publik Supabase dari /api/config
        let cfg = null;
        try {
            const res = await fetch('/api/config');
            if (res.ok) cfg = await res.json();
        } catch (e) {
            cfg = null;
        }

        if (!cfg || !cfg.configured || typeof global.supabase === 'undefined') {
            configured = false;
            const setupNotice = el('authSetupNotice');
            const authFormsWrap = el('authFormsWrap');
            if (setupNotice) setupNotice.classList.remove('hidden');
            if (authFormsWrap) authFormsWrap.classList.add('hidden');
            showAuthOverlay(true);
            return;
        }

        configured = true;
        sb = global.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

        const { data: sessData } = await sb.auth.getSession();
        if (sessData && sessData.session) {
            currentSession = sessData.session;
            const prof = await loadOrCreateProfile(sessData.session.user);
            await hydrateCloudProgress(sessData.session.user.id, prof.display_name, false);
            updateAccountUI();
            showAuthOverlay(false);
            window.dispatchEvent(new CustomEvent('trancension:auth-ready'));
        } else {
            switchAuthTab('new');
            showAuthOverlay(true);
        }
    }

    global.TrancensionAuth = {
        init,
        isConfigured: () => configured,
        getClient: () => sb,
        getUserId: () => (currentSession && currentSession.user ? currentSession.user.id : null),
        getProfile: () => currentProfile,
        logEvent,
        syncProgress,
        syncProgressNow,
        syncProfileName,
        openLinkModal,
        logout
    };

    document.addEventListener('DOMContentLoaded', () => {
        init();
    });
})(window);
