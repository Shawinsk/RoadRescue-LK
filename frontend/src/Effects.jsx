import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

const BOOKING_STEPS = ['Pending', 'Contacted', 'Confirmed', 'Dispatched', 'Completed'];
const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Counter */

export function CountUp({
  value,
  format = n => Math.round(n).toLocaleString('en-US'),
  duration = 650
}) {
  const numeric = Number(value);
  const canAnimate = Number.isFinite(numeric);
  const [display, setDisplay] = useState(() =>
    canAnimate && !prefersReducedMotion() ? 0 : numeric
  );

  useEffect(() => {
    if (!canAnimate) return;
    if (prefersReducedMotion() || numeric === 0) {
      setDisplay(numeric);
      return;
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = now => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(numeric * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplay(numeric);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [numeric, duration, canAnimate]);

  return <>{canAnimate ? format(display) : value}</>;
}

/* Progress */

export function MatchBar({ score }) {
  const percent = Math.max(0, Math.min(100, Math.round(score || 0)));

  return (
    <div className="match-meter" title="60% proximity and 40% adjusted customer rating">
      <div className="match-track" aria-hidden="true">
        <span className="match-fill" style={{ '--pct': percent / 100 }} />
      </div>
      <small className="match-label">{percent}% match</small>
    </div>
  );
}

export function StepTrack({ status }) {
  if (status === 'Cancelled') {
    return (
      <div className="steptrack cancelled" role="status">
        <div className="step-cancel-badge">
          <span className="step-dot cancel" aria-hidden="true">×</span>
          <span>Booking cancelled</span>
        </div>
      </div>
    );
  }

  const activeIndex = Math.max(0, BOOKING_STEPS.indexOf(status));
  const fillRatio = activeIndex / (BOOKING_STEPS.length - 1);

  return (
    <div className="steptrack" aria-label={`Progress: ${status}`}>
      <div className="step-rail" aria-hidden="true">
        <span className="step-rail-fill" style={{ '--ratio': fillRatio }} />
      </div>
      <ol className="step-list">
        {BOOKING_STEPS.map((label, index) => {
          const stepState =
            index < activeIndex ? 'done' : index === activeIndex ? 'current' : 'todo';

          return (
            <li key={label} className={`step-item ${stepState}`}>
              <span className="step-dot" aria-hidden="true">
                {stepState === 'done' ? '✓' : index + 1}
              </span>
              <span className="step-name">{label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/* Rating */

export function StarPicker({ defaultValue = 5 }) {
  const [stars, setStars] = useState(defaultValue);
  const [hovered, setHovered] = useState(0);
  const displayed = hovered || stars;

  return (
    <div className="star-picker-wrap">
      <div
        className="star-picker"
        role="radiogroup"
        aria-label="Rating"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map(rating => (
          <button
            type="button"
            key={rating}
            role="radio"
            aria-checked={stars === rating}
            aria-label={`${rating} star${rating > 1 ? 's' : ''}`}
            className={'star-btn' + (rating <= displayed ? ' on' : '')}
            onMouseEnter={() => setHovered(rating)}
            onClick={() => setStars(rating)}
          >
            ★
          </button>
        ))}
        <span className="star-caption">{RATING_LABELS[displayed]}</span>
      </div>
      <input type="hidden" name="stars" value={stars} />
    </div>
  );
}

export function SuccessPulse({ title, subtitle }) {
  return (
    <div className="success-burst" role="status">
      <span className="success-ring" aria-hidden="true">
        <Icon name="check" size={26} />
      </span>
      <div>
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </div>
    </div>
  );
}

export function RouteBar({ trigger }) {
  const [animationKey, setAnimationKey] = useState(0);

  useEffect(() => {
    setAnimationKey(count => count + 1);
  }, [trigger]);

  if (!animationKey) return null;
  return <div key={animationKey} className="route-bar" aria-hidden="true" />;
}

/* Preloader */

export function LaunchIntro({ ready = true }) {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? 'done' : 'enter'));
  const hasStartedRef = useRef(false);
  const isMorphingRef = useRef(false);
  const timersRef = useRef([]);
  const flightRef = useRef(null);
  const sourceImgRef = useRef(null);
  const flyerImgRef = useRef(null);

  function clearTimers() {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }

  function startMorph() {
    if (isMorphingRef.current) return;
    isMorphingRef.current = true;
    clearTimers();

    const root = document.documentElement;
    root.classList.add('rr-reveal');

    requestAnimationFrame(() => {
      const sourceImg = sourceImgRef.current;
      const flyerImg = flyerImgRef.current;
      const targetImg = document.querySelector('.brand img');

      if (sourceImg && flyerImg && targetImg) {
        // Read first
        const sourceRect = sourceImg.getBoundingClientRect();
        const targetRect = targetImg.getBoundingClientRect();
        const deltaX =
          targetRect.left + targetRect.width / 2 - (sourceRect.left + sourceRect.width / 2);
        const deltaY =
          targetRect.top + targetRect.height / 2 - (sourceRect.top + sourceRect.height / 2);
        const scale = Math.max(0.2, targetRect.width / Math.max(1, sourceRect.width));

        flyerImg.style.left = `${sourceRect.left}px`;
        flyerImg.style.top = `${sourceRect.top}px`;
        flyerImg.style.width = `${sourceRect.width}px`;
        flyerImg.style.height = `${sourceRect.height}px`;
        flyerImg.style.opacity = '1';

        sourceImg.style.opacity = '0';
        targetImg.style.opacity = '0';

        flightRef.current = flyerImg.animate(
          [
            { opacity: 1, transform: 'translate3d(0,0,0) scale(1)', offset: 0 },
            { opacity: 1, transform: 'translate3d(0,-6px,0) scale(1.06)', offset: 0.14 },
            {
              opacity: 1,
              transform: `translate3d(${deltaX}px,${deltaY}px,0) scale(${scale})`,
              offset: 0.92
            },
            {
              opacity: 0,
              transform: `translate3d(${deltaX}px,${deltaY}px,0) scale(${scale})`,
              offset: 1
            }
          ],
          {
            duration: 1120,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
            fill: 'forwards'
          }
        );

        const revealTargetTimer = setTimeout(() => {
          targetImg.style.transition = 'opacity 220ms ease';
          targetImg.style.opacity = '1';
        }, 950);
        timersRef.current.push(revealTargetTimer);
      }

      setPhase('leave');

      const cleanupTimer = setTimeout(() => {
        if (targetImg) {
          targetImg.style.opacity = '';
          targetImg.style.transition = '';
        }
        root.classList.remove('rr-reveal');
        setPhase('done');
      }, 2250);
      timersRef.current.push(cleanupTimer);
    });
  }

  useEffect(() => {
    if (prefersReducedMotion()) return;
    if (!ready || hasStartedRef.current) return;
    hasStartedRef.current = true;

    const morphTimer = setTimeout(startMorph, 1450);
    timersRef.current.push(morphTimer);

    return () => {
      clearTimers();
      flightRef.current?.cancel();
      const targetImg = document.querySelector('.brand img');
      if (targetImg) {
        targetImg.style.opacity = '';
        targetImg.style.transition = '';
      }
      document.documentElement.classList.remove('rr-reveal');
    };
  }, [ready]);

  if (phase === 'done') return null;

  return (
    <div
      className={'launch-overlay' + (phase === 'leave' ? ' leaving' : '')}
      aria-hidden="true"
      onClick={startMorph}
    >
      <div className="launch-backdrop">
        <div className="launch-grid" />
      </div>

      <div className="launch-stage">
        <div className="launch-glow" />
        <div className="launch-emblem">
          <span className="launch-ring" />
          <span className="launch-ring delay" />
          <img ref={sourceImgRef} src="/rescue.svg" width="66" height="66" alt="" />
        </div>
        <div className="launch-wordmask">
          <div className="launch-word">
            RoadRescue<span>LK</span>
          </div>
        </div>
        <div className="launch-sub">
          <i />
          <span>Roadside assistance · Sri Lanka</span>
        </div>
        <div className="launch-track">
          <span className="launch-bar" />
        </div>
      </div>

      <img ref={flyerImgRef} className="launch-flyer" src="/rescue.svg" alt="" />
    </div>
  );
}
