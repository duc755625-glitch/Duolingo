(function () {
    'use strict';

    const LeaderboardEngine = (function () {
        const rankTiers = [
            { id: 'bronze', name: 'Bronze', min: 0 },
            { id: 'silver', name: 'Silver', min: 120 },
            { id: 'gold', name: 'Gold', min: 300 },
            { id: 'platinum', name: 'Platinum', min: 600 },
            { id: 'diamond', name: 'Diamond', min: 1100 },
            { id: 'master', name: 'Master', min: 2000 },
        ];

        const getRankTier = (rankPoints) => {
            let tier = rankTiers[0];
            for (const t of rankTiers) {
                if (rankPoints >= t.min) tier = t;
            }
            return tier;
        };

        const computeLeaderboards = (state) => {
            const usersArr = Object.values(state.data.users || {});
            const toLB = (keyFn) => usersArr
                .map(u => keyFn(u))
                .sort((a, b) => b.value - a.value)
                .slice(0, 20);

            const globalXP = toLB(u => ({ userId: u.id, username: u.username, value: u.stats.totalXP, streak: u.streak.current, coins: u.economy.coins }));
            const globalStreak = toLB(u => ({ userId: u.id, username: u.username, value: u.streak.current, streak: u.streak.current, coins: u.economy.coins }));
            const globalRank = toLB(u => ({ userId: u.id, username: u.username, value: u.economy.rankPoints, streak: u.streak.current, coins: u.economy.coins }));

            return { globalXP, globalStreak, globalRank };
        };

        const hashString = (str) => {
            let h = 2166136261;
            for (let i = 0; i < str.length; i++) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return (h >>> 0);
        };

        const computeFriendsLeaderboard = (state, user) => {
            const usersArr = Object.values(state.data.users || {});
            const others = usersArr.filter(u => u.id !== user.id);
            if (!others.length) return { friends: [] };

            const seed = hashString(user.id + '|friends');
            let r = seed;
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
        };

        return {
            rankTiers,
            getRankTier,
            computeLeaderboards,
            computeFriendsLeaderboard
        };
    })();

    window.LeaderboardEngine = LeaderboardEngine;
})();
