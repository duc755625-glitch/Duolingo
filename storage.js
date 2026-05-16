(function () {
    'use strict';

    const Storage = (function () {
        const APP_VERSION = 1;
        const saveKey = 'studyquest.save.v1';
        const themeKey = 'studyquest.theme.v1';
        const audioKey = 'studyquest.audio.enabled.v1';
        const globalLeaderboardKey = 'studyquest.global.lb.v1';
        const friendIndexKey = 'studyquest.friends.index.v1';

        const safeJsonParse = (s, fallback) => {
            try { return JSON.parse(s); } catch { return fallback; }
        };

        const now = () => Date.now();

        const daysKeyFromTs = (ts) => {
            const d = new Date(ts);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        const defaultUserData = () => ({
            id: null,
            username: '',
            email: null,
            auth: { passHash: '' },
            avatar: { seed: '', skinId: 'skin_default', frameId: 'frame_none', trailId: 'trail_none' },
            economy: { xp: 0, level: 1, coins: 0, rankPoints: 0 },
            streak: { current: 0, lastLearnDay: null, freezeAvailable: 0 },
            completedLessons: { map: {}, total: 0 },
            completedSubjects: { math: 0, physics: 0, chemistry: 0, biology: 0, english: 0, history: 0, geography: 0, programming: 0 },
            achievements: { unlockedIds: [] },
            inventory: { items: { streak_freeze: 0, xp_boost_1: 0, theme_neon: 0, avatar_hipster: 0 }, streakFreezesUsed: 0 },
            stats: { totalXP: 0, totalCoinsEarned: 0, perfectQuizzes: 0, correctAnswers: 0, wrongAnswers: 0, bestCombo: 0, totalQuizzes: 0 },
            daily: { lastGeneratedDay: null, quests: [], completedQuestIds: [], progress: null },
            notifications: { lastSeenAt: null, items: [] },
        });

        const defaultSave = () => ({
            meta: {
                appVersion: APP_VERSION,
                createdAt: now(),
                lastSavedAt: null
            },
            settings: {
                theme: localStorage.getItem(themeKey) || 'dark',
                lastUsername: null,
                audioEnabled: (localStorage.getItem(audioKey) || '1') === '1'
            },
            current: { userId: null, sessionId: null },
            users: {},
            global: { lastComputedAt: null },
            friends: { friendMapByUserId: {} }
        });

        const load = () => {
            const raw = localStorage.getItem(saveKey);
            if (!raw) return defaultSave();
            const parsed = safeJsonParse(raw, null);
            if (!parsed || !parsed.meta || !parsed.users || typeof parsed.users !== 'object') return defaultSave();
            // minimal schema normalization
            parsed.settings = parsed.settings || defaultSave().settings;
            parsed.current = parsed.current || defaultSave().current;
            parsed.global = parsed.global || defaultSave().global;
            parsed.friends = parsed.friends || defaultSave().friends;
            return parsed;
        };

        const save = (state) => {
            state.meta = state.meta || {};
            state.meta.appVersion = APP_VERSION;
            state.meta.lastSavedAt = now();
            localStorage.setItem(saveKey, JSON.stringify(state));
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
            return true;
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
            localStorage.removeItem(saveKey);
            localStorage.removeItem(globalLeaderboardKey);
            localStorage.removeItem(friendIndexKey);
            localStorage.removeItem(themeKey);
            localStorage.removeItem(audioKey);
            return defaultSave();
        };

        return {
            load,
            save,
            exportData,
            importData,
            resetAll,
            defaultUserData,
            getKeys: () => ({ saveKey, themeKey, audioKey })
        };
    })();

    window.Storage = Storage;
})();
