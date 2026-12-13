// ============================================================
// TRANCENSION ACADEMY — MASKOT INTERAKTIF (maskot.js)
// Pendamping rubah kitsune resmi yang bereaksi langsung saat
// belajar, mengerjakan kuis, combo, naik level, & belanja.
// ============================================================

(function (global) {
    'use strict';

    const MINIMIZED_KEY = 'trancension_mascot_min';
    let hideTimer = null;
    let tipIndex = 0;

    const TIPS = [
        'Klik kotak pilar keahlian di halaman Belajar untuk lihat Radar Chart & rekomendasi modul!',
        'Jawab benar berturut-turut di percobaan pertama untuk dapat Combo Bonus XP! 🔥',
        'Punya permata? Klik pill 💎 di atas untuk beli XP Booster 2x atau Streak Freeze! 🛒',
        'Node kuis yang sudah selesai bisa diklik lagi untuk Mode Review tanpa kehilangan nyawa! 🔄',
        'Bingung sama penjelasan kuis? Klik tombol "🤖 Tanya AI Tutor" langsung dari modal kuis!',
        'Selesaikan Misi Harian setiap hari untuk panen permata tambahan! 🎯',
        'Coba jelajahi 4 dunia berbeda untuk membuka pencapaian Penjelajah Dunia! 🧭',
        'Di Mading, kamu bisa menjawab pertanyaan learner lain untuk merebut bounty permata! 📢'
    ];

    const WORLD_GREETINGS = {
        marketing: 'Dunia Digital Marketing! Siap menguasai SEO, Funnel, dan Konten? 📊',
        fintech: 'Masuk ke Dunia Fintech! Yuk bedah pembayaran digital & teknologi finansial! 🏦',
        entrepreneurship: 'Dunia Entrepreneurship! Saatnya berpikir seperti founder startup! 🚀',
        analytics: 'Dunia Business Analytics! Mari ambil keputusan tajam berbasis data! 📈'
    };

    const CORRECT_LINES = [
        'Keren! Jawabanmu tepat sasaran! ✨',
        'Mantap! Pemahamanmu makin tajam! 🎯',
        'Brilian! Lanjutkan momentumnya! ⚡',
        'Tepat sekali! Kamu makin jago! 🌟'
    ];

    const WRONG_LINES = [
        'Belum pas — coba baca petunjuknya pelan-pelan ya! 💡',
        'Tenang, salah itu bagian dari belajar! Coba opsi lain! 💪',
        'Hampir! Perhatikan kata kunci di petunjuknya ya! 🔍'
    ];

    function pick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    function getEls() {
        return {
            wrap: document.getElementById('mascotCompanion'),
            img: document.getElementById('mascotImg'),
            bubble: document.getElementById('mascotBubble'),
            bubbleText: document.getElementById('mascotBubbleText'),
            minBtn: document.getElementById('mascotMinBtn'),
            restoreBtn: document.getElementById('mascotRestoreBtn'),
            quizAvatar: document.getElementById('quizMascotAvatar')
        };
    }

    function setMood(mood) {
        const { img, quizAvatar } = getEls();
        const moods = ['mascot-happy', 'mascot-celebrate', 'mascot-encourage', 'mascot-combo'];
        [img, quizAvatar].forEach(el => {
            if (!el) return;
            el.classList.remove(...moods);
            void el.offsetWidth;
            if (mood && mood !== 'idle') el.classList.add('mascot-' + mood);
        });
    }

    function applyMinimized(isMin) {
        const { wrap, restoreBtn } = getEls();
        if (wrap) wrap.classList.toggle('hidden', isMin);
        if (restoreBtn) restoreBtn.classList.toggle('hidden', !isMin);
        try { localStorage.setItem(MINIMIZED_KEY, isMin ? '1' : '0'); } catch (e) {}
    }

    const Mascot = {
        say(text, mood, durationMs) {
            const { bubble, bubbleText, wrap } = getEls();
            setMood(mood || 'happy');
            if (!bubble || !bubbleText) return;
            if (wrap && wrap.classList.contains('hidden')) return;

            bubbleText.textContent = text;
            bubble.classList.remove('hidden', 'mascot-bubble-pop');
            void bubble.offsetWidth;
            bubble.classList.add('mascot-bubble-pop');

            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => {
                bubble.classList.add('hidden');
            }, durationMs || 5200);
        },

        hideBubble() {
            const { bubble } = getEls();
            if (bubble) bubble.classList.add('hidden');
            clearTimeout(hideTimer);
        },

        nextTip() {
            const tip = TIPS[tipIndex % TIPS.length];
            tipIndex++;
            if (global.SFX) global.SFX.click();
            this.say(tip, 'happy', 6200);
        },

        react(event, meta) {
            const m = meta || {};
            switch (event) {
                case 'greet': {
                    const name = m.name || 'Learner';
                    this.say(`Halo ${name}! Siap belajar bisnis digital hari ini? Klik aku kapan saja untuk tips! ✨`, 'happy', 6000);
                    break;
                }
                case 'world': {
                    const line = WORLD_GREETINGS[m.world] || 'Ayo jelajahi materi baru di dunia ini!';
                    this.say(line, 'happy', 4500);
                    break;
                }
                case 'correct':
                    this.say(pick(CORRECT_LINES), 'happy', 3200);
                    break;
                case 'combo':
                    this.say(`WUHOO! 🔥 Combo ${m.combo}x beruntun! Pertahankan fokusmu!`, 'combo', 3600);
                    break;
                case 'wrong':
                    this.say(pick(WRONG_LINES), 'encourage', 3600);
                    break;
                case 'questComplete':
                    this.say('Luar biasa! Quest selesai! Kamu makin dekat jadi Master Academy! 🎉', 'celebrate', 5000);
                    break;
                case 'replayComplete':
                    this.say('Review selesai! Mengulang materi bikin ingatan makin nempel! 🔄', 'happy', 4500);
                    break;
                case 'levelUp':
                    this.say(`SELAMAT! Kamu naik ke Level ${m.level || ''}! Makin jago nih! 🏆`, 'celebrate', 5500);
                    break;
                case 'shopBuy':
                    this.say('Pilihan item yang cerdas! Manfaatkan sebaik mungkin ya! 🛒✨', 'happy', 4000);
                    break;
                case 'dailyClaim':
                    this.say('Hadiah Misi Harian berhasil diklaim! Terus jaga konsistensimu! 🎯💎', 'celebrate', 4200);
                    break;
                case 'tutor':
                    this.say('Ayo kita bedah materinya bareng-bareng di AI Tutor! 📚', 'happy', 4000);
                    break;
            }
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        const { img, bubble, minBtn, restoreBtn } = getEls();
        const isMin = localStorage.getItem(MINIMIZED_KEY) === '1';
        applyMinimized(isMin);

        if (img) {
            img.addEventListener('click', () => Mascot.nextTip());
        }
        if (bubble) {
            bubble.addEventListener('click', () => Mascot.hideBubble());
        }
        if (minBtn) {
            minBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                applyMinimized(true);
            });
        }
        if (restoreBtn) {
            restoreBtn.addEventListener('click', () => {
                applyMinimized(false);
                if (global.SFX) global.SFX.click();
                Mascot.say('Aku kembali! Klik aku kapan saja kalau butuh tips belajar! ✨', 'happy', 4500);
            });
        }
    });

    global.Mascot = Mascot;
})(window);
