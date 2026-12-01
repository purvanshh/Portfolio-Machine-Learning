import React from 'react';
import { smoothScrollToTop } from '../lib/smoothScroll';

function Footer() {
    const handleBackToTop = (e) => {
        e.preventDefault();
        smoothScrollToTop(500);
    };

    return (
        <footer className="footer">
            <p>© {new Date().getFullYear()} Purvansh Sahu</p>
            <a className="text-link" href="#top" onClick={handleBackToTop}>Back to top</a>
        </footer>
    );
}

export default Footer;
