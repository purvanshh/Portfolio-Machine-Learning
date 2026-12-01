import React, { useEffect, useState } from 'react';

const tabs = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Projects' },
    { id: 'system-design', label: 'System design' },
    { id: 'skills', label: 'Skills' },
    { id: 'contact', label: 'Contact' },
];

const TabNav = ({ activeTab, onSelect }) => {
    const [menuOpen, setMenuOpen] = useState(false);

    useEffect(() => {
        document.body.style.overflow = menuOpen ? 'hidden' : '';
        if (!menuOpen) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setMenuOpen(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [menuOpen]);

    const choose = (id) => {
        setMenuOpen(false);
        onSelect(id);
    };

    return (
        <header className="site-header">
            <nav className="tab-nav" aria-label="Primary">
                <button className="tab-nav-brand" onClick={() => choose('about')}>
                    Purvansh Sahu
                </button>

                <div className="tab-nav-links">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            className={`tab-btn ${activeTab === tab.id ? 'active' : ''}`}
                            onClick={() => choose(tab.id)}
                            aria-current={activeTab === tab.id ? 'page' : undefined}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <button
                    className="menu-toggle"
                    aria-expanded={menuOpen}
                    aria-controls="mobile-menu"
                    onClick={() => setMenuOpen((open) => !open)}
                >
                    {menuOpen ? 'Close' : 'Menu'}
                </button>
            </nav>

            <div
                id="mobile-menu"
                className={`mobile-menu ${menuOpen ? 'open' : ''}`}
                hidden={!menuOpen}
            >
                {tabs.map((tab) => (
                    <button
                        key={tab.id}
                        className={`mobile-menu-link ${activeTab === tab.id ? 'active' : ''}`}
                        onClick={() => choose(tab.id)}
                        aria-current={activeTab === tab.id ? 'page' : undefined}
                    >
                        {tab.label}
                    </button>
                ))}
                <a className="mobile-menu-mail" href="mailto:purvanshhsahu@gmail.com">
                    purvanshhsahu@gmail.com
                </a>
            </div>
        </header>
    );
};

export default TabNav;
