(function () {
    'use strict';

    const APP = {
        version: 1,
        autosaveMs: 350,
        saveDebounce: null,
        saveKey: 'studyquest.save.v1',
        globalLeaderboardKey: 'studyquest.global.lb.v1',
        friendIndexKey: 'studyquest.friends.index.v1',
    };

    // =========================
    // Utilities
    // =========================
    const uid = () => Math.random().toString(16).slice(2) + '-' + Date.now().toString(16);
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const now = () => Date.now();
    const daysKeyFromTs = (ts) => {
        const d = new Date(ts);
        // local day
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    };
    const safeJsonParse = (s, fallback) => {
        try { return JSON.parse(s); } catch { return fallback; }
    };
    const hashString = (str) => {
        // Simple non-crypto hash (for demo-safe UI validation only; not for security)
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(16);
    };
    const formatInt = (n) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(n);

    // =========================
    // Audio (procedural tones via WebAudio)
    // =========================
    const AudioFX = (function () {
        let ctx = null;
        const enabledKey = 'studyquest.audio.enabled.v1';
        const getEnabled = () => {
            const v = localStorage.getItem(enabledKey);
            return v === null ? true : v === '1';
        };
        const setEnabled = (on) => localStorage.setItem(enabledKey, on ? '1' : '0');

        const ensure = () => {
            if (!ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                ctx = new AC();
            }
            return ctx;
        };

        const playTone = (freq, ms, type = 'sine', gain = 0.06) => {
            const c = ensure();
            if (!c) return;
            const t0 = c.currentTime;
            const osc = c.createOscillator();
            const g = c.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t0);
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
            osc.connect(g);
            g.connect(c.destination);
            osc.start(t0);
            osc.stop(t0 + ms / 1000 + 0.02);
        };

        const play = (kind) => {
            if (!getEnabled()) return;
            // Respect reduced motion-ish preference? still allow audio.
            if (kind === 'correct') {
                playTone(523.25, 90, 'square', 0.05);
                setTimeout(() => playTone(659.25, 70, 'sine', 0.04), 55);
            } else if (kind === 'wrong') {
                playTone(196, 120, 'sawtooth', 0.05);
            } else if (kind === 'levelup') {
                playTone(392, 160, 'square', 0.05);
                setTimeout(() => playTone(523.25, 140, 'square', 0.05), 90);
                setTimeout(() => playTone(659.25, 120, 'sine', 0.04), 170);
            } else if (kind === 'achievement') {
                playTone(783.99, 160, 'triangle', 0.05);
                setTimeout(() => playTone(987.77, 110, 'triangle', 0.05), 100);
            } else if (kind === 'coin') {
                playTone(880, 70, 'square', 0.04);
            } else if (kind === 'click') {
                playTone(440, 25, 'sine', 0.015);
            } else if (kind === 'quest') {
                playTone(587.33, 80, 'square', 0.04);
                setTimeout(() => playTone(587.33, 80, 'square', 0.04), 70);
            }
        };

        const api = { play, setEnabled, getEnabled };
        return api;
    })();

    // =========================
    // FX: toasts, modal, confetti, floating XP
    // =========================
    const UIFX = (function () {
        const toastHost = document.getElementById('toastHost');
        const modalHost = document.getElementById('modalHost');
        const fxHost = document.getElementById('fxHost');
        const prefersReducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const toast = (title, sub = '', tone = 'neutral', ms = 2600) => {
            const el = document.createElement('div');
            el.className = 'toast';
            const safeTitle = String(title);
            const safeSub = String(sub);
            const color = tone === 'good' ? 'var(--good)' : tone === 'bad' ? 'var(--bad)' : tone === 'warn' ? 'var(--warn)' : 'var(--brand)';
            el.style.borderColor = color;
            el.innerHTML = `
        <div class="toastTitle">${safeTitle}</div>
        ${safeSub ? `<div class="toastSub">${safeSub}</div>` : ''}
      `;
            toastHost.appendChild(el);
            setTimeout(() => { el.remove(); }, ms);
        };

        const showModal = ({ title, bodyHtml, confirmText = 'OK', cancelText = null, onConfirm = () => { }, onCancel = null }){
            const overlay = document.createElement('div');
            overlay.className = 'modalOverlay';
            overlay.innerHTML = `
        <div class="modal">
          <div class="modalHeader">
            <div>
              <h3 class="modalTitle">${String(title)}</h3>
            </div>
            <button class="modalClose" aria-label="Close">✕</button>
          </div>
          <div class="modalBody">${bodyHtml || ''}</div>
          <div class="modalBody" style="padding-top:0">
            <div class="row wrap between" style="gap:10px">
              <div class="grow"></div>
              ${cancelText ? `<button class="btn btnSmall" id="mqCancel">${String(cancelText)}</button>` : ''}
              <button class="btn btnSmall btnPrimary" id="mqConfirm">${String(confirmText)}</button>
            </div>
          </div>
        </div>
      `;
            const closeBtn = overlay.querySelector('.modalClose');
            const confirmBtn = overlay.querySelector('#mqConfirm');
            const cancelBtn = overlay.querySelector('#mqCancel');

            const cleanup = () => overlay.remove();
            closeBtn.addEventListener('click', () => { cleanup(); if (onCancel) onCancel(); });
            overlay.addEventListener('click', (e) => { if (e.target === overlay) { cleanup(); if (onCancel) onCancel(); } });

            confirmBtn.addEventListener('click', () => {
                cleanup();
                onConfirm();
            });

            if (cancelBtn) {
                cancelBtn.addEventListener('click', () => {
                    cleanup();
                    if (onCancel) onCancel();
                });
            }

            modalHost.appendChild(overlay);
            return overlay;
        };

        const floatXp = (text, x = 50, y = 45) => {
            if (prefersReducedMotion()) return;
            const el = document.createElement('div');
            el.className = 'floatXp';
            el.textContent = text;
            el.style.left = x + '%';
            el.style.top = y + '%';
            fxHost.appendChild(el);
            setTimeout(() => el.remove(), 1000);
        };

        const fireStreak = (count = 3) => {
            // minimal fire effect: show in streak badges area handled by templates
            // kept as placeholder for css class toggling
            return count;
        };

        const confetti = ({ count = 28, tone = 'good' } = {}) => {
            if (prefersReducedMotion()) return;
            const palette = tone === 'bad' ? ['#fb7185', '#ef4444'] : tone === 'warn' ? ['#fbbf24', '#f59e0b'] : ['#34d399', '#22c55e', '#60a5fa'];
            const rect = fxHost.getBoundingClientRect();
            for (let i = 0; i < count; i++) {
                const c = document.createElement('div');
                c.className = 'confetti';
                const col = palette[i % palette.length];
                c.style.background = col;
                c.style.left = (rect.width * (0.42 + Math.random() * 0.16)) + 'px';
                c.style.setProperty('--dx', (Math.random() < 0.5 ? -1 : 1) * (60 + Math.random() * 140) + 'px');
                c.style.top = (rect.height * 0.12 + Math.random() * 20) + 'px';
                fxHost.appendChild(c);
                setTimeout(() => c.remove(), 1300);
            }
        };

        return { toast, showModal, floatXp, confetti };
    })();

    // =========================
    // Storage & Save system
    // =========================
    const Storage = (function () {
        const key = APP.saveKey;

        const defaultSave = () => ({
            meta: {
                appVersion: APP.version,
                createdAt: now(),
                lastSavedAt: null,
                autosaveEnabled: true
            },
            settings: {
                theme: (localStorage.getItem('studyquest.theme') || 'dark'),
                lastUsername: null,
                audioEnabled: AudioFX.getEnabled()
            },
            current: {
                userId: null,
                sessionId: null
            },
            users: {}, // userId -> user data
            global: {
                // simulated leaderboards store across users of this browser
                lastComputedAt: null
            },
            friends: {
                // friend simulation based on stable index
                friendMapByUserId: {}
            }
        });

        const load = () => {
            const raw = localStorage.getItem(key);
            if (!raw) return defaultSave();
            const parsed = safeJsonParse(raw, null);
            if (!parsed) return defaultSave();
            return parsed;
        };

        const save = (state) => {
            state.meta.lastSavedAt = now();
            localStorage.setItem(key, JSON.stringify(state));
        };

        const exportData = () => {
            const state = load();
            const payload = JSON.stringify(state, null, 2);
            const blob = new Blob([payload], { type: 'application/json' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = `studyquest-save-${daysKeyFromTs(now())}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 2500);
            UIFX.toast('Exported save', 'Downloaded JSON backup', 'good');
        };

        const importData = (file) => new Promise((resolve, reject) => {
            const fr = new FileReader();
            fr.onerror = () => reject(new Error('Read failed'));
            fr.onload = () => {
                try {
                    const parsed = JSON.parse(fr.result);
                    if (!parsed || !parsed.users || !parsed.meta) throw new Error('Invalid format');
                    resolve(parsed);
                } catch (e) { reject(e); }
            };
            fr.readAsText(file);
        });

        const resetAll = () => {
            localStorage.removeItem(key);
            localStorage.removeItem(APP.globalLeaderboardKey);
            localStorage.removeItem(APP.friendIndexKey);
            return defaultSave();
        };

        return { load, save, exportData, importData, resetAll };
    })();

    // =========================
    // Game Data Model
    // =========================
    const SUBJECTS = [
        { id: 'math', name: 'Math', icon: '➗' },
        { id: 'physics', name: 'Physics', icon: '⚛️' },
        { id: 'chemistry', name: 'Chemistry', icon: '🧪' },
        { id: 'biology', name: 'Biology', icon: '🧬' },
        { id: 'english', name: 'English', icon: '✍️' },
        { id: 'history', name: 'History', icon: '🏛️' },
        { id: 'geography', name: 'Geography', icon: '🗺️' },
        { id: 'programming', name: 'Programming', icon: '⌨️' },
    ];

    // Exercises are real interactive question sets (no placeholders)
    const EXERCISES = {
        math: [
            {
                id: 'math-ch1',
                title: 'Chapter 1: Numbers & Patterns',
                lessons: [
                    {
                        id: 'math-l1',
                        title: 'Lesson 1: Fractions',
                        difficulty: 'easy',
                        xpBase: 45,
                        coinsBase: 10,
                        content: { kind: 'quiz', quizId: 'math-fractions-quiz1' }
                    },
                    {
                        id: 'math-l2',
                        title: 'Lesson 2: Linear Expressions',
                        difficulty: 'medium',
                        xpBase: 70,
                        coinsBase: 15,
                        content: { kind: 'quiz', quizId: 'math-expr-quiz1' }
                    },
                ]
            }
        ],
        physics: [
            {
                id: 'phys-ch1',
                title: 'Chapter 1: Motion Basics',
                lessons: [
                    {
                        id: 'phys-l1',
                        title: 'Lesson 1: Speed & Velocity',
                        difficulty: 'easy',
                        xpBase: 50,
                        coinsBase: 12,
                        content: { kind: 'quiz', quizId: 'phys-speed-quiz1' }
                    },
                ]
            }
        ],
        chemistry: [
            {
                id: 'chem-ch1',
                title: 'Chapter 1: Atoms & Bonds',
                lessons: [
                    {
                        id: 'chem-l1',
                        title: 'Lesson 1: Atomic Structure',
                        difficulty: 'easy',
                        xpBase: 52,
                        coinsBase: 12,
                        content: { kind: 'quiz', quizId: 'chem-structure-quiz1' }
                    },
                ]
            }
        ],
        biology: [
            {
                id: 'bio-ch1',
                title: 'Chapter 1: Cells',
                lessons: [
                    {
                        id: 'bio-l1',
                        title: 'Lesson 1: Cell Functions',
                        difficulty: 'easy',
                        xpBase: 48,
                        coinsBase: 11,
                        content: { kind: 'quiz', quizId: 'bio-cells-quiz1' }
                    },
                ]
            }
        ],
        english: [
            {
                id: 'eng-ch1',
                title: 'Chapter 1: Grammar',
                lessons: [
                    {
                        id: 'eng-l1',
                        title: 'Lesson 1: Tenses',
                        difficulty: 'easy',
                        xpBase: 46,
                        coinsBase: 10,
                        content: { kind: 'quiz', quizId: 'eng-tenses-quiz1' }
                    },
                ]
            }
        ],
        history: [
            {
                id: 'his-ch1',
                title: 'Chapter 1: Ancient Worlds',
                lessons: [
                    {
                        id: 'his-l1',
                        title: 'Lesson 1: Early Civilizations',
                        difficulty: 'easy',
                        xpBase: 47,
                        coinsBase: 10,
                        content: { kind: 'quiz', quizId: 'his-civ-quiz1' }
                    },
                ]
            }
        ],
        geography: [
            {
                id: 'geo-ch1',
                title: 'Chapter 1: Maps',
                lessons: [
                    {
                        id: 'geo-l1',
                        title: 'Lesson 1: Continents',
                        difficulty: 'easy',
                        xpBase: 44,
                        coinsBase: 10,
                        content: { kind: 'quiz', quizId: 'geo-continents-quiz1' }
                    },
                ]
            }
        ],
        programming: [
            {
                id: 'prog-ch1',
                title: 'Chapter 1: JavaScript Foundations',
                lessons: [
                    {
                        id: 'prog-l1',
                        title: 'Lesson 1: Variables & Types',
                        difficulty: 'easy',
                        xpBase: 55,
                        coinsBase: 14,
                        content: { kind: 'quiz', quizId: 'prog-vars-quiz1' }
                    },
                    {
                        id: 'prog-l2',
                        title: 'Lesson 2: Functions',
                        difficulty: 'medium',
                        xpBase: 75,
                        coinsBase: 18,
                        content: { kind: 'quiz', quizId: 'prog-func-quiz1' }
                    },
                ]
            }
        ],
    };

    const QUIZZES = {
        'math-fractions-quiz1': {
            id: 'math-fractions-quiz1',
            subject: 'math',
            questions: [
                { type: 'mcq', prompt: 'Which fraction equals 0.5?', choices: ['1/2', '2/3', '3/4', '1/4'], answer: '1/2' },
                { type: 'tf', prompt: 'True or False: 3/4 is greater than 2/3.', answer: true },
                { type: 'fill', prompt: 'Fill in the blank: 1/3 + 1/3 = ___', answer: '2/3' },
            ]
        },
        'math-expr-quiz1': {
            id: 'math-expr-quiz1',
            questions: [
                { type: 'mcq', prompt: 'Simplify: 3x + 2x = ?', choices: ['5x', 'x+5', '6x', '3x'], answer: '5x' },
                { type: 'fill', prompt: 'If x=4, what is 2x+1?', answer: '9' },
                { type: 'mcq', prompt: 'Which is an algebraic expression?', choices: ['7', 'x+3', '5=2', 'x is good'], answer: 'x+3' },
            ]
        },
        'phys-speed-quiz1': {
            id: 'phys-speed-quiz1',
            questions: [
                { type: 'mcq', prompt: 'Speed is...', choices: ['Distance / time', 'Displacement / time', 'Time / distance', 'Only direction'], answer: 'Distance / time' },
                { type: 'tf', prompt: 'Velocity includes direction. True or False?', answer: true },
                { type: 'fill', prompt: 'A car travels 120 meters in 6 seconds. Speed = ___ m/s', answer: '20' },
            ]
        },
        'chem-structure-quiz1': {
            id: 'chem-structure-quiz1',
            questions: [
                { type: 'mcq', prompt: 'The nucleus is made mostly of...', choices: ['Electrons', 'Protons and neutrons', 'Neutrons and photons', 'Quarks only'], answer: 'Protons and neutrons' },
                { type: 'tf', prompt: 'An element is defined by its number of protons. True or False?', answer: true },
                { type: 'fill', prompt: 'Carbon’s atomic number is 6, meaning it has ___ protons.', answer: '6' },
            ]
        },
        'bio-cells-quiz1': {
            id: 'bio-cells-quiz1',
            questions: [
                { type: 'mcq', prompt: 'The mitochondria are often called the...', choices: ['Powerhouse of the cell', 'Building block', 'DNA storage', 'Cell wall'], answer: 'Powerhouse of the cell' },
                { type: 'tf', prompt: 'Ribosomes help make proteins. True or False?', answer: true },
                { type: 'fill', prompt: 'Plant cells have chloroplasts for ___', answer: 'photosynthesis' },
            ]
        },
        'eng-tenses-quiz1': {
            id: 'eng-tenses-quiz1',
            questions: [
                { type: 'mcq', prompt: 'Choose the correct sentence.', choices: ['She goes to school yesterday.', 'She went to school yesterday.', 'She went school yesterday.', 'She going to school yesterday.'], answer: 'She went to school yesterday.' },
                { type: 'tf', prompt: 'The past tense usually describes actions that already happened. True or False?', answer: true },
                { type: 'fill', prompt: 'In “I have ___ finished my homework.” fill: “already”', answer: 'already' },
            ]
        },
        'his-civ-quiz1': {
            id: 'his-civ-quiz1',
            questions: [
                { type: 'mcq', prompt: 'Which civilization built the pyramids?', choices: ['Romans', 'Ancient Egyptians', 'Mongols', 'Vikings'], answer: 'Ancient Egyptians' },
                { type: 'tf', prompt: 'The Silk Road connected East Asia and the Mediterranean. True or False?', answer: true },
                { type: 'fill', prompt: 'The Greek city-states were known as ___', answer: 'polis' },
            ]
        },
        'geo-continents-quiz1': {
            id: 'geo-continents-quiz1',
            questions: [
                { type: 'mcq', prompt: 'How many continents are commonly taught in school?', choices: ['5', '6', '7', '8'], answer: '7' },
                { type: 'tf', prompt: 'Australia is a continent. True or False?', answer: true },
                { type: 'fill', prompt: 'Which ocean is between the Americas and Asia?', answer: 'Pacific' },
            ]
        },
        'prog-vars-quiz1': {
            id: 'prog-vars-quiz1',
            questions: [
                { type: 'mcq', prompt: 'Which keyword declares a block-scoped variable in modern JS?', choices: ['var', 'let', 'const is not', 'begin'], answer: 'let' },
                { type: 'tf', prompt: 'typeof null is “object” in JavaScript. True or False?', answer: true },
                { type: 'fill', prompt: 'In JavaScript, “x = 3” without var/let/const creates a global ___', answer: 'variable' },
            ]
        },
        'prog-func-quiz1': {
            id: 'prog-func-quiz1',
            questions: [
                { type: 'mcq', prompt: 'A function can...', choices: ['Return values', 'Change all variables magically', 'Never take parameters', 'Only run once'], answer: 'Return values' },
                { type: 'tf', prompt: 'Parameters are values a function expects when called. True or False?', answer: true },
                { type: 'fill', prompt: 'The “return” keyword is used to ___ from a function.', answer: 'exit' },
            ]
        },
    };

    const DIFFICULTY = {
        easy: { mult: 1.0, xpMult: 1.0, coinsMult: 1.0 },
        medium: { mult: 1.2, xpMult: 1.2, coinsMult: 1.1 },
        hard: { mult: 1.35, xpMult: 1.35, coinsMult: 1.25 },
    };

    const levelXPRequired = (level) => Math.floor(100 * Math.pow(level, 1.5)); // as requested

    // =========================
    // Achievements & Rewards
    // =========================
    const ACHIEVEMENTS = [
        { id: 'first_lesson', name: 'First Lesson', rarity: 'common', test: (s) => s.completedLessons.total >= 1 },
        { id: 'streak_3', name: '3-Day Streak', rarity: 'common', test: (s) => s.streak.current >= 3 },
        { id: 'streak_7', name: '7-Day Streak', rarity: 'rare', test: (s) => s.streak.current >= 7 },
        { id: 'xp_1000', name: '1000 XP Collected', rarity: 'rare', test: (s) => s.stats.totalXP >= 1000 },
        { id: 'perfect_quiz', name: 'Perfect Quiz', rarity: 'epic', test: (s) => s.stats.perfectQuizzes >= 1 },
        { id: 'subject_master_math', name: 'Math Master', rarity: 'rare', test: (s) => (s.completedSubjects.math >= 5) },
        { id: 'fast_learner_10', name: 'Fast Learner (10 lessons)', rarity: 'common', test: (s) => s.completedLessons.total >= 10 },
        { id: 'perfect_streak_freeze', name: 'Streak Freeze Saver', rarity: 'epic', test: (s) => s.inventory.streakFreezesUsed >= 1 },
        { id: 'coins_500', name: 'Treasure Collector', rarity: 'rare', test: (s) => s.stats.totalCoinsEarned >= 500 },
    ];

    const rareChance = (rarity) => {
        if (rarity === 'common') return 1;
        if (rarity === 'rare') return 0.55;
        if (rarity === 'epic') return 0.18;
        if (rarity === 'legendary') return 0.05;
        return 1;
    };

    // =========================
    // Quests
    // =========================
    const DAILY_QUESTS_POOL = [
        { id: 'q_lessons_3', title: 'Complete 3 lessons', sub: 'Any subjects', rewardCoins: 40, rewardXP: 120, check: (u) => u.daily.progress.lessonsCompleted >= 3 },
        { id: 'q_xp_200', title: 'Earn 200 XP', sub: 'Through study today', rewardCoins: 45, rewardXP: 160, check: (u) => u.daily.progress.xpEarned >= 200 },
        { id: 'q_math_practice_5', title: 'Practice Math 5 times', sub: 'Lessons or quizzes', rewardCoins: 50, rewardXP: 170, check: (u) => u.daily.progress.subjectPractices.math >= 5 },
        { id: 'q_perfect_1', title: 'Get 1 perfect quiz', sub: 'No mistakes this run', rewardCoins: 60, rewardXP: 200, check: (u) => u.daily.progress.perfectQuizzes >= 1 },
    ];

    function generateDailyQuestsForUser(user) {
        const today = daysKeyFromTs(now());
        // stable selection seeded by user+day
        const seed = hashString(user.id + '|' + today);
        let r = parseInt(seed.slice(0, 8), 16);
        const picked = [];
        const pool = DAILY_QUESTS_POOL.slice();
        while (picked.length < 3 && pool.length) {
            r = (r * 1664525 + 1013904223) >>> 0;
            const idx = r % pool.length;
            picked.push(pool.splice(idx, 1)[0]);
        }
        return picked;
    }

    function ensureDaily(user) {
        const today = daysKeyFromTs(now());
        if (user.daily.lastGeneratedDay !== today) {
            user.daily.lastGeneratedDay = today;
            user.daily.completedQuestIds = [];
            user.daily.progress = {
                lessonsCompleted: 0,
                xpEarned: 0,
                subjectPractices: { math: 0, physics: 0, chemistry: 0, biology: 0, english: 0, history: 0, geography: 0, programming: 0 },
                perfectQuizzes: 0
            };
            user.daily.quests = generateDailyQuestsForUser(user);
            UIFX.toast('Daily quests refreshed', 'New rewards unlocked today!', 'warn');
        }
    }

    // =========================
    // User Model
    // =========================
    function createNewUser({ username, passwordPlain, email = null, avatarSeed = uid() }) {
        const id = uid();
        const passHash = hashString(passwordPlain);
        const startLevel = 1;
        return {
            id,
            username,
            email: email || null,
            auth: {
                passHash,
            },
            avatar: {
                seed: avatarSeed,
                // cosmetic inventory uses ids from shop items
                skinId: 'skin_default',
                frameId: 'frame_none',
                trailId: 'trail_none',
            },
            economy: {
                xp: 0,
                level: 1,
                coins: 0,
                rankPoints: 0,
            },
            streak: {
                current: 0,
                lastLearnDay: null,
                freezeAvailable: 0,
            },
            completedLessons: {
                // lessonId -> { completedAt, bestScore, perfect }
                map: {},
                total: 0,
            },
            completedSubjects: {
                math: 0, physics: 0, chemistry: 0, biology: 0, english: 0, history: 0, geography: 0, programming: 0
            },
            achievements: {
                unlockedIds: [],
            },
            inventory: {
                items: {
                    'streak_freeze': 0,
                    'xp_boost_1': 0,
                    'theme_neon': 0,
                    'avatar_hipster': 0,
                },
                streakFreezesUsed: 0
            },
            stats: {
                totalXP: 0,
                totalCoinsEarned: 0,
                perfectQuizzes: 0,
                correctAnswers: 0,
                wrongAnswers: 0,
                bestCombo: 0,
                totalQuizzes: 0,
            },
            daily: {
                lastGeneratedDay: null,
                quests: [],
                completedQuestIds: [],
                progress: null,
            },
            notifications: {
                lastSeenAt: null,
                items: [],
            },
        };
    }

    // =========================
    // Ranking Tiers
    // =========================
    const rankTiers = [
        { id: 'bronze', name: 'Bronze', min: 0 },
        { id: 'silver', name: 'Silver', min: 120 },
        { id: 'gold', name: 'Gold', min: 300 },
        { id: 'platinum', name: 'Platinum', min: 600 },
        { id: 'diamond', name: 'Diamond', min: 1100 },
        { id: 'master', name: 'Master', min: 2000 },
    ];

    function getRankTier(rankPoints) {
        let tier = rankTiers[0];
        for (const t of rankTiers) {
            if (rankPoints >= t.min) tier = t;
        }
        return tier;
    }

    // =========================
    // Leaderboards (simulated globally from local users)
    // =========================
    function computeLeaderboards(state) {
        const usersArr = Object.values(state.users || {});
        const toLB = (keyFn) => usersArr
            .map(u => keyFn(u))
            .sort((a, b) => b.value - a.value)
            .slice(0, 20);

        const globalXP = toLB(u => ({ userId: u.id, username: u.username, value: u.stats.totalXP, streak: u.streak.current, coins: u.economy.coins }));
        const globalStreak = toLB(u => ({ userId: u.id, username: u.username, value: u.streak.current, streak: u.streak.current, coins: u.economy.coins }));
        const globalRank = toLB(u => ({ userId: u.id, username: u.username, value: u.economy.rankPoints, streak: u.streak.current, coins: u.economy.coins }));

        return { globalXP, globalStreak, globalRank };
    }

    function computeFriendsLeaderboard(state, user) {
        // friends simulation: deterministic pseudo-friends within local users
        const usersArr = Object.values(state.users || {});
        const others = usersArr.filter(u => u.id !== user.id);
        if (others.length === 0) return { friends: [] };

        const seed = hashString(user.id + '|friends');
        let r = parseInt(seed.slice(0, 8), 16);
        const friends = [];
        const pool = others.slice();
        const pickCount = Math.min(7, pool.length);
        while (friends.length < pickCount && pool.length) {
            r = (r * 1103515245 + 12345) >>> 0;
            const idx = r % pool.length;
            friends.push(pool.splice(idx, 1)[0]);
        }
        const byXP = friends.slice().sort((a, b) => b.stats.totalXP - a.stats.totalXP);
        return { friends: byXP.slice(0, 7) };
    }

    // =========================
    // Progress update: XP / Level / Streak
    // =========================
    function computeStreakMultiplier(streakCurrent) {
        // streak gives XP multiplier; soft cap
        if (streakCurrent <= 0) return 1;
        const extra = Math.min(0.6, streakCurrent * 0.04); // up to +60%
        return 1 + extra;
    }

    function addXP(state, user, { amount, sourceDifficulty = 'easy', reason = '' }) {
        ensureDaily(user);
        const diff = DIFFICULTY[sourceDifficulty] || DIFFICULTY.easy;
        const streakMult = computeStreakMultiplier(user.streak.current);
        const levelMult = 1 + Math.min(0.25, (user.economy.level - 1) * 0.01);
        const xpGain = Math.floor(amount * diff.xpMult * streakMult * levelMult);

        const beforeLevel = user.economy.level;
        user.economy.xp += xpGain;
        user.stats.totalXP += xpGain;

        // Animated bar updates
        const prevReq = levelXPRequired(beforeLevel);
        // Determine level-ups: consume xp
        let leveled = false;
        while (true) {
            const req = levelXPRequired(user.economy.level);
            if (user.economy.xp < req) break;
            user.economy.xp -= req;
            user.economy.level += 1;
            leveled = true;
            user.economy.rankPoints += 25 + Math.floor(req / 20);
        }

        user.daily.progress.xpEarned += xpGain;

        // Level up effects
        if (leveled) {
            AudioFX.play('levelup');
            UIFX.confetti({ count: 44, tone: 'good' });
            UIFX.toast('Level up!', `You reached level ${user.economy.level}`, 'good', 2800);
            // unlock content by level is handled by UI lock checks
        } else {
            // smaller feedback
            UIFX.floatXp(`+${formatInt(xpGain)} XP`);
        }

        // streak multipliers should encourage streak
        if (reason) {
            UIFX.toast('XP earned', reason, 'neutral', 1800);
        }

        return { xpGain, leveled: leveled, beforeLevel, afterLevel: user.economy.level };
    }

    function addCoins(user, amount, reason = '') {
        ensureDaily(user);
        user.economy.coins += amount;
        user.stats.totalCoinsEarned += amount;
        user.daily.progress.coinsEarned = (user.daily.progress.coinsEarned || 0) + amount;
        if (amount > 0) AudioFX.play('coin');
        if (reason) UIFX.toast('Coins!', reason, 'good', 1800);
    }

    function updateStreakOnLoginAndLearn(user) {
        const today = daysKeyFromTs(now());
        if (!user.streak.lastLearnDay) {
            user.streak.current = 1;
            user.streak.lastLearnDay = today;
            return;
        }
        if (user.streak.lastLearnDay === today) return;

        // if last day was yesterday, continue streak
        const last = new Date(user.streak.lastLearnDay + 'T12:00:00');
        const t = new Date(today + 'T12:00:00');
        const diffDays = Math.round((t - last) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
            user.streak.current += 1;
            user.streak.lastLearnDay = today;
        } else {
            // attempt freeze if available and missed exactly 2 days?
            if (diffDays === 2 && user.inventory.items['streak_freeze'] > 0) {
                // use one freeze to keep streak
                user.inventory.items['streak_freeze'] -= 1;
                user.inventory.streakFreezesUsed += 1;
                // keep current streak
                user.streak.lastLearnDay = today;
                UIFX.toast('Streak freeze used!', `Streak preserved at ${user.streak.current}.`, 'warn');
            } else {
                user.streak.current = 1;
                user.streak.lastLearnDay = today;
            }
        }
    }

    function checkAchievements(state, user) {
        const newly = [];
        for (const ach of ACHIEVEMENTS) {
            if (user.achievements.unlockedIds.includes(ach.id)) continue;
            if (!ach.test(user)) continue;
            if (Math.random() > rareChance(ach.rarity)) continue;
            user.achievements.unlockedIds.push(ach.id);
            newly.push(ach);
        }
        if (newly.length) {
            for (const a of newly) {
                AudioFX.play('achievement');
                UIFX.confetti({ count: 35, tone: 'warn' });
                UIFX.toast('Achievement unlocked!', a.name, 'warn', 3200);
                // reward small coins
                addCoins(user, 25, `Achievement: ${a.name}`);
            }
            return newly;
        }
        return [];
    }

    function completeLesson(state, user, lesson, quizResult) {
        // Avoid re-complete exploitation:
        if (user.completedLessons.map[lesson.id]) {
            // still allow scoring updates? keep best
            const prev = user.completedLessons.map[lesson.id];
            if (quizResult.scorePercent > prev.bestScore) {
                user.completedLessons.map[lesson.id] = { ...prev, bestScore: quizResult.scorePercent, perfect: quizResult.perfect, completedAt: now() };
            }
        } else {
            user.completedLessons.map[lesson.id] = { completedAt: now(), bestScore: quizResult.scorePercent, perfect: quizResult.perfect };
            user.completedLessons.total += 1;
            user.completedSubjects[lesson.subject] += 1;
            user.daily.progress.lessonsCompleted += 1;
            user.daily.progress.subjectPractices[lesson.subject] += 1;
        }

        // XP and coins: difficulty + performance (accuracy & perfect bonus)
        const diff = DIFFICULTY[lesson.difficulty] || DIFFICULTY.easy;
        const accuracy = quizResult.accuracy;
        const perfectBonus = quizResult.perfect ? 1.35 : (accuracy >= 0.9 ? 1.15 : 1.0);
        const comboMult = 1 + Math.min(0.25, (quizResult.bestCombo || 1) * 0.02);

        const xpAmount = Math.floor(lesson.xpBase * perfectBonus * comboMult * diff.xpMult);
        const coinAmount = Math.floor(lesson.coinsBase * (quizResult.perfect ? 2 : 1.15) * diff.coinsMult);

        const streakReason = user.streak.current >= 3 ? `Streak multiplier active` : '';
        const xpRes = addXP(state, user, { amount: xpAmount, sourceDifficulty: lesson.difficulty, reason: streakReason });
        addCoins(user, coinAmount, `+${formatInt(coinAmount)} coins`);

        if (quizResult.perfect) {
            user.stats.perfectQuizzes += 1;
            user.daily.progress.perfectQuizzes += 1;
        }
        user.stats.correctAnswers += quizResult.correct;
        user.stats.wrongAnswers += quizResult.wrong;

        // Combo rewards: additional coins if high combo
        if (quizResult.bestCombo >= 5) {
            const extra = Math.floor(quizResult.bestCombo * 2);
            addCoins(user, extra, `Combo bonus: +${formatInt(extra)}`);
        }

        // Completion animation + achievements check
        if (quizResult.perfect) {
            UIFX.toast('PERFECT!', 'No mistakes. Massive XP!', 'good', 2500);
            UIFX.confetti({ count: 50, tone: 'good' });
        } else if (accuracy >= 0.8) {
            UIFX.toast('Nice run!', `Accuracy: ${Math.round(accuracy * 100)}%`, 'good', 2000);
        } else {
            UIFX.toast('Lesson complete', `Accuracy: ${Math.round(accuracy * 100)}%`, 'neutral', 2000);
        }

        const newly = checkAchievements(state, user);
        // Quest completion check
        completeDailyQuests(state, user);

        return { xpRes, coinAmount, newly };
    }

    function completeDailyQuests(state, user) {
        ensureDaily(user);
        if (!user.daily.quests || !user.daily.quests.length) return;

        let completedAny = false;
        for (const q of user.daily.quests) {
            if (user.daily.completedQuestIds.includes(q.id)) continue;
            if (q.check(user)) {
                user.daily.completedQuestIds.push(q.id);
                completedAny = true;
                UIFX.toast('Quest completed!', q.title, 'warn', 3000);
                AudioFX.play('quest');
                addCoins(user, q.rewardCoins, `Quest reward`);
                addXP(state, user, { amount: q.rewardXP, sourceDifficulty: 'easy', reason: '' });
                UIFX.confetti({ count: 26, tone: 'warn' });
            }
        }
        return completedAny;
    }

    // =========================
    // Shop
    // =========================
    const SHOP_ITEMS = [
        { id: 'streak_freeze', name: 'Streak Freeze', priceCoins: 120, type: 'streak_freeze', desc: 'Protects your streak once when you miss a day.', icon: '🧊' },
        { id: 'xp_boost_1', name: 'XP Boost (1)', priceCoins: 90, type: 'xp_boost_1', desc: 'Adds extra XP for your next lesson.', icon: '⚡' },
        { id: 'theme_neon', name: 'Neon Theme', priceCoins: 220, type: 'theme', desc: 'Unlock a vibrant avatar skin theme.', icon: '🌈' },
        { id: 'avatar_hipster', name: 'Avatar: Nerd Frame', priceCoins: 180, type: 'avatar', desc: 'New avatar decoration frame.', icon: '🕶️' },
    ];

    function applyInventoryEffects(user) {
        // XP boosts apply once; stored count
    }

    // =========================
    // UI: Routing & Rendering
    // =========================
    const state = Storage.load();
    let currentUser = null;

    function setTheme(theme) {
        const t = theme === 'light' ? 'light' : 'dark';
        state.settings.theme = t;
        document.documentElement.setAttribute('data-theme', t);
        localStorage.setItem('studyquest.theme', t);
        Storage.save(state);
    }

    function renderTopBar() {
        const app = document.getElementById('app');
        app.innerHTML = `
      <div class="topBar">
        <div class="container">
          <div class="row between wrap">
            <div class="row" style="gap:10px">
              <div class="avatar" style="width:44px;height:44px;border-radius:16px">
                <div class="avatarGlow"></div>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                </svg>
              </div>
              <div>
                <div style="font-weight:1000;letter-spacing:-.02em;line-height:1.1">StudyQuest</div>
                <div style="color:var(--muted);font-size:12px;margin-top:2px">Learn school subjects like an RPG</div>
              </div>
            </div>

            <div class="row" style="gap:8px; align-items:center">
              <button class="btn btnSmall" id="themeToggle" type="button">🌓 Theme</button>
              <button class="btn btnSmall" id="audioToggle" type="button">${AudioFX.getEnabled() ? '🔊 Audio' : '🔇 Audio'}</button>
              <div class="grow"></div>
              ${currentUser ? `
                <div class="row" style="gap:10px">
                  <div class="avatar" title="${currentUser.username}">
                    <div class="avatarGlow" style="opacity:.9"></div>
                    ${renderAvatarSvg(currentUser.avatar.seed)}
                  </div>
                  <div class="stack" style="gap:4px">
                    <div style="font-weight:950;line-height:1">${escapeText(currentUser.username)}</div>
                    <div style="font-size:12px;color:var(--muted);line-height:1.2">
                      Lv ${currentUser.economy.level} • ${formatInt(currentUser.economy.coins)} coins
                    </div>
                  </div>
                  <button class="btn btnSmall" id="logoutBtn" type="button">Log out</button>
                </div>
              ` : `
                <div class="row" style="gap:10px">
                  <button class="btn btnSmall btnPrimary" id="goLogin" type="button">Log in</button>
                  <button class="btn btnSmall" id="goRegister" type="button">Register</button>
                </div>
              `}
            </div>
          </div>
        </div>
      </div>

      <div class="container" id="screen"></div>
    `;

        document.getElementById('themeToggle').addEventListener('click', () => {
            AudioFX.play('click');
            setTheme(state.settings.theme === 'light' ? 'dark' : 'light');
            render();
        });
        document.getElementById('audioToggle').addEventListener('click', () => {
            AudioFX.play('click');
            const on = !AudioFX.getEnabled();
            AudioFX.setEnabled(on);
            state.settings.audioEnabled = on;
            Storage.save(state);
            renderTopBar();
        });

        if (currentUser) {
            document.getElementById('logoutBtn').addEventListener('click', () => {
                AudioFX.play('click');
                state.current.userId = null;
                state.current.sessionId = null;
                currentUser = null;
                Storage.save(state);
                render();
                UIFX.toast('Logged out', 'See you soon!', 'neutral');
            });
        } else {
            const login = document.getElementById('goLogin');
            if (login) login.addEventListener('click', () => { AudioFX.play('click'); renderAuth('login'); });
            const reg = document.getElementById('goRegister');
            if (reg) reg.addEventListener('click', () => { AudioFX.play('click'); renderAuth('register'); });
        }
    }

    function escapeText(s) {
        return String(s).replace(/[&<>"']/g, c => ({
            '&': '&', '<': '<', '>': '>', '"': '"', "'": '''}[c])); }

  function renderAvatarSvg(seed) {
                    // stable colorful avatar
                    const a = parseInt(hashString(seed).slice(0, 6), 16);
                    const h1 = a % 360;
                    const h2 = (h1 + 120) % 360;
                    const h3 = (h1 + 220) % 360;
                    const c1 = `hsl(${h1} 85% 60%)`;
                    const c2 = `hsl(${h2} 85% 55%)`;
                    const c3 = `hsl(${h3} 85% 60%)`;
                    return `
      <svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <path d="M32 6c10 0 18 8 18 18s-8 22-18 22-18-12-18-22S22 6 32 6Z" fill="${c1}" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
        <path d="M10 58c4-14 16-20 22-20s18 6 22 20" stroke="${c2}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="24" cy="28" r="4" fill="${c3}" />
        <circle cx="40" cy="28" r="4" fill="${c3}" />
      </svg>
    `;
                }

  function renderAuth(mode){
            const screen = document.getElementById('screen');
            const savedUser = state.settings.lastUsername ? state.settings.lastUsername : '';
            screen.innerHTML = `
      <div class="stack">
        <div class="card pad2">
          <div class="stack">
            <h1 class="heroTitle" style="font-size:clamp(30px, 5vw, 48px)">Become unstoppable in every subject.</h1>
            <div class="heroSub">Duolingo-style dopamine, but for Math, Physics, Chemistry, Biology, English, History, Geography, and Programming.</div>
            <div class="row wrap" style="gap:10px; margin-top:8px">
              <span class="chip">🎯 XP + Levels</span>
              <span class="chip">🔥 Streaks</span>
              <span class="chip">🏆 Achievements</span>
              <span class="chip">🗺️ Daily quests</span>
            </div>
          </div>
        </div>

        <div class="grid2">
          <div class="stack">
            <div class="card pad2">
              <div class="row between wrap" style="gap:10px">
                <div>
                  <div class="sectionTitle">${mode === 'login' ? 'Welcome back' : 'Create your account'}</div>
                  <div class="smallMuted" style="margin-top:6px">${mode === 'login' ? 'Log in to sync your progress locally.' : 'Multiple users supported on this device.'}</div>
                </div>
                <div class="navTabs">
                  <button class="tab ${mode === 'login' ? 'tabActive' : ''}" type="button" id="tabLogin">Log in</button>
                  <button class="tab ${mode === 'register' ? 'tabActive' : ''}" type="button" id="tabRegister">Register</button>
                </div>
              </div>

              <div class="hr"></div>

              <form id="authForm" class="stack" autocomplete="on">
                ${mode === 'login' ? `
                  <label>
                    <div class="smallMuted" style="margin-bottom:8px">Username</div>
                    <input class="input" name="username" id="auUsername" placeholder="e.g., skycoder" value="${escapeText(savedUser)}" required />
                  </label>

                  <label>
                    <div class="smallMuted" style="margin:12px 0 8px">Password</div>
                    <input class="input" type="password" name="password" id="auPassword" placeholder="Your password" required />
                  </label>

                  <label class="row" style="gap:10px; align-items:center; margin-top:10px">
                    <input type="checkbox" id="auRemember" />
                    <span class="smallMuted">Remember me</span>
                  </label>

                  <div class="row wrap" style="gap:10px; margin-top:14px">
                    <button class="btn btnPrimary grow" type="submit">Log in</button>
                    <button class="btn grow" type="button" id="demoReset">Reset progress</button>
                  </div>
                ` : `
                  <label>
                    <div class="smallMuted" style="margin-bottom:8px">Username</div>
                    <input class="input" name="username" id="ruUsername" placeholder="e.g., mathmage" required minlength="3" maxlength="20" />
                    <div class="smallMuted" style="margin-top:8px">Letters, numbers, underscores. 3–20 chars.</div>
                  </label>

                  <label>
                    <div class="smallMuted" style="margin:12px 0 8px">Email (optional)</div>
                    <input class="input" name="email" id="ruEmail" placeholder="you@example.com" type="email" />
                  </label>

                  <label>
                    <div class="smallMuted" style="margin:12px 0 8px">Password</div>
                    <input class="input" type="password" name="password" id="ruPassword" placeholder="Min 8 chars, 1 number, 1 letter" required />
                  </label>

                  <label>
                    <div class="smallMuted" style="margin:12px 0 8px">Confirm password</div>
                    <input class="input" type="password" name="password2" id="ruPassword2" placeholder="Repeat your password" required />
                  </label>

                  <div class="row wrap" style="gap:10px; margin-top:14px">
                    <button class="btn btnPrimary grow" type="submit">Create account</button>
                    <button class="btn grow" type="button" id="importBtn">Import save</button>
                  </div>

                  <div style="margin-top:12px">
                    <input class="srOnly" id="importFile" type="file" accept="application/json"/>
                    <div class="smallMuted">Import lets you restore progress from a JSON backup.</div>
                  </div>
                `}
              </form>

              <div class="hr"></div>

              <div class="stack" style="gap:10px">
                <div class="smallMuted">Social login UI (local simulation)</div>
                <div class="row wrap" style="gap:10px">
                  <button class="btn grow" type="button" id="googleBtn">Continue with Google</button>
                  <button class="btn grow" type="button" id="appleBtn">Continue with Apple</button>
                  <button class="btn grow" type="button" id="fbBtn">Continue with Facebook</button>
                </div>
              </div>
            </div>
          </div>

          <div class="stack">
            <div class="card pad2">
              <div class="sectionTitle">How it works</div>
              <div class="smallMuted" style="margin-top:8px">
                • Study lessons → earn XP & coins<br/>
                • Level up unlocks new content (more lessons as you grow)<br/>
                • Daily quests reset once per day<br/>
                • Streaks multiply XP (and can be protected by a freeze)
              </div>
              <div class="hr"></div>
              <div class="sectionTitle">Save system</div>
              <div class="smallMuted" style="margin-top:8px">
                Everything persists to <b>localStorage</b>. You can export/import backups anytime.
              </div>
              <div class="row wrap" style="gap:10px; margin-top:14px">
                <button class="btn btnSmall" type="button" id="exportBtn">Export save</button>
                <button class="btn btnSmall" type="button" id="resetAllBtn">Factory reset</button>
              </div>
            </div>

            <div class="card pad2">
              <div class="sectionTitle">Existing accounts</div>
              <div class="smallMuted" style="margin-top:8px">Pick a username to log in instantly.</div>
              <div class="list" id="usersList" style="margin-top:12px"></div>
            </div>
          </div>
        </div>
      </div>
    `;

            // Tabs
            const tabLogin = document.getElementById('tabLogin');
            const tabRegister = document.getElementById('tabRegister');
            if(tabLogin) tabLogin.addEventListener('click', () => { AudioFX.play('click'); renderAuth('login'); });
            if(tabRegister) tabRegister.addEventListener('click', () => { AudioFX.play('click'); renderAuth('register'); });

            // Users list
            const usersList = document.getElementById('usersList');
            const users = Object.values(state.users || {});
            usersList.innerHTML = '';
            if(users.length === 0){
            usersList.innerHTML = `<div class="smallMuted">No saved users yet. Create an account to begin.</div>`;
        }else {
            users.forEach(u => {
                const row = document.createElement('div');
                row.className = 'itemCard';
                row.style.cursor = 'pointer';
                row.innerHTML = `
          <div class="itemIcon" aria-hidden="true">👤</div>
          <div class="stack" style="gap:6px; flex:1">
            <div class="row between">
              <div style="font-weight:950">${escapeText(u.username)}</div>
              <div class="chip">Lv ${u.economy.level}</div>
            </div>
            <div class="smallMuted">XP: ${formatInt(u.stats.totalXP)} • Streak: ${u.streak.current}d</div>
          </div>
        `;
                row.addEventListener('click', () => {
                    AudioFX.play('click');
                    if (mode !== 'login') { renderAuth('login'); return; }
                    document.getElementById('auUsername').value = u.username;
                    UIFX.toast('Username filled', 'Enter password to log in', 'neutral', 2000);
                });
                usersList.appendChild(row);
            });
        }

        // Actions
        const exportBtn = document.getElementById('exportBtn');
        exportBtn.addEventListener('click', () => {
            AudioFX.play('click');
            Storage.exportData();
        });

        const resetAllBtn = document.getElementById('resetAllBtn');
        resetAllBtn.addEventListener('click', () => {
            AudioFX.play('click');
            UIFX.showModal({
                title: 'Factory reset?',
                bodyHtml: `<div class="smallMuted">This deletes all users and progress stored in this browser.</div>`,
                confirmText: 'Reset',
                cancelText: 'Cancel',
                tone: 'bad',
                onConfirm: () => {
                    state.users = {};
                    state.current.userId = null;
                    state.current.sessionId = null;
                    const fresh = Storage.resetAll();
                    Object.assign(state, fresh);
                    currentUser = null;
                    render();
                }
            });
        });

        const demoReset = document.getElementById('demoReset');
        if (demoReset) {
            demoReset.addEventListener('click', () => {
                AudioFX.play('click');
                UIFX.showModal({
                    title: 'Reset only your login session?',
                    bodyHtml: `<div class="smallMuted">This logs you out. Progress remains.</div>`,
                    confirmText: 'Log out',
                    cancelText: 'Cancel',
                    onConfirm: () => {
                        state.current.userId = null;
                        state.current.sessionId = null;
                        currentUser = null;
                        Storage.save(state);
                        render();
                    }
                });
            });
        }

        const importBtn = document.getElementById('importBtn');
        const importFile = document.getElementById('importFile');
        if (importBtn) {
            importBtn.addEventListener('click', () => {
                AudioFX.play('click');
                importFile.click();
            });
            importFile.addEventListener('change', async () => {
                if (!importFile.files || !importFile.files[0]) return;
                try {
                    const imported = await Storage.importData(importFile.files[0]);
                    state.meta = imported.meta || state.meta;
                    state.settings = imported.settings || state.settings;
                    state.users = imported.users || state.users;
                    state.friends = imported.friends || state.friends;
                    state.current = imported.current || state.current;
                    Storage.save(state);
                    UIFX.toast('Import complete', 'Save data restored', 'good', 2500);
                    render();
                } catch (e) {
                    UIFX.toast('Import failed', e?.message || 'Invalid file', 'bad', 3200);
                } finally {
                    importFile.value = '';
                }
            });
        }

        // Social login UI simulation
        const socialLogin = (provider) => {
            AudioFX.play('click');
            // If no users exist, create one with provider suffix
            const existing = Object.values(state.users || {}).find(u => u.username.startsWith(provider.toLowerCase()));
            let user = existing || null;
            if (!user) {
                const base = provider.toLowerCase();
                let name = `${base}_${Math.floor(Math.random() * 900 + 100)}`;
                while (Object.values(state.users || {}).some(u => u.username === name)) {
                    name = `${base}_${Math.floor(Math.random() * 900 + 100)}`;
                }
                user = createNewUser({ username: name, passwordPlain: 'Password123!', email: null, avatarSeed: provider + uid() });
                user.inventory.items['streak_freeze'] = 1;
                user.economy.coins = 60;
                state.users[user.id] = user;
                state.settings.lastUsername = user.username;
            }
            // Log in
            state.current.userId = user.id;
            state.current.sessionId = uid();
            currentUser = user;
            if (document.documentElement) setTheme(state.settings.theme);
            Storage.save(state);
            render();
            UIFX.toast('Signed in (simulated)', `Provider: ${provider}`, 'good', 2200);
        };

        const googleBtn = document.getElementById('googleBtn');
        const appleBtn = document.getElementById('appleBtn');
        const fbBtn = document.getElementById('fbBtn');
        if (googleBtn) googleBtn.addEventListener('click', () => socialLogin('Google'));
        if (appleBtn) appleBtn.addEventListener('click', () => socialLogin('Apple'));
        if (fbBtn) fbBtn.addEventListener('click', () => socialLogin('Facebook'));

        // Auth form
        const form = document.getElementById('authForm');
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            AudioFX.play('click');
            if (mode === 'login') {
                const username = (document.getElementById('auUsername').value || '').trim();
                const password = (document.getElementById('auPassword').value || '');
                const remember = document.getElementById('auRemember').checked;
                const found = Object.values(state.users || {}).find(u => u.username.toLowerCase() === username.toLowerCase());
                if (!found) {
                    UIFX.toast('Login failed', 'Unknown username', 'bad', 2800);
                    return;
                }
                if (found.auth.passHash !== hashString(password)) {
                    UIFX.toast('Login failed', 'Incorrect password', 'bad', 2800);
                    return;
                }
                state.current.userId = found.id;
                state.current.sessionId = remember ? uid() : uid();
                state.settings.lastUsername = found.username;
                Storage.save(state);
                currentUser = found;
                updateStreakOnLoginAndLearn(currentUser);
                ensureDaily(currentUser);
                Storage.save(state);
                UIFX.toast('Welcome back!', `Streak: ${currentUser.streak.current} days`, 'good', 2200);
                render();
            } else {
                const username = (document.getElementById('ruUsername').value || '').trim();
                const email = (document.getElementById('ruEmail').value || '').trim();
                const password = (document.getElementById('ruPassword').value || '');
                const password2 = (document.getElementById('ruPassword2').value || '');

                const usernameOk = /^[a-zA-Z0-9_]{3,20}$/.test(username);
                if (!usernameOk) {
                    UIFX.toast('Invalid username', 'Use 3–20 chars: letters, numbers, underscore.', 'bad', 3200);
                    return;
                }
                if (Object.values(state.users || {}).some(u => u.username.toLowerCase() === username.toLowerCase())) {
                    UIFX.toast('Username taken', 'Pick another username.', 'bad', 2800);
                    return;
                }
                // Password validation: min 8, 1 letter, 1 number
                const pwOk = password.length >= 8 && /[A-Za-z]/.test(password) && /\d/.test(password);
                if (!pwOk) {
                    UIFX.toast('Weak password', 'Min 8 chars, include a letter and a number.', 'bad', 3200);
                    return;
                }
                if (password !== password2) {
                    UIFX.toast('Passwords do not match', 'Try again.', 'bad', 2400);
                    return;
                }
                if (email && !/^\S+@\S+\.\S+$/.test(email)) {
                    UIFX.toast('Invalid email', 'Leave it blank or enter a real email.', 'bad', 2400);
                    return;
                }

                const user = createNewUser({ username, passwordPlain: password, email: email || null, avatarSeed: uid() });
                // Give starter loot
                user.inventory.items['streak_freeze'] = 1;
                user.inventory.items['xp_boost_1'] = 1;
                user.economy.coins = 80;
                user.streak.current = 1;
                user.streak.lastLearnDay = daysKeyFromTs(now());
                user.economy.rankPoints = 40;

                state.users[user.id] = user;
                state.settings.lastUsername = user.username;
                state.current.userId = user.id;
                state.current.sessionId = uid();
                currentUser = user;

                ensureDaily(currentUser);
                Storage.save(state);
                UIFX.toast('Account created!', 'Welcome to StudyQuest.', 'good', 2400);
                render();
            }
        });
    }

    // =========================
    // Learning UI
    // =========================
    function getAllLessonsForSubject(subjectId) {
        const chs = EXERCISES[subjectId] || [];
        const lessons = [];
        chs.forEach(ch => {
            (ch.lessons || []).forEach(l => {
                lessons.push({ ...l, subject: subjectId, chapterId: ch.id });
            });
        });
        return lessons;
    }

    function isLessonUnlocked(user, lesson) {
        // unlock based on level: more lessons become available
        // threshold uses level and lesson index
        const subjectLessons = getAllLessonsForSubject(lesson.subject);
        const index = subjectLessons.findIndex(x => x.id === lesson.id);
        const needLevel = 1 + index * 3 + (lesson.difficulty === 'medium' ? 1 : (lesson.difficulty === 'hard' ? 2 : 0));
        return user.economy.level >= needLevel;
    }

    function renderDashboard() {
        const screen = document.getElementById('screen');
        const lb = computeLeaderboards(state);
        const friends = computeFriendsLeaderboard(state, currentUser);

        const today = daysKeyFromTs(now());
        const quests = currentUser.daily.quests || [];

        const tier = getRankTier(currentUser.economy.rankPoints);
        const streak = currentUser.streak.current;

        currentUser.daily.progress = currentUser.daily.progress || {
            lessonsCompleted: 0, xpEarned: 0, perfectQuizzes: 0, subjectPractices: {}
        };

        // XP progress bar
        const req = levelXPRequired(currentUser.economy.level);
        const xpPct = req > 0 ? (currentUser.economy.xp / req) : 0;
        const xpPercentRounded = Math.round(clamp(xpPct, 0, 1) * 100);

        screen.innerHTML = `
      <div class="stack">
        <div class="row wrap between" style="gap:12px">
          <div class="card pad2 grow" style="flex:1">
            <div class="row between wrap" style="gap:12px">
              <div class="stack" style="gap:6px">
                <div class="row wrap" style="gap:10px; align-items:center">
                  <div class="chip">🏅 Rank: ${tier.name}</div>
                  <div class="chip">🧱 Tier points: ${formatInt(currentUser.economy.rankPoints)}</div>
                  <div class="chip">🗓️ Today: ${escapeText(today)}</div>
                </div>
                <div class="row wrap" style="gap:10px; align-items:center; margin-top:6px">
                  <div class="fireStreak" title="Daily streak">
                    <div class="fireDot"></div>
                    <div style="font-weight:1000">${escapeText(streak)} day streak</div>
                  </div>
                  <div class="smallMuted">Streaks multiply XP. Freeze items keep you safe once.</div>
                </div>
              </div>

              <div class="stack" style="min-width: 260px; flex:0 0 320px">
                <div class="row between">
                  <div style="font-weight:1000">Level ${currentUser.economy.level}</div>
                  <div class="smallMuted">${xpPercentRounded}%</div>
                </div>
                <div class="xpBar" aria-label="XP progress">
                  <div class="xpFill" style="width:${xpPercentRounded}%;"></div>
                </div>
                <div class="row between" style="margin-top:8px">
                  <div class="smallMuted">XP: ${formatInt(currentUser.economy.xp)} / ${formatInt(req)}</div>
                  <button class="btn btnSmall" id="openQuests" type="button">Daily quests</button>
                </div>
              </div>
            </div>
          </div>

          <div class="card pad2" style="flex:0 0 320px">
            <div class="sectionTitle">Coins & Inventory</div>
            <div class="row between" style="margin-top:10px">
              <div class="stack" style="gap:4px">
                <div class="smallMuted">Coins</div>
                <div class="bigNum">${formatInt(currentUser.economy.coins)}</div>
              </div>
              <div class="stack" style="align-items:flex-end; gap:4px">
                <div class="smallMuted">Streak freezes</div>
                <div class="bigNum">${formatInt(currentUser.inventory.items['streak_freeze'] || 0)}</div>
              </div>
            </div>
            <div class="hr"></div>
            <div class="row wrap" style="gap:10px">
              <button class="btn grow" id="openShop" type="button">Shop</button>
              <button class="btn grow" id="openStats" type="button">Stats</button>
            </div>
          </div>
        </div>

        <div class="grid2">
          <div class="stack">
            <div class="card pad2">
              <div class="row between wrap" style="gap:10px">
                <div>
                  <div class="sectionTitle">Daily quests</div>
                  <div class="smallMuted" style="margin-top:6px">Complete them for coins and XP.</div>
                </div>
                <div class="pill">🔥 Auto-saves after every action</div>
              </div>
              <div class="hr"></div>
              <div class="list">
                ${quests.slice(0, 3).map(q => {
            const done = currentUser.daily.completedQuestIds.includes(q.id);
            return `
                    <div class="lessonCard" style="cursor:default; opacity:${done ? 0.75 : 1}">
                      <div class="lessonTop">
                        <div>
                          <div class="lessonTitle">${escapeText(q.title)}</div>
                          <div class="lessonMeta">${escapeText(q.sub)}</div>
                        </div>
                        <div style="text-align:right">
                          <div class="chip">${done ? '✅ Completed' : '⏳ In progress'}</div>
                        </div>
                      </div>
                      <div class="row between wrap" style="margin-top:10px; gap:10px">
                        <div class="smallMuted">Reward: +${formatInt(q.rewardXP)} XP • +${formatInt(q.rewardCoins)} coins</div>
                        ${done ? `<button class="btn btnSmall" type="button" disabled>Claimed</button>` : `<button class="btn btnSmall btnPrimary" type="button" data-claim="${q.id}">Check progress</button>`}
                      </div>
                    </div>
                  `;
        }).join('')}
              </div>
            </div>

            <div class="card pad2">
              <div class="sectionTitle">Study path</div>
              <div class="smallMuted" style="margin-top:6px">Pick a subject to start a lesson.</div>
              <div class="hr"></div>
              <div class="list" id="subjectList"></div>
            </div>

            <div class="card pad2">
              <div class="sectionTitle">
