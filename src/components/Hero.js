import React, { useEffect, useRef } from 'react';
import { flushSync } from 'react-dom';
import { GlassButton } from './liquid-glass/glass-button';
import { warmSweep } from './liquid-glass/glass-sweep';
import { sweepTo, useLargeScreen } from '../lib/pageSweep';

function Hero({ onSelect }) {
    // On a laptop or bigger, "See the projects" is a glass button that turns
    // the page into Projects behind a mint ring (lib/pageSweep). On a phone or
    // tablet it stays the plain button and just opens the tab.
    const large = useLargeScreen();
    const cancel = useRef(null);
    const warm = useRef(null);
    useEffect(
        () => () => {
            cancel.current?.();
            warm.current?.();
        },
        []
    );

    // Builds the sweep's shaders and its picture of the page as the pointer
    // or focus comes to the button, so the turn plays whole frames.
    const warmUp = (control) => {
        if (!warm.current) warm.current = warmSweep(control, 'center');
    };

    const seeProjects = (control) => {
        cancel.current?.();
        cancel.current = sweepTo(control, {
            change: () => flushSync(() => onSelect('projects', { instant: true })),
            plain: () => onSelect('projects'),
        });
    };

    return (
        <section className="hero" id="top">
            <p className="hero-role">Agentic AI engineer, with the ML underneath</p>
            <h1 className="hero-name">Purvansh Sahu</h1>
            <p className="hero-lede">
                I build AI agents that plan, call tools, ask before they write anything, and check
                the result against the source. Underneath is the ML that keeps them honest:
                calibrated confidence, deterministic post-processing, and fallbacks for when a
                model or an API goes down.
            </p>

            <dl className="hero-facts">
                <div>
                    <dt>Now</dt>
                    <dd>ML research intern at IIT Madras, on drone flight log analysis</dd>
                </div>
                <div>
                    <dt>Studying</dt>
                    <dd>B.Sc. Computer Science, BITS Pilani, class of 2027</dd>
                </div>
                <div>
                    <dt>Based in</dt>
                    <dd>Bangalore</dd>
                </div>
            </dl>

            <div className="hero-actions">
                {large ? (
                    <GlassButton
                        size="lg"
                        material="tinted"
                        className="rounded-[14px] bg-[#232323] px-[22px] text-base font-medium text-white"
                        onClick={(e) => seeProjects(e.currentTarget)}
                        onPointerEnter={(e) => warmUp(e.currentTarget)}
                        onFocus={(e) => warmUp(e.currentTarget)}
                    >
                        See the projects
                    </GlassButton>
                ) : (
                    <button className="btn btn-primary" onClick={() => onSelect('projects')}>
                        See the projects
                    </button>
                )}
                {large ? (
                    // Faint mint glass on the link itself (asChild keeps it a mailto
                    // link). No sweep: it opens the mail app.
                    <GlassButton
                        asChild
                        size="lg"
                        material="tinted"
                        className="rounded-[14px] bg-[#f1fbf5] px-[22px] text-base font-medium text-[#232323] no-underline"
                    >
                        <a href="mailto:purvanshhsahu@gmail.com">Email me</a>
                    </GlassButton>
                ) : (
                    <a className="btn btn-quiet" href="mailto:purvanshhsahu@gmail.com">
                        Email me
                    </a>
                )}
            </div>
        </section>
    );
}

export default Hero;
