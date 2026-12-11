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

// A cobweb behind the Start button: something on the flat screen for the
// page's lean (the sweep's rubber band) to pull on. Plain inline SVG, which the
// glass's picture of the page can draw; its fade is in the strokes themselves.
const WEB_SIZE = 640;
const WEB_C = WEB_SIZE / 2;
const WEB_REACH = 300;
// Twelve spokes, each a few degrees off true, so it reads as spun, not drawn.
const WEB_SPOKES = [0, 31, 58, 92, 119, 148, 181, 209, 238, 271, 302, 331].map((d) => (d * Math.PI) / 180);
// The threads, closer near the hub and wider out, as a spider lays them.
const WEB_RINGS = [26, 46, 70, 98, 130, 166, 206, 250, 296];
const WEB_WOBBLE = [1, 0.96, 1.03, 0.98, 1.02, 0.97, 1.01, 1.04, 0.97, 1, 0.98, 1.03];

const at = (angle, radius) => [WEB_C + Math.cos(angle) * radius, WEB_C + Math.sin(angle) * radius];
const f = (n) => n.toFixed(1);

function webPath() {
    const spokes = WEB_SPOKES.map((a) => {
        const [x, y] = at(a, WEB_REACH + 20);
        return `M${WEB_C} ${WEB_C}L${f(x)} ${f(y)}`;
    });
    // Each thread sags towards the hub between two spokes.
    const rings = WEB_RINGS.map((r) => {
        const points = WEB_SPOKES.map((a, i) => at(a, r * WEB_WOBBLE[i]));
        let d = `M${f(points[0][0])} ${f(points[0][1])}`;
        points.forEach((p, i) => {
            const next = points[(i + 1) % points.length];
            const mx = (p[0] + next[0]) / 2;
            const my = (p[1] + next[1]) / 2;
            const cx = WEB_C + (mx - WEB_C) * 0.86;
            const cy = WEB_C + (my - WEB_C) * 0.86;
            d += `Q${f(cx)} ${f(cy)} ${f(next[0])} ${f(next[1])}`;
        });
        return d;
    });
    return [...spokes, ...rings].join('');
}

const WEB_D = webPath();

const Cobweb = () => (
    <svg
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
        <path d={WEB_D} fill="none" stroke="url(#intro-web-fade)" strokeWidth="1" strokeLinecap="round" />
    </svg>
);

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
    const pressed = useRef(false);
    const onStart = (event) => {
        if (pressed.current) return;
        pressed.current = true;
        const control = event.currentTarget;
        const work = start();
        const change = () => flushSync(() => setPhase('words'));
        if (!sweepPage({ ...sweepFrom(control, 'center'), colors: GREENS, work, change })) work.then(change);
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
                        <Cobweb />
                        <GlassButton
                            autoFocus
                            size="lg"
                            material="tinted"
                            className="min-w-40 bg-[#a1ffcb] text-[#0d6b41] focus-visible:ring-[#2fcf7a] focus-visible:ring-offset-[#edebe3]"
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
