(function () {
    'use strict';

    const ShopEngine = (function () {
        const SHOP_ITEMS = [
            { id: 'streak_freeze', name: 'Streak Freeze', priceCoins: 120, type: 'streak_freeze', desc: 'Protects your streak once when you miss a day.', icon: '🧊' },
            { id: 'xp_boost_1', name: 'XP Boost (1)', priceCoins: 90, type: 'xp_boost_1', desc: 'Boosts XP for your next lesson.', icon: '⚡' },
            { id: 'theme_neon', name: 'Neon Theme', priceCoins: 220, type: 'theme', desc: 'Unlock a vibrant avatar skin theme.', icon: '🌈' },
            { id: 'avatar_hipster', name: 'Avatar: Nerd Frame', priceCoins: 180, type: 'avatar', desc: 'New avatar decoration frame.', icon: '🕶️' },
        ];

        const getOwned = (user) => {
            const items = user.inventory && user.inventory.items ? user.inventory.items : {};
            return items;
        };

        const canBuy = (user, item) => {
            return user.economy.coins >= item.priceCoins && (user.inventory.items[item.type] || 0) >= 0;
        };

        const buy = ({ state, user, itemId, ui }) => {
            const item = SHOP_ITEMS.find(x => x.id === itemId);
            if (!item) throw new Error('Item not found');
            if (!canBuy(user, item)) throw new Error('Not enough coins');

            // Deduct
            user.economy.coins -= item.priceCoins;

            if (!user.inventory) user.inventory = { items: {}, streakFreezesUsed: 0 };
            if (!user.inventory.items) user.inventory.items = {};

            const current = user.inventory.items[item.type] || 0;
            user.inventory.items[item.type] = current + 1;

            // Small effect toast
            if (ui && ui.UIFX) {
                ui.UIFX.toast('Purchased!', `${item.name} x1`, 'good', 2400);
            }
            if (ui && ui.AudioFX) ui.AudioFX.play('coin');

            // Autosave caller will persist state
            return { item };
        };

        return { SHOP_ITEMS, getOwned, canBuy, buy };
    })();

    window.ShopEngine = ShopEngine;
})();
