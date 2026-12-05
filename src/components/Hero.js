import React from 'react';

function Hero({ onSelect }) {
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
                <button className="btn btn-primary" onClick={() => onSelect('projects')}>
                    See the projects
                </button>
                <a className="btn btn-quiet" href="mailto:purvanshhsahu@gmail.com">
                    Email me
                </a>
            </div>
        </section>
    );
}

export default Hero;
