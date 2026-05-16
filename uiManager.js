(function () {
    'use strict';

    const UIManager = (function () {
        const s = () => window.__SQ_APP_STATE;
        const qs = (id) => document.getElementById(id);

        const escapeHtml = (v) => {
            const str = String(v == null ? '' : v);
            return str
                .replace(/&/g, '&')
                .replace(/</g, '<')
                .replace(/>/g, '>')
                .replace(/"/g, '"')
                .replace(/'/g, ''');
        };

        const renderTopBar = () => {
            const state = s();
            const current = state.getCurrentUser();
            const app = qs('app');

            app.innerHTML = `
                <div class="topBar">
                    <div class="container">
                        <div class="row between wrap" style="gap:12px">
                            <div class="row" style="gap:10px">
                                <div class="avatar" style="width:44px;height:44px;border-radius:16px">
                                    <div class="avatarGlow" style="opacity:.9"></div>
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
                                <button class="btn btnSmall" id="audioToggle" type="button">${window.AudioFX.getEnabled() ? '🔊 Audio' : '🔇 Audio'}</button>
                                <div class="grow"></div>
                                ${current
                    ? `
                                    <div class="row" style="gap:10px">
                                        <div class="stack" style="gap:4px; align-items:flex-end">
                                            <div style="font-weight:950;line-height:1">${escapeHtml(current.username)}</div>
                                            <div style="font-size:12px;color:var(--muted);line-height:1.2">
                                                Lv ${escapeHtml(String(current.economy.level))} • ${escapeHtml(String(current.economy.coins))} coins
                                            </div>
                                        </div>
                                        <button class="btn btnSmall" id="logoutBtn" type="button">Log out</button>
                                    </div>
                                `
                    : `
                                    <div class="row" style="gap:10px">
                                        <button class="btn btnSmall btnPrimary" id="goLogin" type="button">Log in</button>
                                        <button class="btn btnSmall" id="goRegister" type="button">Register</button>
                                    </div>
                                `
                }
                            </div>
                        </div>
                    </div>
                </div>
                <div class="container" id="screen"></div>
            `;

            const themeToggle = qs('themeToggle');
            if (themeToggle) themeToggle.onclick = () => state.uiActions.toggleTheme();

            const audioToggle = qs('audioToggle');
            if (audioToggle) audioToggle.onclick = () => state.uiActions.toggleAudio();

            const logoutBtn = qs('logoutBtn');
            if (logoutBtn) logoutBtn.onclick = () => state.uiActions.logout();

            const goLogin = qs('goLogin');
            if (goLogin) goLogin.onclick = () => state.uiActions.gotoAuth('login');

            const goRegister = qs('goRegister');
            if (goRegister) goRegister.onclick = () => state.uiActions.gotoAuth('register');
        };

        const renderAuth = (mode) => {
            const state = s();
            const screen = qs('screen');

            const lastUsername = state.data.settings.lastUsername || '';
            const users = Object.values(state.data.users || {});
            const usersList = users.slice().sort((a, b) => b.stats.totalXP - a.stats.totalXP).slice(0, 10);

            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="stack">
                            <h1 class="heroTitle" style="font-size:clamp(30px,5vw,48px)">
                                ${mode === 'login' ? 'Welcome back. Build streaks.' : 'Create your account. Start studying.'}
                            </h1>
                            <div class="heroSub">
                                Duolingo dopamine for Math, Physics, Chemistry, Biology, English, History, Geography, and Programming.
                            </div>
                            <div class="row wrap" style="gap:10px; margin-top:8px">
                                <span class="chip">🎯 XP + Levels</span>
                                <span class="chip">🔥 Streaks</span>
                                <span class="chip">🏆 Achievements</span>
                                <span class="chip">🗺️ Daily quests</span>
                            </div>
                        </div>
                    </div>

                    <div class="grid2">
                        <div class="card pad2">
                            <div class="row between wrap" style="gap:10px">
                                <div>
                                    <div class="sectionTitle">${mode === 'login' ? 'Log in' : 'Register'}</div>
                                    <div class="smallMuted" style="margin-top:6px">
                                        ${mode === 'login'
                    ? 'Progress is saved locally on this device.'
                    : 'Password must include a letter and a number (min 8 chars).'}
                                    </div>
                                </div>
                                <div class="navTabs">
                                    <button class="tab ${mode === 'login' ? 'tabActive' : ''}" type="button" id="tabLogin">Log in</button>
                                    <button class="tab ${mode === 'register' ? 'tabActive' : ''}" type="button" id="tabRegister">Register</button>
                                </div>
                            </div>

                            <div class="hr"></div>

                            <form id="authForm" class="stack" autocomplete="on">
                                ${mode === 'login'
                    ? `
                                    <label>
                                        <div class="smallMuted" style="margin-bottom:8px">Username</div>
                                        <input class="input" id="auUsername" placeholder="e.g., skycoder" value="${escapeHtml(lastUsername)}" required />
                                    </label>

                                    <label>
                                        <div class="smallMuted" style="margin:12px 0 8px">Password</div>
                                        <input class="input" id="auPassword" type="password" placeholder="Your password" required />
                                    </label>

                                    <label class="row" style="gap:10px; align-items:center; margin-top:10px">
                                        <input type="checkbox" id="auRemember" />
                                        <span class="smallMuted">Remember me</span>
                                    </label>

                                    <div class="row wrap" style="gap:10px; margin-top:14px">
                                        <button class="btn btnPrimary grow" type="submit">Log in</button>
                                        <button class="btn grow" type="button" id="demoReset">Reset progress</button>
                                    </div>
                                `
                    : `
                                    <label>
                                        <div class="smallMuted" style="margin-bottom:8px">Username</div>
                                        <input class="input" id="ruUsername" placeholder="e.g., mathmage" required minlength="3" maxlength="20" />
                                    </label>

                                    <label>
                                        <div class="smallMuted" style="margin:12px 0 8px">Email (optional)</div>
                                        <input class="input" id="ruEmail" placeholder="you@example.com" type="email" />
                                    </label>

                                    <label>
                                        <div class="smallMuted" style="margin:12px 0 8px">Password</div>
                                        <input class="input" id="ruPassword" type="password" placeholder="Min 8 chars, 1 number, 1 letter" required />
                                    </label>

                                    <label>
                                        <div class="smallMuted" style="margin:12px 0 8px">Confirm password</div>
                                        <input class="input" id="ruPassword2" type="password" placeholder="Repeat your password" required />
                                    </label>

                                    <div class="row wrap" style="gap:10px; margin-top:14px">
                                        <button class="btn btnPrimary grow" type="submit">Create account</button>
                                        <button class="btn grow" type="button" id="importBtn">Import save</button>
                                    </div>

                                    <div style="margin-top:12px">
                                        <input class="srOnly" id="importFile" type="file" accept="application/json"/>
                                        <div class="smallMuted">Import restores progress from a JSON backup.</div>
                                    </div>
                                `}
                            </form>

                            <div class="hr"></div>

                            <div class="stack" style="gap:10px">
                                <div class="smallMuted">Continue with Google/Apple/Facebook (simulated)</div>
                                <div class="row wrap" style="gap:10px">
                                    <button class="btn grow" type="button" id="googleBtn">Continue with Google</button>
                                    <button class="btn grow" type="button" id="appleBtn">Continue with Apple</button>
                                    <button class="btn grow" type="button" id="fbBtn">Continue with Facebook</button>
                                </div>
                            </div>
                        </div>

                        <div class="stack">
                            <div class="card pad2">
                                <div class="sectionTitle">Saved accounts</div>
                                <div class="smallMuted" style="margin-top:6px">Tap an account to autofill username.</div>
                                <div class="hr"></div>

                                <div class="list" id="usersList" style="margin-top:12px">
                                    ${usersList.length
                    ? usersList
                        .map(u => `
                                                    <div class="lessonCard" style="padding:12px; cursor:pointer" data-username="${escapeHtml(u.username)}">
                                                        <div class="lessonTop">
                                                            <div class="stack" style="gap:6px">
                                                                <div style="font-weight:950">${escapeHtml(u.username)}</div>
                                                                <div class="smallMuted">Lv ${escapeHtml(String(u.economy.level))} • XP ${escapeHtml(String(u.stats.totalXP))}</div>
                                                            </div>
                                                            <div class="chip">${escapeHtml(String(u.streak.current))}🔥</div>
                                                        </div>
                                                    </div>
                                                `)
                        .join('')
                    : `<div class="smallMuted">No accounts yet. Create one.</div>`
                }
                                </div>

                                <div class="footerNote">Progress persists to localStorage.</div>
                            </div>

                            <div class="card pad2">
                                <div class="sectionTitle">Backup & reset</div>
                                <div class="row wrap" style="gap:10px; margin-top:12px">
                                    <button class="btn btnSmall" type="button" id="exportBtn">Export save</button>
                                    <button class="btn btnSmall" type="button" id="resetAllBtn">Factory reset</button>
                                </div>
                                <div class="smallMuted" style="margin-top:10px">Export a JSON backup before resetting.</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const tabLogin = qs('tabLogin');
            if (tabLogin) tabLogin.onclick = () => state.uiActions.gotoAuth('login');
            const tabRegister = qs('tabRegister');
            if (tabRegister) tabRegister.onclick = () => state.uiActions.gotoAuth('register');

            // wire auth form + social buttons + logout/reset/import via auth/uiActions
            // auth module binds directly:
            state.auth.uiHandlers.bindAuthForm({ mode });
            state.auth.uiHandlers.bindSocialButtons();

            // quick pick
            const usersListEl = qs('usersList');
            if (usersListEl) {
                Array.from(usersListEl.querySelectorAll('[data-username]')).forEach(el => {
                    el.onclick = () => {
                        const un = el.getAttribute('data-username') || '';
                        const input = mode === 'login' ? qs('auUsername') : qs('ruUsername');
                        if (input) input.value = un;
                        window.AudioFX.play('click');
                        window.UIFX.toast('Username filled', 'Enter password to continue', 'neutral', 2000);
                    };
                });
            }

            // reset/export/import
            const exportBtn = qs('exportBtn');
            if (exportBtn) exportBtn.onclick = () => state.uiActions.exportSave();
            const resetAllBtn = qs('resetAllBtn');
            if (resetAllBtn) resetAllBtn.onclick = () => state.uiActions.factoryReset();

            const importBtn = qs('importBtn');
            const importFile = qs('importFile');
            if (importBtn && importFile) {
                importBtn.onclick = () => importFile.click();
                importFile.onchange = () => {
                    if (!importFile.files || !importFile.files[0]) return;
                    state.uiActions.importSave(importFile.files[0]);
                    importFile.value = '';
                };
            }

            const demoReset = qs('demoReset');
            if (demoReset) demoReset.onclick = () => state.uiActions.logout();
        };

        const renderDashboard = () => {
            const state = s();
            const user = state.getCurrentUser();
            const screen = qs('screen');

            state.quests.ensureDaily(user, window.UIFX);

            const levelInfo = state.xp.getLevelInfo(user);
            const tier = state.leaderboards.getRankTier(user.economy.rankPoints);
            const today = state.getDayKey();

            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="row wrap between" style="gap:12px">
                            <div class="stack" style="gap:8px">
                                <div class="row wrap" style="gap:10px">
                                    <span class="chip">🏅 Rank: ${escapeHtml(tier.name)}</span>
                                    <span class="chip">🧱 Tier points: ${escapeHtml(String(user.economy.rankPoints))}</span>
                                    <span class="chip">🗓️ Today: ${escapeHtml(today)}</span>
                                </div>
                                <div class="row wrap" style="gap:10px">
                                    <span class="fireStreak">
                                        <span class="fireDot"></span>
                                        <span style="font-weight:1000">${escapeHtml(String(user.streak.current))} day streak</span>
                                    </span>
                                    <span class="smallMuted">Streak boosts XP. Freeze protects once.</span>
                                </div>
                            </div>

                            <div class="stack" style="align-items:flex-end; min-width:260px">
                                <div style="font-weight:1000">Level ${escapeHtml(String(user.economy.level))}</div>
                                <div class="smallMuted">${Math.round(levelInfo.pct * 100)}%</div>
                                <div class="xpBar" style="width:260px; max-width:100%">
                                    <div class="xpFill" style="width:${Math.round(levelInfo.pct * 100)}%"></div>
                                </div>
                                <div class="smallMuted" style="margin-top:6px">XP ${escapeHtml(String(user.economy.xp))} / ${escapeHtml(String(levelInfo.req))}</div>
                            </div>
                        </div>

                        <div class="hr"></div>

                        <div class="row wrap" style="gap:10px">
                            <button class="btn btnPrimary grow" id="goStudy" type="button">Study now</button>
                            <button class="btn grow" id="openQuests" type="button">Daily quests</button>
                            <button class="btn grow" id="openShop" type="button">Shop</button>
                            <button class="btn grow" id="openLeaderboards" type="button">Leaderboards</button>
                        </div>
                    </div>

                    <div class="card pad2">
                        <div class="sectionTitle">Today’s quests</div>
                        <div class="smallMuted" style="margin-top:6px">Complete them to earn coins and XP.</div>
                        <div class="hr"></div>
                        <div class="list">
                            ${(user.daily.quests || []).slice(0, 3).map(q => {
                const done = user.daily.completedQuestIds.includes(q.id);
                return `
                                    <div class="lessonCard" style="opacity:${done ? 0.75 : 1}">
                                        <div class="lessonTop">
                                            <div>
                                                <div class="lessonTitle">${escapeHtml(q.title)}</div>
                                                <div class="lessonMeta">${escapeHtml(q.sub)}</div>
                                            </div>
                                            <div class="chip">${done ? '✅ Completed' : '⏳ In progress'}</div>
                                        </div>
                                        <div class="row between wrap" style="margin-top:10px; gap:10px">
                                            <div class="smallMuted">Reward: +${escapeHtml(String(q.rewardXP))} XP • +${escapeHtml(String(q.rewardCoins))} coins</div>
                                            <button class="btn btnSmall btnPrimary" type="button" data-quest="${escapeHtml(q.id)}" ${done ? 'disabled' : ''}>Check</button>
                                        </div>
                                    </div>
                                `;
            }).join('')}
                        </div>
                    </div>
                </div>
            `;

            qs('goStudy').onclick = () => state.uiActions.gotoStudy();
            qs('openQuests').onclick = () => state.uiActions.gotoQuests();
            qs('openShop').onclick = () => state.uiActions.gotoShop();
            qs('openLeaderboards').onclick = () => state.uiActions.gotoLeaderboards();

            Array.from(document.querySelectorAll('[data-quest]')).forEach(btn => {
                btn.onclick = () => state.uiActions.checkQuest(btn.getAttribute('data-quest'));
            });
        };

        const renderStudy = () => {
            const state = s();
            const user = state.getCurrentUser();
            const screen = qs('screen');

            const lessons = state.lessons.listAllLessons();
            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="row between wrap" style="gap:10px">
                            <div>
                                <div class="sectionTitle">Study</div>
                                <div class="smallMuted" style="margin-top:6px">Pick a lesson. Quizzes award XP, coins, streak, achievements.</div>
                            </div>
                            <button class="btn btnSmall" type="button" id="backHome">← Home</button>
                        </div>
                    </div>
                    <div class="list" id="lessonList"></div>
                </div>
            `;

            qs('backHome').onclick = () => state.uiActions.gotoDashboard();

            const completed = user.completedLessons.map || {};
            const list = qs('lessonList');

            list.innerHTML = lessons.map(l => {
                const unlocked = state.lessons.isLessonUnlocked(user, l);
                const done = !!completed[l.lessonId];
                return `
                    <div class="lessonCard ${unlocked ? '' : 'lessonCardLocked'}" role="button" tabindex="0" data-lesson-id="${escapeHtml(l.lessonId)}">
                        <div class="lessonTop">
                            <div>
                                <div class="lessonTitle">${escapeHtml(l.subjectName)} • ${escapeHtml(l.title)}</div>
                                <div class="lessonMeta">${escapeHtml(l.chapterTitle)} • ${escapeHtml(l.difficulty)} • Base XP ${escapeHtml(String(l.xpBase))}</div>
                            </div>
                            <div class="chip">${unlocked ? (done ? '✅ Done' : '▶️ Start') : '🔒 Locked'}</div>
                        </div>
                        <div class="progressBar" style="margin-top:10px">
                            <div class="progressFill" style="width:${done ? 100 : 0}%"></div>
                        </div>
                        <div class="smallMuted" style="margin-top:8px">Coins base ${escapeHtml(String(l.coinsBase))} • Difficulty ${escapeHtml(l.difficulty)}</div>
                    </div>
                `;
            }).join('');

            Array.from(list.querySelectorAll('[data-lesson-id]')).forEach(el => {
                el.onclick = () => {
                    const lessonId = el.getAttribute('data-lesson-id');
                    const lesson = state.lessons.getLessonById(lessonId);
                    if (!lesson) return;

                    if (!state.lessons.isLessonUnlocked(user, lesson)) {
                        window.AudioFX.play('wrong');
                        window.UIFX.toast('Locked', 'Reach a higher level to unlock.', 'bad', 2200);
                        return;
                    }
                    state.uiActions.startLesson(lesson);
                };
            });
        };

        const renderQuests = () => {
            const state = s();
            const user = state.getCurrentUser();
            const screen = qs('screen');

            state.quests.ensureDaily(user, window.UIFX);

            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="row between wrap" style="gap:10px">
                            <div>
                                <div class="sectionTitle">Daily quests</div>
                                <div class="smallMuted" style="margin-top:6px">Complete and claim rewards.</div>
                            </div>
                            <button class="btn btnSmall" type="button" id="backHome2">← Home</button>
                        </div>
                    </div>
                    <div class="list" id="questsList"></div>
                </div>
            `;

            qs('backHome2').onclick = () => state.uiActions.gotoDashboard();

            const quests = user.daily.quests || [];
            const completedIds = user.daily.completedQuestIds || [];
            const list = qs('questsList');

            list.innerHTML = quests.map(q => {
                const done = completedIds.includes(q.id);
                return `
                    <div class="lessonCard" style="opacity:${done ? 0.75 : 1}">
                        <div class="lessonTop">
                            <div>
                                <div class="lessonTitle">${escapeHtml(q.title)}</div>
                                <div class="lessonMeta">${escapeHtml(q.sub)}</div>
                            </div>
                            <div class="chip">${done ? '✅ Completed' : '⏳ In progress'}</div>
                        </div>
                        <div class="row between wrap" style="margin-top:10px; gap:10px">
                            <div class="smallMuted">Reward: +${escapeHtml(String(q.rewardXP))} XP • +${escapeHtml(String(q.rewardCoins))} coins</div>
                            <button class="btn btnSmall btnPrimary" type="button" data-quest="${escapeHtml(q.id)}" ${done ? 'disabled' : ''}>Check</button>
                        </div>
                    </div>
                `;
            }).join('');

            Array.from(list.querySelectorAll('[data-quest]')).forEach(btn => {
                btn.onclick = () => state.uiActions.checkQuest(btn.getAttribute('data-quest'));
            });
        };

        const renderShop = () => {
            const state = s();
            const user = state.getCurrentUser();
            const screen = qs('screen');

            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="row between wrap" style="gap:10px">
                            <div>
                                <div class="sectionTitle">Shop</div>
                                <div class="smallMuted" style="margin-top:6px">Buy boosts and cosmetics using coins.</div>
                            </div>
                            <button class="btn btnSmall" type="button" id="backHome3">← Home</button>
                        </div>
                    </div>
                    <div class="shopGrid" id="shopGrid"></div>
                </div>
            `;

            qs('backHome3').onclick = () => state.uiActions.gotoDashboard();

            const grid = qs('shopGrid');
            const items = state.shop.SHOP_ITEMS;
            const owned = state.shop.getOwned(user);

            grid.innerHTML = items.map(it => {
                const qty = owned[it.type] || 0;
                const locked = user.economy.coins < it.priceCoins;
                return `
                    <div class="itemCard">
                        <div class="itemIcon" aria-hidden="true">${escapeHtml(it.icon || '🧰')}</div>
                        <div class="stack" style="flex:1; gap:6px">
                            <div>
                                <div class="itemName">${escapeHtml(it.name)}</div>
                                <div class="itemDesc">${escapeHtml(it.desc)}</div>
                            </div>
                            <div class="itemFooter">
                                <div class="smallMuted">Owned: ${escapeHtml(String(qty))}</div>
                                <div class="grow"></div>
                                <button class="btn btnSmall btnPrimary" type="button" ${locked ? 'disabled' : ''} data-buy="${escapeHtml(it.id)}">
                                    Buy • ${escapeHtml(String(it.priceCoins))} coins
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('');

            Array.from(grid.querySelectorAll('[data-buy]')).forEach(btn => {
                btn.onclick = () => state.uiActions.buyItem(btn.getAttribute('data-buy'));
            });
        };

        const renderLeaderboards = () => {
            const state = s();
            const screen = qs('screen');

            const lbs = state.leaderboards.computeLeaderboards(state);

            screen.innerHTML = `
                <div class="stack">
                    <div class="card pad2">
                        <div class="row between wrap" style="gap:10px">
                            <div>
                                <div class="sectionTitle">Leaderboards</div>
                                <div class="smallMuted" style="margin-top:6px">Global simulated stats from all saved users on this device.</div>
                            </div>
                            <button class="btn btnSmall" type="button" id="backHome4">← Home</button>
                        </div>
                    </div>

                    <div class="card pad2">
                        <div class="sectionTitle">Top XP</div>
                        <div class="hr"></div>
                        <div class="list">
                            ${lbs.globalXP.map((u, i) => `
                                <div class="lessonCard" style="cursor:default">
                                    <div class="lessonTop">
                                        <div>
                                            <div class="lessonTitle">#${i + 1} • ${escapeHtml(u.username)}</div>
                                            <div class="lessonMeta">${escapeHtml(String(u.streak))}d streak • coins ${escapeHtml(String(u.coins))}</div>
                                        </div>
                                        <div class="chip">${escapeHtml(String(u.value))} XP</div>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `;

            qs('backHome4').onclick = () => state.uiActions.gotoDashboard();
        };

        return {
            ensureBasic: () => { },
            renderTopBar,
            renderAuth,
            renderDashboard,
            renderStudy,
            renderQuests,
            renderShop,
            renderLeaderboards,
        };
    })();

    window.UIManager = UIManager;
})();
