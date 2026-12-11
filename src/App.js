import { useState, useCallback, useEffect } from 'react';
import './App.css';
import {
  Hero,
  SelectedWork,
  Experience,
  Proficiencies,
  Education,
  Projects,
  Demos,
  SystemDesign,
  Contact,
  Footer,
  Intro,
} from './components';
import TabNav, { tabs } from './components/TabNav';
import { demos } from './components/Demos';
import { smoothScrollToTop } from './lib/smoothScroll';

// The address bar carries the tab, so a page can be shared directly:
// #projects, #demos, or #demos/nexora to open a film straight away.
function readHash() {
  const [tab, sub] = window.location.hash.replace(/^#\/?/, '').split('/');
  const known = tabs.some((t) => t.id === tab);
  return {
    tab: known ? tab : 'about',
    film: known && tab === 'demos' && demos.some((d) => d.id === sub) ? sub : null,
  };
}

function writeHash(tab, film) {
  const { pathname, search } = window.location;
  const hash = tab === 'about' ? '' : `#${tab}${film ? `/${film}` : ''}`;
  if (hash !== window.location.hash) {
    window.history.replaceState(null, '', `${pathname}${search}${hash}`);
  }
}

function App() {
  const [{ tab: activeTab, film }, setRoute] = useState(readHash);

  useEffect(() => {
    const onHash = () => {
      // In-page anchors such as the skip link (#main) are not routes.
      const raw = window.location.hash.replace(/^#\/?/, '').split('/')[0];
      if (raw && !tabs.some((t) => t.id === raw)) return;
      setRoute(readHash());
      smoothScrollToTop(500);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    writeHash(activeTab, film);
  }, [activeTab, film]);

  // `instant`: a page sweep (the footer's links) turns the page behind its
  // wave, so the new tab is already at its top when the wave uncovers it.
  const selectTab = useCallback((id, { instant = false } = {}) => {
    setRoute({ tab: id, film: null });
    if (instant) window.scrollTo(0, 0);
    else smoothScrollToTop(500);
  }, []);

  const playFilm = useCallback((id) => setRoute({ tab: 'demos', film: id }), []);
  const closeFilm = useCallback(() => setRoute({ tab: 'demos', film: null }), []);

  return (
    <>
      <Intro />
      <a className="skip-link" href="#main">Skip to content</a>
      <TabNav activeTab={activeTab} onSelect={selectTab} />
      <div className="portfolio">
        <main id="main" className="tab-panels" tabIndex={-1}>
          {activeTab === 'about' && (
            <div className="tab-panel" key="about">
              <Hero onSelect={selectTab} />
              <SelectedWork onSelect={selectTab} />
              <Experience />
              <Education />
            </div>
          )}
          {activeTab === 'projects' && (
            <div className="tab-panel" key="projects">
              <Projects />
            </div>
          )}
          {activeTab === 'demos' && (
            <div className="tab-panel" key="demos">
              <Demos playing={film} onPlay={playFilm} onClose={closeFilm} />
            </div>
          )}
          {activeTab === 'system-design' && (
            <div className="tab-panel" key="system-design">
              <SystemDesign />
            </div>
          )}
          {activeTab === 'skills' && (
            <div className="tab-panel" key="skills">
              <Proficiencies />
            </div>
          )}
          {activeTab === 'contact' && (
            <div className="tab-panel" key="contact">
              <Contact />
            </div>
          )}
        </main>
      </div>
      <Footer onSelect={selectTab} />
    </>
  );
}

export default App;
