import React from 'react';
import { Github, Linkedin, Mail } from 'lucide-react';
import CinematicFooter from './ui/CinematicFooter';
import { smoothScrollToTop } from '../lib/smoothScroll';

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
    const secondaryLinks = pages.map(({ label, id }) => ({
        label,
        href: `#${id}`,
        onClick: (e) => {
            e.preventDefault();
            onSelect(id);
        },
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
