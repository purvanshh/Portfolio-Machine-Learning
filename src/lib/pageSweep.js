import { useSyncExternalStore } from 'react';
import { sweepFrom, sweepPage } from '../components/liquid-glass/glass-sweep';

/**
 * The page sweep (and the glass that goes with it) is for laptops and bigger:
 * a screen at least 1024px wide with a mouse or trackpad (a 12-inch laptop is
 * about 1280px). On phones and tablets it costs too much, so there the links
 * just open their page.
 */
export const LARGE_SCREEN = '(min-width: 1024px) and (hover: hover) and (pointer: fine)';

export const sweepsHere = () => window.matchMedia(LARGE_SCREEN).matches;

const subscribe = (onChange) => {
    const query = window.matchMedia(LARGE_SCREEN);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
};

/** Whether this is a laptop-sized screen, kept up to date as the window changes. */
export function useLargeScreen() {
    return useSyncExternalStore(subscribe, sweepsHere, () => false);
}

// The site's mint, read from the back of the wave to its front: deep, vivid,
// light, pale (--accent-ink, --accent-line, --accent, a mint-white).
export const MINT = ['#0d6b41', '#2fcf7a', '#a1ffcb', '#effff6'];

/** How long a sweep is waited for while the previous one is put away (ms). */
const RETRY_FOR = 5000;

/**
 * Whether a sweep can play in this browser at all, as glass-sweep checks it:
 * motion allowed, view transitions and WebGL2. Only then is a refused sweep
 * worth trying again (the last one is still finishing); otherwise the page
 * opens at once. WebGL2 is asked once.
 */
let webgl2;
function canSweepHere() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (typeof document.startViewTransition !== 'function') return false;
    if (webgl2 === undefined) {
        try {
            webgl2 = !!document.createElement('canvas').getContext('webgl2');
        } catch (e) {
            webgl2 = false;
        }
    }
    return webgl2;
}

/**
 * Turns the page from `control`: the page leans in towards it, then a mint ring
 * opens out of it with what `change` did behind it (`change` must have the new
 * page there when it returns: flush the update). `plain` opens the page without
 * a sweep, on a small screen or where none can play.
 *
 * A sweep plays one at a time, so one pressed while the last is still being put
 * away is tried again each frame for a few seconds rather than opening plainly.
 * Returns what cancels that wait.
 */
export function sweepTo(control, { change, plain, under, colors = MINT }) {
    let frame = 0;
    const cancel = () => cancelAnimationFrame(frame);
    if (!sweepsHere()) {
        plain();
        return cancel;
    }
    const play = () =>
        sweepPage({
            ...sweepFrom(control, 'center'),
            ...(under !== undefined && { under }),
            colors,
            work: Promise.resolve(),
            change,
        });
    if (play()) return cancel;
    if (!canSweepHere()) {
        plain();
        return cancel;
    }
    const until = performance.now() + RETRY_FOR;
    const again = () => {
        if (play()) return;
        if (performance.now() < until) frame = requestAnimationFrame(again);
        else plain();
    };
    frame = requestAnimationFrame(again);
    return cancel;
}
