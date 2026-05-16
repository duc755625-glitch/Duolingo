(function () {
    'use strict';

    const AchievementEngine = (function () {
        const ACHIEVEMENTS = [
            { id: 'first_lesson', name: 'First Lesson', rarity: 'common', test: (u) => u.completedLessons.total >= 1 },
            { id: 'streak_3', name: '3-Day Streak', rarity: 'common', test: (u) => u.streak.current >= 3 },
            { id: 'streak_7', name: '7-Day Streak', rarity: 'rare', test: (u) => u.streak.current >= 7 },
            { id: 'xp_1000', name: '1000 XP Collected', rarity: 'rare', test: (u) => u.stats.totalXP >= 1000 },
            { id: 'perfect_quiz', name: 'Perfect Quiz', rarity: 'epic', test: (u) => u.stats.perfectQuizzes >= 1 },
            { id: 'subject_master_math', name: 'Math Master', rarity: 'rare', test: (u) => u.completedSubjects.math >= 5 },
            { id: 'fast_learner_10', name: 'Fast Learner (10 lessons)', rarity: 'common', test: (u) => u.completedLessons.total >= 10 },
            { id: 'perfect_streak_freeze', name: 'Streak Freeze Saver', rarity: 'epic', test: (u) => u.inventory.streakFreezesUsed >= 1 },
            { id: 'coins_500', name: 'Treasure Collector', rarity: 'rare', test: (u) => u.stats.totalCoinsEarned >= 500 },
        ];

        const rareChance = (rarity) => {
            if (rarity === 'common') return 1;
            if (rarity === 'rare') return 0.55;
            if (rarity === 'epic') return 0.18;
            if (rarity === 'legendary') return 0.05;
            return 1;
        };

        const rarityTone = (rarity) => {
            if (rarity === 'common') return 'good';
            if (rarity === 'rare') return 'warn';
            if (rarity === 'epic') return 'bad';
            return 'warn';
        };

        const unlockAchievementsForUser = (ui, user) => {
            const newly = [];

            if (!user.achievements) user.achievements = { unlockedIds: [] };

            for (const a of ACHIEVEMENTS) {
                if (user.achievements.unlockedIds.includes(a.id)) continue;
                if (!a.test(user)) continue;
                if (Math.random() > rareChance(a.rarity)) continue;

                user.achievements.unlockedIds.push(a.id);
                newly.push(a);
            }

            if (newly.length) {
                for (const a of newly) {
                    ui.AudioFX.play('achievement');
                    ui.UIFX.confetti({ count: 35, tone: rarityTone(a.rarity) === 'bad' ? 'bad' : 'warn' });
                    ui.UIFX.toast('Achievement unlocked!', a.name, rarityTone(a.rarity), 3200);
                }
            }

            return newly;
        };

        return {
            unlockAchievementsForUser,
            ACHIEVEMENTS
        };
    })();

    window.AchievementEngine = AchievementEngine;
})();
