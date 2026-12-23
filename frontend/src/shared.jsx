import React, { useEffect, useRef, useState } from 'react';
import Icon from './Icon';

/* Helpers */

export const money = amountInCents =>
  amountInCents == null
    ? '—'
    : 'LKR ' + (amountInCents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

export const code = id => 'RR-' + String(id).padStart(5, '0');

export const time = timestamp =>
  new Date(timestamp).toLocaleString('en-GB', {
    timeZone: 'Asia/Colombo',
    dateStyle: 'medium',
    timeStyle: 'short'
  });

export const notify = message => {
  window.dispatchEvent(new CustomEvent('notice', { detail: message }));
};

export function go(url) {
  history.pushState({}, '', url);
  window.dispatchEvent(new Event('popstate'));
}

export function copy(text) {
  navigator.clipboard
    .writeText(text)
    .then(() => notify('Copied to clipboard'))
    .catch(() => notify('Copy the link from your browser.'));
}

/* API */

export async function api(path, data = {}) {
  const response = await fetch('/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  const payload = await response.json();

  if (!response.ok) {
    if (response.status === 401 && path !== 'login') {
      go('/admin/login');
    }
    throw Error(payload.error);
  }

  return payload;
}

export function useData(path, params, interval = 0, refreshKey = null) {
  const [result, setResult] = useState({});
  const [revision, bumpRevision] = useState(0);
  const requestKey = JSON.stringify([path, params]);

  useEffect(() => {
    let isMounted = true;

    const loadData = () => {
      api(path, params)
        .then(data => {
          if (isMounted) setResult({ data, key: requestKey });
        })
        .catch(err => {
          if (isMounted) setResult({ error: err.message, key: requestKey });
        });
    };

    loadData();
    const timer = interval ? setInterval(loadData, interval) : null;

    return () => {
      isMounted = false;
      clearInterval(timer);
    };
  }, [requestKey, revision, interval, refreshKey]);

  // Ignore stale
  const current = result.key === requestKey ? result : {};
  return {
    ...current,
    refresh: () => bumpRevision(count => count + 1)
  };
}

/* UI */

export function Link({ to, children, ...props }) {
  function handleClick(event) {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    go(to);
  }

  return (
    <a {...props} href={to} onClick={handleClick}>
      {children}
    </a>
  );
}

export function Brand() {
  return (
    <Link to="/" className="brand">
      <img width="35" height="35" src="/rescue.svg" alt="" />
      RoadRescue<sup>LK</sup>
    </Link>
  );
}

export function Maps({ p }) {
  const href = `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return (
    <a target="_blank" rel="noreferrer" href={href}>
      Google Maps ↗
    </a>
  );
}

export function Call({ p }) {
  if (!p.phone) {
    return (
      <button
        className="light"
        type="button"
        onClick={() => notify('Calling is disabled. You can still book online.')}
      >
        <Icon name="phone" />
        {p.demo ? 'Call · demo' : 'Calls off'}
      </button>
    );
  }

  return (
    <a className="btn light" href={'tel:' + p.phone}>
      <Icon name="phone" />
      Call now
    </a>
  );
}

export function Badge({ children }) {
  return <span className={'badge ' + children}>{children}</span>;
}

export function Waiting({ error, refresh }) {
  if (error) {
    return (
      <div role="alert">
        {error} <button onClick={refresh}>Retry</button>
      </div>
    );
  }
  return <p role="status">Loading…</p>;
}

/* Forms */

export function Field({ label, name, value, type = 'text', ...attrs }) {
  return (
    <label>
      {label}
      <input name={name} type={type} defaultValue={value} required {...attrs} />
    </label>
  );
}

export function Form({ save, children, submit = 'Save', className = '' }) {
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;

    const formData = new FormData(event.currentTarget);
    setIsBusy(true);
    setErrorMessage('');

    try {
      await save(Object.fromEntries(formData), formData);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <form className={className} onSubmit={handleSubmit}>
      {children}
      {errorMessage && <div role="alert">{errorMessage}</div>}
      <button disabled={isBusy}>{isBusy ? 'Saving…' : submit}</button>
    </form>
  );
}

export function Drawer({ title, close, children }) {
  const dialogRef = useRef();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog ref={dialogRef} onCancel={close} aria-label={title}>
      <div className="row">
        <h2>{title}</h2>
        <button className="light" aria-label="Close" onClick={close}>
          ×
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function Coords({ p }) {
  return (
    <div className="pair">
      <Field label="Latitude" name="lat" type="number" step="any" min="5.8" max="9.95" value={p.lat} />
      <Field label="Longitude" name="lng" type="number" step="any" min="79.4" max="82.1" value={p.lng} />
    </div>
  );
}

export function ProviderFields({ p = {}, services, contactControls }) {
  const selectedServices = p.services ? p.services.split('|') : [];

  return (
    <>
      <Field label="Business name" name="name" value={p.name} />
      {contactControls || <Field label="Phone" name="phone" type="tel" value={p.phone} />}
      <Field label="Town" name="city" value={p.city} />
      <Coords p={p} />
      <small>Use the workshop coordinates from Google Maps.</small>
      <fieldset>
        <legend>Services</legend>
        {services.map(service => (
          <label key={service}>
            <input
              type="checkbox"
              name="services"
              value={service}
              defaultChecked={selectedServices.includes(service)}
            />
            {service}
          </label>
        ))}
      </fieldset>
    </>
  );
}
