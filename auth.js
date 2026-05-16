(function () {
    'use strict';

    const Auth = (function () {
        const state = () => window.__SQ_APP_STATE;
        const setAppState = (s) => { window.__SQ_APP_STATE = s; };

        const uid = () => Math.random().toString(16).slice(2) + '-' + Date.now().toString(16);

        const hashString = (str) => {
            let h = 2166136261;
            for (let i = 0; i < str.length; i++) {
                h ^= str.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return (h >>> 0).toString(16);
        };

        const validateUsername = (username) => /^[a-zA-Z0-9_]{3,20}$/.test(username);

        const validatePassword = (password) => {
            if (!password || password.length < 8) return false;
            const hasLetter = /[A-Za-z]/.test(password);
            const hasNumber = /\d/.test(password);
            return hasLetter && hasNumber;
        };

        const createUser = ({ username, passwordPlain, email = null, avatarSeed }) => {
            const Storage = window.Storage;
            const base = Storage.defaultUserData();
            // overwrite with auth user
            const id = uid();
            base.id = id;
            base.username = username;
            base.email = email;

            base.auth.passHash = hashString(passwordPlain);

            base.avatar.seed = avatarSeed || uid();
            base.inventory.items.streak_freeze = 1;
            base.inventory.items.xp_boost_1 = 1;
            base.economy.coins = 80;
            base.streak.current = 1;

            const daysKeyFromTs = (ts) => {
                const d = new Date(ts);
                const y = d.getFullYear();
                const m = String(d.getMonth() + 1).padStart(2, '0');
                const day = String(d.getDate()).padStart(2, '0');
                return `${y}-${m}-${day}`;
            };
            base.streak.lastLearnDay = daysKeyFromTs(Date.now());
            base.economy.rankPoints = 40;

            return base;
        };

        const getCurrentUser = () => {
            const s = state();
            if (!s || !s.current || !s.current.userId) return null;
            return s.data.users[s.current.userId] || null;
        };

        const login = ({ username, password, rememberMe }) => {
            const s = state();
            const users = s.data.users;
            const found = Object.values(users).find(u => u.username.toLowerCase() === username.toLowerCase());
            if (!found) throw new Error('Unknown username');
            if (found.auth.passHash !== hashString(password)) throw new Error('Incorrect password');

            s.current.userId = found.id;
            s.current.sessionId = rememberMe ? uid() : uid();
            s.data.settings.lastUsername = found.username;

            s.ui.onUserChanged?.(found.id);
            return found;
        };

        const logout = () => {
            const s = state();
            s.current.userId = null;
            s.current.sessionId = null;
            s.ui.onUserChanged?.(null);
        };

        const socialLogin = (providerName) => {
            const s = state();
            const Storage = window.Storage;

            const users = s.data.users;
            const baseProvider = providerName.toLowerCase();
            const existing = Object.values(users).find(u => u.username.startsWith(baseProvider));
            let user = existing || null;

            if (!user) {
                // deterministic-ish name
                let name = `${baseProvider}_${Math.floor(Math.random() * 900 + 100)}`;
                while (Object.values(users).some(u => u.username === name)) {
                    name = `${baseProvider}_${Math.floor(Math.random() * 900 + 100)}`;
                }
                user = Storage.defaultUserData();
                user.id = uid();
                user.username = name;
                user.email = null;
                user.auth.passHash = hashString('Password123!'); // fixed for sim
                user.avatar.seed = providerName + uid();
                user.inventory.items.streak_freeze = 1;
                user.inventory.items.xp_boost_1 = 1;
                user.economy.coins = 60;
                user.streak.current = 1;
                const daysKeyFromTs = (ts) => {
                    const d = new Date(ts);
                    const y = d.getFullYear();
                    const m = String(d.getMonth() + 1).padStart(2, '0');
                    const day = String(d.getDate()).padStart(2, '0');
                    return `${y}-${m}-${day}`;
                };
                user.streak.lastLearnDay = daysKeyFromTs(Date.now());
                user.economy.rankPoints = 40;

                users[user.id] = user;
                s.data.settings.lastUsername = user.username;
            }

            s.current.userId = user.id;
            s.current.sessionId = uid();
            s.ui.onUserChanged?.(user.id);
            return user;
        };

        // UI wiring (rendered by uiManager)
        const uiHandlers = () => {
            const doc = document;
            const handlers = {};
            handlers.bindAuthForm = ({ mode }) => {
                const form = doc.getElementById('authForm');
                if (!form) return;

                form.onsubmit = (e) => {
                    e.preventDefault();
                    const AudioFX = window.AudioFX;

                    AudioFX.play('click');

                    if (mode === 'login') {
                        const username = doc.getElementById('auUsername').value.trim();
                        const password = doc.getElementById('auPassword').value;
                        const remember = doc.getElementById('auRemember').checked;

                        try {
                            login({ username, password, rememberMe: remember });
                        } catch (err) {
                            window.UIFX.toast('Login failed', String(err.message || err), 'bad', 2800);
                        }
                    } else {
                        const username = doc.getElementById('ruUsername').value.trim();
                        const email = (doc.getElementById('ruEmail').value || '').trim();
                        const password = doc.getElementById('ruPassword').value;
                        const password2 = doc.getElementById('ruPassword2').value;

                        if (!validateUsername(username)) {
                            window.UIFX.toast('Invalid username', 'Use 3–20 chars: letters, numbers, underscore.', 'bad', 3200);
                            return;
                        }
                        if (!validatePassword(password)) {
                            window.UIFX.toast('Weak password', 'Min 8 chars, include a letter and a number.', 'bad', 3200);
                            return;
                        }
                        if (password !== password2) {
                            window.UIFX.toast('Passwords do not match', 'Try again.', 'bad', 2400);
                            return;
                        }
                        if (email && !/^\\S+@\\S+\\.\\S+$/.test(email)) {
                            window.UIFX.toast('Invalid email', 'Leave it blank or enter a valid email.', 'bad', 2400);
                            return;
                        }
                        const users = state().data.users;
                        if (Object.values(users).some(u => u.username.toLowerCase() === username.toLowerCase())) {
                            window.UIFX.toast('Username taken', 'Pick another username.', 'bad', 2800);
                            return;
                        }

                        const newUser = createUser({ username, passwordPlain: password, email: email || null, avatarSeed: uid() });
                        users[newUser.id] = newUser;

                        const s = state();
                        s.current.userId = newUser.id;
                        s.current.sessionId = uid();
                        s.data.settings.lastUsername = newUser.username;
                        s.ui.onUserChanged?.(newUser.id);

                        window.UIFX.toast('Account created!', 'Welcome to StudyQuest.', 'good', 2400);
                    }
                };
            };

            handlers.bindSocialButtons = () => {
                const doc = document;
                const googleBtn = doc.getElementById('googleBtn');
                const appleBtn = doc.getElementById('appleBtn');
                const fbBtn = doc.getElementById('fbBtn');

                if (googleBtn) googleBtn.onclick = () => { window.AudioFX.play('click'); try { socialLogin('Google'); } catch { } };
                if (appleBtn) appleBtn.onclick = () => { window.AudioFX.play('click'); try { socialLogin('Apple'); } catch { } };
                if (fbBtn) fbBtn.onclick = () => { window.AudioFX.play('click'); try { socialLogin('Facebook'); } catch { } };
            };

            handlers.bindLogout = () => {
                const btn = document.getElementById('logoutBtn');
                if (!btn) return;
                btn.onclick = () => {
                    window.AudioFX.play('click');
                    logout();
                };
            };

            return handlers;
        };

        return {
            validateUsername,
            validatePassword,
            getCurrentUser,
            login,
            logout,
            socialLogin,
            uiHandlers,
        };
    })();

    window.Auth = Auth;
})();
