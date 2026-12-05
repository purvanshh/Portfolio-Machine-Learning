import React from 'react';
import BeamWordmarkFooter from './ui/BeamWordmarkFooter';
import { smoothScrollToTop } from '../lib/smoothScroll';

const socials = [
    { label: 'Email', href: 'mailto:purvanshhsahu@gmail.com', icon: 'email' },
    { label: 'GitHub', href: 'https://github.com/purvanshh', icon: 'github' },
    { label: 'LinkedIn', href: 'https://linkedin.com/in/purvansh-sahu-25b24228a', icon: 'linkedin' },
];

const credits = [
    { lead: 'ML research intern at ', label: 'IIT Madras' },
    { lead: 'B.Sc. Computer Science, ', label: 'BITS Pilani', tail: ', class of 2027' },
];

const columns = [
    {
        title: 'Pages',
        links: [
            { label: 'About', href: '#about' },
            { label: 'Projects', href: '#projects' },
            { label: 'Demos', href: '#demos' },
            { label: 'System design', href: '#system-design' },
            { label: 'Skills', href: '#skills' },
            { label: 'Contact', href: '#contact' },
        ],
    },
    {
        title: 'More',
        links: [
            { label: 'Frontend work', href: 'https://purvansh-sahu.vercel.app/' },
            { label: 'Back to top', href: '#top' },
        ],
    },
];

function Footer({ onSelect }) {
    const handleLink = (_label, href) => {
        if (!href || !href.startsWith('#')) return;
        if (href === '#top') {
            smoothScrollToTop(500);
            return;
        }
        onSelect(href.slice(1));
    };

    return (
        <BeamWordmarkFooter
            className="site-footer"
            brand="Purvansh Sahu"
            wordmark="Purvansh"
            socials={socials}
            credits={credits}
            columns={columns}
            onLinkClick={handleLink}
            background="#0c110e"
            ink="#eef3ef"
            muted="#93a097"
            accent="#2fcf7a"
            wordTop="#1b6e45"
            wordFoot="#07120c"
            fontMono="var(--mono)"
            wordWeight={600}
            wrap="var(--wrap)"
            gutter="var(--gutter)"
        />
    );
}

export default Footer;
