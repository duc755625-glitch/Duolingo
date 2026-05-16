(function () {
    'use strict';

    const AudioFX = (function () {
        const enabledKey = 'studyquest.audio.enabled.v1';
        let ctx = null;

        const getEnabled = () => {
            const v = localStorage.getItem(enabledKey);
            return v === null ? true : v === '1';
        };

        const setEnabled = (on) => localStorage.setItem(enabledKey, on ? '1' : '0');

        const ensure = () => {
            if (ctx) return ctx;
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return null;
            ctx = new AC();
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

        return { play, setEnabled, getEnabled };
    })();

    window.AudioFX = AudioFX;
})();
