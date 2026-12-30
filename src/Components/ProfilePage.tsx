import { useEffect, useRef } from 'react';
import { animate, stagger, createTimeline } from 'animejs';
import { Link } from '@tanstack/react-router';
import { usePageTitle } from '../hooks/usePageTitle';
import ResumeSplitButton from './ResumeSplitButton';

const fullName = 'Howard Sun';

const experience = [
  {
    company: 'Swell',
    role: 'Software Engineer',
    dates: '2023–2025',
    highlights: [
      'Added a Content Security Policy to help block cross-site scripting and code injection',
      'Moved legacy Redux to Redux Toolkit with type-safe hooks',
      'Raised overall test coverage by 15%',
    ],
  },
  {
    company: 'Mission Coders',
    role: 'Co-Founder & Software Engineer',
    dates: '2018–2022',
    highlights: [
      "Led a six-member team that shipped a children's coding platform 5 weeks early",
      'Moved hosting from a single on-premise server to AWS, cutting resource overhead by 40%',
    ],
  },
  {
    company: 'Quark Virtual Services',
    role: 'Co-Founder & Infrastructure Engineer',
    dates: '2013–2022',
    highlights: [
      'Automated server setup with Ansible and Puppet, cutting deployment time by 15%',
    ],
  },
];

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function ProfilePage() {
  const nameContainerRef = useRef<HTMLHeadingElement>(null);
  usePageTitle('Howard Sun — Portfolio');

  useEffect(() => {
    const nameEl = nameContainerRef.current;
    if (!nameEl || prefersReducedMotion()) {
      document.querySelector('.profile-info')?.classList.add('is-visible');
      document.querySelector('.social-links')?.classList.add('is-visible');
      document.querySelector('.portfolio-built-note')?.classList.add('is-visible');
      return;
    }

    const letters = Array.from(nameEl.querySelectorAll('.letter'));
    const cleanups: Array<() => void> = [];
    const timeline = createTimeline();

    timeline.add(letters, {
      scale: [0, 1],
      duration: 1500,
      delay: stagger(100),
      ease: 'outElastic(1, .8)',
    });

    timeline.add(
      '.profile-info',
      {
        opacity: [0, 1],
        translateY: [30, 0],
        duration: 800,
        ease: 'outQuad',
      },
      '-=500',
    );

    timeline.add(
      '.social-links',
      {
        opacity: [0, 1],
        translateY: [20, 0],
        duration: 600,
        ease: 'outQuad',
      },
      '-=400',
    );

    timeline.add(
      '.portfolio-built-note',
      {
        opacity: [0, 1],
        translateY: [12, 0],
        duration: 450,
        ease: 'outQuad',
      },
      '-=250',
    );

    letters.forEach((span) => {
      const onEnter = () => {
        animate(span, {
          translateY: -20,
          rotateY: '1turn',
          scale: 1.2,
          duration: 600,
          ease: 'outElastic(1, .8)',
        });
      };
      const onLeave = () => {
        animate(span, {
          translateY: 0,
          rotateY: 0,
          scale: 1,
          duration: 400,
          ease: 'outQuad',
        });
      };
      span.addEventListener('mouseenter', onEnter);
      span.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        span.removeEventListener('mouseenter', onEnter);
        span.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((cleanup) => cleanup());
  }, []);

  function handleNameClick() {
    if (prefersReducedMotion()) return;
    animate('.letter', {
      scale: [1, 1.3, 1],
      rotateY: '+=180',
      duration: 1000,
      delay: stagger(50),
      ease: 'inOutQuad',
    });
  }

  return (
    <main id="main-content" className="profile-container" tabIndex={-1}>
      <h1 ref={nameContainerRef} className="name-container" aria-label={fullName}>
        <button
          className="name-button"
          type="button"
          onClick={handleNameClick}
          aria-label="Animate Howard Sun name"
        >
          {fullName.split('').map((char, idx) =>
            char === ' ' ? (
              <span className="space" key={idx} aria-hidden="true">
                {' '}
              </span>
            ) : (
              <span className="letter" key={idx} aria-hidden="true">
                {char}
              </span>
            ),
          )}
        </button>
      </h1>
      <section className="profile-info" aria-labelledby="profile-title">
        <h2 id="profile-title" className="title">
          Full-Stack Software Engineer | TypeScript, React, Node.js | Security, Testing & Reliable
          Systems
        </h2>
        <p className="bio">
          I work across the stack in TypeScript, React, and Node.js, with a focus on code quality,
          test coverage, and systems that are easy for other engineers to maintain. I've been on
          both the contributor side and the founding side. I led a six-member team at Mission
          Coders, shipping a kids' coding platform 5 weeks ahead of schedule.
        </p>
        <p className="bio">
          I'm currently learning AI engineering: RAG, LLM integrations, and vector search.
        </p>
        <p className="bio open-to">
          Open to full-stack, frontend, and backend roles (TypeScript/Node), and growing into AI
          engineering.
        </p>
      </section>
      <div className="social-links" aria-label="Primary actions">
        <Link className="social-link" to="/project">
          View Projects
        </Link>
        <Link className="social-link" to="/techstack">
          Tech Stack
        </Link>
        <ResumeSplitButton />
        <Link className="social-link" to="/contact">
          Contact
        </Link>
      </div>
      <section className="experience" aria-labelledby="experience-title">
        <h2 id="experience-title" className="title">
          Experience
        </h2>
        {experience.map((job) => (
          <article key={job.company} className="experience-item">
            <h3>{job.company}</h3>
            <p className="project-role">
              {job.role} · {job.dates}
            </p>
            <ul>
              {job.highlights.map((highlight) => (
                <li key={highlight}>{highlight}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <aside className="portfolio-built-note" aria-label="Portfolio technology note">
        This portfolio is a working project built with the same stack I use to ship software: React
        19, TypeScript, Vite, TanStack Router, Three.js, anime.js, GitHub Actions, AWS S3, and
        CloudFront.
      </aside>
    </main>
  );
}
