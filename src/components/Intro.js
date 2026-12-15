import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createTypewriter } from '../lib/typewriterSound';
import { flushSync } from 'react-dom';
import { GlassButton } from './liquid-glass/glass-button';
import { sweepFrom, sweepPage } from './liquid-glass/glass-sweep';

// The ring that opens out of the Start button, read from the back of the wave
// to its front: deep, vivid, light, pale. The site's own accents, so it glows
// clearly on the warm screen: --accent-ink, a bright green between,
// --accent-line, and the mint --accent riding at the front and on the edges.
const GREENS = ['#0d6b41', '#12b864', '#2fcf7a', '#a1ffcb'];

// The intro's own turn: the page is held in further while it waits and struck
// as far as a lean goes, with a stronger crest, so the pull reads as a pull.
const INTRO_TURN = { hold: 1.6, strike: 2, gather: 1300, ripple: 1.4 };

// The greetings, in order. The first holds, the rest pass quickly, and the
// last (Hindi) holds again before the curtain lifts.
export const greetings = [
    { text: 'Hello', lang: 'en' },
    { text: 'Bonjour', lang: 'fr' },
    { text: 'Olá', lang: 'pt' },
    { text: 'Hola', lang: 'es' },
    { text: 'Ciao', lang: 'it' },
    { text: 'こんにちは', lang: 'ja' },
    { text: 'Привет', lang: 'ru' },
    { text: 'Xin chào', lang: 'vi' },
    { text: '안녕하세요', lang: 'ko' },
    { text: 'नमस्ते', lang: 'hi' },
];

// A cobweb behind the Start button, and the button is caught in it. The web
// is elastic: every knot is a spring tied to its neighbours, so the threads
// stretch towards the pointer, follow the button when it is held and dragged,
// draw in while it is pressed and fling back out past rest when it is let go,
// before the page's lean (the sweep's rubber band) pulls the screen in. Plain
// inline SVG, which the glass's picture of the page can draw; its fade is in
// the strokes themselves.
const WEB_SIZE = 640;
const WEB_C = WEB_SIZE / 2;
const WEB_REACH = 300;
const WEB_ANCHOR = WEB_REACH + 20;
// Twelve spokes, each a few degrees off true, so it reads as spun, not drawn.
const WEB_SPOKES = [0, 31, 58, 92, 119, 148, 181, 209, 238, 271, 302, 331].map((d) => (d * Math.PI) / 180);
// The threads, closer near the hub and wider out, as a spider lays them.
const WEB_RINGS = [26, 46, 70, 98, 130, 166, 206, 250, 296];
const WEB_WOBBLE = [1, 0.96, 1.03, 0.98, 1.02, 0.97, 1.01, 1.04, 0.97, 1, 0.98, 1.03];

// The springs. STIFF and DAMP make each knot bounce a few times before it
// settles (well under critical damping); TIE is how hard a knot follows its
// neighbours, so a tug runs along the threads.
const STIFF = 140;
const DAMP = 6.5;
const TIE = 70;
// How far the threads draw in at the most, as a share of each knot's radius,
// and how quickly a held press gets there (s).
const DRAW_IN = 0.5;
const DRAW_TIME = 0.28;
// The shortest pull a tap gets, so a quick press still shows the stretch (ms),
// and how long the fling runs out before the page turns (ms).
const MIN_PULL = 170;
const FLING = 210;
// The pointer: how near it has to come to tug a thread, and how hard.
const STICK_R = 170;
const STICK = 40;

const S = WEB_SPOKES.length;
const R = WEB_RINGS.length;
const f = (n) => n.toFixed(1);

// Each knot's place at rest, as an offset from the hub, and how much it
// follows the hub (1 at the hub, nothing at the anchors).
const knots = [];
WEB_SPOKES.forEach((a, s) => {
    WEB_RINGS.forEach((r0) => {
        const r = r0 * WEB_WOBBLE[s];
        knots.push({ rx: Math.cos(a) * r, ry: Math.sin(a) * r, ux: Math.cos(a), uy: Math.sin(a), r, w: (1 - r / WEB_ANCHOR) ** 1.2 });
    });
});
const anchors = WEB_SPOKES.map((a) => [Math.cos(a) * WEB_ANCHOR, Math.sin(a) * WEB_ANCHOR]);
const K = (s, i) => s * R + i;

function webPath(px, py, hx, hy) {
    const P = (s, i) => [WEB_C + knots[K(s, i)].rx + px[K(s, i)], WEB_C + knots[K(s, i)].ry + py[K(s, i)]];
    const cx0 = WEB_C + hx;
    const cy0 = WEB_C + hy;
    let d = '';
    for (let s = 0; s < S; s += 1) {
        d += `M${f(cx0)} ${f(cy0)}`;
        for (let i = 0; i < R; i += 1) {
            const [x, y] = P(s, i);
            d += `L${f(x)} ${f(y)}`;
        }
        d += `L${f(WEB_C + anchors[s][0])} ${f(WEB_C + anchors[s][1])}`;
    }
    // Each thread sags towards the hub between two spokes.
    for (let i = 0; i < R; i += 1) {
        const [x0, y0] = P(0, i);
        d += `M${f(x0)} ${f(y0)}`;
        for (let s = 0; s < S; s += 1) {
            const p = P(s, i);
            const n = P((s + 1) % S, i);
            const mx = (p[0] + n[0]) / 2;
            const my = (p[1] + n[1]) / 2;
            d += `Q${f(cx0 + (mx - cx0) * 0.86)} ${f(cy0 + (my - cy0) * 0.86)} ${f(n[0])} ${f(n[1])}`;
        }
    }
    return d;
}

const ZERO = new Float32Array(S * R);
const WEB_D = webPath(ZERO, ZERO, 0, 0);

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The web, alive. `press()` starts the draw-in, `release()` lets go and
 * resolves once the threads have flung out, when the page should turn.
 */
const Cobweb = React.forwardRef(function Cobweb(_props, ref) {
    const svgRef = useRef(null);
    const pathRef = useRef(null);
    const sim = useRef(null);

    if (!sim.current) {
        const n = S * R;
        sim.current = {
            px: new Float32Array(n),
            py: new Float32Array(n),
            vx: new Float32Array(n),
            vy: new Float32Array(n),
            hx: 0,
            hy: 0,
            draw: 0,
            pressed: false,
            pressedAt: 0,
            letGo: null,
            pointer: null,
            frame: 0,
            wake: () => {},
        };
    }

    useEffect(() => {
        const st = sim.current;
        const svg = svgRef.current;
        const path = pathRef.current;
        if (!svg || !path || reducedMotion()) return undefined;
        const stage = svg.parentElement;
        const button = () => stage.querySelector('button');
        let last = 0;
        let quiet = 0;

        const step = (dt) => {
            // The hub is wherever the button is now: its own pull drags it.
            const stageBox = stage.getBoundingClientRect();
            const b = button();
            if (b) {
                const bb = b.getBoundingClientRect();
                st.hx = bb.left + bb.width / 2 - (stageBox.left + stageBox.width / 2);
                st.hy = bb.top + bb.height / 2 - (stageBox.top + stageBox.height / 2);
            }
            st.draw += ((st.pressed ? 1 : 0) - st.draw) * (st.pressed ? Math.min(1, dt / DRAW_TIME) : 1);
            const ptr = st.pointer;
            const ox = stageBox.left + stageBox.width / 2;
            const oy = stageBox.top + stageBox.height / 2;
            let energy = 0;
            for (let s = 0; s < S; s += 1) {
                for (let i = 0; i < R; i += 1) {
                    const k = K(s, i);
                    const kn = knots[k];
                    let tx = st.hx * kn.w - kn.ux * kn.r * DRAW_IN * st.draw * kn.w ** 0.6;
                    let ty = st.hy * kn.w - kn.uy * kn.r * DRAW_IN * st.draw * kn.w ** 0.6;
                    if (ptr) {
                        const qx = ox + kn.rx + st.px[k];
                        const qy = oy + kn.ry + st.py[k];
                        const dx = ptr.x - qx;
                        const dy = ptr.y - qy;
                        const dist = Math.hypot(dx, dy);
                        if (dist < STICK_R && dist > 0.01) {
                            const pull = STICK * (1 - dist / STICK_R) ** 2;
                            tx += (dx / dist) * pull;
                            ty += (dy / dist) * pull;
                        }
                    }
                    // Neighbours: along the thread and along the spoke.
                    const a = K((s + 1) % S, i);
                    const c = K((s + S - 1) % S, i);
                    const inX = i > 0 ? st.px[K(s, i - 1)] : st.hx;
                    const inY = i > 0 ? st.py[K(s, i - 1)] : st.hy;
                    const outX = i < R - 1 ? st.px[K(s, i + 1)] : 0;
                    const outY = i < R - 1 ? st.py[K(s, i + 1)] : 0;
                    const nx = (st.px[a] + st.px[c] + inX + outX) / 4;
                    const ny = (st.py[a] + st.py[c] + inY + outY) / 4;
                    const ax = STIFF * (tx - st.px[k]) + TIE * (nx - st.px[k]) - DAMP * st.vx[k];
                    const ay = STIFF * (ty - st.py[k]) + TIE * (ny - st.py[k]) - DAMP * st.vy[k];
                    st.vx[k] += ax * dt;
                    st.vy[k] += ay * dt;
                    energy += Math.abs(st.vx[k]) + Math.abs(st.vy[k]) + Math.abs(tx - st.px[k]) + Math.abs(ty - st.py[k]);
                }
            }
            for (let k = 0; k < S * R; k += 1) {
                st.px[k] += st.vx[k] * dt;
                st.py[k] += st.vy[k] * dt;
            }
            return energy;
        };

        const tick = (now) => {
            const dt = Math.min(0.034, last ? (now - last) / 1000 : 1 / 60);
            last = now;
            // Two half steps a frame keep the springs steady.
            step(dt / 2);
            const energy = step(dt / 2);
            path.setAttribute('d', webPath(st.px, st.py, st.hx, st.hy));
            quiet = energy < S * R * 0.02 && !st.pressed && !st.pointer ? quiet + 1 : 0;
            // Asleep once it is still, so the screen costs nothing at rest.
            st.frame = quiet > 20 ? 0 : requestAnimationFrame(tick);
            if (!st.frame) last = 0;
        };
        st.wake = () => {
            if (!st.frame) st.frame = requestAnimationFrame(tick);
        };

        const onMove = (e) => {
            if (e.pointerType === 'touch' && !st.pressed) return;
            st.pointer = { x: e.clientX, y: e.clientY };
            st.wake();
        };
        const onLeave = () => {
            st.pointer = null;
        };
        const onUp = () => {
            st.pointer = null;
            st.letGo?.();
        };
        window.addEventListener('pointermove', onMove);
        document.addEventListener('pointerleave', onLeave);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);
        st.wake();
        return () => {
            cancelAnimationFrame(st.frame);
            st.frame = 0;
            window.removeEventListener('pointermove', onMove);
            document.removeEventListener('pointerleave', onLeave);
            window.removeEventListener('pointerup', onUp);
            window.removeEventListener('pointercancel', onUp);
        };
    }, []);

    React.useImperativeHandle(ref, () => {
        const st = sim.current;
        // Let go no sooner than MIN_PULL after the press, so a tap still
        // shows the stretch; resolves once the threads are let go.
        const relax = () => {
            if (!st.pressed) return Promise.resolve();
            if (!st.relaxing) {
                st.relaxing = new Promise((done) => {
                    const held = performance.now() - st.pressedAt;
                    setTimeout(() => {
                        st.pressed = false;
                        st.relaxing = null;
                        st.wake();
                        done();
                    }, Math.max(0, MIN_PULL - held));
                });
            }
            return st.relaxing;
        };
        return {
            press() {
                if (st.pressed || reducedMotion()) return;
                st.pressed = true;
                st.pressedAt = performance.now();
                st.letGo = relax;
                st.wake();
            },
            release() {
                if (reducedMotion()) return Promise.resolve();
                // A key press has no pointer down: it pulls here, briefly.
                if (!st.pressed && !st.relaxing) this.press();
                return relax().then(() => new Promise((done) => setTimeout(done, FLING)));
            },
        };
    }, []);

    return (
        <svg
            ref={svgRef}
            className="intro-web"
            width={WEB_SIZE}
            height={WEB_SIZE}
            viewBox={`0 0 ${WEB_SIZE} ${WEB_SIZE}`}
            aria-hidden="true"
            focusable="false"
        >
            <defs>
                {/* Strong near the button, gone well inside the web's own reach. */}
                <radialGradient
                    id="intro-web-fade"
                    cx={WEB_C}
                    cy={WEB_C}
                    r={WEB_REACH}
                    gradientUnits="userSpaceOnUse"
                >
                    <stop offset="0" stopColor="#0d6b41" stopOpacity="0.5" />
                    <stop offset="0.45" stopColor="#0d6b41" stopOpacity="0.32" />
                    <stop offset="0.8" stopColor="#0d6b41" stopOpacity="0.08" />
                    <stop offset="1" stopColor="#0d6b41" stopOpacity="0" />
                </radialGradient>
            </defs>
            <path ref={pathRef} d={WEB_D} fill="none" stroke="url(#intro-web-fade)" strokeWidth="1" strokeLinecap="round" />
        </svg>
    );
});

const FIRST_HOLD = 1200;
const STEP = 250;
const LAST_HOLD = 1000;
const LIFT = 1000; // matches .intro.is-leaving in App.css

/**
 * The opening screen. Whether it plays is decided before React loads, by the
 * inline script in public/index.html, which sets <html data-intro="cover">
 * once a session (and never under reduced motion). The page under it is
 * already rendered, so the curtain lifts straight onto it.
 *
 * It opens on a single Start button (GlassButton). The press is what lets the
 * browser play sound: the typewriter starts on it, the screen leans in towards
 * the button, a green ring opens out of it (sweepPage), and the greetings run
 * behind the ring, each with its key strike.
 */
const Intro = () => {
    const [active] = useState(() => document.documentElement.dataset.intro === 'cover');
    const [index, setIndex] = useState(0);
    const [phase, setPhase] = useState(active ? 'start' : 'done');
    const timers = useRef([]);
    const measureRef = useRef(null);
    const [wordWidth, setWordWidth] = useState(null);
    const sound = useRef(null);

    // A typewriter key strike on every word. The Start press unlocks it, so
    // the browser lets it play.
    useEffect(() => {
        if (!active) return undefined;
        sound.current = createTypewriter();
        return () => {
            if (sound.current) sound.current.close();
            sound.current = null;
        };
    }, [active]);

    useEffect(() => {
        if (phase === 'words' && sound.current) sound.current.strike();
    }, [index, phase]);

    // The dot stays put, so the group is centred on the words that hold:
    // the first and the last. Measured in em, so it holds at every width.
    useLayoutEffect(() => {
        const box = measureRef.current;
        if (!box) return undefined;
        let live = true;
        const measure = () => {
            if (!live) return;
            const size = parseFloat(getComputedStyle(box).fontSize) || 1;
            const widths = [...box.children].map((el) => el.getBoundingClientRect().width / size);
            setWordWidth(widths.reduce((a, b) => a + b, 0) / widths.length);
        };
        measure();
        if (document.fonts) document.fonts.ready.then(measure);
        return () => {
            live = false;
        };
    }, []);

    const clear = () => {
        timers.current.forEach(clearTimeout);
        timers.current = [];
    };

    const lift = useCallback(() => {
        clear();
        setPhase('leaving');
        document.documentElement.dataset.intro = 'leaving';
        timers.current.push(
            setTimeout(() => {
                setPhase('done');
                delete document.documentElement.dataset.intro;
            }, LIFT)
        );
    }, []);

    // The greetings run once Start has turned the screen. Keyed on `running`
    // (still true while the curtain lifts), so the lift's own timer is not
    // cleared by this effect's cleanup as the phase moves on.
    const running = phase === 'words' || phase === 'leaving';
    useEffect(() => {
        if (!running) return undefined;
        let t = FIRST_HOLD;
        for (let i = 1; i < greetings.length; i += 1) {
            const n = i;
            timers.current.push(setTimeout(() => setIndex(n), t));
            t += STEP;
        }
        timers.current.push(setTimeout(lift, t - STEP + LAST_HOLD));
        return clear;
    }, [running, lift]);

    // What the Start press waits on: the sound starting, its first strike as
    // the tap's own click, and the type the greetings are set in.
    const start = useCallback(async () => {
        if (!sound.current) sound.current = createTypewriter();
        if (sound.current) {
            await sound.current.start();
            sound.current.strike();
        }
        if (document.fonts) await document.fonts.ready;
    }, []);

    // Start: the sound starts with the press itself (the browser allows it
    // then), the screen leans in while it does, and the greetings are turned
    // in behind the ring. Without WebGL2 or view transitions the greetings
    // just begin. The button is inert during the turn; `pressed` guards the
    // plain path from a second press.
    //
    // The web gives the press its rubber band: it draws in while the button
    // is held, flings out when it is let go, and the page turns as the threads
    // are at their furthest, leaning in deeper than the site's other turns.
    const pressed = useRef(false);
    const web = useRef(null);
    const onStart = (event) => {
        if (pressed.current) return;
        pressed.current = true;
        const control = event.currentTarget;
        const work = start();
        const change = () => flushSync(() => setPhase('words'));
        const flung = web.current ? web.current.release() : Promise.resolve();
        flung.then(() => {
            const turned = sweepPage({ ...sweepFrom(control, 'center'), colors: GREENS, tune: INTRO_TURN, work, change });
            if (!turned) work.then(change);
        });
    };

    // Escape skips straight to the lift, from the Start screen too.
    useEffect(() => {
        if (phase !== 'start' && phase !== 'words') return undefined;
        const skip = (e) => {
            if (e.key === 'Escape') lift();
        };
        window.addEventListener('keydown', skip);
        return () => window.removeEventListener('keydown', skip);
    }, [phase, lift]);

    if (phase === 'done') return null;

    if (phase === 'start') {
        return (
            <div className="intro intro--start">
                <div className="intro-start">
                    <p className="intro-start-note">
                        Purvansh Sahu <span className="intro-start-dot" aria-hidden="true" /> sound on
                    </p>
                    {/* The press starts the sound; the ring opens out of the
                        button and the greetings are behind it. */}
                    <div className="intro-start-stage">
                        <Cobweb ref={web} />
                        <GlassButton
                            autoFocus
                            size="lg"
                            material="tinted"
                            className="min-w-40 bg-[#a1ffcb] text-[#0d6b41] focus-visible:ring-[#2fcf7a] focus-visible:ring-offset-[#edebe3]"
                            onPointerDown={() => web.current?.press()}
                            onClick={onStart}
                        >
                            Start
                        </GlassButton>
                    </div>
                </div>
                <span className="intro-skirt" />
            </div>
        );
    }

    const word = greetings[index];
    const anchors = [greetings[0], greetings[greetings.length - 1]];
    return (
        <div className={`intro${phase === 'leaving' ? ' is-leaving' : ''}`} aria-hidden="true">
            <div
                className="intro-word"
                style={wordWidth ? { '--word-w': `${wordWidth.toFixed(3)}em` } : undefined}
            >
                <span className="intro-measure" ref={measureRef}>
                    {anchors.map((g) => (
                        <span key={g.lang} lang={g.lang}>{g.text}</span>
                    ))}
                </span>
                <span className="intro-dot" />
                <span key={index} className="intro-text" lang={word.lang} dir="auto">
                    {word.text}
                </span>
            </div>
            <span className="intro-skirt" />
        </div>
    );
};

export default Intro;
