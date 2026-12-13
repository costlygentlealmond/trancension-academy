// ============================================================
// TRANCENSION ACADEMY — SFX (Web Audio API) & Confetti
// Tanpa library eksternal & 100% jalan offline.
// ============================================================

(function (global) {
    'use strict';

    const MUTE_KEY = 'trancension_sfx_muted';
    let audioCtx = null;
    let muted = localStorage.getItem(MUTE_KEY) === '1';

    function getCtx() {
        if (muted) return null;
        if (!audioCtx) {
            const Ctx = global.AudioContext || global.webkitAudioContext;
            if (!Ctx) return null;
            audioCtx = new Ctx();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTone(freq, duration, opts = {}) {
        const ctx = getCtx();
        if (!ctx) return;
        const {
            type = 'sine',
            delay = 0,
            volume = 0.14,
            endFreq = null
        } = opts;

        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq !== null) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(volume, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + duration + 0.02);
    }

    const SFX = {
        isMuted() {
            return muted;
        },
        setMuted(val) {
            muted = Boolean(val);
            try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (e) {}
            return muted;
        },
        toggleMute() {
            const next = !muted;
            this.setMuted(next);
            if (!next) this.click();
            return next;
        },
        click() {
            playTone(620, 0.06, { type: 'triangle', volume: 0.08, endFreq: 760 });
        },
        correct() {
            playTone(523.25, 0.11, { type: 'triangle', volume: 0.14 });
            playTone(659.25, 0.16, { type: 'triangle', delay: 0.08, volume: 0.16 });
        },
        combo(streak) {
            const boost = Math.min(streak - 1, 6) * 45;
            playTone(523.25 + boost, 0.09, { type: 'triangle', volume: 0.14 });
            playTone(659.25 + boost, 0.11, { type: 'triangle', delay: 0.07, volume: 0.15 });
            playTone(783.99 + boost, 0.18, { type: 'sine', delay: 0.14, volume: 0.16 });
        },
        wrong() {
            playTone(220, 0.15, { type: 'sawtooth', volume: 0.09, endFreq: 165 });
            playTone(175, 0.22, { type: 'sawtooth', delay: 0.11, volume: 0.09, endFreq: 130 });
        },
        claim() {
            playTone(659.25, 0.09, { type: 'triangle', volume: 0.14 });
            playTone(880, 0.11, { type: 'triangle', delay: 0.07, volume: 0.15 });
            playTone(1046.5, 0.22, { type: 'sine', delay: 0.14, volume: 0.16 });
        },
        buy() {
            playTone(587.33, 0.08, { type: 'sine', volume: 0.13 });
            playTone(880, 0.18, { type: 'triangle', delay: 0.08, volume: 0.15 });
        },
        achievement() {
            const notes = [523.25, 659.25, 783.99, 1046.5];
            notes.forEach((n, i) => {
                playTone(n, 0.16, { type: 'triangle', delay: i * 0.075, volume: 0.14 });
            });
        },
        levelUp() {
            const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
            const delays = [0, 0.09, 0.18, 0.28, 0.37];
            notes.forEach((n, i) => {
                playTone(n, i === 4 ? 0.36 : 0.12, { type: 'triangle', delay: delays[i], volume: 0.16 });
            });
        }
    };

    // ============================================================
    // CONFETTI CANVAS ENGINE (ringan, auto-bersih)
    // ============================================================
    let confettiCanvas = null;
    let confettiCtx = null;
    let particles = [];
    let rafId = null;

    const COLORS = ['#06B6D4', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#38BDF8', '#FDE047'];

    function ensureCanvas() {
        if (!confettiCanvas) {
            confettiCanvas = document.createElement('canvas');
            confettiCanvas.id = 'confettiCanvas';
            confettiCanvas.style.cssText =
                'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:120;';
            document.body.appendChild(confettiCanvas);
            confettiCtx = confettiCanvas.getContext('2d');
        }
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        confettiCanvas.width = window.innerWidth * dpr;
        confettiCanvas.height = window.innerHeight * dpr;
        confettiCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function animateConfetti() {
        if (!confettiCtx) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        confettiCtx.clearRect(0, 0, w, h);

        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= 0.99;
            p.rot += p.vrot;
            p.life -= p.decay;

            if (p.life <= 0 || p.y > h + 40) {
                particles.splice(i, 1);
                continue;
            }

            confettiCtx.save();
            confettiCtx.globalAlpha = Math.max(0, Math.min(1, p.life));
            confettiCtx.translate(p.x, p.y);
            confettiCtx.rotate(p.rot);
            confettiCtx.fillStyle = p.color;
            confettiCtx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            confettiCtx.restore();
        }

        if (particles.length > 0) {
            rafId = requestAnimationFrame(animateConfetti);
        } else {
            rafId = null;
            if (confettiCanvas) {
                confettiCanvas.remove();
                confettiCanvas = null;
                confettiCtx = null;
            }
        }
    }

    const Confetti = {
        burst(opts = {}) {
            if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                return;
            }
            const count = opts.count || 75;
            const originX = (opts.originX != null ? opts.originX : 0.5) * window.innerWidth;
            const originY = (opts.originY != null ? opts.originY : 0.35) * window.innerHeight;
            const spread = opts.spread || 11;

            ensureCanvas();

            for (let i = 0; i < count; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = (0.3 + Math.random() * 0.9) * spread;
                particles.push({
                    x: originX + (Math.random() - 0.5) * 40,
                    y: originY + (Math.random() - 0.5) * 20,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 4.5,
                    gravity: 0.22 + Math.random() * 0.08,
                    w: 6 + Math.random() * 6,
                    h: 4 + Math.random() * 5,
                    color: COLORS[Math.floor(Math.random() * COLORS.length)],
                    rot: Math.random() * Math.PI * 2,
                    vrot: (Math.random() - 0.5) * 0.25,
                    life: 1,
                    decay: 0.011 + Math.random() * 0.008
                });
            }

            if (!rafId) rafId = requestAnimationFrame(animateConfetti);
        }
    };

    global.SFX = SFX;
    global.Confetti = Confetti;
})(window);
