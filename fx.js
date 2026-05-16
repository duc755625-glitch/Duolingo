(function () {
    'use strict';

    const UIFX = (function () {
        const toastHost = document.getElementById('toastHost');
        const modalHost = document.getElementById('modalHost');
        const fxHost = document.getElementById('fxHost');

        const prefersReducedMotion = () => {
            return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        };

        const toast = (title, sub = '', tone = 'neutral', ms = 2600) => {
            const el = document.createElement('div');
            el.className = 'toast';

            const safeTitle = String(title);
            const safeSub = String(sub);

            const color =
                tone === 'good'
                    ? 'var(--good)'
                    : tone === 'bad'
                        ? 'var(--bad)'
                        : tone === 'warn'
                            ? 'var(--warn)'
                            : 'var(--brand)';

            el.style.borderColor = color;

            el.innerHTML = `
        <div class="toastTitle">${safeTitle}</div>
        ${safeSub ? `<div class="toastSub">${safeSub}</div>` : ''}
      `;

            toastHost.appendChild(el);
            setTimeout(() => { el.remove(); }, ms);
        };

        const showModal = ({ title, bodyHtml, confirmText = 'OK', cancelText = null, onConfirm = () => { }, onCancel = null } = {}) => {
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
              ${cancelText ? `<button class="btn btnSmall" id="mqCancel" type="button">${String(cancelText)}</button>` : ''}
              <button class="btn btnSmall btnPrimary" id="mqConfirm" type="button">${String(confirmText)}</button>
            </div>
          </div>
        </div>
      `;

            const closeBtn = overlay.querySelector('.modalClose');
            const confirmBtn = overlay.querySelector('#mqConfirm');
            const cancelBtn = overlay.querySelector('#mqCancel');

            const cleanup = () => overlay.remove();

            closeBtn.addEventListener('click', () => {
                cleanup();
                if (onCancel) onCancel();
            });

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    cleanup();
                    if (onCancel) onCancel();
                }
            });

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

        const confetti = ({ count = 28, tone = 'good' } = {}) => {
            if (prefersReducedMotion()) return;

            const palette =
                tone === 'bad'
                    ? ['#fb7185', '#ef4444']
                    : tone === 'warn'
                        ? ['#fbbf24', '#f59e0b']
                        : ['#34d399', '#22c55e', '#60a5fa'];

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

    window.UIFX = UIFX;
})();
