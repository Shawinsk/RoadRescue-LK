import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import Customer from './Customer';
import Admin from './Admin';
import { RouteBar, LaunchIntro } from './Effects';
import { api, go, Brand, Form, Field, useData } from './shared';
import './app.css';
import './rescue.css';
import './customer.css';
import './motion.css';
import motion from './motion.json';

function AdminLogin({ onSignedIn, shouldRedirect }) {
  async function handleLogin(credentials) {
    await api('login', credentials);
    onSignedIn();
    if (shouldRedirect) go('/admin');
  }

  return (
    <article className="narrow">
      <Brand />
      <h1>Admin sign in</h1>
      <small>Use the password printed in your local server terminal.</small>
      <Form submit="Sign in" save={handleLogin}>
        <Field name="password" label="Password" type="password" autoComplete="current-password" />
      </Form>
    </article>
  );
}

function App() {
  const [url, setUrl] = useState(location.href);
  const [toast, setToast] = useState({ message: '', id: 0 });
  const isFirstRoute = useRef(true);
  const { pathname: path } = new URL(url);

  const initQuery = useData('init', {});
  const config = initQuery.data;

  // Global events
  useEffect(() => {
    let dismissTimer;

    function handleNotice(event) {
      clearTimeout(dismissTimer);
      setToast(current => ({ message: event.detail, id: current.id + 1 }));
      dismissTimer = setTimeout(() => {
        setToast(current => ({ ...current, message: '' }));
      }, 3500);
    }

    function handleNavigate() {
      setUrl(location.href);
      window.scrollTo(0, 0);
    }

    function handleRejection(event) {
      handleNotice({ detail: event.reason?.message || 'Request failed' });
    }

    window.addEventListener('notice', handleNotice);
    window.addEventListener('popstate', handleNavigate);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('notice', handleNotice);
      window.removeEventListener('popstate', handleNavigate);
      window.removeEventListener('unhandledrejection', handleRejection);
      clearTimeout(dismissTimer);
    };
  }, []);

  // Route motion
  useEffect(() => {
    if (!config) return;
    if (isFirstRoute.current) {
      isFirstRoute.current = false;
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const distance = motion.distance === 'standard' ? 14 : 7;
    const offset = distance * (motion.direction === 'up' ? 1 : -1);
    const elements = document.querySelectorAll(
      '.hero > :not(.ride):not(.hero-glow):not(.hero-roadline), .chips > button, .finder, .narrow'
    );

    const animations = Array.from(elements, (node, index) =>
      node.animate(
        [
          { opacity: 0, transform: `translateY(${offset}px)` },
          { opacity: 1, transform: 'translateY(0)' }
        ],
        {
          duration: motion.duration,
          delay: Math.min(index * motion.stagger, 260),
          fill: 'backwards',
          easing: 'cubic-bezier(.2,.8,.3,1)'
        }
      )
    );

    return () => animations.forEach(animation => animation.cancel());
  }, [url, Boolean(config)]);

  const isAdminRoute = path.startsWith('/admin');
  const needsSignIn = !config?.admin || path === '/admin/login';

  return (
    <>
      <LaunchIntro ready={Boolean(config || initQuery.error)} />
      {!isFirstRoute.current && <RouteBar trigger={url} />}

      {!config ? (
        <div className="boot-canvas" aria-hidden="true" />
      ) : isAdminRoute ? (
        needsSignIn ? (
          <AdminLogin
            onSignedIn={initQuery.refresh}
            shouldRedirect={path === '/admin/login'}
          />
        ) : (
          <Admin path={path} url={url} cfg={config} reload={initQuery.refresh} />
        )
      ) : (
        <Customer path={path} cfg={config} />
      )}

      {toast.message && (
        <div key={toast.id} role="status" className="toast">
          {toast.message}
          <span className="toast-progress" aria-hidden="true" />
        </div>
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
