import * as React from 'react';

/**
 * Beam Wordmark Footer: a dark closing section crossed by a slow diagonal
 * shaft of light, with the name set as a giant, bottom-cropped wordmark the
 * light runs through.
 *
 * Ported to plain JS from the 21st.dev "beam-wordmark-footer" component
 * (by Kedhar, https://21st.dev/@kedhareswer). Changes from the original:
 * - TypeScript types removed (this is a Create React App JS project).
 * - An "email" icon added to the built-ins.
 * - In-page hrefs ("#projects") are handed to onLinkClick without touching
 *   the URL hash, so the tab navigation can handle them.
 * - No default credit lines; pass `credits` to show any.
 *
 * - `wordSlot` replaces the lettered wordmark with any node (the site passes
 *   a FluidType canvas).
 *
 * React is the only dependency. Icons are inline SVG. The wordmark is live
 * text in the page's own sans.
 */

// Pure maths: colour, fitting and beam.

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** "#3d6bff" / "#36f" -> "61, 107, 255". Anything unparseable falls back. */
export const hexToRgb = (hex, fallback = '61, 107, 255') => {
    const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec((hex || '').trim());
    if (!m) return fallback;
    const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
    const n = parseInt(h, 16);
    return ((n >> 16) & 255) + ', ' + ((n >> 8) & 255) + ', ' + (n & 255);
};

/** Font size (px) that makes a word measured at 100px span `target` px, capped at `cap`. */
export const fitSize = (measuredAt100, target, cap) => {
    if (!(measuredAt100 > 0) || !(target > 0)) return 0;
    const size = (100 * target) / measuredAt100;
    return cap > 0 ? Math.min(size, cap) : size;
};

/** Where the beam sits (% across the section) for a pointer at `u` (0 -> 1 across). */
export const beamTarget = (u, lo = 30, hi = 82) =>
    lo + (hi - lo) * clamp(Number.isFinite(u) ? u : 0.5, 0, 1);

/** The beam's idle sway: two slow, unrelated sines so it never visibly loops. */
export const drift = (t, centre = 58, amp = 9) =>
    centre + amp * (0.7 * Math.sin(t * 0.21) + 0.3 * Math.sin(t * 0.077 + 1.3));

/** Frame-rate independent ease toward a target: `k` is the fraction closed per 1/60s. */
export const approach = (from, to, k, dt) =>
    to + (from - to) * Math.pow(1 - clamp(k, 0, 1), clamp(dt, 0, 0.1) * 60);

/** Baseline position in a `line-height: 1` box, as a fraction of the font size. */
export const baselineAt = (ascent, descent) => {
    if (!(ascent > 0) || !(descent >= 0)) return 0.8;
    return clamp(((100 - ascent - descent) / 2 + ascent) / 100, 0.5, 1.2);
};

/** Visible wordmark height: down to the baseline, plus `cut` em below it. */
export const wordHeight = (fontSize, baseline, cut) =>
    Math.max(0, fontSize * (baseline + clamp(Number.isFinite(cut) ? cut : 0, -0.4, 0.4)));

const SANS =
    '"Hanken Grotesk", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

const ICONS = {
    x: (
        <path
            d="M17.6 3.5h2.9l-6.3 7.2 7.4 9.8h-5.8l-4.5-5.9-5.2 5.9H3.2l6.7-7.7L2.8 3.5h5.9l4.1 5.4 4.8-5.4Zm-1 15.3h1.6L7.9 5.1H6.2l10.4 13.7Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinejoin="round"
        />
    ),
    linkedin: (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
            <path d="M8 10.5V16M12 16v-5.5M12 13c0-1.6 1-2.6 2.4-2.6s2.1.9 2.1 2.4V16" />
            <circle cx="8" cy="7.7" r=".55" fill="currentColor" />
        </g>
    ),
    github: (
        <path
            d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
        />
    ),
    email: (
        <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5.5" width="18" height="13" rx="2.5" />
            <path d="m3.8 7 8.2 6 8.2-6" />
        </g>
    ),
};

/** Baseline of the wordmark's actual font, read off a canvas. */
const measureBaseline = (family, weight, text) => {
    try {
        const ctx = document.createElement('canvas').getContext('2d');
        if (!ctx) return 0.8;
        ctx.font = weight + ' 100px ' + family;
        const m = ctx.measureText(text);
        return baselineAt(m.fontBoundingBoxAscent, m.fontBoundingBoxDescent);
    } catch {
        return 0.8;
    }
};

const isIconName = (v) => typeof v === 'string' && v in ICONS;
const isExternal = (href) => /^https?:/.test(href || '');

// One scoped stylesheet. Every rule sits under .bwf; element resets go through
// :where(.bwf) so they never out-rank the component's own classes.
const CSS =
    '.bwf{position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;background:var(--bwf-bg);color:var(--bwf-ink);font-family:var(--bwf-sans);-webkit-font-smoothing:antialiased;touch-action:pan-y}' +
    ':where(.bwf) a{color:inherit;text-decoration:none}' +
    ':where(.bwf) ul{list-style:none;margin:0;padding:0}' +
    ':where(.bwf) p{margin:0}' +
    '.bwf svg{max-width:none;display:block}' +
    '.bwf .sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}' +
    '.bwf :focus-visible{outline:2px solid rgb(var(--bwf-acc));outline-offset:3px;border-radius:4px}' +
    '.bwf-rule{position:absolute;left:0;right:0;top:0;height:1px;z-index:3;background:linear-gradient(90deg,rgba(var(--bwf-acc),.15),rgba(var(--bwf-acc),.55) var(--bwf-b),rgba(var(--bwf-acc),.15))}' +
    '.bwf-sky{position:absolute;inset:0;z-index:0;pointer-events:none}' +
    '.bwf-wash{position:absolute;inset:0;background:radial-gradient(120% 90% at 8% 0%,rgba(var(--bwf-acc),.16),transparent 55%),radial-gradient(90% 70% at 92% 8%,rgba(var(--bwf-acc),.10),transparent 60%),linear-gradient(180deg,rgba(var(--bwf-acc),.05),transparent 70%)}' +
    '.bwf-bands{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(var(--bwf-acc),.04) 0 1.6cqw,transparent 1.6cqw 4.2cqw);-webkit-mask-image:linear-gradient(100deg,#000 0%,transparent 55%);mask-image:linear-gradient(100deg,#000 0%,transparent 55%);opacity:.9}' +
    '.bwf-beam{position:absolute;inset:0;filter:blur(calc(1px + 1.6cqw));background:linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 11%),rgba(var(--bwf-acc),.08) calc(var(--bwf-b) - 5%),rgba(var(--bwf-acc),.26) var(--bwf-b),rgba(var(--bwf-acc),.06) calc(var(--bwf-b) + 4%),transparent calc(var(--bwf-b) + 9%)),linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 34%),rgba(var(--bwf-acc),.08) calc(var(--bwf-b) - 27%),transparent calc(var(--bwf-b) - 20%))}' +
    '.bwf-glow{position:absolute;inset:0;opacity:var(--bwf-g);background:radial-gradient(circle 26cqw at var(--bwf-px) var(--bwf-py),rgba(var(--bwf-acc),.13),transparent 70%)}' +
    '.bwf-grain{position:absolute;inset:0;opacity:.12;mix-blend-mode:overlay;background-image:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>")}' +
    '.bwf-inner{position:relative;z-index:2;box-sizing:border-box;max-width:var(--bwf-wrap);margin:0 auto;padding:clamp(48px,8.5cqw,104px) var(--bwf-gutter) 0;display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,.86fr) minmax(0,.86fr);column-gap:clamp(24px,4cqw,48px);row-gap:44px}' +
    '.bwf-label{font-family:var(--bwf-mono);font-size:12px;line-height:1;letter-spacing:.02em;color:rgb(var(--bwf-acc));padding-bottom:13px;position:relative;display:block}' +
    ".bwf-label::after{content:'';position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,rgba(var(--bwf-acc),.55),rgba(var(--bwf-acc),.22));transform-origin:0 50%;transform:scaleX(var(--bwf-line,1));transition:transform 1.1s cubic-bezier(.2,.7,.1,1) var(--bwf-d,0ms)}" +
    ".bwf[data-in='false'] .bwf-label::after{--bwf-line:0}" +
    '.bwf-col{min-width:0}' +
    '.bwf-col:nth-child(1){max-width:420px}' +
    '.bwf-fade{transition:opacity .9s ease var(--bwf-d,0ms),translate .9s cubic-bezier(.2,.7,.1,1) var(--bwf-d,0ms)}' +
    ".bwf[data-in='false'] .bwf-fade{opacity:0;translate:0 14px}" +
    '.bwf-socials{display:flex;gap:12px;margin-top:16px}' +
    '.bwf-soc{position:relative;width:44px;height:44px;display:grid;place-items:center;border-radius:8px;color:rgba(var(--bwf-ink-rgb),.7);background:linear-gradient(180deg,rgba(var(--bwf-ink-rgb),.09),rgba(var(--bwf-ink-rgb),.025));box-shadow:inset 0 0 0 1px rgba(var(--bwf-ink-rgb),.16),inset 0 1px 0 rgba(var(--bwf-ink-rgb),.14),0 6px 14px -8px rgba(0,0,0,.8);transition:color .25s,box-shadow .35s,translate .35s cubic-bezier(.2,.8,.2,1),background .35s}' +
    '.bwf-soc svg{width:19px;height:19px}' +
    '.bwf-soc:hover,.bwf-soc:focus-visible{color:var(--bwf-ink);translate:0 -2px;background:linear-gradient(180deg,rgba(var(--bwf-acc),.28),rgba(var(--bwf-acc),.06));box-shadow:inset 0 0 0 1px rgba(var(--bwf-acc),.7),inset 0 1px 0 rgba(var(--bwf-ink-rgb),.3),0 10px 26px -8px rgba(var(--bwf-acc),.6)}' +
    '.bwf-soc:active{translate:0 0}' +
    '.bwf-tip{position:absolute;z-index:5;left:50%;top:calc(100% + 9px);translate:-50% -4px;white-space:nowrap;font-size:11px;line-height:1;padding:6px 8px;border-radius:4px;background:rgb(var(--bwf-acc));color:var(--bwf-bg);opacity:0;pointer-events:none;transition:opacity .2s,translate .25s}' +
    ".bwf-tip::after{content:'';position:absolute;left:50%;bottom:100%;margin-left:-4px;border:4px solid transparent;border-bottom-color:rgb(var(--bwf-acc))}" +
    '.bwf-soc:hover .bwf-tip,.bwf-soc:focus-visible .bwf-tip{opacity:1;translate:-50% 0}' +
    '.bwf-credits{margin-top:22px;font-size:14px;line-height:1.55;color:var(--bwf-muted)}' +
    '.bwf-credits p+p{margin-top:2px}' +
    '.bwf-credits b{font-weight:400;color:var(--bwf-ink)}' +
    '.bwf-credits a{color:var(--bwf-ink);background:linear-gradient(rgb(var(--bwf-acc)),rgb(var(--bwf-acc))) 0 100%/0 1px no-repeat;transition:background-size .35s cubic-bezier(.2,.8,.2,1),color .25s}' +
    '.bwf-credits a:hover,.bwf-credits a:focus-visible{background-size:100% 1px;color:#fff}' +
    '.bwf-links{margin-top:8px;display:flex;flex-direction:column}' +
    '.bwf-link{position:relative;display:inline-flex;align-items:center;gap:8px;min-height:44px;font-size:15px;line-height:21px;color:rgba(var(--bwf-ink-rgb),.78);transition:color .25s}' +
    '.bwf-link-t{display:inline-block;transition:translate .35s cubic-bezier(.2,.8,.2,1)}' +
    ".bwf-link::before{content:'';position:absolute;left:0;top:50%;width:6px;height:1px;background:rgb(var(--bwf-acc));transform:scaleX(0);transform-origin:0 50%;transition:transform .35s cubic-bezier(.2,.8,.2,1)}" +
    '.bwf-link svg{width:12px;height:12px;opacity:0;translate:-6px 0;color:rgb(var(--bwf-acc));transition:opacity .25s,translate .35s cubic-bezier(.2,.8,.2,1)}' +
    '.bwf-link:hover,.bwf-link:focus-visible{color:#fff}' +
    '.bwf-link:hover::before,.bwf-link:focus-visible::before{transform:scaleX(1)}' +
    '.bwf-link:hover .bwf-link-t,.bwf-link:focus-visible .bwf-link-t{translate:12px 0}' +
    '.bwf-link:hover svg,.bwf-link:focus-visible svg{opacity:1;translate:10px 0}' +
    '.bwf-word{position:relative;z-index:1;overflow:hidden;margin-top:clamp(28px,7cqw,96px)}' +
    '.bwf-word-box{padding:0 var(--bwf-gutter);max-width:var(--bwf-wrap);margin:0 auto;box-sizing:border-box}' +
    '.bwf-word-in{display:inline-flex;white-space:nowrap;font-weight:var(--bwf-ww);line-height:1;letter-spacing:-.045em;user-select:none;-webkit-user-select:none}' +
    '.bwf-lw{display:inline-block;translate:0 0;transition:translate 1.25s cubic-bezier(.16,.84,.2,1) var(--bwf-d,0ms)}' +
    ".bwf[data-in='false'] .bwf-lw{translate:0 85%}" +
    '.bwf-l{display:inline-block;cursor:pointer;color:transparent;-webkit-background-clip:text;background-clip:text;background-repeat:no-repeat;background-size:var(--bwf-rw) var(--bwf-rh);background-position:calc(var(--bwf-x) * -1) calc(var(--bwf-y) * -1);' +
    'background-image:radial-gradient(circle 22cqw at var(--bwf-px) var(--bwf-py),rgba(var(--bwf-lit),calc(var(--bwf-g) * .85)),transparent 70%),' +
    'linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 9%),rgba(var(--bwf-lit),.5) calc(var(--bwf-b) - 1.5%),rgba(var(--bwf-lit),.65) var(--bwf-b),rgba(var(--bwf-lit),.18) calc(var(--bwf-b) + 3.5%),transparent calc(var(--bwf-b) + 8%)),' +
    'linear-gradient(180deg,var(--bwf-wt) var(--bwf-top),var(--bwf-wf) var(--bwf-bot));' +
    'transition:transform .5s cubic-bezier(.2,.9,.25,1.2),filter .4s;transform-origin:50% 100%}' +
    '.bwf-l:hover{transform:translateY(-.045em);filter:brightness(1.35) saturate(1.1)}' +
    '.bwf-l.is-hop{animation:bwf-hop .75s cubic-bezier(.2,.8,.2,1)}' +
    '@keyframes bwf-hop{0%{transform:translateY(0) scale(1,1)}18%{transform:translateY(.02em) scale(1.06,.9)}45%{transform:translateY(-.14em) scale(.97,1.05)}70%{transform:translateY(.01em) scale(1.02,.97)}100%{transform:translateY(-.045em) scale(1,1)}}' +
    '.bwf-foot{position:absolute;left:0;right:0;bottom:0;height:34%;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(var(--bwf-bg-rgb),.55) 55%,var(--bwf-bg))}' +
    '@container (max-width: 760px){.bwf-inner{grid-template-columns:minmax(0,1fr) minmax(0,1fr);row-gap:40px}.bwf-col:nth-child(1){grid-column:1 / -1;max-width:none}}' +
    '@media (prefers-reduced-motion: reduce){.bwf .bwf-lw,.bwf .bwf-fade,.bwf .bwf-label::after,.bwf .bwf-l,.bwf .bwf-soc,.bwf .bwf-link-t,.bwf .bwf-link svg{transition:none!important;animation:none!important}' +
    ".bwf[data-in='false'] .bwf-lw,.bwf[data-in='false'] .bwf-fade{translate:none;opacity:1}.bwf[data-in='false'] .bwf-label::after{--bwf-line:1}}";

const Arrow = () => (
    <svg viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2.5 9.5l7-7M4 2.5h5.5V8" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const externalProps = (href) => (isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {});

export default function BeamWordmarkFooter({
    brand = 'Zephyr',
    wordmark,
    wordSlot,
    company,
    year = new Date().getFullYear(),
    socials = [],
    credits = [],
    columns = [],
    onLinkClick,
    cut = 0.14,
    background = '#02040b',
    ink = '#eef1f8',
    muted = '#8a91a6',
    accent = '#3d6bff',
    wordTop = '#1d3fa3',
    wordFoot = '#060b22',
    fontSans = SANS,
    fontMono = 'ui-monospace, SFMono-Regular, Menlo, monospace',
    wordWeight = 500,
    wrap = '1120px',
    gutter = 'clamp(20px,6cqw,88px)',
    animate = true,
    className = '',
}) {
    const word = (wordmark ?? brand).trim() || brand;
    const letters = React.useMemo(() => Array.from(word), [word]);

    const rootRef = React.useRef(null);
    const wordRef = React.useRef(null);
    const innerRef = React.useRef(null);
    const [size, setSize] = React.useState(0);
    const [base, setBase] = React.useState(0.8);
    const [seen, setSeen] = React.useState(false);

    // Pointer state lives in a ref and reaches the page as CSS variables, so
    // the beam never re-renders React.
    const ptr = React.useRef({ u: 0.5, x: 0, y: 0, inside: false });

    // Fit the wordmark to the column width, then tell every letter where it
    // sits inside the section so its slice of the beam lines up.
    React.useLayoutEffect(() => {
        const root = rootRef.current;
        const box = wordRef.current;
        const inner = innerRef.current;
        if (!root || !box || !inner) return undefined;
        let frame = 0;
        const place = () => {
            const r = root.getBoundingClientRect();
            root.style.setProperty('--bwf-rw', r.width + 'px');
            root.style.setProperty('--bwf-rh', r.height + 'px');
            let top = 0;
            inner.querySelectorAll('.bwf-l').forEach((s, i) => {
                // offsetLeft/Top chains ignore the reveal translate.
                let x = 0;
                let y = 0;
                let el = s;
                while (el && el !== root) {
                    x += el.offsetLeft;
                    y += el.offsetTop;
                    el = el.offsetParent;
                }
                s.style.setProperty('--bwf-x', x + 'px');
                s.style.setProperty('--bwf-y', y + 'px');
                if (i === 0) top = y;
            });
            root.style.setProperty('--bwf-top', top + 'px');
            root.style.setProperty('--bwf-bot', top + (parseFloat(inner.style.fontSize) || 0) * 0.92 + 'px');
        };
        const fit = () => {
            const wb = inner.parentElement ?? box;
            const pad = parseFloat(getComputedStyle(wb).paddingLeft) || 0;
            const target = wb.clientWidth - pad * 2;
            inner.style.fontSize = '100px';
            const measured = inner.offsetWidth;
            setBase(measureBaseline(getComputedStyle(inner).fontFamily, wordWeight, word));
            const next = fitSize(measured, target, target * 0.42);
            inner.style.fontSize = next + 'px';
            setSize(next);
            place();
        };
        const schedule = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(fit);
        };
        fit();
        const ro = new ResizeObserver(schedule);
        ro.observe(root);
        let alive = true;
        if (document.fonts) document.fonts.ready.then(() => alive && schedule());
        return () => {
            alive = false;
            cancelAnimationFrame(frame);
            ro.disconnect();
        };
    }, [word, fontSans, wordWeight]);

    // Reveal once, the first time the footer is on screen; the beam runs only
    // while it is.
    const [visible, setVisible] = React.useState(false);
    React.useEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;
        const io = new IntersectionObserver(
            ([e]) => {
                setVisible(e.isIntersecting);
                if (e.isIntersecting) setSeen(true);
            },
            { threshold: 0.12 },
        );
        io.observe(root);
        return () => io.disconnect();
    }, []);

    const [reduced, setReduced] = React.useState(false);
    React.useEffect(() => {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMq = () => setReduced(mq.matches);
        onMq();
        mq.addEventListener('change', onMq);
        return () => mq.removeEventListener('change', onMq);
    }, []);

    React.useEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;
        const set = (b, px, py, g) => {
            root.style.setProperty('--bwf-b', b.toFixed(2) + '%');
            root.style.setProperty('--bwf-px', px.toFixed(1) + 'px');
            root.style.setProperty('--bwf-py', py.toFixed(1) + 'px');
            root.style.setProperty('--bwf-g', g.toFixed(3));
        };
        const still = reduced || !animate;
        if (still || !visible) {
            const p = ptr.current;
            set(58, p.x, p.y, p.inside ? 1 : 0);
            if (!still) return undefined;
            const onMove = () => set(58, ptr.current.x, ptr.current.y, ptr.current.inside ? 1 : 0);
            root.addEventListener('pointermove', onMove);
            root.addEventListener('pointerleave', onMove);
            return () => {
                root.removeEventListener('pointermove', onMove);
                root.removeEventListener('pointerleave', onMove);
            };
        }
        let raf = 0;
        let last = performance.now();
        let t = last / 1000;
        let b = 58;
        let px = ptr.current.x;
        let py = ptr.current.y;
        let g = 0;
        const tick = (now) => {
            const dt = Math.min(0.1, (now - last) / 1000);
            last = now;
            t += dt;
            const p = ptr.current;
            const idle = drift(t);
            const target = p.inside ? beamTarget(p.u) * 0.75 + idle * 0.25 : idle;
            b = approach(b, target, 0.035, dt);
            px = approach(px, p.x, 0.16, dt);
            py = approach(py, p.y, 0.16, dt);
            g = approach(g, p.inside ? 1 : 0, 0.06, dt);
            set(b, px, py, g);
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [reduced, animate, visible]);

    const onPointer = (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const p = ptr.current;
        p.x = e.clientX - r.left;
        p.y = e.clientY - r.top;
        p.u = r.width ? p.x / r.width : 0.5;
        p.inside = e.type !== 'pointerleave';
    };

    const hop = (e) => {
        if (reduced) return;
        const el = e.currentTarget;
        el.classList.remove('is-hop');
        void el.offsetWidth;
        el.classList.add('is-hop');
    };

    const follow = (e, label, href) => {
        // In-page hrefs go to onLinkClick and never touch the URL hash.
        if (!href || href.startsWith('#')) e.preventDefault();
        if (onLinkClick) onLinkClick(label, href);
    };

    const vars = {
        '--bwf-bg': background,
        '--bwf-bg-rgb': hexToRgb(background, '2, 4, 11'),
        '--bwf-ink': ink,
        '--bwf-ink-rgb': hexToRgb(ink, '238, 241, 248'),
        '--bwf-muted': muted,
        '--bwf-acc': hexToRgb(accent),
        '--bwf-lit': hexToRgb(accent),
        '--bwf-wt': wordTop,
        '--bwf-wf': wordFoot,
        '--bwf-sans': fontSans,
        '--bwf-mono': fontMono,
        '--bwf-ww': String(wordWeight),
        '--bwf-wrap': wrap,
        '--bwf-gutter': gutter,
        '--bwf-ang': '118deg',
        '--bwf-b': '58%',
        '--bwf-px': '50%',
        '--bwf-py': '50%',
        '--bwf-g': '0',
        '--bwf-top': '0px',
        '--bwf-bot': '100%',
    };

    const label = company ?? brand;
    let d = 0;
    const delay = () => ({ '--bwf-d': (d += 70) + 'ms' });

    return (
        <footer
            ref={rootRef}
            className={'bwf ' + className}
            style={vars}
            data-in={seen || reduced ? 'true' : 'false'}
            onPointerMove={onPointer}
            onPointerEnter={onPointer}
            onPointerLeave={onPointer}
        >
            <style>{CSS}</style>
            <div className="bwf-rule" aria-hidden="true" />
            <div className="bwf-sky" aria-hidden="true">
                <div className="bwf-wash" />
                <div className="bwf-bands" />
                <div className="bwf-beam" />
                <div className="bwf-glow" />
                <div className="bwf-grain" />
            </div>

            <div className="bwf-inner">
                <div className="bwf-col">
                    <p className="bwf-label" style={delay()}>
                        © {year} {label}
                    </p>
                    {socials.length > 0 && (
                        <ul className="bwf-socials">
                            {socials.map((s, i) => (
                                <li key={s.label + i} className="bwf-fade" style={delay()}>
                                    <a
                                        className="bwf-soc"
                                        href={s.href || '#'}
                                        aria-label={s.label}
                                        onClick={(e) => follow(e, s.label, s.href)}
                                        {...externalProps(s.href)}
                                    >
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            {isIconName(s.icon) ? ICONS[s.icon] : s.icon}
                                        </svg>
                                        <span className="bwf-tip" aria-hidden="true">
                                            {s.label}
                                        </span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    )}
                    {credits.length > 0 && (
                        <div className="bwf-credits">
                            {credits.map((c, i) => (
                                <p key={i} className="bwf-fade" style={delay()}>
                                    {c.lead}
                                    {c.href ? (
                                        <a href={c.href} onClick={(e) => follow(e, c.label, c.href)} {...externalProps(c.href)}>
                                            {c.label}
                                        </a>
                                    ) : (
                                        <b>{c.label}</b>
                                    )}
                                    {c.tail}
                                </p>
                            ))}
                        </div>
                    )}
                </div>

                {columns.map((col, ci) => (
                    <nav key={col.title + ci} className="bwf-col" aria-label={col.title}>
                        <p className="bwf-label" style={delay()}>
                            {col.title}
                        </p>
                        <ul className="bwf-links">
                            {col.links.map((l, li) => (
                                <li key={l.label + li} className="bwf-fade" style={delay()}>
                                    <a
                                        className="bwf-link"
                                        href={l.href || '#'}
                                        onClick={(e) => follow(e, l.label, l.href)}
                                        {...externalProps(l.href)}
                                    >
                                        <span className="bwf-link-t">{l.label}</span>
                                        <Arrow />
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                ))}
            </div>

            {wordSlot ? (
                <div className="bwf-word bwf-word--slot">{wordSlot}</div>
            ) : (
            <div
                ref={wordRef}
                className="bwf-word"
                style={{ height: size ? wordHeight(size, base, cut) : 'calc(' + (0.8 + cut) * 26 + 'cqw)' }}
            >
                <p className="sr-only">{word}</p>
                <div className="bwf-word-box">
                    <div ref={innerRef} className="bwf-word-in" aria-hidden="true">
                        {letters.map((ch, i) => (
                            <span key={i} className="bwf-lw" style={{ '--bwf-d': 260 + i * 75 + 'ms' }}>
                                <span
                                    className="bwf-l"
                                    onClick={hop}
                                    onAnimationEnd={(e) => e.currentTarget.classList.remove('is-hop')}
                                >
                                    {ch === ' ' ? ' ' : ch}
                                </span>
                            </span>
                        ))}
                    </div>
                </div>
                <div className="bwf-foot" aria-hidden="true" />
            </div>
            )}
        </footer>
    );
}
