import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { Github, Linkedin, Mail } from 'lucide-react';
import CinematicFooter from './ui/CinematicFooter';
import { smoothScrollToTop } from '../lib/smoothScroll';
import { warmSweep } from './liquid-glass/glass-sweep';
import { sweepTo, sweepsHere } from '../lib/pageSweep';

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
        if (!warm.current && sweepsHere()) warm.current = warmSweep(control, 'center');
    };
    useEffect(() => () => warm.current?.(), []);

    // On a laptop or bigger, a page link turns the page (lib/pageSweep): it
    // leans in towards the pill, then a mint ring opens out of it and the new
    // tab is behind it, at the top. On a phone or tablet, or where no sweep can
    // play, the tab just opens.
    const cancel = useRef(null);
    useEffect(() => () => cancel.current?.(), []);

    const open = (id, control) => {
        cancel.current?.();
        cancel.current = sweepTo(control, {
            change: () => flushSync(() => onSelect(id, { instant: true })),
            plain: () => onSelect(id),
            // The footer is still there on the new page, so the pill would be
            // carried over it as a layer of its own and linger on top. With
            // nothing kept clear, the ring crosses the pill like the rest.
            under: null,
        });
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
