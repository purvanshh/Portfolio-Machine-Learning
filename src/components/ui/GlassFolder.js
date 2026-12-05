import * as React from 'react';

/**
 * Glass Folder: a folder drawn as an object, ported from glass-folder-cards.tsx
 * to plain JS for this Create React App project.
 *
 * Three layers, back to front: a back panel holding generated artwork, the
 * files the folder holds, and a frosted-glass front panel that blurs whatever
 * sits behind it.
 *
 * - Rest: flat and closed. The tops of the files only just show.
 * - Hover / focus: the front panel leans toward you on its bottom hinge and
 *   the files lift a little out of the pocket.
 * - Open (click, Enter, Space): the panel falls further forward and the files
 *   rise out and fan, each one a button or link with its name on it.
 *
 * Additions for the portfolio, on top of the original component:
 * - `description` under the label, wrapped to two lines.
 * - files of `kind: "video"` (a muted preview that plays while the folder is
 *   hovered or open) and `kind: "link"` (a sheet that shows the live URL).
 * - `href` files open in a new tab when `external` is set.
 *
 * File shape: { name, meta?, art?, image?, href?, external?, kind?, video?, poster?, url? }
 */

// #region art
export const ART_PRESETS = {
    aurora: {
        style: 'streak',
        colors: ['#f4efe9', '#e9c2b8', '#c2433f', '#2a1e2a', '#22395e', '#6f97c2', '#e5edf4'],
        scale: 0.7,
        warp: 1.4,
        angle: -0.62,
        gloss: 0.18,
        veins: 0,
    },
    ember: {
        style: 'marble',
        colors: ['#07090c', '#16252c', '#3d5f68', '#1a1416', '#a3201a', '#ef4a2b', '#ff8a5c'],
        scale: 0.62,
        warp: 3.2,
        angle: -0.5,
        gloss: 0.55,
        veins: 0.6,
    },
    glacier: {
        style: 'streak',
        colors: ['#f7f8fa', '#d9e2ea', '#9fb4c7', '#e8edf2', '#bccbd8', '#ffffff'],
        scale: 0.7,
        warp: 1.6,
        angle: 0.35,
        gloss: 0.25,
        veins: 0,
    },
    verdant: {
        style: 'marble',
        colors: ['#070b08', '#173024', '#4f7a5a', '#141812', '#a7843a', '#e9cf87', '#fbf3d6'],
        scale: 0.7,
        warp: 3.4,
        angle: 2.1,
        gloss: 0.5,
        veins: 0.5,
    },
};

/** `#rgb` or `#rrggbb` to a triple. Anything unreadable comes back mid-grey. */
export function hexToRgb(hex) {
    let h = hex.trim().replace(/^#/, '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x808080;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A small, fast, seedable PRNG (mulberry32). */
export function rng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** A stable small integer for a string, so a file's art follows its name. */
export function hashString(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
}

/** Seeded gradient noise, summed into fractal octaves with a rotation between each. */
function makeFbm(seed) {
    const r = rng(seed);
    const perm = new Uint8Array(512);
    const grad = new Float32Array(512);
    const p = [];
    for (let i = 0; i < 256; i++) p.push(i);
    for (let i = 255; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        const t = p[i];
        p[i] = p[j];
        p[j] = t;
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    for (let i = 0; i < 256; i++) {
        const a = r() * Math.PI * 2;
        grad[i * 2] = Math.cos(a);
        grad[i * 2 + 1] = Math.sin(a);
    }
    const noise = (x, y) => {
        const xi = Math.floor(x);
        const yi = Math.floor(y);
        const xf = x - xi;
        const yf = y - yi;
        const X = xi & 255;
        const Y = yi & 255;
        const h00 = perm[X + perm[Y]] * 2;
        const h10 = perm[X + 1 + perm[Y]] * 2;
        const h01 = perm[X + perm[Y + 1]] * 2;
        const h11 = perm[X + 1 + perm[Y + 1]] * 2;
        const d00 = grad[h00] * xf + grad[h00 + 1] * yf;
        const d10 = grad[h10] * (xf - 1) + grad[h10 + 1] * yf;
        const d01 = grad[h01] * xf + grad[h01 + 1] * (yf - 1);
        const d11 = grad[h11] * (xf - 1) + grad[h11 + 1] * (yf - 1);
        const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10);
        const v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
        return d00 + u * (d10 - d00) + v * (d01 - d00 + u * (d11 - d01 - d10 + d00));
    };
    return (x, y, octaves) => {
        let sum = 0;
        let amp = 0.5;
        for (let i = 0; i < octaves; i++) {
            sum += amp * noise(x, y);
            const nx = 1.6 * x + 1.2 * y + 7.1;
            y = -1.2 * x + 1.6 * y + 3.3;
            x = nx;
            amp *= 0.5;
        }
        return sum;
    };
}

/**
 * The artwork, as a job that can be spread over several frames: a field
 * domain-warped twice, normalised by its own percentiles, then shaded as the
 * height of a liquid surface.
 */
export function createArtJob(width, height, recipe, seed) {
    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const colors = recipe.colors.length >= 2 ? recipe.colors : ['#111111', '#eeeeee'];
    const stops = colors.map((c, i) => ({ t: i / (colors.length - 1), c: hexToRgb(c) }));
    const scale = recipe.scale ?? 0.7;
    const warp = recipe.warp ?? 3;
    const gloss = recipe.gloss ?? 0.4;
    const veins = recipe.veins ?? 0;
    const streak = recipe.style === 'streak';
    const fbm = makeFbm(seed * 977 + 13);
    const r = rng(seed + 1);
    const ox = r() * 50;
    const oy = r() * 50;
    const angle = (recipe.angle ?? 0) + (r() - 0.5) * 0.5;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    const m = Math.min(w, h);
    const gw = Math.ceil(w / 2) + 3;
    const gh = Math.ceil(h / 2) + 3;
    const G = new Float32Array(gw * gh);
    const GQ = new Float32Array(gw * gh);
    const F = new Float32Array(w * h);
    const Q = new Float32Array(w * h);
    const pixels = new Uint8ClampedArray(w * h * 4);
    let row = 0;

    const field = (gy) => {
        for (let gx = 0; gx < gw; gx++) {
            const u = ((gx - 1) * 2 - w / 2) / m;
            const v = ((gy - 1) * 2 - h / 2) / m;
            let px = (u * ca - v * sa) * scale;
            let py = (u * sa + v * ca) * scale;
            if (streak) {
                px *= 0.14;
                py *= 2.2;
            }
            px += ox;
            py += oy;
            const qx = fbm(px, py, 3);
            const qy = fbm(px + 5.2, py + 1.3, 3);
            const rx = fbm(px + warp * qx + 1.7, py + warp * qy + 9.2, 3);
            const ry = fbm(px + warp * qx + 8.3, py + warp * qy + 2.8, 3);
            G[gy * gw + gx] = fbm(px + warp * rx, py + warp * ry, 4);
            GQ[gy * gw + gx] = Math.sqrt(qx * qx + qy * qy);
        }
    };

    const upsample = () => {
        const cr = (a, b, c, d) => (-a + 9 * b + 9 * c - d) / 16;
        const T = new Float32Array(w * gh);
        for (let gy = 0; gy < gh; gy++) {
            const rr = gy * gw;
            for (let x = 0; x < w; x++) {
                const c = (x >> 1) + 1;
                T[gy * w + x] = x & 1 ? cr(G[rr + c - 1], G[rr + c], G[rr + c + 1], G[rr + c + 2]) : G[rr + c];
            }
        }
        for (let y = 0; y < h; y++) {
            const c = (y >> 1) + 1;
            for (let x = 0; x < w; x++) {
                F[y * w + x] =
                    y & 1
                        ? cr(T[(c - 1) * w + x], T[c * w + x], T[(c + 1) * w + x], T[(c + 2) * w + x])
                        : T[c * w + x];
                const gx = (x >> 1) + 1;
                const q0 = GQ[c * gw + gx];
                const qx = x & 1 ? (q0 + GQ[c * gw + gx + 1]) / 2 : q0;
                const q1 =
                    y & 1
                        ? x & 1
                            ? (GQ[(c + 1) * gw + gx] + GQ[(c + 1) * gw + gx + 1]) / 2
                            : GQ[(c + 1) * gw + gx]
                        : qx;
                Q[y * w + x] = (qx + q1) / 2;
            }
        }
    };

    const colorize = () => {
        const sample = [];
        const stride = Math.max(1, Math.floor(F.length / 4096));
        for (let i = 0; i < F.length; i += stride) sample.push(F[i]);
        sample.sort((a, b) => a - b);
        const lo = sample[Math.floor(sample.length * 0.02)];
        const hi = sample[Math.floor(sample.length * 0.98)];
        const k = 1 / (hi - lo || 1);
        const lx = -0.55;
        const ly = -0.65;
        const lz = 0.52;
        const slope = k * m * 0.012;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const i = y * w + x;
                let t = (F[i] - lo) * k;
                t = t < 0 ? 0 : t > 1 ? 1 : t;
                let j = 1;
                while (j < stops.length - 1 && stops[j].t < t) j++;
                const a = stops[j - 1];
                const b = stops[j];
                let f = (t - a.t) / (b.t - a.t || 1);
                f = f < 0 ? 0 : f > 1 ? 1 : f;
                f = f * f * (3 - 2 * f);
                const gx = (F[x < w - 1 ? i + 1 : i] - F[x > 0 ? i - 1 : i]) * slope;
                const gy = (F[y < h - 1 ? i + w : i] - F[y > 0 ? i - w : i]) * slope;
                const nd = (-gx * lx - gy * ly + lz) / Math.sqrt(gx * gx + gy * gy + 1);
                const spec = Math.pow(nd > 0 ? nd : 0, 24) * gloss * 255;
                const silk = 1 + 0.035 * Math.sin(t * 150 + Q[i] * 24);
                const vein = veins * Math.max(0, 1 - Math.abs(Q[i] - 0.42) * 14) * 0.6;
                const lit = (0.82 + 0.28 * nd) * silk * (1 - vein);
                pixels[i * 4] = (a.c[0] + (b.c[0] - a.c[0]) * f) * lit + spec;
                pixels[i * 4 + 1] = (a.c[1] + (b.c[1] - a.c[1]) * f) * lit + spec;
                pixels[i * 4 + 2] = (a.c[2] + (b.c[2] - a.c[2]) * f) * lit + spec;
                pixels[i * 4 + 3] = 255;
            }
        }
    };

    const step = (rows) => {
        if (row >= gh) return true;
        const end = Math.min(gh, row + Math.max(1, rows));
        while (row < end) field(row++);
        if (row < gh) return false;
        upsample();
        colorize();
        return true;
    };

    return { width: w, height: h, pixels, step };
}

/** Where a file sits in the fan: -1 … 1 across the visible stack, 0 for one file. */
export function fanSlot(index, count) {
    return count <= 1 ? 0 : (index / (count - 1)) * 2 - 1;
}
// #endregion

const recipeOf = (art) => (typeof art === 'string' ? ART_PRESETS[art] : art);

// One shared painter: every folder queues its art here, and the queue spends a
// few milliseconds a frame, so a row of folders never janks.
const artCache = new Map();
const queue = [];
let pumping = false;

function pump() {
    if (pumping) return;
    pumping = true;
    const tick = () => {
        const until = performance.now() + 7;
        while (queue.length && performance.now() < until) {
            const head = queue[0];
            if (head.job.step(4)) {
                queue.shift();
                const c = document.createElement('canvas');
                c.width = head.job.width;
                c.height = head.job.height;
                const ctx = c.getContext('2d');
                if (ctx) ctx.putImageData(new ImageData(head.job.pixels, c.width, c.height), 0, 0);
                head.done(c);
            }
        }
        if (queue.length) requestAnimationFrame(tick);
        else pumping = false;
    };
    requestAnimationFrame(tick);
}

function paint(recipe, seed, w, h, priority) {
    const key = JSON.stringify([recipe, seed, w, h]);
    let p = artCache.get(key);
    if (!p) {
        p = new Promise((done) => {
            let at = queue.length;
            while (at > 1 && queue[at - 1].priority > priority) at--;
            queue.splice(at, 0, { job: createArtJob(w, h, recipe, seed), priority, done });
            pump();
        });
        artCache.set(key, p);
    }
    return p;
}

function ArtCanvas({ art, seed, w, h, density, priority, className }) {
    const ref = React.useRef(null);
    const [ready, setReady] = React.useState(false);
    const key = JSON.stringify(recipeOf(art));
    const pw = Math.round(w * density);
    const ph = Math.round(h * density);

    React.useEffect(() => {
        let live = true;
        setReady(false);
        paint(JSON.parse(key), seed, pw, ph, priority).then((src) => {
            const c = ref.current;
            if (!live || !c) return;
            c.width = src.width;
            c.height = src.height;
            const ctx = c.getContext('2d');
            if (ctx) ctx.drawImage(src, 0, 0);
            setReady(true);
        });
        return () => {
            live = false;
        };
    }, [key, seed, pw, ph, priority]);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className={className}
            data-ready={ready || undefined}
            style={{ width: w, height: h, maxWidth: 'none' }}
        />
    );
}

/** A muted preview that only plays while the folder is hovered, focused or open. */
function SheetVideo({ src, poster, playing }) {
    const ref = React.useRef(null);
    React.useEffect(() => {
        const v = ref.current;
        if (!v) return;
        const still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (playing && !still) {
            const p = v.play();
            if (p && p.catch) p.catch(() => {});
        } else {
            v.pause();
        }
    }, [playing]);
    return (
        <video
            ref={ref}
            className="gf-sheet-art gf-sheet-video"
            src={src}
            poster={poster}
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
            tabIndex={-1}
            disablePictureInPicture
        />
    );
}

// Geometry, in the folder's own units. The stage is drawn at 340 × 272 and
// scaled to `width`, so the shapes can be fixed paths.
const W = 340;
const H = 272;
const HEADROOM = 54;
const FRONT_TOP = 74;
const FRONT_H = H - FRONT_TOP;
const SHEET_W = 272;
const SHEET_H = 184;

const BACK_PATH =
    'M0 56A22 22 0 0 1 22 34L146 34C170 34 172 0 198 0L318 0A22 22 0 0 1 340 22L340 250A22 22 0 0 1 318 272L22 272A22 22 0 0 1 0 250Z';
const FRONT_PATH =
    'M0 22A22 22 0 0 1 22 0L118 0C144 0 146 32 172 32L318 32A22 22 0 0 1 340 54L340 ' +
    (FRONT_H - 22) +
    'A22 22 0 0 1 318 ' +
    FRONT_H +
    'L22 ' +
    FRONT_H +
    'A22 22 0 0 1 0 ' +
    (FRONT_H - 22) +
    'Z';

const MAX_VISIBLE = 4;

export default function GlassFolder({
    label = 'My Files',
    meta,
    description,
    tone = 'light',
    art = 'aurora',
    seed = 3,
    image,
    files = [],
    labelPlacement = 'bottom-left',
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    onFileSelect,
    width = 340,
    appear = true,
    appearDelay = 0,
    className,
    style,
}) {
    const uid = React.useId().replace(/:/g, '');
    const rootRef = React.useRef(null);
    const filesRef = React.useRef(null);
    const hitRef = React.useRef(null);

    const [openState, setOpenState] = React.useState(defaultOpen);
    const open = openProp ?? openState;
    const setOpen = React.useCallback(
        (next) => {
            if (openProp === undefined) setOpenState(next);
            if (onOpenChange) onOpenChange(next);
        },
        [openProp, onOpenChange],
    );
    const [entered, setEntered] = React.useState(!appear);
    const [engaged, setEngaged] = React.useState(false);

    const k = width / W;
    const density =
        Math.min(1.5, Math.max(1, typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1)) * k;

    // entrance: assemble the first time the folder is on screen
    React.useEffect(() => {
        if (!appear) return undefined;
        const el = rootRef.current;
        if (!el || typeof IntersectionObserver === 'undefined') {
            setEntered(true);
            return undefined;
        }
        let t = 0;
        const io = new IntersectionObserver(
            (entries) => {
                if (!entries.some((e) => e.isIntersecting)) return;
                io.disconnect();
                t = window.setTimeout(() => setEntered(true), appearDelay);
            },
            { threshold: 0.25 },
        );
        io.observe(el);
        return () => {
            io.disconnect();
            window.clearTimeout(t);
        };
    }, [appear, appearDelay]);

    // pointer: light and parallax follow the cursor, written straight to CSS
    React.useEffect(() => {
        const el = rootRef.current;
        if (!el) return undefined;
        let raf = 0;
        let px = 0;
        let py = 0;
        const write = () => {
            raf = 0;
            el.style.setProperty('--gf-px', px.toFixed(3));
            el.style.setProperty('--gf-py', py.toFixed(3));
        };
        const move = (e) => {
            if (e.pointerType === 'touch') return;
            const r = el.getBoundingClientRect();
            px = ((e.clientX - r.left) / r.width) * 2 - 1;
            py = ((e.clientY - r.top) / r.height) * 2 - 1;
            if (!raf) raf = requestAnimationFrame(write);
        };
        const enter = (e) => {
            if (e.pointerType !== 'touch') setEngaged(true);
        };
        const leave = () => {
            px = 0;
            py = 0;
            setEngaged(false);
            if (!raf) raf = requestAnimationFrame(write);
        };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerenter', enter);
        el.addEventListener('pointerleave', leave);
        return () => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerenter', enter);
            el.removeEventListener('pointerleave', leave);
            cancelAnimationFrame(raf);
        };
    }, []);

    // closed files are out of the tab order
    React.useEffect(() => {
        if (filesRef.current) filesRef.current.toggleAttribute('inert', !open);
    }, [open]);

    // Escape and a press outside close the folder
    React.useEffect(() => {
        if (!open) return undefined;
        const onKey = (e) => {
            if (e.key !== 'Escape' || e.defaultPrevented) return;
            if (document.querySelector('dialog[open]')) return;
            setOpen(false);
            if (hitRef.current) hitRef.current.focus();
        };
        const onDown = (e) => {
            if (document.querySelector('dialog[open]')) return;
            if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onDown);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onDown);
        };
    }, [open, setOpen]);

    const start = Math.max(0, files.length - MAX_VISIBLE);
    const visible = files.slice(start);
    const count = files.length;
    const metaLine = meta ?? (description ? null : count + (count === 1 ? ' item' : ' items'));
    const playing = open || engaged;

    return (
        <div
            ref={rootRef}
            className={'gf-root' + (className ? ' ' + className : '')}
            data-tone={tone}
            data-open={open || undefined}
            data-entered={entered || undefined}
            data-place={labelPlacement}
            onFocus={() => setEngaged(true)}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setEngaged(false);
            }}
            style={{ width, height: (H + HEADROOM) * k, ...style }}
        >
            <style>{GF_CSS}</style>
            <div className="gf-stage" style={{ transform: 'translateY(' + HEADROOM * k + 'px) scale(' + k + ')' }}>
                <div className="gf-tilt">
                    <div className="gf-shadow" aria-hidden="true" />

                    <div className="gf-back" style={{ clipPath: "path('" + BACK_PATH + "')" }} aria-hidden="true">
                        {image ? (
                            <img className="gf-art" src={image} alt="" width={W + 24} height={H + 24} draggable={false} />
                        ) : art !== 'none' ? (
                            <ArtCanvas className="gf-art" art={art} seed={seed} w={W + 24} h={H + 24} density={density} priority={0} />
                        ) : null}
                        <div className="gf-back-sheen" />
                    </div>
                    <svg className="gf-rim gf-back-rim" viewBox={'0 0 ' + W + ' ' + H} aria-hidden="true">
                        <path d={BACK_PATH} />
                    </svg>

                    {/* The hinge transform lives on .gf-front and the clip plus blur on
                        .gf-glass: Chrome on 2x screens drops a clip-path that shares an
                        element with backdrop-filter and a 3D transform. */}
                    <div className="gf-front">
                        <div className="gf-glass" style={{ clipPath: "path('" + FRONT_PATH + "')" }} aria-hidden="true">
                            <div className="gf-tint" />
                            <div className="gf-spec" />
                        </div>
                        <svg className="gf-rim gf-front-rim" viewBox={'0 0 ' + W + ' ' + FRONT_H} aria-hidden="true">
                            <defs>
                                <linearGradient id={'gf-rim-' + uid} x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                                    <stop offset="0.35" stopColor="#fff" stopOpacity="0.35" />
                                    <stop offset="1" stopColor="#fff" stopOpacity="0.12" />
                                </linearGradient>
                            </defs>
                            <path d={FRONT_PATH} stroke={'url(#gf-rim-' + uid + ')'} />
                        </svg>
                        <button
                            ref={hitRef}
                            type="button"
                            className="gf-hit"
                            style={{ clipPath: "path('" + FRONT_PATH + "')" }}
                            aria-expanded={open}
                            aria-label={(open ? 'Close ' : 'Open ') + label + (description ? ', ' + description : '')}
                            onClick={() => setOpen(!open)}
                        />
                        <div className="gf-label">
                            <span className="gf-title">{label}</span>
                            {description ? <span className="gf-desc">{description}</span> : null}
                            {metaLine ? (
                                <span className="gf-meta" key={metaLine}>
                                    {metaLine}
                                </span>
                            ) : null}
                        </div>
                    </div>

                    {/* the contents: after the glass in tab order, beneath it on screen */}
                    <div ref={filesRef} className="gf-files" role="list" aria-label={label + ' contents'}>
                        {visible.map((file, v) => {
                            const index = start + v;
                            const slot = fanSlot(v, visible.length);
                            const jitter = rng(hashString(file.name) + index);
                            const isVideo = file.kind === 'video' && file.video;
                            const isLink = file.kind === 'link';
                            const picture = !!(file.art || file.image || isVideo);
                            let body;
                            if (isVideo) {
                                body = <SheetVideo src={file.video} poster={file.poster} playing={playing} />;
                            } else if (isLink) {
                                body = (
                                    <span className="gf-link-body" aria-hidden="true">
                                        <span className="gf-link-bar">
                                            <i />
                                            <i />
                                            <i />
                                            <span className="gf-link-url">{file.url}</span>
                                        </span>
                                        <span className="gf-link-big">{file.url}</span>
                                    </span>
                                );
                            } else if (file.image) {
                                body = <img className="gf-sheet-art" src={file.image} alt="" width={SHEET_W} height={SHEET_H} draggable={false} />;
                            } else if (file.art) {
                                body = (
                                    <ArtCanvas
                                        className="gf-sheet-art"
                                        art={file.art}
                                        seed={hashString(file.name) % 997}
                                        w={SHEET_W}
                                        h={SHEET_H}
                                        density={Math.min(density, 1.25)}
                                        priority={1}
                                    />
                                );
                            } else {
                                body = (
                                    <span className="gf-lines" aria-hidden="true">
                                        <i style={{ width: '86%' }} />
                                        <i style={{ width: '92%' }} />
                                        <i style={{ width: '64%' }} />
                                        <i style={{ width: '88%' }} />
                                        <i style={{ width: '42%' }} />
                                    </span>
                                );
                            }
                            const inner = (
                                <>
                                    {body}
                                    {isVideo ? (
                                        <span className="gf-play" aria-hidden="true">
                                            <svg viewBox="0 0 24 24">
                                                <path d="M8 5.5v13l11-6.5z" />
                                            </svg>
                                        </span>
                                    ) : null}
                                    <span className="gf-sheet-head">
                                        <span className="gf-sheet-name">{file.name}</span>
                                        {file.meta ? <span className="gf-sheet-meta">{file.meta}</span> : null}
                                    </span>
                                </>
                            );
                            const common = {
                                className:
                                    'gf-sheet' +
                                    (picture ? ' gf-sheet--art' : '') +
                                    (isVideo ? ' gf-sheet--video' : '') +
                                    (isLink ? ' gf-sheet--link' : ''),
                                style: {
                                    '--gf-slot': slot,
                                    '--gf-depth': visible.length - 1 - v,
                                    '--gf-jx': ((jitter() - 0.5) * 10).toFixed(2) + 'px',
                                    '--gf-jr': ((jitter() - 0.5) * 3.2).toFixed(2) + 'deg',
                                    zIndex: v + 1,
                                },
                                'aria-label': file.ariaLabel,
                            };
                            return (
                                <div key={file.name + index} role="listitem" className="gf-sheet-slot">
                                    {file.href ? (
                                        <a
                                            {...common}
                                            href={file.href}
                                            target={file.external ? '_blank' : undefined}
                                            rel={file.external ? 'noopener noreferrer' : undefined}
                                            onClick={() => onFileSelect && onFileSelect(file, index)}
                                        >
                                            {inner}
                                        </a>
                                    ) : (
                                        <button {...common} type="button" onClick={() => onFileSelect && onFileSelect(file, index)}>
                                            {inner}
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
}

const GF_CSS = `
.gf-root {
  --gf-px: 0;
  --gf-py: 0;
  --gf-ease: cubic-bezier(.2, .8, .2, 1);
  --gf-spring: cubic-bezier(.34, 1.36, .5, 1);
  --gf-hinge: 0deg;
  --gf-lift: 42px;
  --gf-spread: 0px;
  --gf-fan: 0deg;
  --gf-stack: 15px;
  --gf-ink: #141416;
  --gf-ink-soft: rgba(20, 20, 22, .58);
  position: relative;
  display: inline-block;
  flex: none;
  vertical-align: top;
  font-family: var(--font, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif);
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
  isolation: isolate;
}
.gf-root[data-tone="dark"] { --gf-ink: #f5f5f7; --gf-ink-soft: rgba(245, 245, 247, .66); }
.gf-root:hover, .gf-root:focus-within { --gf-hinge: -11deg; --gf-lift: -34px; --gf-spread: 8px; --gf-fan: 1.4deg; --gf-stack: 10px; }
.gf-root[data-open] { --gf-hinge: -24deg; --gf-lift: -96px; --gf-spread: 40px; --gf-fan: 5deg; --gf-stack: 30px; z-index: 3; }

.gf-stage { position: absolute; left: 0; top: 0; width: 340px; height: 272px; transform-origin: 0 0; }
/* No pointer tilt: a 3D transform here, nested over the hinged glass, makes
   Chrome drop the glass's clip-path and blur a rectangle instead. The light
   and the art still follow the pointer. */
.gf-tilt { position: absolute; inset: 0; }

.gf-shadow {
  position: absolute;
  left: 18px; right: 18px; bottom: -6px;
  height: 60px;
  border-radius: 40px;
  background: rgba(16, 18, 24, .34);
  filter: blur(22px);
  transform: translateX(calc(var(--gf-px) * -8px));
  transition: transform .9s var(--gf-ease), opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-shadow { background: rgba(0, 0, 0, .5); }

.gf-back { position: absolute; inset: 0; overflow: hidden; background: linear-gradient(180deg, #f3f3f4 0%, #e3e3e6 100%); }
.gf-root[data-tone="dark"] .gf-back { background: linear-gradient(180deg, #2a2a2e 0%, #121214 100%); }
.gf-art {
  position: absolute;
  left: -12px; top: -12px;
  max-width: none;
  object-fit: cover;
  transform: translate(calc(var(--gf-px) * -7px), calc(var(--gf-py) * -6px)) scale(1.02);
  transition: transform 1.1s var(--gf-ease), opacity 1.2s var(--gf-ease), filter 1.2s var(--gf-ease);
}
canvas.gf-art { opacity: 0; filter: blur(14px) saturate(.6); }
canvas.gf-art[data-ready] { opacity: 1; filter: none; }
.gf-back-sheen {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, .22) 0%, rgba(255, 255, 255, 0) 22%),
    radial-gradient(120% 80% at 80% 0%, rgba(255, 255, 255, .16), rgba(255, 255, 255, 0) 60%);
  pointer-events: none;
}

.gf-rim { position: absolute; left: 0; top: 0; max-width: none; overflow: visible; pointer-events: none; fill: none; }
.gf-back-rim { width: 340px; height: 272px; }
.gf-back-rim path { stroke: rgba(255, 255, 255, .45); stroke-width: 1; }
.gf-root[data-tone="dark"] .gf-back-rim path { stroke: rgba(255, 255, 255, .16); }

/* ---- files ---- */
.gf-files { position: absolute; inset: 0; z-index: 5; pointer-events: none; clip-path: inset(-400px -400px 10px -400px); }
.gf-sheet-slot { display: contents; }
.gf-sheet {
  all: unset;
  box-sizing: border-box;
  position: absolute;
  left: 34px; top: 96px;
  width: 272px; height: 184px;
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(180deg, #ffffff 0%, #f2f2f0 100%);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .9), 0 0 0 .5px rgba(0, 0, 0, .1), 0 10px 26px -8px rgba(10, 12, 20, .28);
  transform-origin: 50% 100%;
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1))
    rotate(calc(var(--gf-jr) + var(--gf-slot) * var(--gf-fan)));
  transition:
    transform .75s var(--gf-spring) calc(var(--gf-depth) * 40ms),
    box-shadow .4s var(--gf-ease),
    translate .9s var(--gf-ease),
    opacity .9s var(--gf-ease);
}
.gf-root[data-tone="dark"] .gf-sheet { background: linear-gradient(180deg, #2c2c30 0%, #1c1c1f 100%); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .14), 0 0 0 .5px rgba(255, 255, 255, .08), 0 12px 28px -8px rgba(0, 0, 0, .7); }
.gf-sheet--art { background: #0b0c0e; }
.gf-root[data-open] .gf-sheet:hover,
.gf-root[data-open] .gf-sheet:focus-visible {
  transform:
    translate(calc(var(--gf-jx) + var(--gf-slot) * var(--gf-spread)), calc(var(--gf-lift) + var(--gf-depth) * var(--gf-stack) * -1 - 18px))
    rotate(calc(var(--gf-slot) * var(--gf-fan) * .6));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .5), 0 0 0 .5px rgba(0, 0, 0, .1), 0 22px 40px -12px rgba(10, 12, 20, .5);
  transition-delay: 0s;
}
.gf-sheet:focus-visible { outline: 2px solid #2fcf7a; outline-offset: 3px; }
.gf-sheet-art { position: absolute; left: 0; top: 0; width: 272px; height: 184px; max-width: none; object-fit: cover; transition: opacity .9s var(--gf-ease), filter .9s var(--gf-ease), transform .6s var(--gf-ease); }
canvas.gf-sheet-art { opacity: 0; filter: blur(10px); }
canvas.gf-sheet-art[data-ready] { opacity: 1; filter: none; }
.gf-root[data-open] .gf-sheet--video:hover .gf-sheet-video { transform: scale(1.03); }
.gf-sheet--art::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(180deg, rgba(0, 0, 0, .55) 0%, rgba(0, 0, 0, 0) 32%);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, .16);
  pointer-events: none;
}
.gf-sheet-head {
  position: absolute;
  left: 14px; right: 14px; top: 11px;
  z-index: 2;
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  white-space: nowrap;
}
.gf-sheet-name { overflow: hidden; text-overflow: ellipsis; font-size: 12.5px; font-weight: 560; letter-spacing: -.005em; color: #18181b; }
.gf-sheet-meta { flex: none; font-family: var(--mono, ui-monospace, Menlo, monospace); font-size: 10px; letter-spacing: .02em; color: rgba(24, 24, 27, .55); }
.gf-root[data-tone="dark"] .gf-sheet-name, .gf-sheet--art .gf-sheet-name { color: #fafafa; }
.gf-root[data-tone="dark"] .gf-sheet-meta, .gf-sheet--art .gf-sheet-meta { color: rgba(250, 250, 250, .72); }
.gf-lines { position: absolute; left: 14px; right: 14px; top: 40px; display: flex; flex-direction: column; gap: 9px; }
.gf-lines i { display: block; height: 5px; border-radius: 3px; background: rgba(24, 24, 27, .08); }
.gf-lines i:first-child { height: 9px; margin-bottom: 4px; background: rgba(24, 24, 27, .14); }
.gf-root[data-tone="dark"] .gf-lines i { background: rgba(255, 255, 255, .08); }
.gf-root[data-tone="dark"] .gf-lines i:first-child { background: rgba(255, 255, 255, .16); }

/* play key on the film sheet */
.gf-play {
  position: absolute;
  left: 50%; top: 50%;
  z-index: 2;
  width: 46px; height: 46px;
  margin: -23px 0 0 -23px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: rgba(255, 255, 255, .9);
  box-shadow: 0 8px 24px -6px rgba(0, 0, 0, .55), inset 0 1px 0 #fff;
  opacity: 0;
  scale: .8;
  transition: opacity .35s var(--gf-ease), scale .45s var(--gf-spring);
}
.gf-play svg { width: 18px; height: 18px; margin-left: 2px; fill: #111; }
.gf-root[data-open] .gf-play { opacity: 1; scale: 1; transition-delay: .25s; }
.gf-root[data-open] .gf-sheet--video:hover .gf-play { scale: 1.08; transition-delay: 0s; }

/* the live-site sheet: a small browser window */
.gf-sheet--link { background: linear-gradient(180deg, #f7f8f7 0%, #eceeec 100%); }
.gf-root[data-tone="dark"] .gf-sheet--link { background: linear-gradient(180deg, #f4f6f4 0%, #e6e9e6 100%); box-shadow: inset 0 1px 0 #fff, 0 0 0 .5px rgba(0, 0, 0, .2), 0 12px 28px -8px rgba(0, 0, 0, .6); }
.gf-root[data-tone="dark"] .gf-sheet--link .gf-sheet-name { color: #111214; }
.gf-root[data-tone="dark"] .gf-sheet--link .gf-sheet-meta { color: #0d6b41; }
.gf-link-body { position: absolute; inset: 36px 12px 12px; border-radius: 9px; background: #fff; box-shadow: 0 0 0 .5px rgba(0, 0, 0, .12); overflow: hidden; }
.gf-link-bar { display: flex; align-items: center; gap: 4px; height: 20px; padding: 0 8px; border-bottom: 1px solid rgba(0, 0, 0, .07); background: #fafafa; }
.gf-link-bar i { width: 6px; height: 6px; border-radius: 50%; background: rgba(0, 0, 0, .14); flex: none; }
.gf-link-url { margin-left: 6px; flex: 1; min-width: 0; height: 12px; line-height: 12px; padding: 0 6px; border-radius: 4px; background: rgba(0, 0, 0, .05); font-family: var(--mono, ui-monospace, Menlo, monospace); font-size: 7.5px; color: rgba(0, 0, 0, .55); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gf-link-big { display: block; padding: 14px 12px 0; font-size: 15px; font-weight: 560; letter-spacing: -.015em; color: #18181b; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---- front glass ---- */
.gf-front {
  position: absolute;
  left: 0; top: 74px;
  width: 340px; height: 198px;
  z-index: 10;
  transform-origin: 50% 100%;
  transform: perspective(760px) rotateX(var(--gf-hinge));
  transition: transform .8s var(--gf-spring), translate 1s var(--gf-ease), opacity 1s var(--gf-ease);
}
.gf-glass { position: absolute; inset: 0; -webkit-backdrop-filter: blur(22px) saturate(1.5); backdrop-filter: blur(22px) saturate(1.5); }
.gf-tint { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(255, 255, 255, .16) 0%, rgba(255, 255, 255, .5) 42%, rgba(252, 252, 252, .93) 100%); }
.gf-root[data-tone="dark"] .gf-tint { background: linear-gradient(180deg, rgba(18, 18, 20, .18) 0%, rgba(14, 14, 16, .62) 46%, rgba(8, 8, 10, .94) 100%); }
.gf-spec {
  position: absolute;
  inset: 0;
  background: radial-gradient(260px 200px at calc(50% + var(--gf-px) * 46%) calc(30% + var(--gf-py) * 40%), rgba(255, 255, 255, .5), rgba(255, 255, 255, 0) 70%);
  mix-blend-mode: soft-light;
  opacity: .9;
  pointer-events: none;
}
.gf-root[data-tone="dark"] .gf-spec { mix-blend-mode: screen; opacity: .16; }
.gf-front-rim { width: 340px; height: 198px; }
.gf-front-rim path { stroke-width: 2.4; transition: stroke-width .3s var(--gf-ease); }
.gf-root[data-tone="dark"] .gf-front-rim { opacity: .55; }

.gf-hit { all: unset; position: absolute; inset: 0; z-index: 1; cursor: pointer; }
.gf-hit:focus-visible ~ .gf-label .gf-title { text-decoration: underline; text-decoration-thickness: 1.5px; text-underline-offset: 4px; }
.gf-front:has(.gf-hit:focus-visible) .gf-front-rim path { stroke-width: 5; }

.gf-label { position: absolute; z-index: 2; display: flex; flex-direction: column; gap: 5px; max-width: 280px; pointer-events: none; color: var(--gf-ink); }
.gf-root[data-place="bottom-left"] .gf-label { left: 28px; right: 28px; bottom: 28px; }
.gf-root[data-place="top-left"] .gf-label { left: 28px; top: 34px; }
.gf-root[data-place="top-right"] .gf-label { right: 32px; top: 52px; align-items: flex-start; }
.gf-title { font-size: 21px; font-weight: 500; line-height: 1.15; letter-spacing: -.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gf-desc {
  font-size: 13px;
  line-height: 1.4;
  color: var(--gf-ink-soft);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.gf-meta { font-family: var(--mono, ui-monospace, Menlo, monospace); font-size: 12px; letter-spacing: .03em; color: var(--gf-ink-soft); white-space: nowrap; }

/* ---- entrance: the folder assembles itself ---- */
.gf-root:not([data-entered]) .gf-back,
.gf-root:not([data-entered]) .gf-back-rim { translate: 0 22px; opacity: 0; }
.gf-root:not([data-entered]) .gf-sheet { translate: 0 -120px; opacity: 0; }
.gf-root:not([data-entered]) .gf-front { translate: 0 46px; opacity: 0; }
.gf-root:not([data-entered]) .gf-shadow { opacity: 0; }
.gf-back, .gf-back-rim { transition: translate 1s var(--gf-ease), opacity .9s var(--gf-ease); }
.gf-root[data-entered] .gf-sheet { transition-delay: calc(var(--gf-depth) * 40ms), 0s, calc(.18s + var(--gf-depth) * 90ms), calc(.18s + var(--gf-depth) * 90ms); }
.gf-root[data-entered] .gf-front { transition-delay: 0s, .42s, .42s; }

@media (prefers-reduced-motion: reduce) {
  .gf-root *, .gf-root *::before, .gf-root *::after { transition-duration: 0s !important; transition-delay: 0s !important; animation: none !important; }
}
`;
