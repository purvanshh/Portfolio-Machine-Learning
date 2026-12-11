import React, { useLayoutEffect, useRef } from 'react';
import {
    GlassMenu,
    GlassMenuContent,
    GlassMenuItem,
    GlassMenuRadioGroup,
    GlassMenuRadioItem,
    GlassMenuSeparator,
    GlassMenuTrigger,
} from './liquid-glass/glass-menu';
import { FOLDER_UNITS, TAB_RISE, TAB_START, demoCellWidth, folderWidth } from '../lib/folderGeometry';

export const tabs = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Projects' },
    { id: 'demos', label: 'Demos' },
    { id: 'system-design', label: 'System design' },
    { id: 'skills', label: 'Skills' },
    { id: 'contact', label: 'Contact' },
];

/**
 * Puts the header's curve over the first Demos folder's tab curve: works out
 * that folder's width for this viewport, then where its tab starts and how
 * deep it is, and hands those to the CSS.
 */
function useFolderAlignedCurve(ref) {
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return undefined;
        const update = () => {
            const root = getComputedStyle(document.documentElement);
            const wrap = parseFloat(root.getPropertyValue('--wrap')) || 1120;
            const gutter = parseFloat(root.getPropertyValue('--gutter')) || 40;
            const page = document.documentElement.clientWidth;
            const content = Math.min(page, wrap) - 2 * gutter;
            const contentLeft = (page - Math.min(page, wrap)) / 2 + gutter;
            const k = folderWidth(demoCellWidth(content, window.innerWidth)) / FOLDER_UNITS;
            el.style.setProperty('--fold-k', k.toFixed(4));
            el.style.setProperty('--tab-start', `${(contentLeft + TAB_START * k).toFixed(2)}px`);
            el.style.setProperty('--tab-depth', `${(TAB_RISE * k).toFixed(2)}px`);
        };
        update();
        window.addEventListener('resize', update);
        return () => window.removeEventListener('resize', update);
    }, [ref]);
}

const TabNav = ({ activeTab, onSelect }) => {
    const headerRef = useRef(null);
    useFolderAlignedCurve(headerRef);

    const choose = (id) => onSelect(id);

    return (
        <header className="site-header" ref={headerRef}>
            {/* The bar's shape: a tab under the name that hangs lower, then an
                S-curve up to the bar. The curve is the Demos folder's own tab
                curve, sized and placed to sit over the first folder's tab. */}
            {/* A soft shadow under the same outline, so the bar floats. Its own
                layer, because a filter on the glass would stop the glass blurring
                the page. The filter keeps only the shadow outside the shape. */}
            <svg className="header-filter" width="0" height="0" aria-hidden="true" focusable="false">
                <filter id="header-float" x="-5%" y="-40%" width="110%" height="210%" colorInterpolationFilters="sRGB">
                    <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="wideBlur" />
                    <feOffset in="wideBlur" dy="5" result="wideOffset" />
                    <feFlood floodColor="#0f1a14" floodOpacity="0.07" />
                    <feComposite in2="wideOffset" operator="in" result="wide" />
                    <feGaussianBlur in="SourceAlpha" stdDeviation="1" result="tightBlur" />
                    <feOffset in="tightBlur" dy="1" result="tightOffset" />
                    <feFlood floodColor="#0f1a14" floodOpacity="0.05" />
                    <feComposite in2="tightOffset" operator="in" result="tight" />
                    <feMerge result="both">
                        <feMergeNode in="wide" />
                        <feMergeNode in="tight" />
                    </feMerge>
                    <feComposite in="both" in2="SourceAlpha" operator="out" />
                </filter>
            </svg>
            <div className="header-shadow" aria-hidden="true">
                <span className="hs-tab" />
                <span className="hs-curve" />
                <span className="hs-bar" />
            </div>
            <div className="header-shape" aria-hidden="true">
                <span className="hs-tab" />
                <span className="hs-curve" />
                <span className="hs-bar" />
            </div>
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

                {/* Narrow screens: the pill's own glass pours down into the menu
                    (GlassMenu), and runs back up on a choice, a press outside or Escape. */}
                <div className="nav-menu">
                    <GlassMenu>
                        <GlassMenuTrigger className="[--glass-tint:#f4fff9]">
                            Menu
                        </GlassMenuTrigger>
                        <GlassMenuContent align="end" className="min-w-60">
                            <GlassMenuRadioGroup value={activeTab} onValueChange={choose}>
                                {tabs.map((tab) => (
                                    <GlassMenuRadioItem
                                        key={tab.id}
                                        value={tab.id}
                                        className="text-[var(--muted)] data-[checked]:text-[var(--accent-ink)]"
                                    >
                                        {tab.label}
                                    </GlassMenuRadioItem>
                                ))}
                            </GlassMenuRadioGroup>
                            <GlassMenuSeparator />
                            <GlassMenuItem
                                className="text-[var(--muted)]"
                                onSelect={() => {
                                    window.location.href = 'mailto:purvanshhsahu@gmail.com';
                                }}
                            >
                                purvanshhsahu@gmail.com
                            </GlassMenuItem>
                        </GlassMenuContent>
                    </GlassMenu>
                </div>
            </nav>
        </header>
    );
};

export default TabNav;
