import { useState, useCallback } from 'react';
import './App.css';
import {
  Hero,
  SelectedWork,
  Experience,
  Proficiencies,
  Education,
  Projects,
  SystemDesign,
  Contact,
  Footer,
} from './components';
import TabNav from './components/TabNav';
import { smoothScrollToTop } from './lib/smoothScroll';

function App() {
  const [activeTab, setActiveTab] = useState('about');

  const selectTab = useCallback((id) => {
    setActiveTab(id);
    smoothScrollToTop(500);
  }, []);

  return (
    <>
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
