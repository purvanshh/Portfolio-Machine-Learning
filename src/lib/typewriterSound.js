/*
 * A typewriter key strike, synthesised with Web Audio (no audio file):
 * a filtered noise burst for the clack, a high tick for the metal, and a
 * short low thump for the platen. Each strike varies a little in pitch and
 * level so a run of them does not sound like one sample on repeat.
 *
 * Browsers only let a page make sound after the visitor has interacted with
 * it (or, in Chrome, on a site they often play media on). createTypewriter
 * tries to start straight away and stays silent if the browser says no; it
 * never asks the visitor for anything.
 */
export function createTypewriter({ volume = 0.5 } = {}) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    // Safari: play on the media channel, so the ringer/silent switch does not
    // mute it and the media volume controls it.
    try {
        if (navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) { /* not supported */ }

    let ctx;
    try {
        ctx = new AudioCtx({ latencyHint: 'interactive' });
    } catch (e) {
        return null;
    }

    const master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);

    // One shared second of white noise; each strike plays a slice of it.
    const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;

    const burst = (t, { type, freq, q, peak, decay }) => {
        const src = ctx.createBufferSource();
        src.buffer = noise;
        const filter = ctx.createBiquadFilter();
        filter.type = type;
        filter.frequency.value = freq;
        filter.Q.value = q;
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(peak, t + 0.002);
        env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
        src.connect(filter).connect(env).connect(master);
        src.start(t, Math.random() * 0.9);
        src.stop(t + decay + 0.02);
    };

    const thump = (t, peak) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(170, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.06);
        const env = ctx.createGain();
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(peak, t + 0.003);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        osc.connect(env).connect(master);
        osc.start(t);
        osc.stop(t + 0.09);
    };

    const vary = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);

    const strike = () => {
        if (ctx.state !== 'running') return;
        const t = ctx.currentTime + 0.005;
        burst(t, { type: 'bandpass', freq: vary(2600, 0.2), q: 1.4, peak: vary(0.9, 0.15), decay: 0.045 });
        burst(t, { type: 'highpass', freq: vary(6500, 0.1), q: 0.7, peak: vary(0.35, 0.2), decay: 0.018 });
        thump(t + 0.004, vary(0.5, 0.15));
    };

    // Start if the browser allows it, and again on the first interaction
    // if it did not.
    const unlock = () => {
        if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    };
    unlock();
    const events = ['pointerdown', 'keydown', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, unlock, { capture: true, passive: true }));

    return {
        strike,
        /** Starts the sound from a press (which the browser allows), settling once it runs or is refused. */
        start() {
            return ctx.state === 'running' ? Promise.resolve() : ctx.resume().catch(() => {});
        },
        close() {
            events.forEach((e) => window.removeEventListener(e, unlock, { capture: true }));
            ctx.close().catch(() => {});
        },
    };
}
