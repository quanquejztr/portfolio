import { useState } from 'react';
import './App.css';
import HomePage from './pages/homePage.js';
import AboutMe from './pages/aboutMe.js';
import Timeline from './components/Timeline';
import TechStack from './components/TechStack';
import BoardingPasses from './components/BoardingPasses';
import InterviewProcesses from './components/InterviewProcesses';
import MyProjects from './pages/myProjects.js';
import ContactMe from './pages/contactMe.js';
import UpWave from './img/wave-haikei-3.svg';
import usePortfolioMotion from './components/usePortfolioMotion';
import './redesign.css';
import { DisplayNameProvider, useDisplayName } from './components/DisplayName';

function Portfolio() {
  const { fullName } = useDisplayName();
  usePortfolioMotion();
  const [accessOpen, setAccessOpen] = useState(false);
  const [interviewsUnlocked, setInterviewsUnlocked] = useState(false);
  return (
    <>
      <HomePage />

      <main className="portfolio-body bg-darkBlue">
        <div id="about">
          <AboutMe />
        </div>
        <Timeline />
        <TechStack />
        <div id="projects">
          <MyProjects />
        </div>
        <BoardingPasses />
        <InterviewProcesses open={accessOpen} onClose={() => setAccessOpen(false)} unlocked={interviewsUnlocked} onUnlock={() => { setAccessOpen(false); setInterviewsUnlocked(true); }} />
      </main>
      <div className="portfolio-contact">
        <img src={UpWave} alt="" aria-hidden="true" className="section-wave" />
        <ContactMe />
      </div>
      <footer className="portfolio-footer">
        <div className="footer-identity"><span>{fullName}</span><button type="button" className="more-content-link" aria-haspopup={interviewsUnlocked ? undefined : 'dialog'} onClick={() => {
          if (interviewsUnlocked) document.querySelector('.interview-processes')?.scrollIntoView({ behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
          else setAccessOpen(true);
        }}>More content</button></div>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </>
  );
}

export default function App() { return <DisplayNameProvider><Portfolio /></DisplayNameProvider>; }
