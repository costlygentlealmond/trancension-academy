// ============================================================
// TRANCENSION ACADEMY — Logika Game (app.js)
// [v9] Sistem 4 Pilar Keahlian hidup:
//      - Poin pilar dihitung dari completedQuests (derived state)
//      - Gelar dinamis (spesialis / full-stack) + toast evolusi
//      - Kotak stat clickable -> modal radar + sub-keahlian +
//        rekomendasi kuis yang bisa langsung dikerjakan
// ============================================================

// --- KONFIGURASI ---
const XP_GROWTH = 1.2;
const INITIAL_XP = 30;
const SAVE_KEY = 'trancension_save_v1';
const GEMS_PER_QUEST = 10;
const PATH_OFFSETS = [-60, 0, 60, 0];
const DEFAULT_NAME = 'Teja';
const AVATAR_EMOJIS = ['🦁','🐯','🐺','🦊','🐼','🐨','🦉','🦅','🚀','💡','📈','💼','🎯','⚡','🔥','💎'];

// Gamifikasi: Nyawa, Toko Permata & Misi Harian
const MAX_HEARTS = 5;
const HEART_REGEN_MS = 15 * 60 * 1000; // 1 nyawa / 15 menit
const MAX_STREAK_FREEZES = 2;

const SHOP_ITEMS = [
    {
        id: 'refill_hearts',
        icon: '❤️',
        name: 'Refill Nyawa Penuh',
        desc: 'Isi ulang nyawa langsung ke 5/5 untuk dapat XP & permata penuh.',
        price: 15
    },
    {
        id: 'streak_freeze',
        icon: '🛡️',
        name: 'Streak Freeze',
        desc: 'Melindungi streak harianmu jika terlewat 1 hari belajar (maks. 2 stok).',
        price: 25
    },
    {
        id: 'xp_booster',
        icon: '⚡',
        name: 'XP Booster 2x',
        desc: 'Gandakan total XP yang kamu dapat pada kuis berikutnya.',
        price: 20
    }
];

const DAILY_QUEST_DEFS = [
    { id: 'dq_quiz',    icon: '⚡', title: 'Selesaikan 1 Kuis',          target: 1, gems: 15, xp: 15, getVal: d => d.questsDone || 0 },
    { id: 'dq_combo',   icon: '🔥', title: 'Combo 2x Benar Beruntun',    target: 2, gems: 10, xp: 10, getVal: d => d.maxCombo || 0 },
    { id: 'dq_explore', icon: '🧭', title: 'Tanya Tutor / Ganti Dunia',  target: 1, gems: 10, xp: 10, getVal: d => d.explored || 0 }
];

// [BARU v9] Knob tuning aturan gelar
const TITLE_RULES = { MIN_SPECIALIST: 15, SPREAD_BALANCED: 8 };
const RADAR_CAP = 50; // nilai pilar agar bentuk radar penuh

// --- GAME STATE ---
let currentUser = {
    level: 1, xp: 0, xpToNextLevel: 100,
    gems: 0, streak: 0, lastQuestDate: null,
    activeWorld: 'marketing',
    joinedDate: null, totalXp: 0,
    name: DEFAULT_NAME, avatar: null,
    hearts: MAX_HEARTS, lastHeartLossAt: null,
    streakFreezes: 0, xpBooster: false,
    daily: null, dailyCollapsed: false,
    unlockedAchievements: null,
    activeDates: [],
    quizStats: { correct: 0, attempts: 0 }
};

const completedQuests = new Set();
const visitedWorlds = new Set();

let activeQuestData = { questId: null, xpToAdd: 0, reward: null };
let slideState = { slides: [], currentSlide: 0, isAnswered: false, wrongThisSlide: false, combo: 0, maxCombo: 0, mistakes: 0 };
let shopTimerInterval = null;
const achievementToastQueue = [];
let achievementToastShowing = false;

// --- DOM ELEMENTS ---
const xpBar = document.getElementById('xpBar');
const xpText = document.getElementById('xpText');
const levelText = document.getElementById('levelText');
const levelUpModal = document.getElementById('levelUpModal');
const newLevelText = document.getElementById('newLevelText');
const closeModalBtn = document.getElementById('closeModalBtn');

const worldSwitcherBtn = document.getElementById('worldSwitcherBtn');
const worldDropdown = document.getElementById('worldDropdown');
const worldSwitcherFlag = document.getElementById('worldSwitcherFlag');
const currentWorldName = document.getElementById('currentWorldName');
const streakText = document.getElementById('streakText');
const streakFreezeBadge = document.getElementById('streakFreezeBadge');
const gemsText = document.getElementById('gemsText');
const heartsText = document.getElementById('heartsText');
const boosterBadge = document.getElementById('boosterBadge');
const topLevelText = document.getElementById('topLevelText');
const openShopGemsBtn = document.getElementById('openShopGemsBtn');
const openShopHeartsBtn = document.getElementById('openShopHeartsBtn');
const sidebarShopBtn = document.getElementById('sidebarShopBtn');
const kpiShopCardBtn = document.getElementById('kpiShopCardBtn');
const sfxToggleBtn = document.getElementById('sfxToggleBtn');
const themeModeToggleBtn = document.getElementById('themeModeToggleBtn');
const resetProgressBtn = document.getElementById('resetProgressBtn');
const topPageHeading = document.getElementById('topPageHeading');

// Dashboard widgets (Natural White-Blue layout)
const sidebarHeroName = document.getElementById('sidebarHeroName');
const dashMascotImg = document.getElementById('dashMascotImg');
const dashMascotSpeech = document.getElementById('dashMascotSpeech');
const kpiXpText = document.getElementById('kpiXpText');
const kpiLevelText = document.getElementById('kpiLevelText');
const kpiTitleShort = document.getElementById('kpiTitleShort');
const kpiStreakText = document.getElementById('kpiStreakText');
const kpiGemsHeartsText = document.getElementById('kpiGemsHeartsText');
const kpiHeartsSub = document.getElementById('kpiHeartsSub');
const progressWorldName = document.getElementById('progressWorldName');
const progressWorldIcon = document.getElementById('progressWorldIcon');
const progressModuleCount = document.getElementById('progressModuleCount');
const progressWorldPct = document.getElementById('progressWorldPct');
const progressWorldBar = document.getElementById('progressWorldBar');
const continueQuestBtn = document.getElementById('continueQuestBtn');
const calMonthTitle = document.getElementById('calMonthTitle');
const calGrid = document.getElementById('calGrid');
const calStreakSummary = document.getElementById('calStreakSummary');
const dashAccuracyText = document.getElementById('dashAccuracyText');
const dashWorldMiniList = document.getElementById('dashWorldMiniList');

// Misi Harian
const dailyQuestToggleBtn = document.getElementById('dailyQuestToggleBtn');
const dailyQuestBody = document.getElementById('dailyQuestBody');
const dailyQuestChevron = document.getElementById('dailyQuestChevron');
const dailyQuestList = document.getElementById('dailyQuestList');
const dailyProgressPill = document.getElementById('dailyProgressPill');
const dailyClaimBadge = document.getElementById('dailyClaimBadge');

// Toko Permata & Achievement Toast
const shopModal = document.getElementById('shopModal');
const closeShopBtn = document.getElementById('closeShopBtn');
const shopGemsText = document.getElementById('shopGemsText');
const shopHeartStatus = document.getElementById('shopHeartStatus');
const shopItemsList = document.getElementById('shopItemsList');
const shopFeedback = document.getElementById('shopFeedback');
const achievementToast = document.getElementById('achievementToast');
const achToastIcon = document.getElementById('achToastIcon');
const achToastTitle = document.getElementById('achToastTitle');
const achToastDesc = document.getElementById('achToastDesc');

const pathContainer = document.getElementById('pathContainer');
const pathWorldName = document.getElementById('pathWorldName');

const navButtons = document.querySelectorAll('[data-page]');

const profileJoinedDate = document.getElementById('profileJoinedDate');
const profileStats = document.getElementById('profileStats');
const worldProgressList = document.getElementById('worldProgressList');
const achievementList = document.getElementById('achievementList');
const achCountText = document.getElementById('achCountText');

// Pengaturan Profil (v8)
const heroAvatarLearn = document.getElementById('heroAvatarLearn');
const heroName = document.getElementById('heroName');
const profileAvatarHeader = document.getElementById('profileAvatarHeader');
const profileName = document.getElementById('profileName');
const profileAvatarEdit = document.getElementById('profileAvatarEdit');
const editAvatarBtn = document.getElementById('editAvatarBtn');
const avatarModal = document.getElementById('avatarModal');
const avatarGrid = document.getElementById('avatarGrid');
const avatarUpload = document.getElementById('avatarUpload');
const useInitialBtn = document.getElementById('useInitialBtn');
const closeAvatarBtn = document.getElementById('closeAvatarBtn');
const nameInput = document.getElementById('nameInput');
const saveProfileBtn = document.getElementById('saveProfileBtn');
const saveProfileMsg = document.getElementById('saveProfileMsg');

// [BARU v9] Gelar & sistem pilar
const heroTitle = document.getElementById('heroTitle');
const profileTitle = document.getElementById('profileTitle');
const statModal = document.getElementById('statModal');
const statModalCard = document.getElementById('statModalCard');
const statModalTitle = document.getElementById('statModalTitle');
const statModalValue = document.getElementById('statModalValue');
const subSkillList = document.getElementById('subSkillList');
const statRecommendations = document.getElementById('statRecommendations');
const closeStatModalBtn = document.getElementById('closeStatModalBtn');
const titleToast = document.getElementById('titleToast');
const titleToastText = document.getElementById('titleToastText');

// Kuis (slide engine)
const quizModal = document.getElementById('quizModal');
const quizTitle = document.getElementById('quizTitle');
const quizReplayBadge = document.getElementById('quizReplayBadge');
const quizTypeBadge = document.getElementById('quizTypeBadge');
const quizComboBadge = document.getElementById('quizComboBadge');
const quizHeartsBadge = document.getElementById('quizHeartsBadge');
const quizSoftPenaltyBanner = document.getElementById('quizSoftPenaltyBanner');
const quizOpenShopBtn = document.getElementById('quizOpenShopBtn');
const closeQuizBtn = document.getElementById('closeQuizBtn');
const slideCounter = document.getElementById('slideCounter');
const slideProgressBar = document.getElementById('slideProgressBar');
const slideScenarioBox = document.getElementById('slideScenarioBox');
const slideScenarioText = document.getElementById('slideScenarioText');
const slideQuestion = document.getElementById('slideQuestion');
const slideOptions = document.getElementById('slideOptions');
const clueBox = document.getElementById('clueBox');
const clueText = document.getElementById('clueText');
const explanationBox = document.getElementById('explanationBox');
const explanationText = document.getElementById('explanationText');
const askTutorFromQuizBtn = document.getElementById('askTutorFromQuizBtn');
const nextSlideBtn = document.getElementById('nextSlideBtn');

const funFactModal = document.getElementById('funFactModal');
const funFactText = document.getElementById('funFactText');
const quizRewardSummary = document.getElementById('quizRewardSummary');
const funFactContinueBtn = document.getElementById('funFactContinueBtn');

// ============================================================
// SAVE SYSTEM (tanpa field baru — poin pilar derived, otomatis!)
// ============================================================

function saveGame() {
    const saveData = {
        level: currentUser.level, xp: currentUser.xp,
        xpToNextLevel: currentUser.xpToNextLevel,
        quests: Array.from(completedQuests),
        gems: currentUser.gems, streak: currentUser.streak,
        lastQuestDate: currentUser.lastQuestDate,
        activeWorld: currentUser.activeWorld,
        joinedDate: currentUser.joinedDate, totalXp: currentUser.totalXp,
        visitedWorlds: Array.from(visitedWorlds),
        name: currentUser.name, avatar: currentUser.avatar,
        hearts: currentUser.hearts,
        lastHeartLossAt: currentUser.lastHeartLossAt,
        streakFreezes: currentUser.streakFreezes,
        xpBooster: currentUser.xpBooster,
        daily: currentUser.daily,
        dailyCollapsed: currentUser.dailyCollapsed,
        unlockedAchievements: currentUser.unlockedAchievements,
        activeDates: currentUser.activeDates,
        quizStats: currentUser.quizStats
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
    if (window.TrancensionAuth && typeof window.TrancensionAuth.syncProgress === 'function') {
        window.TrancensionAuth.syncProgress(saveData);
    }
}

function loadGame() {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    try {
        const s = JSON.parse(raw);
        currentUser.level = s.level || 1;
        currentUser.xp = s.xp || 0;
        currentUser.xpToNextLevel = s.xpToNextLevel || 100;
        (s.quests || []).forEach(id => completedQuests.add(id));
        currentUser.gems = s.gems || 0;
        currentUser.streak = s.streak || 0;
        currentUser.lastQuestDate = s.lastQuestDate || null;
        currentUser.activeWorld = s.activeWorld || 'marketing';
        currentUser.joinedDate = s.joinedDate || new Date().toISOString();
        currentUser.totalXp = (typeof s.totalXp === 'number') ? s.totalXp : (s.xp || 0);
        if (Array.isArray(s.visitedWorlds)) s.visitedWorlds.forEach(w => visitedWorlds.add(w));
        visitedWorlds.add(currentUser.activeWorld);
        currentUser.name = (typeof s.name === 'string' && s.name.trim()) ? s.name.trim() : DEFAULT_NAME;
        currentUser.avatar = isValidAvatar(s.avatar) ? s.avatar : null;
        currentUser.hearts = (typeof s.hearts === 'number') ? Math.max(0, Math.min(MAX_HEARTS, s.hearts)) : MAX_HEARTS;
        currentUser.lastHeartLossAt = s.lastHeartLossAt || null;
        currentUser.streakFreezes = (typeof s.streakFreezes === 'number') ? Math.max(0, Math.min(MAX_STREAK_FREEZES, s.streakFreezes)) : 0;
        currentUser.xpBooster = Boolean(s.xpBooster);
        currentUser.daily = s.daily || null;
        currentUser.dailyCollapsed = Boolean(s.dailyCollapsed);
        currentUser.unlockedAchievements = Array.isArray(s.unlockedAchievements) ? s.unlockedAchievements : null;
        currentUser.activeDates = Array.isArray(s.activeDates) ? s.activeDates : [];
        currentUser.quizStats = (s.quizStats && typeof s.quizStats.attempts === 'number')
            ? { correct: s.quizStats.correct || 0, attempts: s.quizStats.attempts || 0 }
            : { correct: 0, attempts: 0 };
        return true;
    } catch (e) {
        console.error('Save data rusak, dihapus:', e);
        localStorage.removeItem(SAVE_KEY);
        return false;
    }
}

function isValidAvatar(a) {
    return Boolean(a) && (a.type === 'emoji' || a.type === 'image') &&
           typeof a.value === 'string' && a.value.length > 0;
}

function resetGame() {
    const konfirmasi = confirm(
        'Yakin ingin menghapus SEMUA progres?\n' +
        'Level, XP, gem, streak, quest, pilar keahlian, gelar, nama, dan avatar akan hilang permanen.'
    );
    if (konfirmasi) {
        // Dompet v1.8: kosongkan saldo dompet juga (jadi 0) SEBELUM save
        // dibersihkan & halaman di-reload -> game baru mulai dari 0 permata
        // (HUD, badge Mading, dan save baru konsisten).
        if (window.Dompet) window.Dompet.reset();
        localStorage.removeItem(SAVE_KEY);
        location.reload();
    }
}

// ============================================================
// [BARU v9] SISTEM 4 PILAR & GELAR DINAMIS
// Poin = fungsi murni dari completedQuests:
//   poin pilar = 5 (dasar) + rekap QUEST_SKILL_MAP quest selesai.
// Keuntungan: save lama otomatis konsisten, mustahil tidak sinkron.
// ============================================================

// Peta questId -> dunia (untuk rekomendasi & navigasi cepat)
const QUEST_WORLD = {};
CONCENTRATIONS.forEach(c => getFlatQuests(c).forEach(q => { QUEST_WORLD[q] = c.id; }));

// Peta nama sub-keahlian -> pilar induknya
const SUB_SKILL_PILLAR = {};
Object.values(QUEST_SKILL_MAP).forEach(m =>
    (m.subs || []).forEach(s => { SUB_SKILL_PILLAR[s.name] = s.pillar; })
);

function hitungSkills() {
    const skills = { analytics: 5, creativity: 5, strategy: 5, technical: 5 };
    const subs = {};
    completedQuests.forEach(qid => {
        const map = QUEST_SKILL_MAP[qid];
        if (!map) return;
        Object.entries(map.pts).forEach(([p, v]) => { skills[p] += v; });
        (map.subs || []).forEach(s => { subs[s.name] = (subs[s.name] || 0) + s.pts; });
    });
    return { skills, subs };
}

function getCurrentTitle() {
    const { skills } = hitungSkills();
    const entries = Object.entries(skills);
    const values = entries.map(([, v]) => v);
    const max = Math.max(...values);
    const min = Math.min(...values);

    if (max < TITLE_RULES.MIN_SPECIALIST) return STARTER_TITLE;
    if (max - min <= TITLE_RULES.SPREAD_BALANCED) return BALANCED_TITLE;

    entries.sort((a, b) => b[1] - a[1]); // seri di puncak -> urutan objek menang
    return SKILL_PILLARS[entries[0][0]].specialistTitle;
}

function updateTitleDisplays() {
    const t = getCurrentTitle();
    if (heroTitle) heroTitle.textContent = t;
    if (profileTitle) profileTitle.textContent = t;
}

/** Perbarui angka stat + animasi gain pada kotak yang dapat poin. */
function updateSkillDisplay(completedQuestId) {
    const { skills } = hitungSkills();
    Object.keys(SKILL_PILLARS).forEach(p => {
        const el = document.getElementById('stat-' + p);
        if (el) el.textContent = skills[p];
    });
    updateTitleDisplays();

    const map = completedQuestId ? QUEST_SKILL_MAP[completedQuestId] : null;
    if (!map) return;

    Object.entries(map.pts).forEach(([p, gain]) => {
        const box = document.querySelector(`.stat-box[data-pillar="${p}"]`);
        if (!box) return;
        box.classList.remove('flash');
        void box.offsetWidth; // paksa restart animasi CSS
        box.classList.add('flash');

        const pop = document.createElement('span');
        pop.className = 'gain-pop';
        pop.textContent = `+${gain}`;
        box.appendChild(pop);
        setTimeout(() => pop.remove(), 1300);
    });
}

/** Toast jika gelar berevolusi setelah quest selesai. */
function cekEvolusiGelar(oldTitle) {
    const newTitle = getCurrentTitle();
    if (newTitle === oldTitle || !titleToast) return;

    titleToastText.textContent = newTitle;
    titleToast.classList.remove('hidden', 'toast-pop');
    void titleToast.offsetWidth;
    titleToast.classList.add('toast-pop');

    clearTimeout(cekEvolusiGelar._t);
    cekEvolusiGelar._t = setTimeout(() => titleToast.classList.add('hidden'), 4500);
}

// ---------- [BARU v9] MODAL DETAIL PILAR (radar + breakdown + rekomendasi) ----------

function drawRadar(skills) {
    const canvas = document.getElementById('radarChart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const SIZE = 280, CX = SIZE / 2, CY = SIZE / 2 + 8, R = 86;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = SIZE * dpr; canvas.height = SIZE * dpr;
    canvas.style.width = SIZE + 'px'; canvas.style.height = SIZE + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);

    const pillars = Object.entries(SKILL_PILLARS); // 4 sumbu
    const angleOf = i => -Math.PI / 2 + i * (Math.PI / 2); // mulai dari atas
    const pointAt = (i, r) => [CX + Math.cos(angleOf(i)) * r, CY + Math.sin(angleOf(i)) * r];

    const isDark = document.documentElement.dataset.colorMode === 'dark';

    // Grid belah ketupat (4 tingkat — adaptif terang/malam)
    [0.25, 0.5, 0.75, 1].forEach(l => {
        ctx.beginPath();
        pillars.forEach((_, i) => {
            const [x, y] = pointAt(i, R * l);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(226, 232, 240, 0.45)';
        ctx.fill();
        ctx.strokeStyle = isDark ? '#334155' : '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.stroke();
    });

    // Sumbu
    pillars.forEach((_, i) => {
        const [x, y] = pointAt(i, R);
        ctx.beginPath(); ctx.moveTo(CX, CY); ctx.lineTo(x, y); ctx.stroke();
    });

    // Poligon data pemain
    const theme = getComputedStyle(document.body).getPropertyValue('--theme').trim() || '#2563EB';
    ctx.beginPath();
    pillars.forEach(([key], i) => {
        const r = R * Math.min(skills[key] / RADAR_CAP, 1);
        const [x, y] = pointAt(i, r);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = theme + '33';
    ctx.fill();
    ctx.strokeStyle = theme;
    ctx.lineWidth = 2;
    ctx.stroke();

    pillars.forEach(([key], i) => {
        const r = R * Math.min(skills[key] / RADAR_CAP, 1);
        const [x, y] = pointAt(i, r);
        ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = theme; ctx.fill();
    });

    // Label sumbu (adaptif terang/malam)
    pillars.forEach(([key, cfg], i) => {
        const [x, y] = pointAt(i, R + 26);
        ctx.textAlign = 'center';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = isDark ? '#F1F5F9' : '#0F172A';
        ctx.fillText(`${cfg.icon} ${skills[key]}`, x, y - 3);
        ctx.font = '600 9px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = isDark ? '#94A3B8' : '#64748B';
        ctx.fillText(cfg.label.toUpperCase(), x, y + 10);
    });
}

function openStatModal(pillar) {
    const cfg = SKILL_PILLARS[pillar];
    const { skills, subs } = hitungSkills();

    statModalTitle.textContent = `${cfg.icon} ${cfg.label}`;
    statModalValue.textContent = skills[pillar];
    statModalValue.style.color = cfg.color;
    statModalCard.style.borderColor = cfg.color;

    drawRadar(skills);

    // --- Breakdown sub-keahlian pilar ini (% dari total poin pilar) ---
    const rows = Object.entries(subs)
        .filter(([name]) => SUB_SKILL_PILLAR[name] === pillar)
        .sort((a, b) => b[1] - a[1]);
    const total = rows.reduce((n, [, v]) => n + v, 0);

    if (!rows.length) {
        subSkillList.innerHTML = '<p class="text-sm text-slate-500">Belum ada poin di pilar ini. Kerjakan kuis terkait untuk mulai mengasahnya.</p>';
    } else {
        subSkillList.innerHTML = rows.map(([name, pts]) => {
            const pct = Math.round((pts / total) * 100);
            return `
                <div>
                    <div class="flex justify-between items-baseline text-sm mb-1">
                        <span class="font-bold text-slate-800">${name}</span>
                        <span class="text-xs text-slate-500">${pct}% • ${pts} poin</span>
                    </div>
                    <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div class="h-2 rounded-full transition-all duration-500" style="width:${pct}%; background:${cfg.color}"></div>
                    </div>
                </div>`;
        }).join('');
    }

    // --- Rekomendasi kuis pilar ini (hanya yang bisa dikerjakan sekarang) ---
    const avail = [], locked = [];
    Object.entries(QUEST_SKILL_MAP).forEach(([qid, m]) => {
        if (!m.pts[pillar] || completedQuests.has(qid)) return;
        const conc = getConcentration(QUEST_WORLD[qid]);
        const isPlayable = getQuestState(qid, getFlatQuests(conc)) === 'current';
        (isPlayable ? avail : locked).push(qid);
    });

    let recHTML = '';
    if (avail.length) {
        recHTML += `<p class="text-sm text-slate-600 mb-2">Tingkatkan <b style="color:${cfg.color}">${cfg.label}</b>-mu:</p>`;
        avail.slice(0, 3).forEach(qid => {
            const quiz = quizData[qid];
            recHTML += `
                <button type="button" data-rec-quest="${qid}"
                    class="rec-btn w-full flex justify-between items-center gap-2 bg-slate-50 hover:bg-blue-50 border-2 rounded-lg px-4 py-2.5 text-left text-slate-900 transition"
                    style="border-color:${cfg.color}">
                    <span class="font-bold text-sm truncate">${quiz ? quiz.title : qid}</span>
                    <span class="text-xs font-bold text-slate-600 whitespace-nowrap">+${QUEST_XP[qid] || 0} XP</span>
                </button>`;
        });
        if (locked.length) {
            recHTML += `<p class="text-xs text-slate-500 mt-2">+${locked.length} kuis lain masih terkunci di jalur belajar.</p>`;
        }
    } else if (locked.length) {
        recHTML += `<p class="text-sm text-slate-500">Kuis pilar ini masih terkunci — selesaikan node sebelumnya di jalur belajarnya untuk membuka.</p>`;
    } else {
        recHTML += `<p class="text-sm font-semibold text-emerald-700">Semua kuis pilar ini sudah selesai.</p>`;
    }
    statRecommendations.innerHTML = recHTML;

    statModal.classList.remove('hidden');
}

// ============================================================
// AVATAR & NAMA (v8 — tidak berubah)
// ============================================================

function getAvatarContent() {
    const a = currentUser.avatar;
    if (isValidAvatar(a)) {
        if (a.type === 'image') return { html: `<img src="${a.value}" alt="Avatar" class="w-full h-full object-cover">` };
        if (a.type === 'emoji') return { text: a.value };
    }
    return { text: (currentUser.name || DEFAULT_NAME).charAt(0).toUpperCase() };
}

function applyProfileDisplays() {
    const c = getAvatarContent();
    [heroAvatarLearn, profileAvatarHeader, profileAvatarEdit].forEach(el => {
        if (!el) return;
        if (c.html) el.innerHTML = c.html;
        else el.textContent = c.text;
    });
    if (heroName) heroName.textContent = currentUser.name;
    if (sidebarHeroName) sidebarHeroName.textContent = currentUser.name;
    if (profileName) profileName.textContent = currentUser.name;
}

function openAvatarModal() { renderAvatarGrid(); avatarModal.classList.remove('hidden'); }

function renderAvatarGrid() {
    const current = (currentUser.avatar && currentUser.avatar.type === 'emoji') ? currentUser.avatar.value : null;
    avatarGrid.innerHTML = AVATAR_EMOJIS.map(e =>
        `<button type="button" data-emoji="${e}" class="avatar-option ${e === current ? 'selected' : ''}">${e}</button>`
    ).join('');
}

function resizeImage(file, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const SIZE = 128;
            const canvas = document.createElement('canvas');
            canvas.width = SIZE; canvas.height = SIZE;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, SIZE, SIZE);
            const min = Math.min(img.width, img.height);
            const sx = (img.width - min) / 2, sy = (img.height - min) / 2;
            ctx.drawImage(img, sx, sy, min, min, 0, 0, SIZE, SIZE);
            callback(canvas.toDataURL('image/jpeg', 0.85));
        };
        img.onerror = function () { alert('File gambar tidak bisa dibaca. Coba file lain.'); };
        img.src = e.target.result;
    };
    reader.onerror = function () { alert('Gagal membaca file.'); };
    reader.readAsDataURL(file);
}

function saveProfile() {
    const nama = nameInput.value.trim();
    if (!nama) { showProfileMsg('Nama tidak boleh kosong!', false); return; }
    currentUser.name = nama;
    saveGame();
    applyProfileDisplays();
    if (window.TrancensionAuth && typeof window.TrancensionAuth.syncProfileName === 'function') {
        window.TrancensionAuth.syncProfileName(nama);
    }
    showProfileMsg('Tersimpan ✓', true);
}

function showProfileMsg(text, ok) {
    if (!saveProfileMsg) return;
    saveProfileMsg.textContent = text;
    saveProfileMsg.classList.remove('hidden');
    saveProfileMsg.classList.toggle('text-emerald-400', ok);
    saveProfileMsg.classList.toggle('text-red-400', !ok);
    clearTimeout(showProfileMsg._timer);
    showProfileMsg._timer = setTimeout(() => saveProfileMsg.classList.add('hidden'), 2500);
}

// ============================================================
// HELPER DUNIA
// ============================================================

function getConcentration(id) {
    return CONCENTRATIONS.find(c => c.id === id) || CONCENTRATIONS[0];
}
function getFlatQuests(conc) { return conc.units.flatMap(u => u.quests); }
function countAllQuests() { return CONCENTRATIONS.reduce((sum, c) => sum + getFlatQuests(c).length, 0); }

function getQuestState(qid, flatQuests) {
    if (completedQuests.has(qid)) return 'done';
    const idx = flatQuests.indexOf(qid);
    if (idx <= 0) return 'current';
    return completedQuests.has(flatQuests[idx - 1]) ? 'current' : 'locked';
}

function markActiveWorldOption() {
    worldDropdown.querySelectorAll('[data-world]').forEach(b => {
        b.classList.toggle('active-world', b.dataset.world === currentUser.activeWorld);
    });
}

function renderPath() {
    const conc = getConcentration(currentUser.activeWorld);
    const flat = getFlatQuests(conc);

    document.body.dataset.theme = conc.theme;
    currentWorldName.textContent = conc.name;
    worldSwitcherFlag.textContent = conc.flag;
    pathWorldName.textContent = conc.name;
    markActiveWorldOption();

    let html = '';
    let nodeIndex = 0;

    conc.units.forEach(unit => {
        html += `
            <div class="unit-banner rounded-xl p-4 md:p-5 mb-2 shadow-lg">
                <div class="flex items-center justify-between gap-3">
                    <div>
                        <h3 class="text-xl font-extrabold">${unit.title}</h3>
                        <p class="text-sm opacity-90">${unit.subtitle}</p>
                    </div>
                    <span class="text-3xl" aria-hidden="true">📘</span>
                </div>
            </div>`;

        html += '<div class="path-wrap">';

        unit.quests.forEach(qid => {
            const state = getQuestState(qid, flat);
            const quiz = quizData[qid];
            const offset = PATH_OFFSETS[nodeIndex % PATH_OFFSETS.length];
            const icon = state === 'done' ? '✓' : (state === 'current' ? '★' : '🔒');
            const cleanTitle = quiz ? quiz.title.replace(/^Kuis:\s*/, '').replace(/^👑 BOSS:\s*/, 'BOSS: ') : qid;
            const bubble = state === 'current' ? '<span class="start-bubble">MULAI</span>' : '';

            const nodeTitle = state === 'done'
                ? `Ulangi / Review: ${cleanTitle} (Mode Latihan)`
                : `${cleanTitle} (+${QUEST_XP[qid] || 0} XP)`;

            html += `
                <div class="path-row">
                    <button type="button" class="path-node ${state}" data-quest-id="${qid}"
                        style="transform:translateX(${offset}px)"
                        title="${nodeTitle}"
                        ${state === 'locked' ? 'disabled' : ''}>
                        ${bubble}<span>${icon}</span>
                    </button>
                </div>`;

            nodeIndex++;
        });

        html += '</div>';
    });

    pathContainer.innerHTML = html;
}

function switchWorld(worldId) {
    const changed = currentUser.activeWorld !== worldId;
    currentUser.activeWorld = worldId;
    visitedWorlds.add(worldId);
    if (changed) {
        recordDailyProgress('explore', 1);
        saveGame();
        checkAchievements();
        if (window.Mascot) window.Mascot.react('world', { world: worldId });
    }
    renderPath();
    renderDashboardWidgets();
}

// ============================================================
// STREAK (+ STREAK FREEZE)
// ============================================================

function todayKey() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}

function touchStreak() {
    const today = new Date().toDateString();
    markTodayActive();
    if (currentUser.lastQuestDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    currentUser.streak = (currentUser.lastQuestDate === yesterday) ? currentUser.streak + 1 : 1;
    currentUser.lastQuestDate = today;
}

function markTodayActive() {
    const k = todayKey();
    if (!Array.isArray(currentUser.activeDates)) currentUser.activeDates = [];
    if (!currentUser.activeDates.includes(k)) {
        currentUser.activeDates.push(k);
        if (currentUser.activeDates.length > 90) currentUser.activeDates.shift();
    }
}

function recordAnswerStat(isCorrect) {
    if (!currentUser.quizStats) currentUser.quizStats = { correct: 0, attempts: 0 };
    currentUser.quizStats.attempts++;
    if (isCorrect) currentUser.quizStats.correct++;
}

function renderMonthlyCalendar() {
    if (!calGrid) return;
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const todayDateNum = now.getDate();

    if (calMonthTitle) {
        calMonthTitle.textContent = now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }
    if (calStreakSummary) {
        calStreakSummary.textContent = `Streak: ${currentUser.streak} hari`;
    }

    const activeSet = new Set(Array.isArray(currentUser.activeDates) ? currentUser.activeDates : []);
    const firstDay = new Date(year, month, 1).getDay(); // 0=Min .. 6=Sab
    const startOffset = (firstDay + 6) % 7; // Mulai dari Senin (S S R K J S M)
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const mStr = String(month + 1).padStart(2, '0');

    const dows = ['S', 'S', 'R', 'K', 'J', 'S', 'M'];
    let html = dows.map(d => `<div class="cal-dow">${d}</div>`).join('');
    for (let i = 0; i < startOffset; i++) {
        html += '<div></div>';
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const key = `${year}-${mStr}-${String(d).padStart(2, '0')}`;
        const isActive = activeSet.has(key);
        const isToday = d === todayDateNum;
        const cls = ['cal-day', isActive ? 'active' : '', isToday ? 'today' : ''].filter(Boolean).join(' ');
        html += `<div class="${cls}" title="${key}">${d}</div>`;
    }
    calGrid.innerHTML = html;
}

function renderDashboardWidgets() {
    const saldo = getGems();
    if (kpiXpText) kpiXpText.textContent = `${currentUser.totalXp.toLocaleString('id-ID')} XP`;
    if (kpiLevelText) kpiLevelText.textContent = `Level ${currentUser.level}`;
    if (kpiTitleShort) kpiTitleShort.textContent = getCurrentTitle();
    if (kpiStreakText) kpiStreakText.textContent = `${currentUser.streak} Hari`;
    if (kpiGemsHeartsText) kpiGemsHeartsText.textContent = `${saldo} 💎`;
    if (kpiHeartsSub) kpiHeartsSub.textContent = `${currentUser.hearts}/${MAX_HEARTS} Nyawa • Toko`;

    // Greeting speech bubble (natural, real state)
    if (dashMascotSpeech) {
        const d = ensureDailyState();
        const readyDaily = DAILY_QUEST_DEFS.filter(q => q.getVal(d) >= q.target && !d.claimed.includes(q.id)).length;
        if (readyDaily > 0) {
            dashMascotSpeech.textContent = `Ada ${readyDaily} Misi Harian siap diklaim! Ambil bonus permatamu di panel kanan.`;
        } else if (currentUser.streak >= 2) {
            dashMascotSpeech.textContent = `Keren! Streak ${currentUser.streak} harimu sedang menyala. Pertahankan ritmemu hari ini!`;
        } else {
            const conc = getConcentration(currentUser.activeWorld);
            dashMascotSpeech.textContent = `Fokus hari ini: ${conc.name}. Selesaikan 1 modul untuk menyalakan streak-mu!`;
        }
    }

    // Course Progress Card (Active World)
    const conc = getConcentration(currentUser.activeWorld);
    const flat = getFlatQuests(conc);
    const done = flat.filter(q => completedQuests.has(q)).length;
    const pct = flat.length ? Math.round((done / flat.length) * 100) : 0;

    if (progressWorldName) progressWorldName.textContent = conc.name;
    if (progressWorldIcon) progressWorldIcon.textContent = conc.flag;
    if (progressModuleCount) progressModuleCount.textContent = `${done} dari ${flat.length} modul selesai`;
    if (progressWorldPct) progressWorldPct.textContent = `${pct}% selesai`;
    if (progressWorldBar) progressWorldBar.style.width = `${pct}%`;
    if (continueQuestBtn) {
        continueQuestBtn.textContent = done >= flat.length ? 'Ulangi Modul' : 'Lanjutkan';
    }

    // Right-rail: Ringkasan Akurasi & 4 Dunia
    if (dashAccuracyText) {
        const st = currentUser.quizStats || { correct: 0, attempts: 0 };
        dashAccuracyText.textContent = st.attempts > 0
            ? `${Math.round((st.correct / st.attempts) * 100)}%`
            : '—';
    }
    if (dashWorldMiniList) {
        dashWorldMiniList.innerHTML = CONCENTRATIONS.map(c => {
            const cFlat = getFlatQuests(c);
            const cDone = cFlat.filter(q => completedQuests.has(q)).length;
            const cPct = cFlat.length ? Math.round((cDone / cFlat.length) * 100) : 0;
            const isCur = c.id === currentUser.activeWorld;
            return `
                <button type="button" data-goto-world="${c.id}"
                    class="w-full text-left px-3 py-2 rounded-lg border transition ${isCur ? 'bg-blue-50 border-blue-300' : 'bg-slate-50 border-slate-200 hover:bg-blue-50/60'}">
                    <div class="flex items-center justify-between text-xs mb-1">
                        <span class="font-bold text-slate-800 truncate">${c.flag} ${c.name}</span>
                        <span class="font-bold text-blue-700 shrink-0 ml-2">${cDone}/${cFlat.length}</span>
                    </div>
                    <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div class="h-1.5 rounded-full bg-blue-600" style="width:${cPct}%"></div>
                    </div>
                </button>`;
        }).join('');
    }

    renderMonthlyCalendar();
}

function launchContinueQuest() {
    const conc = getConcentration(currentUser.activeWorld);
    const flat = getFlatQuests(conc);
    if (!flat.length) return;
    const nextQid = flat.find(qid => !completedQuests.has(qid)) || flat[flat.length - 1];
    const isReplay = completedQuests.has(nextQid);
    activeQuestData = { questId: nextQid, xpToAdd: QUEST_XP[nextQid] || 20, isReplay, reward: null };
    loadQuiz(nextQid);
}

function normalizeStreak() {
    if (!currentUser.lastQuestDate) { currentUser.streak = 0; return; }
    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);
    const lastDate = new Date(currentUser.lastQuestDate);
    if (isNaN(lastDate.getTime())) { currentUser.streak = 0; return; }
    lastDate.setHours(0, 0, 0, 0);

    const diffDays = Math.round((todayDate - lastDate) / 86400000);
    if (diffDays <= 1) return;

    if (diffDays === 2 && currentUser.streak > 0 && currentUser.streakFreezes > 0) {
        currentUser.streakFreezes--;
        currentUser.lastQuestDate = new Date(Date.now() - 86400000).toDateString();
        saveGame();
        enqueueAchievementToast({
            icon: '🛡️',
            title: 'Streak Freeze Terpakai!',
            desc: `Streak ${currentUser.streak} harimu berhasil diselamatkan.`
        });
        return;
    }

    currentUser.streak = 0;
}

// ============================================================
// DOMPET PERMATA BRIDGE, NYAWA (SOFT-PENALTY), TOKO & MISI HARIAN
// ============================================================

function getGems() {
    if (window.Dompet && typeof window.Dompet.baca === 'function') {
        return window.Dompet.baca();
    }
    return currentUser.gems || 0;
}

function awardGems(amount, reason) {
    if (!amount || amount <= 0) return;
    if (window.Dompet && typeof window.Dompet.tambah === 'function') {
        window.Dompet.tambah(amount, reason || 'reward');
        currentUser.gems = window.Dompet.baca();
    } else {
        currentUser.gems = (currentUser.gems || 0) + amount;
    }
}

function spendGems(amount, reason) {
    if (amount <= 0) return true;
    if (window.Dompet && typeof window.Dompet.kurangi === 'function') {
        const ok = window.Dompet.kurangi(amount, reason || 'toko');
        if (ok) currentUser.gems = window.Dompet.baca();
        return ok;
    }
    if ((currentUser.gems || 0) < amount) return false;
    currentUser.gems -= amount;
    return true;
}

function regenHearts() {
    if (currentUser.hearts >= MAX_HEARTS) {
        currentUser.hearts = MAX_HEARTS;
        currentUser.lastHeartLossAt = null;
        return false;
    }
    if (!currentUser.lastHeartLossAt) {
        currentUser.lastHeartLossAt = Date.now();
        return false;
    }
    const elapsed = Date.now() - currentUser.lastHeartLossAt;
    const gained = Math.floor(elapsed / HEART_REGEN_MS);
    if (gained <= 0) return false;

    currentUser.hearts = Math.min(MAX_HEARTS, currentUser.hearts + gained);
    if (currentUser.hearts >= MAX_HEARTS) {
        currentUser.lastHeartLossAt = null;
    } else {
        currentUser.lastHeartLossAt += gained * HEART_REGEN_MS;
    }
    saveGame();
    return true;
}

function loseHeart() {
    regenHearts();
    if (currentUser.hearts <= 0) return;
    if (currentUser.hearts === MAX_HEARTS) {
        currentUser.lastHeartLossAt = Date.now();
    }
    currentUser.hearts = Math.max(0, currentUser.hearts - 1);
    saveGame();
    updateUI();
    updateQuizHeartsUI(true);
}

function formatNextHeartTimer() {
    if (currentUser.hearts >= MAX_HEARTS || !currentUser.lastHeartLossAt) return 'Penuh';
    const remMs = Math.max(0, HEART_REGEN_MS - ((Date.now() - currentUser.lastHeartLossAt) % HEART_REGEN_MS));
    const totalSec = Math.ceil(remMs / 1000);
    const m = String(Math.floor(totalSec / 60)).padStart(2, '0');
    const s = String(totalSec % 60).padStart(2, '0');
    return `+1 ❤️ dalam ${m}:${s}`;
}

function updateQuizHeartsUI(animateLoss) {
    const isReplay = Boolean(activeQuestData && activeQuestData.isReplay);
    if (quizReplayBadge) {
        quizReplayBadge.classList.toggle('hidden', !isReplay);
    }
    if (quizHeartsBadge) {
        quizHeartsBadge.textContent = isReplay ? '❤️ Bebas' : `❤️ ${currentUser.hearts}`;
        if (animateLoss && !isReplay) {
            quizHeartsBadge.classList.remove('heart-lost');
            void quizHeartsBadge.offsetWidth;
            quizHeartsBadge.classList.add('heart-lost');
        }
    }
    if (quizSoftPenaltyBanner) {
        quizSoftPenaltyBanner.classList.toggle('hidden', isReplay || currentUser.hearts > 0);
    }
}

function updateQuizComboUI() {
    if (!quizComboBadge) return;
    if (slideState.combo >= 2) {
        quizComboBadge.textContent = `🔥 Combo ${slideState.combo}x`;
        quizComboBadge.classList.remove('hidden', 'pop-in');
        void quizComboBadge.offsetWidth;
        quizComboBadge.classList.add('pop-in');
    } else {
        quizComboBadge.classList.add('hidden');
    }
}

// --- MISI HARIAN ---
function ensureDailyState() {
    const today = todayKey();
    if (!currentUser.daily || currentUser.daily.date !== today) {
        currentUser.daily = { date: today, questsDone: 0, maxCombo: 0, explored: 0, claimed: [] };
        saveGame();
    }
    if (!Array.isArray(currentUser.daily.claimed)) currentUser.daily.claimed = [];
    return currentUser.daily;
}

function recordDailyProgress(type, value) {
    const d = ensureDailyState();
    let changed = false;
    if (type === 'quiz') {
        d.questsDone = (d.questsDone || 0) + (value || 1);
        changed = true;
    } else if (type === 'combo') {
        if ((value || 0) > (d.maxCombo || 0)) {
            d.maxCombo = value;
            changed = true;
        }
    } else if (type === 'explore') {
        d.explored = (d.explored || 0) + (value || 1);
        changed = true;
    }
    if (changed) {
        saveGame();
        renderDailyQuests();
    }
}
window.trackDailyExplore = () => recordDailyProgress('explore', 1);

function renderDailyQuests() {
    if (!dailyQuestList) return;
    const d = ensureDailyState();
    let completedCount = 0;
    let readyCount = 0;

    dailyQuestList.innerHTML = DAILY_QUEST_DEFS.map(q => {
        const cur = Math.min(q.getVal(d), q.target);
        const pct = Math.round((cur / q.target) * 100);
        const isDone = cur >= q.target;
        const isClaimed = d.claimed.includes(q.id);
        if (isDone) completedCount++;
        if (isDone && !isClaimed) readyCount++;

        const cardCls = isClaimed ? 'claimed' : (isDone ? 'ready' : '');
        const actionHTML = isClaimed
            ? `<span class="text-xs font-bold text-emerald-700">Diklaim ✓</span>`
            : isDone
                ? `<button type="button" data-claim-daily="${q.id}" data-dompet-lewat
                           class="bg-amber-400 hover:bg-amber-500 text-slate-900 font-extrabold text-xs px-3 py-1.5 rounded-lg transition">
                       Klaim +${q.gems} 💎
                   </button>`
                : `<span class="text-xs text-slate-500 font-semibold" data-dompet-lewat>+${q.gems} 💎 • +${q.xp} XP</span>`;

        return `
            <div class="daily-card ${cardCls}">
                <div class="flex items-start justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="text-base shrink-0">${q.icon}</span>
                        <span class="font-bold text-xs text-slate-800 leading-snug">${q.title}</span>
                    </div>
                    <span class="text-xs font-bold text-slate-500 shrink-0">${cur}/${q.target}</span>
                </div>
                <div class="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div class="h-1.5 rounded-full transition-all duration-300"
                         style="width:${pct}%; background:${isClaimed ? '#16A34A' : (isDone ? '#D97706' : 'var(--theme)')}"></div>
                </div>
                <div class="flex items-center justify-between pt-0.5">${actionHTML}</div>
            </div>`;
    }).join('');

    if (dailyProgressPill) dailyProgressPill.textContent = `${completedCount}/${DAILY_QUEST_DEFS.length}`;
    if (dailyClaimBadge) {
        dailyClaimBadge.classList.toggle('hidden', readyCount === 0);
        dailyClaimBadge.textContent = `${readyCount} siap diklaim!`;
    }
    if (dailyQuestBody && dailyQuestChevron) {
        dailyQuestBody.classList.toggle('hidden', currentUser.dailyCollapsed);
        dailyQuestChevron.style.transform = currentUser.dailyCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)';
    }
}

function claimDailyQuest(qid) {
    const d = ensureDailyState();
    const def = DAILY_QUEST_DEFS.find(x => x.id === qid);
    if (!def || d.claimed.includes(qid)) return;
    if (def.getVal(d) < def.target) return;

    d.claimed.push(qid);
    markTodayActive();
    awardGems(def.gems, 'misi_harian');
    addXP(def.xp);
    saveGame();
    updateUI();
    renderDailyQuests();
    checkAchievements();

    if (window.SFX) window.SFX.claim();
    if (window.Confetti) window.Confetti.burst({ count: 45, originY: 0.45 });
    if (window.Mascot) window.Mascot.react('dailyClaim');
    if (window.TrancensionAuth) {
        window.TrancensionAuth.logEvent('daily_claim', { quest_id: qid, gems: def.gems, xp: def.xp });
    }
}

// --- TOKO PERMATA ---
function showShopFeedback(msg, ok) {
    if (!shopFeedback) return;
    shopFeedback.textContent = msg;
    shopFeedback.classList.remove('hidden', 'text-emerald-400', 'text-rose-400');
    shopFeedback.classList.add(ok ? 'text-emerald-400' : 'text-rose-400');
    clearTimeout(showShopFeedback._t);
    showShopFeedback._t = setTimeout(() => shopFeedback.classList.add('hidden'), 2600);
}

function renderShopModal() {
    if (!shopModal || !shopItemsList) return;
    regenHearts();
    const saldo = getGems();
    if (shopGemsText) shopGemsText.textContent = saldo;
    if (shopHeartStatus) {
        shopHeartStatus.textContent = currentUser.hearts >= MAX_HEARTS
            ? `❤️ ${currentUser.hearts}/${MAX_HEARTS} (Penuh)`
            : `❤️ ${currentUser.hearts}/${MAX_HEARTS} • ${formatNextHeartTimer()}`;
    }

    shopItemsList.innerHTML = SHOP_ITEMS.map(item => {
        let disabled = false;
        let statusNote = '';
        let btnLabel = `💎 ${item.price}`;

        if (item.id === 'refill_hearts') {
            if (currentUser.hearts >= MAX_HEARTS) {
                disabled = true;
                btnLabel = 'Sudah Penuh';
            }
        } else if (item.id === 'streak_freeze') {
            statusNote = `Dimiliki: ${currentUser.streakFreezes}/${MAX_STREAK_FREEZES}`;
            if (currentUser.streakFreezes >= MAX_STREAK_FREEZES) {
                disabled = true;
                btnLabel = 'Stok Penuh';
            }
        } else if (item.id === 'xp_booster') {
            statusNote = currentUser.xpBooster ? 'Status: Aktif untuk kuis berikutnya' : 'Status: Belum aktif';
            if (currentUser.xpBooster) {
                disabled = true;
                btnLabel = 'Aktif ⚡';
            }
        }

        const cantAfford = !disabled && saldo < item.price;
        const btnClass = disabled
            ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
            : cantAfford
                ? 'bg-slate-200 text-slate-500 hover:bg-slate-300'
                : 'btn-theme';

        return `
            <div class="shop-item">
                <div class="flex items-start gap-3 min-w-0">
                    <span class="text-2xl shrink-0 mt-0.5">${item.icon}</span>
                    <div class="min-w-0">
                        <p class="font-bold text-sm text-slate-900">${item.name}</p>
                        <p class="text-xs text-slate-500 leading-relaxed">${item.desc}</p>
                        ${statusNote ? `<p class="text-[11px] font-bold text-blue-700 mt-1">${statusNote}</p>` : ''}
                    </div>
                </div>
                <button type="button" data-shop-buy="${item.id}" data-dompet-lewat
                        ${disabled ? 'disabled' : ''}
                        class="${btnClass} font-extrabold text-xs px-3.5 py-2 rounded-lg shrink-0 whitespace-nowrap transition">
                    ${btnLabel}
                </button>
            </div>`;
    }).join('');
}

function openShopModal() {
    if (!shopModal) return;
    renderShopModal();
    shopModal.classList.remove('hidden');
    clearInterval(shopTimerInterval);
    shopTimerInterval = setInterval(() => {
        if (shopModal.classList.contains('hidden')) {
            clearInterval(shopTimerInterval);
            return;
        }
        if (regenHearts()) updateUI();
        if (shopHeartStatus) {
            shopHeartStatus.textContent = currentUser.hearts >= MAX_HEARTS
                ? `❤️ ${currentUser.hearts}/${MAX_HEARTS} (Penuh)`
                : `❤️ ${currentUser.hearts}/${MAX_HEARTS} • ${formatNextHeartTimer()}`;
        }
    }, 1000);
}

function closeShopModal() {
    if (shopModal) shopModal.classList.add('hidden');
    clearInterval(shopTimerInterval);
}

function buyShopItem(itemId) {
    const item = SHOP_ITEMS.find(x => x.id === itemId);
    if (!item) return;

    if (itemId === 'refill_hearts' && currentUser.hearts >= MAX_HEARTS) {
        showShopFeedback('Nyawamu sudah penuh!', false);
        return;
    }
    if (itemId === 'streak_freeze' && currentUser.streakFreezes >= MAX_STREAK_FREEZES) {
        showShopFeedback('Stok Streak Freeze sudah maksimal (2).', false);
        return;
    }
    if (itemId === 'xp_booster' && currentUser.xpBooster) {
        showShopFeedback('XP Booster 2x sudah aktif!', false);
        return;
    }

    if (!spendGems(item.price, 'toko_' + itemId)) {
        if (window.SFX) window.SFX.wrong();
        showShopFeedback(`Permata belum cukup (butuh ${item.price} 💎). Kerjakan kuis atau Misi Harian!`, false);
        return;
    }

    if (itemId === 'refill_hearts') {
        currentUser.hearts = MAX_HEARTS;
        currentUser.lastHeartLossAt = null;
        showShopFeedback('❤️ Nyawa terisi penuh 5/5!', true);
    } else if (itemId === 'streak_freeze') {
        currentUser.streakFreezes++;
        showShopFeedback(`🛡️ Streak Freeze dibeli! (Stok: ${currentUser.streakFreezes})`, true);
    } else if (itemId === 'xp_booster') {
        currentUser.xpBooster = true;
        showShopFeedback('⚡ XP Booster 2x aktif untuk kuis berikutnya!', true);
    }

    saveGame();
    updateUI();
    updateQuizHeartsUI(false);
    renderShopModal();
    if (window.SFX) window.SFX.buy();
    if (window.Mascot) window.Mascot.react('shopBuy');
    if (window.TrancensionAuth) {
        window.TrancensionAuth.logEvent('shop_buy', { item_id: itemId, price: item.price });
    }
}

// --- TOAST ACHIEVEMENT REAL-TIME ---
function enqueueAchievementToast(item) {
    achievementToastQueue.push(item);
    if (!achievementToastShowing) showNextAchievementToast();
}

function showNextAchievementToast() {
    if (!achievementToast || achievementToastQueue.length === 0) {
        achievementToastShowing = false;
        return;
    }
    achievementToastShowing = true;
    const item = achievementToastQueue.shift();

    if (achToastIcon) achToastIcon.textContent = item.icon;
    if (achToastTitle) achToastTitle.textContent = item.title;
    if (achToastDesc) achToastDesc.textContent = item.desc;

    achievementToast.classList.remove('hidden', 'ach-toast-pop');
    void achievementToast.offsetWidth;
    achievementToast.classList.add('ach-toast-pop');

    if (window.SFX) window.SFX.achievement();
    if (window.Confetti) window.Confetti.burst({ count: 55, originX: 0.85, originY: 0.18 });

    setTimeout(() => {
        achievementToast.classList.add('hidden');
        setTimeout(showNextAchievementToast, 260);
    }, 3800);
}

function seedAchievementsIfNeeded() {
    if (Array.isArray(currentUser.unlockedAchievements)) return;
    currentUser.unlockedAchievements = ACHIEVEMENTS.filter(a => a.check()).map(a => a.title);
    saveGame();
}

function checkAchievements() {
    if (!Array.isArray(currentUser.unlockedAchievements)) {
        seedAchievementsIfNeeded();
        return;
    }
    let newlyUnlocked = false;
    ACHIEVEMENTS.forEach(a => {
        if (a.check() && !currentUser.unlockedAchievements.includes(a.title)) {
            currentUser.unlockedAchievements.push(a.title);
            newlyUnlocked = true;
            enqueueAchievementToast({ icon: a.icon, title: a.title, desc: a.desc });
        }
    });
    if (newlyUnlocked) saveGame();
}

function updateSfxButton() {
    if (!sfxToggleBtn || !window.SFX) return;
    const isMuted = window.SFX.isMuted();
    sfxToggleBtn.textContent = isMuted ? '🔇' : '🔊';
    sfxToggleBtn.title = isMuted ? 'Suara bisu (klik untuk aktifkan)' : 'Suara aktif (klik untuk bisukan)';
}

// --- MODE TERANG / MALAM ---
const COLOR_MODE_KEY = 'trancension_color_mode';

function applyColorMode(mode) {
    const isDark = mode === 'dark';
    if (isDark) document.documentElement.dataset.colorMode = 'dark';
    else delete document.documentElement.dataset.colorMode;

    try { localStorage.setItem(COLOR_MODE_KEY, isDark ? 'dark' : 'light'); } catch (e) {}

    if (themeModeToggleBtn) {
        themeModeToggleBtn.textContent = isDark ? '☀️' : '🌙';
        themeModeToggleBtn.title = isDark ? 'Aktifkan Mode Terang' : 'Aktifkan Mode Malam';
        themeModeToggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    }
    if (statModal && !statModal.classList.contains('hidden')) {
        drawRadar(hitungSkills().skills);
    }
}

// ============================================================
// PENCAPAIAN
// ============================================================

const ACHIEVEMENTS = [
    { icon: '🎯', title: 'Langkah Pertama',  desc: 'Selesaikan quest pertamamu',            check: () => completedQuests.size >= 1 },
    { icon: '📚', title: 'Setengah Jalan',   desc: 'Selesaikan 5 quest',                    check: () => completedQuests.size >= 5 },
    { icon: '👑', title: 'Penakluk Boss',    desc: 'Taklukkan quest Capstone',              check: () => completedQuests.has('q8') },
    { icon: '🧭', title: 'Penjelajah Dunia', desc: 'Kunjungi semua 4 konsentrasi',          check: () => visitedWorlds.size >= CONCENTRATIONS.length },
    { icon: '💎', title: 'Kolektor Permata', desc: 'Kumpulkan 50 gems',                     check: () => getGems() >= 50 },
    { icon: '🔥', title: 'Api yang Menyala', desc: 'Streak 3 hari beruntun',                check: () => currentUser.streak >= 3 },
    { icon: '⭐', title: 'Naik Kelas',       desc: 'Capai Level 3',                         check: () => currentUser.level >= 3 },
    { icon: '🏆', title: 'Master Academy',   desc: 'Selesaikan SEMUA quest di semua dunia', check: () => completedQuests.size >= countAllQuests() }
];

// ============================================================
// NAVIGASI & PROFIL
// ============================================================

function showPage(page) {
    document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
    const target = document.getElementById('page-' + page);
    if (target) target.classList.remove('hidden');
    navButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.page === page));
    if (topPageHeading) {
        const titles = { learn: 'Dashboard', tutor: 'AI Tutor', mading: 'Mading', profile: 'Profil' };
        topPageHeading.textContent = titles[page] || 'Dashboard';
    }
    if (page === 'profile') renderProfile();
    window.scrollTo({ top: 0 });
}

function renderProfile() {
    if (profileJoinedDate && currentUser.joinedDate) {
        const d = new Date(currentUser.joinedDate);
        profileJoinedDate.textContent = 'Bergabung ' +
            d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }

    if (nameInput) nameInput.value = currentUser.name;
    applyProfileDisplays();
    updateTitleDisplays(); // [v9] gelar terkini

    profileStats.innerHTML = `
        <div class="stat-card"><span class="stat-value">${currentUser.streak}</span><span class="stat-label">🔥 Hari Beruntun</span></div>
        <div class="stat-card"><span class="stat-value">${currentUser.totalXp}</span><span class="stat-label">⚡ Total XP</span></div>
        <div class="stat-card"><span class="stat-value">${getGems()}</span><span class="stat-label">💎 Permata</span></div>
        <div class="stat-card"><span class="stat-value">${currentUser.level}</span><span class="stat-label">⭐ Level</span></div>`;

    worldProgressList.innerHTML = CONCENTRATIONS.map(c => {
        const flat = getFlatQuests(c);
        const done = flat.filter(q => completedQuests.has(q)).length;
        const pct = flat.length ? Math.round((done / flat.length) * 100) : 0;
        const complete = done === flat.length;
        return `
            <button type="button" data-goto-world="${c.id}" class="world-progress-row">
                <span class="text-2xl shrink-0">${c.flag}</span>
                <span class="flex-1 min-w-0">
                    <span class="flex justify-between items-baseline mb-1">
                        <span class="font-bold text-slate-900 truncate">${c.name}</span>
                        <span class="text-xs font-semibold text-slate-500 whitespace-nowrap ml-2">${done}/${flat.length} node ${complete ? '🏆' : ''}</span>
                    </span>
                    <span class="block w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
                        <span class="block h-2.5 rounded-full world-progress-bar" style="width:${pct}%"></span>
                    </span>
                </span>
                <span class="text-slate-400 text-sm shrink-0">›</span>
            </button>`;
    }).join('');

    const unlockedCount = ACHIEVEMENTS.filter(a => a.check()).length;
    achCountText.textContent = `${unlockedCount} / ${ACHIEVEMENTS.length} terbuka`;
    achievementList.innerHTML = ACHIEVEMENTS.map(a => {
        const ok = a.check();
        return `
            <div class="achievement-card ${ok ? 'unlocked' : ''}">
                <span class="text-2xl shrink-0">${a.icon}</span>
                <span class="min-w-0">
                    <span class="block font-bold text-sm text-slate-900">${a.title}</span>
                    <span class="block text-xs text-slate-500">${a.desc}</span>
                </span>
                <span class="ml-auto text-base shrink-0">${ok ? '✅' : '🔒'}</span>
            </div>`;
    }).join('');
}

// ============================================================
// FUNGSI INTI
// ============================================================

function updateUI() {
    const xpPercentage = (currentUser.xp / currentUser.xpToNextLevel) * 100;
    xpBar.style.width = `${xpPercentage}%`;
    xpText.textContent = `${currentUser.xp} / ${currentUser.xpToNextLevel} XP`;
    levelText.textContent = `Level ${currentUser.level}`;
    topLevelText.textContent = `${currentUser.level}`;
    gemsText.textContent = getGems();
    streakText.textContent = currentUser.streak;
    if (heartsText) heartsText.textContent = currentUser.hearts;
    if (streakFreezeBadge) streakFreezeBadge.classList.toggle('hidden', currentUser.streakFreezes <= 0);
    if (boosterBadge) boosterBadge.classList.toggle('hidden', !currentUser.xpBooster);
    renderDashboardWidgets();
}

function addXP(amount) {
    currentUser.totalXp += amount;
    currentUser.xp += amount;
    while (currentUser.xp >= currentUser.xpToNextLevel) levelUp();
    updateUI();
}

function levelUp() {
    currentUser.xp = currentUser.xp - currentUser.xpToNextLevel;
    currentUser.level++;
    currentUser.xpToNextLevel = Math.floor(currentUser.xpToNextLevel * XP_GROWTH);
    newLevelText.textContent = `Level ${currentUser.level}`;
    levelUpModal.classList.remove('hidden');
    if (window.SFX) window.SFX.levelUp();
    if (window.Confetti) window.Confetti.burst({ count: 120, originY: 0.4, spread: 13 });
    if (window.Mascot) window.Mascot.react('levelUp', { level: currentUser.level });
    if (window.TrancensionAuth) {
        window.TrancensionAuth.logEvent('level_up', { new_level: currentUser.level });
    }
}

/**
 * Urutan 3 fase (fix lama, dipertahankan) + pilar keahlian + gamifikasi:
 * 1. Catat gelar lama -> masukkan quest ke state (pilar ikut naik karena derived)
 * 2. addXP (level up) + update angka pilar + cek evolusi gelar + misi harian + achievement
 * 3. Save + render path
 */
function completeQuest() {
    const { questId, xpToAdd, reward, isReplay } = activeQuestData;

    // Mode Review/Replay: beri bonus latihan ringan tanpa mengubah status quest / pilar / booster
    if (isReplay) {
        const reviewXp = reward ? reward.finalXp : 10;
        addXP(reviewXp);
        checkAchievements();
        saveGame();
        if (window.Mascot) window.Mascot.react('replayComplete');
        if (window.TrancensionAuth) {
            window.TrancensionAuth.logEvent('replay_complete', {
                quest_id: questId,
                world: QUEST_WORLD[questId] || currentUser.activeWorld,
                xp: reviewXp
            });
        }
        return;
    }

    const finalXp = reward ? reward.finalXp : xpToAdd;
    const finalGems = reward ? reward.finalGems : GEMS_PER_QUEST;
    const usedBooster = Boolean(reward && reward.usedBooster);

    // FASE 1: state
    const oldTitle = getCurrentTitle();
    completedQuests.add(questId);
    if (finalGems > 0) awardGems(finalGems, 'quest_' + questId);
    if (usedBooster) currentUser.xpBooster = false;
    touchStreak();
    recordDailyProgress('quiz', 1);

    // FASE 2: update UI / level up / pilar / gelar / pencapaian
    addXP(finalXp);
    updateSkillDisplay(questId);
    cekEvolusiGelar(oldTitle);
    checkAchievements();

    // FASE 3: simpan + refresh path
    saveGame();
    renderPath();
    renderDailyQuests();
    if (window.Mascot) window.Mascot.react('questComplete');
    if (window.TrancensionAuth) {
        window.TrancensionAuth.logEvent('quest_complete', {
            quest_id: questId,
            world: QUEST_WORLD[questId] || currentUser.activeWorld,
            xp: finalXp,
            gems: finalGems,
            max_combo: slideState.maxCombo
        });
    }
}

// ============ FITUR: KOCOK POSISI OPSI (SHUFFLE MULTI-TIPE) ============
const HURUF_OPSI = ['A', 'B', 'C', 'D'];

function kocokOpsiKuis(kuisAsli) {
    // Deep-copy: data asli di quiz-data.js tidak boleh tersentuh
    const kuisBaru = JSON.parse(JSON.stringify(kuisAsli));

    kuisBaru.questions.forEach(q => {
        const tipe = q.type || 'mcq';

        if (tipe === 'order' && Array.isArray(q.steps)) {
            const acak = q.steps.slice();
            for (let i = acak.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [acak[i], acak[j]] = [acak[j], acak[i]];
            }
            // Pastikan tidak kebetulan persis sama dengan urutan jawaban benar
            if (acak.length > 1 && acak.every((s, idx) => s === q.steps[idx])) {
                [acak[0], acak[1]] = [acak[1], acak[0]];
            }
            q.shuffled_steps = acak;
            return;
        }

        if (tipe === 'tf' || !q.options) return;

        const keys = Object.keys(q.options);
        const urutanAsal = keys.slice();
        for (let i = urutanAsal.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [urutanAsal[i], urutanAsal[j]] = [urutanAsal[j], urutanAsal[i]];
        }

        const opsiBaru = {};
        urutanAsal.forEach((hurufAsal, idx) => {
            opsiBaru[keys[idx]] = q.options[hurufAsal];
        });

        q.correct_answer = keys[urutanAsal.indexOf(q.correct_answer)];
        q.options = opsiBaru;
    });

    return kuisBaru;
}

// ============================================================
// SLIDE ENGINE (mendukung mcq | tf | order | case + Mode Review)
// ============================================================

function loadQuiz(questId) {
    regenHearts();
    const quiz = kocokOpsiKuis(quizData[questId]);   // posisi opsi diacak tiap kuis dimulai
    if (!quiz || !quiz.questions || quiz.questions.length === 0) {
        console.error('Data kuis tidak ditemukan untuk quest:', questId);
        return;
    }
    quizTitle.textContent = quiz.title;
    slideState = {
        slides: quiz.questions,
        currentSlide: 0,
        isAnswered: false,
        wrongThisSlide: false,
        combo: 0,
        maxCombo: 0,
        mistakes: 0,
        orderPlaced: []
    };
    updateQuizHeartsUI(false);
    updateQuizComboUI();
    renderSlide();
    quizModal.classList.remove('hidden');
}

function renderOrderSlideUI(slide, wrongIndices) {
    const pool = slide.shuffled_steps || slide.steps || [];
    const placed = slideState.orderPlaced;
    const remaining = pool.filter(s => !placed.includes(s));
    const allPlaced = placed.length === pool.length;
    const wrongSet = new Set(wrongIndices || []);

    let html = '<div class="space-y-4">';

    // Area slot urutan yang sudah dipilih
    html += '<div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Urutan Pilihanmu (klik item untuk melepas):</p><div class="order-slot-list">';
    if (placed.length === 0) {
        html += '<div class="text-xs text-gray-500 italic border border-dashed border-gray-600 rounded-lg px-4 py-3 text-center">Klik langkah-langkah di bawah secara berurutan (1 → ' + pool.length + ')</div>';
    } else {
        placed.forEach((step, idx) => {
            const cls = slideState.isAnswered
                ? 'option-correct'
                : (wrongSet.has(idx) ? 'option-wrong shake' : 'placed');
            html += `
                <button type="button" data-order-remove="${idx}" ${slideState.isAnswered ? 'disabled' : ''}
                    class="order-item ${cls}">
                    <span class="order-num">${idx + 1}</span>
                    <span class="flex-1">${step}</span>
                    ${slideState.isAnswered ? '<span class="text-xs text-emerald-300 font-bold">✓</span>' : '<span class="text-xs text-gray-400">✕</span>'}
                </button>`;
        });
    }
    html += '</div></div>';

    // Pool langkah yang belum dipilih
    if (!slideState.isAnswered && remaining.length > 0) {
        html += '<div><p class="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Pilih Langkah Berikutnya:</p><div class="order-slot-list">';
        remaining.forEach(step => {
            const poolIdx = pool.indexOf(step);
            html += `
                <button type="button" data-order-add="${poolIdx}" class="order-item">
                    <span class="order-num">+</span>
                    <span class="flex-1">${step}</span>
                </button>`;
        });
        html += '</div></div>';
    }

    // Tombol Cek Urutan & Reset
    if (!slideState.isAnswered) {
        html += `
            <div class="flex items-center gap-2 pt-1">
                <button type="button" data-order-check="1" ${allPlaced ? '' : 'disabled'}
                    class="${allPlaced ? 'btn-theme' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} font-bold text-sm px-5 py-2.5 rounded-lg transition">
                    Cek Urutan ✓
                </button>
                ${placed.length > 0 ? '<button type="button" data-order-reset="1" class="bg-slate-100 hover:bg-slate-200 border border-slate-300 text-slate-700 font-semibold text-xs px-3.5 py-2.5 rounded-lg transition">Reset Urutan</button>' : ''}
            </div>`;
    }

    html += '</div>';
    slideOptions.innerHTML = html;
}

function renderSlide() {
    slideState.isAnswered = false;
    slideState.wrongThisSlide = false;
    slideState.orderPlaced = [];

    const slide = slideState.slides[slideState.currentSlide];
    const total = slideState.slides.length;
    const tipe = slide.type || 'mcq';

    slideCounter.textContent = `Slide ${slideState.currentSlide + 1} / ${total}`;
    slideProgressBar.style.width = `${(slideState.currentSlide / total) * 100}%`;
    slideQuestion.textContent = `${slideState.currentSlide + 1}. ${slide.question}`;

    // Badge tipe soal
    if (quizTypeBadge) {
        const badgeMap = {
            tf: '⚡ Benar / Salah Cepat',
            order: '🔢 Urutkan Langkah',
            case: '📋 Studi Kasus Mini'
        };
        if (badgeMap[tipe]) {
            quizTypeBadge.textContent = badgeMap[tipe];
            quizTypeBadge.classList.remove('hidden');
        } else {
            quizTypeBadge.classList.add('hidden');
        }
    }

    // Kotak skenario (untuk Studi Kasus Mini)
    if (slideScenarioBox && slideScenarioText) {
        if (slide.scenario) {
            slideScenarioText.textContent = slide.scenario;
            slideScenarioBox.classList.remove('hidden');
        } else {
            slideScenarioBox.classList.add('hidden');
        }
    }

    clueBox.classList.add('hidden');
    explanationBox.classList.add('hidden');
    nextSlideBtn.classList.add('hidden');

    if (tipe === 'tf') {
        slideOptions.innerHTML = `
            <div class="tf-grid">
                <button type="button" data-letter="BENAR" class="option-btn tf-btn">
                    <span class="text-3xl">✅</span>
                    <span>BENAR</span>
                </button>
                <button type="button" data-letter="SALAH" class="option-btn tf-btn">
                    <span class="text-3xl">❌</span>
                    <span>SALAH</span>
                </button>
            </div>`;
    } else if (tipe === 'order') {
        renderOrderSlideUI(slide);
    } else {
        let optionsHTML = '';
        for (const [letter, text] of Object.entries(slide.options)) {
            optionsHTML += `
                <button type="button" data-letter="${letter}"
                    class="option-btn w-full text-left rounded-xl px-4 py-3 text-sm md:text-base transition duration-150">
                    <span class="font-extrabold text-blue-700 mr-2">${letter}.</span>${text}
                </button>`;
        }
        slideOptions.innerHTML = optionsHTML;
    }
}

function finalizeSlideCorrect(slide) {
    slideState.isAnswered = true;
    recordAnswerStat(true);
    if (!slideState.wrongThisSlide) {
        slideState.combo++;
        if (slideState.combo > slideState.maxCombo) slideState.maxCombo = slideState.combo;
        recordDailyProgress('combo', slideState.combo);
    }
    updateQuizComboUI();
    if (window.SFX) {
        if (slideState.combo >= 2) window.SFX.combo(slideState.combo);
        else window.SFX.correct();
    }
    if (window.Mascot) {
        if (slideState.combo >= 2) window.Mascot.react('combo', { combo: slideState.combo });
        else window.Mascot.react('correct');
    }

    explanationText.textContent = slide.explanation;
    explanationBox.classList.remove('hidden');

    const total = slideState.slides.length;
    slideProgressBar.style.width = `${((slideState.currentSlide + 1) / total) * 100}%`;

    const isLastSlide = slideState.currentSlide === total - 1;
    nextSlideBtn.textContent = isLastSlide ? '🎉 Selesai & Lihat Hasil' : 'Slide Berikutnya ➜';
    nextSlideBtn.classList.remove('hidden');
}

function handleSlideWrong(slide) {
    slideState.wrongThisSlide = true;
    recordAnswerStat(false);
    slideState.combo = 0;
    slideState.mistakes++;
    updateQuizComboUI();
    if (!activeQuestData.isReplay) loseHeart();
    if (window.SFX) window.SFX.wrong();
    if (window.Mascot) window.Mascot.react('wrong');

    clueText.textContent = slide.clue;
    clueBox.classList.remove('hidden');
}

function handleOptionClick(button) {
    if (slideState.isAnswered || button.disabled) return;

    const slide = slideState.slides[slideState.currentSlide];
    const letter = button.dataset.letter;

    if (letter === slide.correct_answer) {
        button.classList.add('option-correct');
        slideOptions.querySelectorAll('.option-btn').forEach(b => b.disabled = true);
        finalizeSlideCorrect(slide);
    } else {
        button.classList.add('option-wrong', 'shake');
        button.disabled = true;
        handleSlideWrong(slide);
    }
}

function handleOrderAction(target) {
    if (slideState.isAnswered) return;
    const slide = slideState.slides[slideState.currentSlide];
    const pool = slide.shuffled_steps || slide.steps || [];

    const addBtn = target.closest('[data-order-add]');
    if (addBtn) {
        const idx = Number(addBtn.dataset.orderAdd);
        const step = pool[idx];
        if (step && !slideState.orderPlaced.includes(step)) {
            slideState.orderPlaced.push(step);
            if (window.SFX) window.SFX.click();
            renderOrderSlideUI(slide);
        }
        return;
    }

    const remBtn = target.closest('[data-order-remove]');
    if (remBtn) {
        const idx = Number(remBtn.dataset.orderRemove);
        slideState.orderPlaced.splice(idx, 1);
        if (window.SFX) window.SFX.click();
        renderOrderSlideUI(slide);
        return;
    }

    if (target.closest('[data-order-reset]')) {
        slideState.orderPlaced = [];
        renderOrderSlideUI(slide);
        return;
    }

    const checkBtn = target.closest('[data-order-check]');
    if (checkBtn && !checkBtn.disabled) {
        const wrongIndices = [];
        slide.steps.forEach((expected, i) => {
            if (slideState.orderPlaced[i] !== expected) wrongIndices.push(i);
        });
        if (wrongIndices.length === 0) {
            finalizeSlideCorrect(slide);
            renderOrderSlideUI(slide);
        } else {
            handleSlideWrong(slide);
            renderOrderSlideUI(slide, wrongIndices);
        }
    }
}

function askTutorAboutCurrentSlide() {
    const slide = slideState.slides[slideState.currentSlide];
    if (!slide) return;

    let jawabanBenar = '';
    const tipe = slide.type || 'mcq';
    if (tipe === 'order' && Array.isArray(slide.steps)) {
        jawabanBenar = slide.steps.join(' → ');
    } else if (tipe === 'tf') {
        jawabanBenar = slide.correct_answer;
    } else if (slide.options && slide.correct_answer) {
        jawabanBenar = slide.options[slide.correct_answer] || slide.correct_answer;
    }

    const prompt = jawabanBenar
        ? `Jelaskan lebih dalam tentang soal ini: "${slide.question}" (Jawaban benar: ${jawabanBenar})`
        : `Jelaskan lebih dalam tentang soal ini: "${slide.question}"`;

    const world = QUEST_WORLD[activeQuestData.questId] || currentUser.activeWorld;
    quizModal.classList.add('hidden');
    showPage('tutor');
    if (typeof window.askTutorQuestion === 'function') {
        window.askTutorQuestion(prompt, world);
    }
    if (window.Mascot) window.Mascot.react('tutor');
}

function showFunFact() {
    const quiz = quizData[activeQuestData.questId];
    const facts = (quiz.questions || []).map(q => q.funFact).filter(Boolean);
    if (facts.length > 0) {
        funFactText.textContent = facts[Math.floor(Math.random() * facts.length)];
    } else {
        funFactText.textContent = 'Kerja bagus! Kamu menyelesaikan quest ini dengan sempurna.';
    }

    if (activeQuestData.isReplay) {
        const reviewXp = 10;
        activeQuestData.reward = { finalXp: reviewXp, finalGems: 0, usedBooster: false, softPenalty: false, isReplay: true };
        if (quizRewardSummary) {
            quizRewardSummary.innerHTML = `<div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span class="font-extrabold text-indigo-700">Mode Review Selesai</span> •
                <span class="font-extrabold text-blue-700">+${reviewXp} XP Latihan</span>
            </div>`;
            quizRewardSummary.classList.remove('hidden');
        }
    } else {
        // Hitung rincian reward (Combo, Perfect, XP Booster 2x, & Soft-Penalty)
        const baseXp = activeQuestData.xpToAdd || 20;
        const comboBonus = slideState.maxCombo >= 2 ? (slideState.maxCombo - 1) * 5 : 0;
        const perfectBonus = slideState.mistakes === 0 ? Math.round(baseXp * 0.2) : 0;
        const subtotalXp = baseXp + comboBonus + perfectBonus;
        const softPenalty = currentUser.hearts === 0;
        const usedBooster = !softPenalty && currentUser.xpBooster;

        const finalXp = softPenalty
            ? Math.max(1, Math.round(subtotalXp * 0.5))
            : (usedBooster ? subtotalXp * 2 : subtotalXp);
        const finalGems = softPenalty ? 0 : GEMS_PER_QUEST;

        activeQuestData.reward = { finalXp, finalGems, usedBooster, softPenalty, isReplay: false };

        if (quizRewardSummary) {
            const parts = [`<span class="font-extrabold text-blue-700">+${finalXp} XP</span>`];
            if (finalGems > 0) parts.push(`<span class="font-extrabold text-amber-700" data-dompet-lewat>+${finalGems} 💎</span>`);
            if (comboBonus > 0) parts.push(`<span class="text-xs font-bold text-amber-700">Combo ${slideState.maxCombo}x (+${comboBonus} XP)</span>`);
            if (perfectBonus > 0) parts.push(`<span class="text-xs font-bold text-emerald-700">Sempurna (+${perfectBonus} XP)</span>`);
            if (usedBooster) parts.push(`<span class="text-xs font-bold text-blue-700">Booster 2x terpakai</span>`);
            if (softPenalty) parts.push(`<span class="text-xs font-bold text-rose-700">Mode Latihan (XP 50%, tanpa permata)</span>`);

            quizRewardSummary.innerHTML = `<div class="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">${parts.join(' • ')}</div>`;
            quizRewardSummary.classList.remove('hidden');
        }
    }

    funFactModal.classList.remove('hidden');
    if (window.SFX) window.SFX.claim();
    if (window.Confetti) {
        window.Confetti.burst({ count: slideState.mistakes === 0 ? 95 : 50, originY: 0.42 });
    }
}

// ============================================================
// EVENT LISTENERS
// ============================================================

pathContainer.addEventListener('click', function (e) {
    const btn = e.target.closest('.path-node');
    if (!btn || btn.disabled) return;

    const qid = btn.dataset.questId;
    const isReplay = completedQuests.has(qid);

    activeQuestData = { questId: qid, xpToAdd: QUEST_XP[qid] || 20, isReplay, reward: null };
    loadQuiz(qid);
});

worldSwitcherBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    worldDropdown.classList.toggle('hidden');
});

worldDropdown.addEventListener('click', function (e) {
    e.stopPropagation();
    const option = e.target.closest('[data-world]');
    if (!option) return;
    switchWorld(option.dataset.world);
    worldDropdown.classList.add('hidden');
});

document.addEventListener('click', function () {
    worldDropdown.classList.add('hidden');
});

navButtons.forEach(btn => btn.addEventListener('click', () => showPage(btn.dataset.page)));

worldProgressList.addEventListener('click', function (e) {
    const row = e.target.closest('[data-goto-world]');
    if (!row) return;
    switchWorld(row.dataset.gotoWorld);
    showPage('learn');
});

// [BARU v9] Kotak stat clickable -> modal pilar
document.querySelectorAll('.stat-box').forEach(box => {
    box.addEventListener('click', () => openStatModal(box.dataset.pillar));
});

if (closeStatModalBtn) {
    closeStatModalBtn.addEventListener('click', () => statModal.classList.add('hidden'));
}

// [BARU v9] Tombol rekomendasi -> langsung kerjakan kuisnya
if (statRecommendations) {
    statRecommendations.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-rec-quest]');
        if (!btn) return;
        const qid = btn.dataset.recQuest;
        statModal.classList.add('hidden');
        switchWorld(QUEST_WORLD[qid]); // pindah ke dunia kuis tsb
        activeQuestData = { questId: qid, xpToAdd: QUEST_XP[qid] || 20 };
        loadQuiz(qid);
    });
}

// Pengaturan Profil (v8)
if (editAvatarBtn) editAvatarBtn.addEventListener('click', openAvatarModal);

avatarGrid.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-emoji]');
    if (!btn) return;
    currentUser.avatar = { type: 'emoji', value: btn.dataset.emoji };
    saveGame();
    applyProfileDisplays();
    renderAvatarGrid();
});

avatarUpload.addEventListener('change', function () {
    const file = this.files && this.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('File harus berupa gambar (JPG/PNG/WebP).'); this.value = ''; return; }
    if (file.size > 8 * 1024 * 1024) { alert('Ukuran file maksimal 8 MB.'); this.value = ''; return; }

    resizeImage(file, function (dataUrl) {
        currentUser.avatar = { type: 'image', value: dataUrl };
        saveGame();
        applyProfileDisplays();
        avatarModal.classList.add('hidden');
        avatarUpload.value = '';
    });
});

if (useInitialBtn) {
    useInitialBtn.addEventListener('click', function () {
        currentUser.avatar = null;
        saveGame();
        applyProfileDisplays();
        avatarModal.classList.add('hidden');
    });
}
if (closeAvatarBtn) closeAvatarBtn.addEventListener('click', () => avatarModal.classList.add('hidden'));
if (saveProfileBtn) saveProfileBtn.addEventListener('click', saveProfile);
if (nameInput) {
    nameInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); saveProfile(); }
    });
}

// Slide engine (MCQ, Benar/Salah, Studi Kasus, & Urutkan Langkah)
slideOptions.addEventListener('click', function (e) {
    const slide = slideState.slides[slideState.currentSlide];
    if (slide && slide.type === 'order') {
        handleOrderAction(e.target);
        return;
    }
    const button = e.target.closest('.option-btn');
    if (!button) return;
    handleOptionClick(button);
});

if (askTutorFromQuizBtn) {
    askTutorFromQuizBtn.addEventListener('click', askTutorAboutCurrentSlide);
}

nextSlideBtn.addEventListener('click', function () {
    if (!slideState.isAnswered) return;
    if (slideState.currentSlide < slideState.slides.length - 1) {
        slideState.currentSlide++;
        renderSlide();
    } else {
        quizModal.classList.add('hidden');
        showFunFact();
    }
});

closeQuizBtn.addEventListener('click', () => quizModal.classList.add('hidden'));

funFactContinueBtn.addEventListener('click', function () {
    funFactModal.classList.add('hidden');
    completeQuest();
});

closeModalBtn.addEventListener('click', () => levelUpModal.classList.add('hidden'));

if (resetProgressBtn) resetProgressBtn.addEventListener('click', resetGame);

// Event Listeners: Toko Permata, Misi Harian, Dashboard & SFX
if (openShopGemsBtn) openShopGemsBtn.addEventListener('click', openShopModal);
if (openShopHeartsBtn) openShopHeartsBtn.addEventListener('click', openShopModal);
if (sidebarShopBtn) sidebarShopBtn.addEventListener('click', openShopModal);
if (kpiShopCardBtn) kpiShopCardBtn.addEventListener('click', openShopModal);
if (quizOpenShopBtn) quizOpenShopBtn.addEventListener('click', openShopModal);
if (continueQuestBtn) continueQuestBtn.addEventListener('click', launchContinueQuest);
if (dashMascotImg) {
    dashMascotImg.addEventListener('click', () => {
        if (window.Mascot) window.Mascot.nextTip();
    });
}
if (dashWorldMiniList) {
    dashWorldMiniList.addEventListener('click', function (e) {
        const row = e.target.closest('[data-goto-world]');
        if (!row) return;
        switchWorld(row.dataset.gotoWorld);
        renderDashboardWidgets();
    });
}
if (closeShopBtn) closeShopBtn.addEventListener('click', closeShopModal);
if (shopModal) {
    shopModal.addEventListener('click', function (e) {
        if (e.target === shopModal) closeShopModal();
    });
}
if (shopItemsList) {
    shopItemsList.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-shop-buy]');
        if (!btn || btn.disabled) return;
        buyShopItem(btn.dataset.shopBuy);
    });
}

if (dailyQuestToggleBtn) {
    dailyQuestToggleBtn.addEventListener('click', function () {
        currentUser.dailyCollapsed = !currentUser.dailyCollapsed;
        saveGame();
        renderDailyQuests();
    });
}
if (dailyQuestList) {
    dailyQuestList.addEventListener('click', function (e) {
        const btn = e.target.closest('[data-claim-daily]');
        if (!btn) return;
        claimDailyQuest(btn.dataset.claimDaily);
    });
}

if (sfxToggleBtn) {
    sfxToggleBtn.addEventListener('click', function () {
        if (!window.SFX) return;
        window.SFX.toggleMute();
        updateSfxButton();
    });
}
if (themeModeToggleBtn) {
    themeModeToggleBtn.addEventListener('click', function () {
        const isDark = document.documentElement.dataset.colorMode === 'dark';
        applyColorMode(isDark ? 'light' : 'dark');
        if (window.SFX) window.SFX.click();
    });
}

// Sinkron saldo saat Dompet berubah (mis. dari Mading)
window.addEventListener('dompet:ubah', function () {
    currentUser.gems = getGems();
    if (shopModal && !shopModal.classList.contains('hidden')) renderShopModal();
    checkAchievements();
});

// Background regen check tiap 30 detik
setInterval(() => {
    if (regenHearts()) {
        updateUI();
        updateQuizHeartsUI(false);
    }
}, 30000);

// --- INISIALISASI ---
document.addEventListener('DOMContentLoaded', function () {
    if (typeof quizData === 'undefined' || typeof CONCENTRATIONS === 'undefined' || typeof QUEST_SKILL_MAP === 'undefined') {
        alert('ERROR: js/quiz-data.js gagal dimuat — game tidak bisa jalan.');
        return;
    }

    const hasSave = loadGame();

    if (hasSave) {
        normalizeStreak();
        regenHearts();
        ensureDailyState();
        seedAchievementsIfNeeded();
        renderPath();
        updateUI();
        applyProfileDisplays();
        updateSkillDisplay(); // [v9] poin pilar direkonstruksi dari quest selesai
        renderDailyQuests();
        updateSfxButton();
        console.log('💾 Progres dimuat: Lv', currentUser.level, '| Pilar:', JSON.stringify(hitungSkills().skills));
    } else {
        currentUser.joinedDate = new Date().toISOString();
        currentUser.totalXp = 0;
        currentUser.name = DEFAULT_NAME;
        currentUser.avatar = null;
        currentUser.hearts = MAX_HEARTS;
        currentUser.lastHeartLossAt = null;
        currentUser.streakFreezes = 0;
        currentUser.xpBooster = false;
        currentUser.unlockedAchievements = [];
        visitedWorlds.add(currentUser.activeWorld);
        ensureDailyState();
        addXP(INITIAL_XP);
        saveGame();
        renderPath();
        updateUI();
        updateSkillDisplay();
        renderDailyQuests();
        updateSfxButton();
        console.log('🆕 Game baru dimulai.');
    }

    showPage('learn');
    applyColorMode(localStorage.getItem(COLOR_MODE_KEY) === 'dark' ? 'dark' : 'light');
    if (window.Mascot) {
        setTimeout(() => window.Mascot.react('greet', { name: currentUser.name }), 700);
    }
});

// Jembatan untuk supabase-auth.js (sinkronisasi akun & pindah perangkat)
window.reloadFromStorage = function () {
    completedQuests.clear();
    visitedWorlds.clear();
    if (loadGame()) {
        normalizeStreak();
        regenHearts();
        ensureDailyState();
        seedAchievementsIfNeeded();
        renderPath();
        updateUI();
        applyProfileDisplays();
        updateSkillDisplay();
        renderDailyQuests();
    }
};

window.applyAuthName = function (name) {
    if (!name) return;
    currentUser.name = name;
    applyProfileDisplays();
    saveGame();
};

window.resetAndApplyFreshUser = function (name) {
    completedQuests.clear();
    visitedWorlds.clear();
    currentUser.level = 1;
    currentUser.xp = 0;
    currentUser.xpToNextLevel = 100;
    currentUser.gems = 0;
    currentUser.streak = 0;
    currentUser.lastQuestDate = null;
    currentUser.activeWorld = 'marketing';
    currentUser.joinedDate = new Date().toISOString();
    currentUser.totalXp = 0;
    currentUser.name = name || DEFAULT_NAME;
    currentUser.avatar = null;
    currentUser.hearts = MAX_HEARTS;
    currentUser.lastHeartLossAt = null;
    currentUser.streakFreezes = 0;
    currentUser.xpBooster = false;
    currentUser.daily = null;
    currentUser.unlockedAchievements = [];
    currentUser.activeDates = [];
    currentUser.quizStats = { correct: 0, attempts: 0 };
    visitedWorlds.add('marketing');
    ensureDailyState();
    addXP(INITIAL_XP);
    saveGame();
    renderPath();
    updateUI();
    applyProfileDisplays();
    updateSkillDisplay();
    renderDailyQuests();
};
