import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import CinematicFooter from './ui/CinematicFooter';
import { smoothScrollToTop } from '../lib/smoothScroll';
import { sweepFrom, sweepPage, warmSweep } from './liquid-glass/glass-sweep';

// The site's mint, read from the back of the wave to its front: deep, vivid,
// light, pale (--accent-ink, --accent-line, --accent, a mint-white).
const MINT = ['#0d6b41', '#2fcf7a', '#a1ffcb', '#effff6'];

const primaryLinks = [
    { label: 'Email me', href: 'mailto:purvanshhsahu@gmail.com', icon: <Mail aria-hidden="true" /> },
    { label: 'GitHub', href: 'https://github.com/purvanshh', icon: <Github aria-hidden="true" /> },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/purvansh-sahu/', icon: <Linkedin aria-hidden="true" /> },
];

const pages = [
    { label: 'Projects', id: 'projects' },
    { label: 'Demos', id: 'demos' },
    { label: 'System design', id: 'system-design' },
    { label: 'Skills', id: 'skills' },
    { label: 'Contact', id: 'contact' },
];

const marqueeItems = [
    'Agentic AI',
    'Tool-calling agents',
    'Calibrated confidence',
    'ML research at IIT Madras',
    'BITS Pilani',
    'Human in the loop',
];

function Footer({ onSelect }) {
    // Builds the sweep's shaders and its picture of the page the first time a
    // pointer or focus comes near the page links, so the first turn plays
    // whole frames. Stopped when the footer goes.
    const warm = useRef(null);
    const warmUp = (control) => {
        if (!warm.current) warm.current = warmSweep(control, 'center');
    };
    useEffect(() => () => warm.current?.(), []);

    // A page link turns the page: it leans in towards the pill while nothing is
    // waited on, then a mint ring opens out of the pill and the new tab is behind
    // it, at the top. Where nothing can play (reduced motion, no WebGL2, no view
    // transitions) the tab just opens.
    const open = (id, control) => {
        const change = () => flushSync(() => onSelect(id, { instant: true }));
        const played = sweepPage({
            ...sweepFrom(control, 'center'),
            // The footer is still there on the new page, so the pill would be
            // carried over it as a layer of its own and linger on top. With
            // nothing kept clear, the ring crosses the pill like the rest.
            under: null,
            colors: MINT,
            work: Promise.resolve(),
            change,
        });
        if (!played) onSelect(id);
    };

    const secondaryLinks = pages.map(({ label, id }) => ({
        label,
        href: `#${id}`,
        onClick: (e) => {
            e.preventDefault();
            open(id, e.currentTarget);
        },
        onPointerEnter: (e) => warmUp(e.currentTarget),
        onFocus: (e) => warmUp(e.currentTarget),
    }));

    return (
        <CinematicFooter
            giantText="PURVANSH"
            heading="Let's build something."
            marqueeItems={marqueeItems}
            primaryLinks={primaryLinks}
            secondaryLinks={secondaryLinks}
            copyright={`© ${new Date().getFullYear()} Purvansh Sahu`}
            creditName="Purvansh"
            onBackToTop={() => smoothScrollToTop(500)}
        />
    );
}

export default Footer;
