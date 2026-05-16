(function () {
    'use strict';

    const XPEngine = (function () {
        const DIFFICULTY = {
            easy: { xpMult: 1.0, coinsMult: 1.0 },
            medium: { xpMult: 1.2, coinsMult: 1.1 },
            hard: { xpMult: 1.35, coinsMult: 1.25 },
        };

        // Required by spec
        const levelXPRequired = (level) => Math.floor(100 * Math.pow(level, 1.5));

        const computeStreakMultiplier = (streakCurrent) => {
            if (streakCurrent <= 0) return 1;
            const extra = Math.min(0.6, streakCurrent * 0.04); // up to +60%
            return 1 + extra;
        };

        const computeLevelMultiplier = (level) => 1 + Math.min(0.25, (level - 1) * 0.01);

        const gainXPAndHandleLevelUps = ({ state, user, amount, sourceDifficulty = 'easy' }) => {
            const ensureDaily = state.api.ensureDaily;
            ensureDaily(user);

            const diff = DIFFICULTY[sourceDifficulty] || DIFFICULTY.easy;
            const streakMult = computeStreakMultiplier(user.streak.current);
            const levelMult = computeLevelMultiplier(user.economy.level);

            const xpGain = Math.floor(amount * diff.xpMult * streakMult * levelMult);

            const beforeLevel = user.economy.level;
            user.economy.xp += xpGain;
            user.stats.totalXP += xpGain;
            user.daily.progress.xpEarned += xpGain;

            let leveled = false;
            while (true) {
                const req = levelXPRequired(user.economy.level);
                if (user.economy.xp < req) break;
                user.economy.xp -= req;
                user.economy.level += 1;
                leveled = true;
                user.economy.rankPoints += 25 + Math.floor(req / 20);
            }

            return { xpGain, leveled, beforeLevel, afterLevel: user.economy.level };
        };

        const getLevelInfo = (user) => {
            const req = levelXPRequired(user.economy.level);
            const pct = req > 0 ? (user.economy.xp / req) : 0;
            return { req, pct: Math.max(0, Math.min(1, pct)) };
        };

        return {
            DIFFICULTY,
            levelXPRequired,
            computeStreakMultiplier,
            gainXPAndHandleLevelUps,
            getLevelInfo,
        };
    })();

    window.XPEngine = XPEngine;
})();
