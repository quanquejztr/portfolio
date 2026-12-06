import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import './App.css';
import GraduationLoading from './pages/GraduationLoading';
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

const Graduation = lazy(() => import('./pages/Graduation'));
const GraduationAdmin = lazy(() => import('./pages/GraduationAdmin'));

function Portfolio({ onGraduationClick }) {
  const { fullName } = useDisplayName();
  usePortfolioMotion();
  const [accessOpen, setAccessOpen] = useState(false);
  const [interviewsUnlocked, setInterviewsUnlocked] = useState(false);
  return (
    <>
      <HomePage onGraduationClick={onGraduationClick} />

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

const currentPath = () => window.location.pathname.replace(/\/+$/, '').toLowerCase();

export default function App() {
  const [pathname, setPathname] = useState(currentPath);
  const [flight, setFlight] = useState(null);
  const flightTimer = useRef(null);
  const transitioning = useRef(false);
  useEffect(() => {
    const onPopState = () => {
      clearTimeout(flightTimer.current);
      transitioning.current = false;
      setFlight(null);
      setPathname(currentPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => { clearTimeout(flightTimer.current); window.removeEventListener('popstate', onPopState); };
  }, []);
  const navigateToGraduation = () => {
    window.history.pushState({}, '', '/graduation');
    setPathname('/graduation');
    window.scrollTo(0, 0);
  };
  const onGraduationClick = event => {
    // Preserve normal new-tab and modified-click link behavior.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (transitioning.current) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { navigateToGraduation(); return; }
    transitioning.current = true;
    const rect = event.currentTarget.getBoundingClientRect();
    setFlight({ phase:'departing', x:rect.left + rect.width / 2, y:rect.top + rect.height / 2 });
    // Fetch the page chunk while the plane is departing.
    import('./pages/Graduation').catch(() => {});
    flightTimer.current = setTimeout(() => {
      navigateToGraduation();
      setFlight(previous => ({ ...previous, phase:'arriving' }));
      flightTimer.current = setTimeout(() => {
        setFlight(null);
        transitioning.current = false;
      }, 1100);
    }, 700);
  };
  return <>
    {pathname === '/graduation/admin'
      ? <Suspense fallback={<GraduationLoading />}><GraduationAdmin /></Suspense>
      : pathname === '/graduation'
      ? <Suspense fallback={<GraduationLoading />}><Graduation /></Suspense>
      : <DisplayNameProvider><Portfolio onGraduationClick={onGraduationClick} /></DisplayNameProvider>}
    {flight && <svg key={flight.phase} className={`graduation-flight is-${flight.phase}`} style={{'--flight-x':`${flight.x}px`,'--flight-y':`${flight.y}px`}} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M1 8h1l2 3 6-1-3-8h3l6 8 7 1v2l-7 1-6 8H7l3-8-6-1-2 3H1l1-4z" />
    </svg>}
  </>;
}
