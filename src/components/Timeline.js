import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import HoaLuLogo from '../img/school-logos/hoa-lu.png';
import ThuDucLogo from '../img/school-logos/thu-duc.png';
import UsfSeal from '../img/school-logos/usf-seal.png';
import FptLogo from '../img/company-logos/fpt.png';
import OpswatLogo from '../img/company-logos/opswat.svg';
import AppleLogo from '../img/company-logos/apple.svg';
import useHorizontalWheel from './useHorizontalWheel';
import ExperienceTechStack from './ExperienceTechStack';
import GpaHonor from './GpaHonor';

const milestones = [
  { date: '2004', title: 'Born', note: 'Ho Chi Minh City, Vietnam' },
  { date: '2006–2010', title: 'Kindergarten', note: 'Ho Chi Minh City, Vietnam' },
  { date: '2010–2015', title: 'Elementary school', note: 'Ho Chi Minh City, Vietnam' },
  { date: '2015–2019', title: 'Hoa Lư Secondary School', note: 'Ho Chi Minh City, Vietnam', schoolLogo: HoaLuLogo },
  { date: '2019–2022', title: 'Thủ Đức High School', note: 'Ho Chi Minh City, Vietnam', schoolLogo: ThuDucLogo },
  { date: '2022–2026', title: 'University of South Florida', note: "Bachelor's of Science in Computer Science", undergraduate: true, schoolLogo: UsfSeal },
  { date: 'Jun–Sep 2025', fullDate: 'June 2025 – September 2025', title: 'FPT Software', note: 'Internship', undergraduate: true, company: true, companyLogo: FptLogo },
  { date: 'Sep–Dec 2025', fullDate: 'September 2025 – December 2025', title: 'OPSWAT Inc', note: 'Internship', undergraduate: true, company: true, companyLogo: OpswatLogo },
  { date: 'May–Aug 2026', fullDate: 'May 2026 – August 2026', title: 'Apple Inc', note: 'Internship', undergraduate: true, company: true, companyLogo: AppleLogo },
].reverse();

const experienceDetails = {
  'Thủ Đức High School': {
    role: 'High school',
    description: 'N/A',
  },
  'University of South Florida': {
    role: "Bachelor's of Science in Computer Science",
    gpa: '3.7',
    honor: 'Magna Cum Laude',
    coursework: 'Operating Systems, Analysis of Algorithms, Data Structures & Algorithms, Software System Development, Discrete Structures, Computer Architecture, Computer Logic & Design, Probability & Statistics, Linear Systems, Computer Networks.',
  },
  'FPT Software': {
    role: 'Internship',
    team: 'Patient Insights Analysis',
    partner: 'In partnership with NRC Health',
    description: 'During my internship at FPT Software, I worked on Patient Insights Analysis in partnership with NRC Health.',
  },
  'OPSWAT Inc': {
    role: 'Internship',
    team: 'MetaDefender Endpoint SDK',
    description: 'I built an automated security-compliance data platform that normalizes fragmented threat feeds into an event-driven DuckDB data lakehouse, enabling real-time natural language querying across vulnerabilities and patches. The system features a background Java file watcher for zero-downtime hot-swapping of incoming datasets and an AI-powered dashboard for security analysts.',
    technologies: 'Next.js, TypeScript, Python (FastAPI, LangChain), DuckDB, Apache Parquet, Java (WatchService), PostgreSQL, Zstandard.',
  },
  'Apple Inc': {
    role: 'Software Engineering Intern',
    team: 'Streaming Media Ecosystem Tech',
    description: 'At Apple, I built an agentic root-cause analysis system that diagnoses failed PR checks and proposes fixes automatically, saving engineers from manually digging through logs and code with a coworker. I also built a repository-agnostic FastMCP server that brings live merge-gate status into coding agents.',
    technologies: 'Python, Airflow, FastMCP, Pydantic AI, Kubernetes, Bitbucket API.',
  },
};

export default function Timeline() {
  const [selected, setSelected] = useState(0);
  const [experienceIndex, setExperienceIndex] = useState(0);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [overview, setOverview] = useState(false);
  const overviewRef = useRef(false);
  const enterOverviewAt = useRef(3);
  const snapTimer = useRef(null);
  const overviewLayout = useRef(null);
  const overviewAnimations = useRef([]);
  useEffect(() => () => overviewAnimations.current.forEach(animation => animation.cancel()), []);
  const cancelSnap = () => window.clearTimeout(snapTimer.current);
  useEffect(() => () => window.clearTimeout(snapTimer.current), []);
  const detailPanel = useRef(null);
  const wasDetailsOpen = useRef(false);
  const company = milestones[experienceIndex];
  const experience = experienceDetails[company.title];
  const track = useRef(null);
  const wheelArea = useRef(null);
  const cancelWheel = useHorizontalWheel(wheelArea, track);
  const stops = useRef([]);
  const [edges, setEdges] = useState({ start: true, end: false });
  const updateEdges = () => {
    const viewport = track.current;
    if (!viewport) return;
    const start = viewport.scrollLeft <= 2;
    const end = viewport.scrollLeft + viewport.clientWidth >= viewport.scrollWidth - 2;
    setEdges(previous => previous.start === start && previous.end === end ? previous : { start, end });
  };
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const openOverview = (index = 3) => {
    cancelSnap();
    cancelWheel.current();
    enterOverviewAt.current = index;
    overviewLayout.current = stops.current.slice(0, 4).map(stop =>
      [...stop.querySelectorAll('.timeline-years, .timeline-node, .timeline-label, .timeline-note')].map(node => ({ node, rect: node.getBoundingClientRect() }))
    );
    overviewRef.current = true;
    setSelected(index);
    setOverview(true);
  };
  const followTimeline = () => {
    const viewport = track.current;
    updateEdges();
    cancelSnap();
    if (overviewRef.current || !viewport?.clientWidth) return;
    const progress = viewport.scrollLeft / viewport.clientWidth;
    setSelected(Math.min(3, Math.round(progress)));
    // Start gathering as soon as the visitor leaves FPT, while USF is
    // still entering from the right; never give USF a separate solo stop.
    if (progress >= 2.02) openOverview();
    else snapTimer.current = window.setTimeout(() => {
      const next = Math.min(3, Math.round(viewport.scrollLeft / viewport.clientWidth));
      if (next >= 3) { openOverview(); return; }
      const left = next * viewport.clientWidth;
      if (Math.abs(viewport.scrollLeft - left) > 1) {
        cancelWheel.current();
        viewport.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' });
      }
    }, 180);
  };
  useLayoutEffect(() => {
    const viewport = track.current;
    const measure = () => {
      viewport.style.setProperty('--timeline-page-width', `${viewport.clientWidth}px`);
      updateEdges();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    observer.observe(viewport.firstElementChild);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const viewport = track.current;
    if (!overview) { viewport.scrollLeft = 0; updateEdges(); return; }
    const frame = viewport.getBoundingClientRect();
    const target = stops.current[enterOverviewAt.current].getBoundingClientRect();
    // On wide screens the three internships and USF fit together. On small
    // screens keep USF visible, with the internships immediately to its left.
    viewport.scrollLeft = Math.max(0, viewport.scrollLeft + target.right - frame.right);
    updateEdges();
    if (!reducedMotion() && overviewLayout.current) {
      overviewAnimations.current.forEach(animation => animation.cancel());
      overviewAnimations.current = [];
      overviewLayout.current.forEach((parts, index) => parts.forEach(({ node, rect: before }) => {
        if (!node.animate) return;
        const after = node.getBoundingClientRect();
        const beforeCenter = before.left + before.width / 2;
        const afterCenter = after.left + after.width / 2;
        // Bring offscreen internships in from the left without waiting for their
        // previous full-page positions to travel several screens.
        const x = Math.max(-frame.width, beforeCenter - afterCenter);
        const y = before.top + before.height / 2 - after.top - after.height / 2;
        const scale = after.height ? before.height / after.height : 1;
        const restingTransform = getComputedStyle(node).transform;
        const rest = restingTransform === 'none' ? '' : restingTransform;
        overviewAnimations.current.push(node.animate([
          { transform: `translate(${x}px, ${y}px) scale(${scale}) ${rest}` },
          { transform: `translate(0, 0) scale(1) ${rest}` },
        ], { duration: 1000, delay: index < 3 ? index * 50 : 0, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' }));
      }));
    }
    overviewLayout.current = null;
  }, [overview]);
  const reveal = index => {
    cancelSnap();
    cancelWheel.current();
    if (!overviewRef.current && index >= 3) { openOverview(index); return; }
    const viewport = track.current;
    const item = stops.current[index];
    const frame = viewport.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    if (!overviewRef.current || rect.left < frame.left || rect.right > frame.right) {
      viewport.scrollTo({ left: viewport.scrollLeft + rect.left - frame.left - (frame.width - rect.width) / 2,
        behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
  };
  const closeDetails = () => {
    setDetailsOpen(false);
  };
  const selectMilestone = index => {
    cancelSnap();
    overviewAnimations.current.forEach(animation => animation.cancel());
    setSelected(index);
    reveal(index);
    if (experienceDetails[milestones[index].title]) {
      setExperienceIndex(index);
      setDetailsOpen(open => !(open && experienceIndex === index));
    } else setDetailsOpen(false);
  };
  useEffect(() => {
    if (detailsOpen) {
      detailPanel.current?.querySelector('button')?.focus({ preventScroll: true });
      detailPanel.current?.scrollIntoView?.({ block: 'nearest', behavior: reducedMotion() ? 'instant' : 'smooth' });
    } else if (wasDetailsOpen.current) {
      stops.current[experienceIndex]?.focus({ preventScroll: true });
    }
    wasDetailsOpen.current = detailsOpen;
  }, [detailsOpen, experienceIndex]);
  const scrollGallery = direction => {
    cancelSnap();
    cancelWheel.current();
    const viewport = track.current;
    if (!overviewRef.current && direction > 0 && Math.round(viewport.scrollLeft / viewport.clientWidth) >= 2) {
      openOverview();
      return;
    }
    const left = overviewRef.current
      ? viewport.scrollLeft + direction * viewport.clientWidth * .7
      : Math.max(0, Math.min(3, Math.round(viewport.scrollLeft / viewport.clientWidth) + direction)) * viewport.clientWidth;
    viewport.scrollTo({ left,
      behavior: reducedMotion() ? 'auto' : 'smooth' });
  };
  const navigate = (event, index) => {
    let next;
    if (event.key === 'ArrowRight') next = Math.min(milestones.length - 1, index + 1);
    if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = milestones.length - 1;
    if (next !== undefined) {
      event.preventDefault();
      setSelected(next);
      stops.current[next].focus({ preventScroll: true });
      reveal(next);
    }
  };
  return (
    <section id="timeline" className={`timeline-section ${overview ? 'is-overview' : 'is-spotlight'}${detailsOpen ? ' has-experience-details' : ''}`} aria-labelledby="timeline-heading"
      onKeyDown={event => { if (event.key === 'Escape' && detailsOpen) { event.stopPropagation(); closeDetails(); } }}>
      <header className="timeline-section-heading">
        <h2 id="timeline-heading" className="timeline-heading font-archivo">EDUCATION &amp; EXPERIENCES</h2>
        <span className="timeline-explore-hint" aria-hidden="true">Click to explore</span>
      </header>
      <div className={`timeline-experience-reveal${detailsOpen ? ' is-open' : ''}`} aria-hidden={!detailsOpen} inert={!detailsOpen}>
        <div className="timeline-experience-clip">
          <article ref={detailPanel} id="timeline-experience-details" className="timeline-experience-panel" aria-labelledby="timeline-experience-company">
            <button type="button" className="timeline-experience-close" aria-label="Back to timeline" onClick={closeDetails}>Back</button>
            <div className="timeline-experience-identity">
              <img className={`timeline-experience-logo${company.companyLogo === AppleLogo ? ' is-apple' : ''}${company.schoolLogo ? ' is-school' : ''}`} src={company.companyLogo || company.schoolLogo} alt={`${company.title} logo`} />
              <h3 id="timeline-experience-company">{company.title}</h3>
              <p className="timeline-experience-role">{experience.role}</p>
              <p className="timeline-experience-date">{company.fullDate || company.date}</p>
              {experience.team && <p className="timeline-experience-team">{experience.team}</p>}
              {experience.partner && <p className="timeline-experience-team">{experience.partner}</p>}
            </div>
            <div className="timeline-experience-description">
              <h4>Description</h4>
              {experience.gpa && <p className="timeline-experience-gpa"><strong>GPA:</strong>{' '}<GpaHonor gpa={experience.gpa} honor={experience.honor} /></p>}
              {experience.description && <p>{experience.description}</p>}
              {experience.coursework && <p className="timeline-experience-stack"><strong>Coursework:</strong> {experience.coursework}</p>}
              {experience.technologies && <ExperienceTechStack company={company.title} />}
            </div>
          </article>
        </div>
      </div>
      <div className={`timeline-gallery-reveal${detailsOpen ? ' is-hidden' : ''}`} aria-hidden={detailsOpen} inert={detailsOpen}>
        <div className="timeline-gallery-clip">
      <div ref={wheelArea} className="gallery-wheel-area timeline-wheel-area">
        <div data-ui="interactive-timeline" ref={track} className="timeline-scroll" onScroll={followTimeline} role="region" aria-label="Horizontal life timeline">
          <ol className="timeline-track">
            {milestones.map((item, index) => (
              <li key={item.title} className={`${item.undergraduate ? 'timeline-undergraduate' : ''} ${item.schoolLogo ? 'timeline-school' : ''}`}>
                <button ref={node => { stops.current[index] = node; }} type="button"
                  className={`timeline-stop ${index === selected ? 'is-selected' : ''}`}
                  aria-pressed={selected === index} aria-expanded={experienceDetails[item.title] ? detailsOpen && experienceIndex === index : undefined}
                  aria-controls={experienceDetails[item.title] ? 'timeline-experience-details' : undefined} aria-label={`${item.fullDate || item.date}: ${item.title}. ${item.note}`}
                  onClick={() => selectMilestone(index)} onKeyDown={event => navigate(event, index)}>
                  <span className="timeline-years" title={item.fullDate}>{item.date}</span>
                  <span className={`timeline-node ${item.company ? 'timeline-company-node' : ''} ${item.schoolLogo ? 'timeline-school-node' : ''} ${item.companyLogo === AppleLogo ? 'timeline-apple-node' : ''}`} aria-hidden="true">
                    {item.schoolLogo || item.companyLogo ? <img src={item.schoolLogo || item.companyLogo} alt="" loading="lazy" /> : <span />}
                  </span>
                  <span className="timeline-label">{item.title}</span>
                  <span className="timeline-note">{item.note}</span>
                </button>
              </li>
            ))}
            <li className="timeline-continuation" aria-hidden="true" />
          </ol>
        </div>
      </div>
      <div className="timeline-gallery-footer">
        <div className="timeline-gallery-controls">
          <button type="button" aria-label="Scroll timeline left" disabled={edges.start} onClick={() => scrollGallery(-1)}>←</button>
          <button type="button" aria-label="Scroll timeline right" disabled={edges.end} onClick={() => scrollGallery(1)}>→</button>
        </div>
      </div>
        </div>
      </div>
    </section>
  );
}
