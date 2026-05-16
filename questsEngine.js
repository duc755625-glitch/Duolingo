(function () {
    'use strict';

    const QuestsEngine = (function () {
        const DAILY_QUESTS_POOL = [
            { id: 'q_lessons_3', title: 'Complete 3 lessons', sub: 'Any subjects', rewardCoins: 40, rewardXP: 120, check: (u) => u.daily.progress.lessonsCompleted >= 3 },
            { id: 'q_xp_200', title: 'Earn 200 XP', sub: 'Through study today', rewardCoins: 45, rewardXP: 160, check: (u) => u.daily.progress.xpEarned >= 200 },
            { id: 'q_math_practice_5', title: 'Practice Math 5 times', sub: 'Lessons or quizzes', rewardCoins: 50, rewardXP: 170, check: (u) => u.daily.progress.subjectPractices.math >= 5 },
            { id: 'q_perfect_1', title: 'Get 1 perfect quiz', sub: 'No mistakes this run', rewardCoins: 60, rewardXP: 200, check: (u) => u.daily.progress.perfectQuizzes >= 1 },
        ];

        const stableSeed = (userId, dayKey) => {
            // deterministic seed hash
            const str = userId + '|' + dayKey;
            let h = 2166136261;
            for (let i = 0; i < str.length; i++) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return (h >>> 0).toString(16);
        };

        const generateDailyQuestsForUser = (user) => {
            const dayKey = window.__SQ_DAYKEY || null;
            const day = dayKey || (() => {
                const d = new Date(Date.now());
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const dd = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${dd}`;
            })();

            const seed = stableSeed(user.id, day);
            let r = parseInt(seed.slice(0, 8), 16);

            const picked = [];
            const pool = DAILY_QUESTS_POOL.slice();

            while (picked.length < 3 && pool.length) {
                r = (r * 1664525 + 1013904223) >>> 0;
                const idx = r % pool.length;
                picked.push(pool.splice(idx, 1)[0]);
            }
            return picked;
        };

        const ensureDaily = (user, ui) => {
            const today = dayKeyFromTs(Date.now());
            if (user.daily.lastGeneratedDay === today) return;

            user.daily.lastGeneratedDay = today;
            user.daily.completedQuestIds = [];
            user.daily.progress = {
                lessonsCompleted: 0,
                xpEarned: 0,
                subjectPractices: { math: 0, physics: 0, chemistry: 0, biology: 0, english: 0, history: 0, geography: 0, programming: 0 },
                perfectQuizzes: 0,
                coinsEarned: 0,
            };
            user.daily.quests = generateDailyQuestsForUser(user);

            if (ui && ui.UIFX) ui.UIFX.toast('Daily quests refreshed', 'New rewards unlocked today!', 'warn', 2200);
        };

        const dayKeyFromTs = (ts) => {
            const d = new Date(ts);
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        const tryCompleteDailyQuests = ({ state, user, ui, rewards }) => {
            ensureDaily(user, ui);

            if (!user.daily.quests || !user.daily.quests.length) return [];

            const newly = [];
            for (const q of user.daily.quests) {
                if (user.daily.completedQuestIds.includes(q.id)) continue;
                if (q.check(user)) {
                    user.daily.completedQuestIds.push(q.id);
                    newly.push(q);

                    if (ui && ui.UIFX) {
                        ui.UIFX.toast('Quest completed!', q.title, 'warn', 3000);
                    }
                    if (ui && ui.AudioFX) ui.AudioFX.play('quest');

                    if (rewards && rewards.addCoins) rewards.addCoins(user, q.rewardCoins, 'Quest reward');
                    if (rewards && rewards.addXP) rewards.addXP(state, user, { amount: q.rewardXP, sourceDifficulty: 'easy' });
                    if (ui && ui.UIFX) ui.UIFX.confetti({ count: 26, tone: 'warn' });
                }
            }
            return newly;
        };

        return {
            ensureDaily,
            tryCompleteDailyQuests,
            DAILY_QUESTS_POOL
        };
    })();

    window.QuestsEngine = QuestsEngine;
})();
