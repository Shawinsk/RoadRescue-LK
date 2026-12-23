import React, { useState } from 'react';
import RescueMotion from './RescueMotion';
import Icon from './Icon';
import { MatchBar, StepTrack, StarPicker, SuccessPulse } from './Effects';
import {
  api,
  go,
  Link,
  Brand,
  Maps,
  Call,
  Field,
  Coords,
  Form,
  ProviderFields,
  Drawer,
  useData,
  Waiting,
  copy,
  money,
  time,
  code
} from './shared';
import MapPanel from './Map';

const SRI_LANKA_TOWNS = {
  Kurunegala: [7.4863, 80.3647],
  Kandy: [7.2906, 80.6337],
  Colombo: [6.9271, 79.8612],
  Kottawa: [6.841, 79.965],
  Maharagama: [6.849, 79.927],
  Nugegoda: [6.865, 79.899],
  Dehiwala: [6.85, 79.865],
  Galle: [6.033, 80.217]
};

const VEHICLE_TYPES = ['Car', 'Van', 'Bike', 'Three-wheeler', 'Truck', 'SUV', 'Other'];
const SORT_OPTIONS = ['Best match', 'Nearest', 'Top rated'];

const STATUS_HEADINGS = {
  Pending: 'Request submitted',
  Contacted: 'Garage contacted',
  Confirmed: 'Booking confirmed',
  Dispatched: 'Help is on the way',
  Completed: 'Service completed',
  Cancelled: 'Booking cancelled'
};

const DEFAULT_POINT = {
  lat: 7.4863,
  lng: 80.3647,
  label: 'Kurunegala · demo'
};

/* Location */

function LocationDrawer({ point, pick, close }) {
  return (
    <Drawer title="Set location" close={close}>
      <p>Select a town centre or enter the breakdown coordinates.</p>
      <div className="flex">
        {Object.entries(SRI_LANKA_TOWNS).map(([label, [lat, lng]]) => (
          <button className="light" key={label} onClick={() => pick({ lat, lng, label })}>
            {label}
          </button>
        ))}
      </div>
      <Form
        save={coords => pick({ ...coords, label: 'Custom location' })}
        submit="Use coordinates"
      >
        <Coords p={point} />
      </Form>
    </Drawer>
  );
}

/* Finder */

function Finder({ cfg, point, setPoint, filters, update }) {
  const [isLocationOpen, setLocationOpen] = useState(false);
  const [showMapOnMobile, setShowMapOnMobile] = useState(false);
  const [notice, setNotice] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [activeId, setActiveId] = useState(null);

  const { radius, sort, service } = filters;
  const query = useData('find', { ...point, ...filters });
  const providers = query.data || [];

  const radiusChoices = Array.from(new Set([10, 25, 50, cfg.maximum, cfg.radius, radius]))
    .filter(km => km <= cfg.maximum)
    .sort((a, b) => a - b);

  function selectLocation(nextPoint) {
    setPoint(nextPoint);
    setLocationOpen(false);
    setIsLocating(false);
    setNotice('');
  }

  function requestCurrentLocation() {
    const handleDenied = () => {
      setIsLocating(false);
      setNotice('Location unavailable. Pick a town, enter coordinates or drop a pin.');
      setLocationOpen(true);
    };

    if (!navigator.geolocation) {
      handleDenied();
      return;
    }

    setIsLocating(true);
    setNotice('Finding your location…');

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const withinSriLanka =
          coords.latitude >= 5.8 &&
          coords.latitude <= 9.95 &&
          coords.longitude >= 79.4 &&
          coords.longitude <= 82.1;

        if (!withinSriLanka) {
          handleDenied();
          return;
        }

        selectLocation({
          lat: coords.latitude,
          lng: coords.longitude,
          label: 'Current location'
        });
      },
      handleDenied,
      { timeout: 8000, enableHighAccuracy: true }
    );
  }

  return (
    <>
      <section className="hero">
        <RescueMotion />
        <div className="hero-glow" aria-hidden="true" />
        <small>
          <span className="beacon-dot" aria-hidden="true" />
          <i /> Roadside assistance · Sri Lanka
        </small>
        <h1>
          Car trouble?
          <br />
          <em>Find help nearby.</em>
        </h1>
        <p>Book a verified garage without signing up.</p>
        <div className="flex">
          <button className="hero-cta-primary" onClick={requestCurrentLocation}>
            <Icon name="gps" />
            Use my location
          </button>
          <button className="ghost" onClick={() => setLocationOpen(true)}>
            <Icon name="pin" />
            Set manually
          </button>
        </div>
        <div className="hero-roadline" aria-hidden="true" />
      </section>

      {notice && (
        <p role="status" className={isLocating ? 'status-pill' : 'status-pill warn'}>
          {isLocating && <span className="beacon-dot" aria-hidden="true" />}
          {notice}
        </p>
      )}

      <div className="chips">
        {['', ...cfg.services].map(item => (
          <button
            key={item}
            className={service === item ? 'dark' : 'light'}
            aria-pressed={service === item}
            onClick={() => update({ service: item })}
          >
            <Icon name={item || 'All services'} size={22} />
            {item || 'All services'}
          </button>
        ))}
      </div>

      <div className="row finder">
        <div>
          <h2>
            Nearby providers {query.data && <small>({providers.length})</small>}
          </h2>
          <button className="link" onClick={() => setLocationOpen(true)}>
            <Icon name="pin" size={16} />
            {point.label} ▾
          </button>
        </div>
        <div className="flex">
          <select
            aria-label="Radius"
            value={radius}
            onChange={event => update({ radius: Number(event.target.value) })}
          >
            {radiusChoices.map(km => (
              <option value={km} key={km}>
                {km} km
              </option>
            ))}
          </select>
          <select
            aria-label="Sort by"
            value={sort}
            onChange={event => update({ sort: event.target.value })}
          >
            {SORT_OPTIONS.map(option => (
              <option key={option}>{option}</option>
            ))}
          </select>
          <button
            className="phoneOnly dark"
            onClick={() => setShowMapOnMobile(!showMapOnMobile)}
          >
            {showMapOnMobile ? 'List' : 'Map'}
          </button>
        </div>
      </div>

      <div className={'split ' + (showMapOnMobile ? 'showmap' : '')}>
        <div className="results">
          {!query.data ? (
            <Waiting {...query} />
          ) : !providers.length ? (
            <article>
              <h3>No verified providers within {radius} km</h3>
              <p>Try a different service or location.</p>
              {radius < cfg.maximum && (
                <button
                  onClick={() => update({ radius: Math.min(radius * 2, cfg.maximum) })}
                >
                  Expand to {Math.min(radius * 2, cfg.maximum)} km
                </button>
              )}
            </article>
          ) : (
            providers.map((provider, index) => (
              <article
                key={provider.id}
                className={activeId === provider.id ? 'garage lit' : 'garage'}
                onMouseEnter={() => setActiveId(provider.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(provider.id)}
                onBlur={() => setActiveId(null)}
              >
                <div className="row">
                  <div className="flex">
                    <b className="rank">{index + 1}</b>
                    <div>
                      <h3>
                        <Link to={'/providers/' + provider.id}>{provider.name}</Link>
                      </h3>
                      <small className="verified">
                        <Icon name="check" size={15} /> Verified{' '}
                        {provider.demo ? '· Sample' : ''}
                      </small>
                    </div>
                  </div>
                  <strong>{provider.km.toFixed(1)} km</strong>
                </div>

                <div className="row">
                  <span>
                    <b className="star">★</b>{' '}
                    {provider.total
                      ? `${provider.rating.toFixed(1)} (${provider.total})`
                      : 'New'}
                  </span>
                  <MatchBar score={provider.score} />
                  <Maps p={provider} />
                </div>

                <div className="tags">
                  {provider.services.split('|').map(item => (
                    <span key={item}>{item}</span>
                  ))}
                </div>

                <div className="pair">
                  <Call p={provider} />
                  <Link className="btn" to={'/providers/' + provider.id}>
                    Book online →
                  </Link>
                </div>
              </article>
            ))
          )}
        </div>

        <MapPanel
          active={activeId}
          onHover={setActiveId}
          point={point}
          list={providers}
          pick={selectLocation}
        />
      </div>

      <p>
        Best match weighs proximity at 60% and adjusted ratings at 40%. Distances are
        straight-line estimates.
      </p>

      {isLocationOpen && (
        <LocationDrawer
          point={point}
          pick={selectLocation}
          close={() => setLocationOpen(false)}
        />
      )}
    </>
  );
}

/* Detail */

function ProviderDetail({ point, id, filters, setPoint }) {
  const [isLocationOpen, setLocationOpen] = useState(false);
  const [pickup, setPickup] = useState(point);
  const query = useData('detail', { id, ...point });
  const provider = query.data;

  if (!provider) return <Waiting {...query} />;

  const serviceOptions = provider.services.split('|');
  const defaultService = serviceOptions.includes(filters.service)
    ? filters.service
    : serviceOptions[0];

  async function submitBooking(formValues) {
    const result = await api('book', { ...pickup, ...formValues, provider: provider.id });
    setPoint(pickup);
    localStorage.setItem('rr-last', result.token);
    go('/track/' + result.token);
  }

  return (
    <>
      <Link className="back" to="/">
        ← Nearby providers
      </Link>

      <div className="journey">
        <article className="panel profile">
          <div className="cover">
            <span className="kicker">
              <Icon name="check" /> Verified provider {provider.demo && ' / Sample'}
            </span>
            <h1>{provider.name}</h1>
            <span>
              {provider.city} &nbsp; &middot; &nbsp; {provider.km.toFixed(1)} km from
              search location
            </span>
          </div>

          <div className="row">
            <h3>Services offered</h3>
            <Maps p={provider} />
          </div>

          <div className="tags">
            {serviceOptions.map(item => (
              <span key={item}>{item}</span>
            ))}
          </div>

          <div className="flex">
            <Call p={provider} />
            {provider.demo && <small>Practice listing. No real dispatch.</small>}
            {provider.phone && (
              <a
                className="btn light"
                href={'https://wa.me/94' + provider.phone.slice(1)}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp ↗
              </a>
            )}
          </div>

          <div className="row divider">
            <h3>Driver reviews</h3>
            <strong>
              <span className="star">★</span>{' '}
              {provider.total
                ? `${provider.rating.toFixed(1)} (${provider.total})`
                : 'New'}
            </strong>
          </div>

          {!provider.reviews.length && (
            <p>No written reviews yet. Drivers can leave a comment after service.</p>
          )}

          {provider.reviews.map((review, index) => (
            <div className="event" style={{ '--i': index }} key={index}>
              <strong>
                {'★'.repeat(review.stars)} <small>({review.stars}/5)</small>
              </strong>
              <span>{review.comment}</span>
            </div>
          ))}
        </article>

        <article className="panel">
          <span className="kicker">Online booking</span>
          <h2>Request assistance</h2>

          <div className="pickup row">
            <div className="flex">
              <Icon name="pin" />
              <div>
                <small>Breakdown location</small>
                <br />
                <strong>{pickup.label}</strong> &middot; <Maps p={pickup} />
              </div>
            </div>
            <button className="link" onClick={() => setLocationOpen(true)}>
              Edit
            </button>
          </div>

          {isLocationOpen && (
            <LocationDrawer
              point={pickup}
              pick={value => {
                setPickup(value);
                setLocationOpen(false);
              }}
              close={() => setLocationOpen(false)}
            />
          )}

          <Form save={submitBooking} className="fields" submit="Book service">
            <label>
              Service
              <select name="service" defaultValue={defaultService}>
                {serviceOptions.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label>
              Vehicle
              <select name="vehicle">
                {VEHICLE_TYPES.map(type => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>

            <Field
              label="Your name"
              name="name"
              autoComplete="name"
              placeholder="Full name"
            />
            <Field
              label="Phone number"
              type="tel"
              name="phone"
              autoComplete="tel"
              placeholder="07X XXX XXXX"
            />
            <label className="wide">
              Landmark or issue (optional)
              <textarea
                name="note"
                maxLength={250}
                placeholder="e.g. Flat tyre near the clock tower"
              />
            </label>
            <small>
              Our team will check availability with the garage before confirming your
              booking.
            </small>
          </Form>
        </article>
      </div>
    </>
  );
}

/* Tracking */

function BookingLookup() {
  const lastToken = localStorage.getItem('rr-last');

  return (
    <div className="lookup journey">
      <div className="cover">
        <h2>Need help on the road?</h2>
        <Link to="/">Find a garage nearby →</Link>
      </div>

      <article className="panel">
        <span className="symbol">
          <Icon name="clock" size={26} />
        </span>
        <h1>Track booking</h1>
        <p>Enter your booking code and the phone number you used to request help.</p>

        <Form
          submit="Find booking"
          save={async values => go('/track/' + (await api('lookup', values)).token)}
        >
          <Field label="Booking code" name="code" placeholder="RR-00001" />
          <Field
            label="Booking phone number"
            name="phone"
            type="tel"
            autoComplete="tel"
            placeholder="07X XXX XXXX"
          />
        </Form>

        {lastToken && (
          <Link className="divider" to={'/track/' + lastToken}>
            Open last booking on this device →
          </Link>
        )}
      </article>
    </div>
  );
}

function BookingTracker({ token }) {
  const query = useData('track', { token }, 10000);
  const booking = query.data;

  if (!booking) return <Waiting {...query} />;

  async function submitReview(values) {
    await api('review', { token, ...values });
    query.refresh();
  }

  function forgetBooking() {
    localStorage.removeItem('rr-last');
    go('/');
  }

  return (
    <>
      <div className="dispatch row">
        <div aria-live="polite">
          <span className="kicker">
            <Icon name="clock" />
            {booking.status}
          </span>
          <h1>{STATUS_HEADINGS[booking.status] || booking.status}</h1>
          Booking code &nbsp; <strong>{code(booking.id)}</strong>
        </div>
        <button onClick={() => copy(location.href)}>Copy private link</button>
      </div>

      <div className="journey tracking">
        <article className="panel">
          <div className="row">
            <h2>Booking progress</h2>
            <button className="link" onClick={query.refresh}>
              Refresh
            </button>
          </div>
          <StepTrack status={booking.status} />

          <h3 className="divider">Activity</h3>
          {booking.events.map((event, index) => (
            <div className="event" style={{ '--i': index }} key={index}>
              <strong>{event.detail}</strong>
              <small>{time(event.at)}</small>
            </div>
          ))}
          <small>Updates every 10 seconds</small>
        </article>

        <article className="panel">
          <span className="kicker">
            <Icon name="Providers" /> Service provider
          </span>
          <h2>{booking.garage}</h2>

          <div className="row">
            <span>Service</span>
            <strong>{booking.service}</strong>
          </div>
          <div className="row">
            <span>Agreed fee</span>
            <strong>
              {booking.price == null ? 'To be confirmed' : money(booking.price)}
            </strong>
          </div>

          {booking.providerPhone && <Call p={{ phone: booking.providerPhone }} />}

          <small className="divider">
            Keep this link private. Anyone with it can view your booking.
          </small>

          {booking.stars ? (
            <SuccessPulse
              title={`Thanks for your ${booking.stars}/5 rating.`}
              subtitle="Your verified review helps nearby drivers choose safely."
            />
          ) : (
            booking.status === 'Completed' && (
              <Form submit="Submit rating" save={submitReview}>
                <label>
                  Rating
                  <StarPicker defaultValue={5} />
                </label>
                <label>
                  Comment
                  <textarea
                    name="comment"
                    maxLength={300}
                    placeholder="How quickly did help arrive?"
                  />
                </label>
              </Form>
            )
          )}

          <button className="link" onClick={forgetBooking}>
            Forget on this device
          </button>
        </article>
      </div>
    </>
  );
}

/* Registration */

function ProviderRegistration({ cfg }) {
  const [isSubmitted, setIsSubmitted] = useState(false);

  async function submitApplication(values, formData) {
    await api('register', { ...values, services: formData.getAll('services') });
    setIsSubmitted(true);
  }

  return (
    <div className="journey signup">
      <div className="guide">
        <span className="symbol">
          <Icon name="Providers" size={28} />
        </span>
        <h1>Join the RoadRescue network</h1>
        <p>Help drivers find your garage when they need it most.</p>
        <ol>
          <li>Enter your business details</li>
          <li>Confirm your map pin and services</li>
          <li>Wait for our verification call</li>
        </ol>
      </div>

      <article className="panel">
        <span className="kicker">Service partners</span>
        <h2>{isSubmitted ? 'Application received' : 'Register your garage'}</h2>
        <p>Only verified, active garages appear in search results.</p>

        {isSubmitted ? (
          <>
            <SuccessPulse
              title="Queued for verification"
              subtitle="Admin will call to verify your map pin and business details."
            />
            <Link to="/">Return home</Link>
          </>
        ) : (
          <Form
            className="fields enrol"
            submit="Submit application"
            save={submitApplication}
          >
            <ProviderFields services={cfg.services} />
            <Field label="Contact person" name="contactName" />
            <Field
              label="Business registration reference (optional)"
              name="registration"
              required={false}
            />
          </Form>
        )}
      </article>
    </div>
  );
}

/* Footer */

function SiteFooter({ services, onSelectService }) {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <Brand />
          <p>
            Verified roadside assistance across Sri Lanka. Find nearby garages
            and book help without signing up.
          </p>
          <span className="footer-eyebrow">
            <i aria-hidden="true" />
            24/7 Demo Network · Sri Lanka
          </span>
        </div>

        <div className="footer-col">
          <h3>Quick links</h3>
          <nav aria-label="Footer navigation">
            <Link to="/">Find help</Link>
            <Link to="/track">Track booking</Link>
            <Link to="/register-provider">Join as provider</Link>
          </nav>
        </div>

        <div className="footer-col">
          <h3>Services</h3>
          <div className="footer-services">
            {services.map(service => (
              <button
                key={service}
                type="button"
                className="footer-service-btn"
                onClick={() => onSelectService(service)}
              >
                {service}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} RoadRescue LK</span>
        <span className="footer-notice">
          <span className="beacon-dot" aria-hidden="true" />
          Classroom demo only · No real dispatch
        </span>
      </div>
    </footer>
  );
}

/* Shell */

export default function Customer({ path, cfg }) {
  const [point, setPointState] = useState(
    () => JSON.parse(sessionStorage.getItem('rr-point') || 'null') || DEFAULT_POINT
  );
  const [filters, setFilters] = useState({
    radius: cfg.radius,
    sort: 'Best match',
    service: ''
  });

  const sharedProps = {
    point,
    cfg,
    filters,
    setPoint: nextPoint => {
      sessionStorage.setItem('rr-point', JSON.stringify(nextPoint));
      setPointState(nextPoint);
    },
    update: patch => setFilters({ ...filters, ...patch })
  };

  function renderRoute() {
    if (path === '/') return <Finder {...sharedProps} />;
    if (path.startsWith('/providers/')) {
      return <ProviderDetail {...sharedProps} id={path.split('/')[2]} />;
    }
    if (path === '/track') return <BookingLookup />;
    if (path.startsWith('/track/')) return <BookingTracker token={path.split('/')[2]} />;
    if (path === '/register-provider') return <ProviderRegistration cfg={cfg} />;
    return <Link to="/">Page unavailable · Return home</Link>;
  }

  return (
    <>
      <header className="customerNav">
        <nav>
          <Brand />
          <Link
            className="join"
            aria-current={path === '/register-provider' ? 'page' : undefined}
            to="/register-provider"
          >
            Join as provider
          </Link>
          <Link
            className="find"
            aria-current={path === '/' || path.startsWith('/providers/') ? 'page' : undefined}
            to="/"
          >
            Find help
          </Link>
          <Link
            aria-current={path.startsWith('/track') ? 'page' : undefined}
            to="/track"
            className="btn dark"
          >
            <Icon name="clock" />
            Track booking
          </Link>
        </nav>
      </header>

      <main className="customer">
        {renderRoute()}
        <SiteFooter
          services={cfg.services}
          onSelectService={service => {
            setFilters(current => ({ ...current, service }));
            go('/');
          }}
        />
      </main>
    </>
  );
}
