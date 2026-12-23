import React, { useEffect, useRef, useState } from 'react';
import './motion.css';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export default function RescueMotion() {
  const videoRef = useRef(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [prefersReduced, setPrefersReduced] = useState(
    () => matchMedia(REDUCED_MOTION_QUERY).matches
  );

  // Reduced motion
  useEffect(() => {
    const preference = matchMedia(REDUCED_MOTION_QUERY);
    const handleChange = () => setPrefersReduced(preference.matches);

    preference.addEventListener('change', handleChange);
    return () => preference.removeEventListener('change', handleChange);
  }, []);

  // Playback sync
  useEffect(() => {
    const player = videoRef.current;
    if (!player) return;

    player.defaultMuted = true;
    player.muted = true;
    let isVisible = true;

    function syncPlayback() {
      if (!isVisible || document.hidden) {
        player.pause();
        return;
      }

      if (player.paused) {
        player.play().catch(() => {
          // Autoplay retry
        });
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      syncPlayback();
    });

    observer.observe(player);
    player.addEventListener('canplay', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
    document.addEventListener('pointerdown', syncPlayback, { passive: true });
    document.addEventListener('keydown', syncPlayback);
    window.addEventListener('pageshow', syncPlayback);
    syncPlayback();

    return () => {
      observer.disconnect();
      player.removeEventListener('canplay', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      document.removeEventListener('pointerdown', syncPlayback);
      document.removeEventListener('keydown', syncPlayback);
      window.removeEventListener('pageshow', syncPlayback);
      player.pause();
    };
  }, [hasFailed, prefersReduced]);

  return (
    <div className="ride" aria-hidden="true">
      {!hasFailed && !prefersReduced && (
        <video
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          controls={false}
          disablePictureInPicture
          preload="auto"
          poster="/road.webp"
          src="/recovery.mp4"
          onError={() => setHasFailed(true)}
        />
      )}
    </div>
  );
}
