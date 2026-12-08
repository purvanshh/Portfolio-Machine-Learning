import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createTypewriter } from '../lib/typewriterSound';

// The greetings, in order. The first holds, the rest pass quickly, and the
// last (Hindi) holds again before the curtain lifts.
export const greetings = [
    { text: 'Hello', lang: 'en' },
    { text: 'Bonjour', lang: 'fr' },
    { text: 'Olá', lang: 'pt' },
    { text: 'Hola', lang: 'es' },
    { text: 'Ciao', lang: 'it' },
    { text: 'こんにちは', lang: 'ja' },
    { text: 'مرحبا', lang: 'ar' },
    { text: 'Привет', lang: 'ru' },
    { text: 'Xin chào', lang: 'vi' },
    { text: '안녕하세요', lang: 'ko' },
    { text: '你好', lang: 'zh' },
    { text: 'नमस्ते', lang: 'hi' },
];

const FIRST_HOLD = 1200;
const STEP = 250;
const LAST_HOLD = 1000;
const LIFT = 1000; // matches .intro.is-leaving in App.css

/**
 * The opening screen. Whether it plays is decided before React loads, by the
 * inline script in public/index.html, which sets <html data-intro="cover">
 * once a session (and never under reduced motion). The page under it is
 * already rendered, so the curtain lifts straight onto it.
 */
const Intro = () => {
    const [active] = useState(() => document.documentElement.dataset.intro === 'cover');
    const [index, setIndex] = useState(0);
    const [phase, setPhase] = useState(active ? 'words' : 'done');
    const timers = useRef([]);
    const measureRef = useRef(null);
    const [wordWidth, setWordWidth] = useState(null);
    const sound = useRef(null);

    // A typewriter key strike on every word. It plays whenever the browser
    // allows sound; there is no prompt, so a first visit may stay silent.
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

    useEffect(() => {
        if (!active) return undefined;
        let t = FIRST_HOLD;
        for (let i = 1; i < greetings.length; i += 1) {
            const n = i;
            timers.current.push(setTimeout(() => setIndex(n), t));
            t += STEP;
        }
        timers.current.push(setTimeout(lift, t - STEP + LAST_HOLD));
        return clear;
    }, [active, lift]);

    // Escape skips straight to the lift. A click, tap or other key does not
    // skip: it is what lets the browser start the typewriter sound.
    useEffect(() => {
        if (phase !== 'words') return undefined;
        const skip = (e) => {
            if (e.key === 'Escape') lift();
        };
        window.addEventListener('keydown', skip);
        return () => window.removeEventListener('keydown', skip);
    }, [phase, lift]);

    if (phase === 'done') return null;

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
