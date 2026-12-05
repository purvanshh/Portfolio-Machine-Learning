import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, Link2, X } from 'lucide-react';
import GlassFolder from './ui/GlassFolder';
import { folderWidth } from '../lib/folderGeometry';

const base = process.env.PUBLIC_URL || '';

// Back-panel art per project, taken from each film's own colours.
export const demos = [
    {
        id: 'arjuna',
        name: 'ARJUNA',
        description: 'A UAV telemetry log analyser for Pinaka.',
        url: 'https://uav-telemetry.vercel.app/',
        length: '0:30',
        art: {
            style: 'streak',
            colors: ['#0a0b0d', '#1b1d22', '#454952', '#101114', '#8d929c', '#e2a33c', '#f2f3f5'],
            scale: 0.7,
            warp: 1.6,
            angle: -0.5,
            gloss: 0.3,
            veins: 0,
        },
        seed: 7,
    },
    {
        id: 'nexora',
        name: 'Nexora',
        description: 'The AI agent for office paperwork.',
        url: 'https://nexora-delta-red.vercel.app/#top',
        length: '0:30',
        art: {
            style: 'marble',
            colors: ['#04100b', '#0b2a1d', '#1f6b4a', '#07130e', '#2fcf7a', '#a1ffcb', '#eafff3'],
            scale: 0.68,
            warp: 3.3,
            angle: 0.6,
            gloss: 0.5,
            veins: 0.45,
        },
        seed: 4,
    },
    {
        id: 'prguard',
        name: 'PRGuard AI',
        description: 'A multi-agent pull request reviewer.',
        url: 'https://frontend-chi-three-97.vercel.app/',
        length: '0:30',
        art: {
            style: 'marble',
            colors: ['#060807', '#111a12', '#2a3d1e', '#0a0c0a', '#86b532', '#d0f55e', '#f3fcd6'],
            scale: 0.64,
            warp: 3.1,
            angle: -1.1,
            gloss: 0.55,
            veins: 0.55,
        },
        seed: 12,
    },
    {
        id: 'termer',
        name: 'Termer',
        description: 'Terminal hiring tests for engineers.',
        url: 'https://web-pearl-xi-eg8cmnz2ay.vercel.app/',
        length: '0:30',
        art: {
            style: 'streak',
            colors: ['#05070f', '#0c1534', '#1f3c8c', '#0a0f22', '#3f6ef0', '#a3bcff', '#e8eeff'],
            scale: 0.72,
            warp: 1.5,
            angle: 0.45,
            gloss: 0.25,
            veins: 0,
        },
        seed: 9,
    },
].map((d) => ({
    ...d,
    film: `${base}/demos/${d.id}.mp4`,
    preview: `${base}/demos/${d.id}-preview.mp4`,
    poster: `${base}/demos/${d.id}-poster.jpg`,
    host: new URL(d.url).host,
}));

const shareUrl = (id) => {
    const { origin, pathname } = window.location;
    return `${origin}${pathname}#demos/${id}`;
};

/** Width of an element, kept current with a ResizeObserver. */
function useWidth(ref) {
    const [width, setWidth] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const measure = () => setWidth(el.clientWidth);
        measure();
        if (typeof ResizeObserver === 'undefined') return undefined;
        const ro = new ResizeObserver(measure);
        ro.observe(el);
        return () => ro.disconnect();
    }, [ref]);
    return width;
}

function DemoFolder({ demo, index, onPlay }) {
    const cellRef = useRef(null);
    const cell = useWidth(cellRef);
    const width = folderWidth(cell || 340);

    const files = [
        {
            name: 'Live site',
            meta: 'Open ↗',
            kind: 'link',
            url: demo.host,
            href: demo.url,
            external: true,
            ariaLabel: `Open the ${demo.name} live site in a new tab`,
        },
        {
            name: 'Launch film',
            meta: demo.length,
            kind: 'video',
            video: demo.preview,
            poster: demo.poster,
            ariaLabel: `Play the ${demo.name} launch film`,
        },
    ];

    return (
        <li className="demo-cell" ref={cellRef}>
            <GlassFolder
                className="demo-folder"
                label={demo.name}
                description={demo.description}
                tone="dark"
                art={demo.art}
                seed={demo.seed}
                files={files}
                width={width}
                appearDelay={(index % 2) * 140}
                onFileSelect={(file) => {
                    if (file.kind === 'video') onPlay(demo.id);
                }}
            />
        </li>
    );
}

function DemoPlayer({ demo, onClose }) {
    const dialogRef = useRef(null);
    const videoRef = useRef(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return undefined;
        if (!dialog.open) dialog.showModal();
        const video = videoRef.current;
        if (video) {
            const p = video.play();
            if (p && p.catch) p.catch(() => {});
        }
        const returnTo = document.activeElement;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
            if (returnTo && returnTo.isConnected && returnTo.focus) returnTo.focus({ preventScroll: true });
        };
    }, []);

    useEffect(() => {
        if (!copied) return undefined;
        const t = setTimeout(() => setCopied(false), 2000);
        return () => clearTimeout(t);
    }, [copied]);

    const copy = async () => {
        const link = shareUrl(demo.id);
        try {
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
                await navigator.share({ title: `${demo.name}, ${demo.description}`, url: link });
                return;
            }
            await navigator.clipboard.writeText(link);
            setCopied(true);
        } catch (err) {
            if (err && err.name === 'AbortError') return;
            window.prompt('Copy this link', link);
        }
    };

    return (
        <dialog
            ref={dialogRef}
            className="demo-player"
            aria-labelledby="demo-player-title"
            onClose={onClose}
            onCancel={(e) => {
                e.preventDefault();
                onClose();
            }}
            onClick={(e) => {
                if (e.target === dialogRef.current) onClose();
            }}
        >
            <div className="demo-player-inner">
                <div className="demo-player-head">
                    <div>
                        <h3 className="demo-player-title" id="demo-player-title">
                            {demo.name}
                        </h3>
                        <p className="demo-player-sub">{demo.description}</p>
                    </div>
                    <button type="button" className="demo-player-close" onClick={onClose} aria-label="Close the film">
                        <X size={18} aria-hidden="true" />
                    </button>
                </div>
                <div className="demo-player-frame">
                    <video
                        ref={videoRef}
                        key={demo.id}
                        src={demo.film}
                        poster={demo.poster}
                        controls
                        playsInline
                        preload="auto"
                    />
                </div>
                <div className="demo-player-actions">
                    <a className="btn btn-primary" href={demo.url} target="_blank" rel="noopener noreferrer">
                        Open the live site
                        <ArrowUpRight size={17} aria-hidden="true" />
                    </a>
                    <button type="button" className="btn btn-quiet" onClick={copy}>
                        {copied ? <Check size={16} aria-hidden="true" /> : <Link2 size={16} aria-hidden="true" />}
                        {copied ? 'Link copied' : 'Copy the link'}
                    </button>
                    <span className="demo-player-host">{demo.host}</span>
                </div>
            </div>
        </dialog>
    );
}

const Demos = ({ playing, onPlay, onClose }) => {
    const current = demos.find((d) => d.id === playing);

    const close = useCallback(() => onClose(), [onClose]);

    return (
        <section className="panel panel--page" id="demos">
            <h2 className="panel-heading">Demos</h2>
            <div className="panel-content">
                <p className="page-intro">
                    Four of the projects, running. Each folder holds a 30-second film and the live site. Open
                    one, play the film, or go straight to the app.
                </p>
                <ul className="demo-grid">
                    {demos.map((demo, i) => (
                        <DemoFolder key={demo.id} demo={demo} index={i} onPlay={onPlay} />
                    ))}
                </ul>
                <ul className="demo-index" aria-label="Demo links">
                    {demos.map((demo) => (
                        <li key={demo.id} className="demo-index-row">
                            <span className="demo-index-name">{demo.name}</span>
                            <span className="demo-index-line">{demo.description}</span>
                            <span className="demo-index-links">
                                <button type="button" className="text-link" onClick={() => onPlay(demo.id)}>
                                    Play the film
                                </button>
                                <a className="text-link" href={demo.url} target="_blank" rel="noopener noreferrer">
                                    {demo.host}
                                    <ArrowUpRight size={14} aria-hidden="true" />
                                </a>
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
            {current && <DemoPlayer key={current.id} demo={current} onClose={close} />}
        </section>
    );
};

export default Demos;
