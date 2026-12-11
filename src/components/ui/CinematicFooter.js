import React, { forwardRef, useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './CinematicFooter.css';

gsap.registerPlugin(ScrollTrigger);

const reducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// A pill that leans toward the cursor and springs back when it leaves.
export const MagneticButton = forwardRef(function MagneticButton(
    { as: Component = 'button', className = '', children, ...props },
    forwardedRef
) {
    const localRef = useRef(null);

    useEffect(() => {
        const el = localRef.current;
        if (!el || reducedMotion() || !window.matchMedia('(hover: hover)').matches) {
            return undefined;
        }

        const onMove = (e) => {
            const r = el.getBoundingClientRect();
            const x = e.clientX - r.left - r.width / 2;
            const y = e.clientY - r.top - r.height / 2;
            gsap.to(el, {
                x: x * 0.35,
                y: y * 0.35,
                rotationX: -y * 0.15,
                rotationY: x * 0.15,
                scale: 1.05,
                ease: 'power2.out',
                duration: 0.4,
            });
        };
        const onLeave = () => {
            gsap.to(el, {
                x: 0,
                y: 0,
                rotationX: 0,
                rotationY: 0,
                scale: 1,
                ease: 'elastic.out(1, 0.3)',
                duration: 1.2,
            });
        };

        el.addEventListener('mousemove', onMove);
        el.addEventListener('mouseleave', onLeave);
        return () => {
            el.removeEventListener('mousemove', onMove);
            el.removeEventListener('mouseleave', onLeave);
            gsap.killTweensOf(el);
        };
    }, []);

    const setRef = (node) => {
        localRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
    };

    return (
        <Component ref={setRef} className={`cf-magnetic ${className}`} {...props}>
            {children}
        </Component>
    );
});

function Marquee({ items }) {
    const row = (hidden) => (
        <div className="cf-marquee-row" aria-hidden={hidden || undefined}>
            {items.map((item) => (
                <React.Fragment key={item}>
                    <span>{item}</span>
                    <span className="cf-marquee-star">✦</span>
                </React.Fragment>
            ))}
        </div>
    );
    return (
        // Moves by itself: a page sweep from the links leans in short of it.
        <div className="cf-marquee" data-sweep-above="">
            <div className="cf-marquee-track">
                {row(false)}
                {row(true)}
            </div>
        </div>
    );
}

/**
 * Full-screen footer that sits fixed behind the page and is uncovered as the
 * page scrolls off it (a curtain reveal via clip-path on the wrapper).
 *
 * primaryLinks:   [{ label, href, icon }] large pills (icon is a React node)
 * secondaryLinks: [{ label, href, onClick, ...handlers }] small pills
 */
export function CinematicFooter({
    giantText,
    heading,
    marqueeItems = [],
    primaryLinks = [],
    secondaryLinks = [],
    copyright,
    creditName,
    onBackToTop,
}) {
    const wrapperRef = useRef(null);
    const giantRef = useRef(null);
    const headingRef = useRef(null);
    const linksRef = useRef(null);

    useEffect(() => {
        if (!wrapperRef.current || reducedMotion()) return undefined;

        const ctx = gsap.context(() => {
            gsap.fromTo(
                giantRef.current,
                { y: '10vh', scale: 0.8, opacity: 0 },
                {
                    y: '0vh',
                    scale: 1,
                    opacity: 1,
                    ease: 'power1.out',
                    scrollTrigger: {
                        trigger: wrapperRef.current,
                        start: 'top 80%',
                        end: 'bottom bottom',
                        scrub: 1,
                    },
                }
            );
            gsap.fromTo(
                [headingRef.current, linksRef.current],
                { y: 50, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    stagger: 0.15,
                    ease: 'power3.out',
                    scrollTrigger: {
                        trigger: wrapperRef.current,
                        start: 'top 40%',
                        end: 'bottom bottom',
                        scrub: 1,
                    },
                }
            );
        }, wrapperRef);

        // Tab switches change the page height above the footer.
        const ro = new ResizeObserver(() => ScrollTrigger.refresh());
        ro.observe(document.body);

        return () => {
            ro.disconnect();
            ctx.revert();
        };
    }, []);

    const backToTop =
        onBackToTop || (() => window.scrollTo({ top: 0, behavior: 'smooth' }));

    return (
        <div ref={wrapperRef} className="cf-curtain">
            <footer className="cf-footer">
                <div className="cf-aurora" aria-hidden="true" />
                <div className="cf-grid" aria-hidden="true" />

                <div ref={giantRef} className="cf-giant" aria-hidden="true">
                    {giantText}
                </div>

                {marqueeItems.length > 0 && <Marquee items={marqueeItems} />}

                <div className="cf-center">
                    <h2 ref={headingRef} className="cf-heading">
                        {heading}
                    </h2>

                    <div ref={linksRef} className="cf-links">
                        <div className="cf-links-row">
                            {primaryLinks.map(({ label, href, icon }) => (
                                <MagneticButton
                                    key={label}
                                    as="a"
                                    href={href}
                                    target={href.startsWith('http') ? '_blank' : undefined}
                                    rel={href.startsWith('http') ? 'noreferrer' : undefined}
                                    className="cf-pill cf-pill--lg"
                                >
                                    {icon}
                                    {label}
                                </MagneticButton>
                            ))}
                        </div>
                        <div className="cf-links-row cf-links-row--small">
                            {secondaryLinks.map(({ label, href, ...handlers }) => (
                                <MagneticButton
                                    key={label}
                                    as="a"
                                    href={href}
                                    {...handlers}
                                    className="cf-pill cf-pill--sm"
                                >
                                    {label}
                                </MagneticButton>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="cf-bottom">
                    <div className="cf-copy">{copyright}</div>

                    <div className="cf-pill cf-badge">
                        <span>Crafted with</span>
                        <span className="cf-heart" aria-label="love">
                            ❤
                        </span>
                        <span>by</span>
                        <strong>{creditName}</strong>
                    </div>

                    <MagneticButton
                        type="button"
                        onClick={backToTop}
                        className="cf-pill cf-top"
                        aria-label="Back to top"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M5 10l7-7m0 0l7 7m-7-7v18"
                            />
                        </svg>
                    </MagneticButton>
                </div>
            </footer>
        </div>
    );
}

export default CinematicFooter;
