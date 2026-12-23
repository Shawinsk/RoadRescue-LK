import React, { useState } from 'react';
import Icon from './Icon';
import { CountUp } from './Effects';
import {
  api,
  go,
  Link,
  Brand,
  Maps,
  Field,
  Form,
  ProviderFields,
  Drawer,
  Badge,
  useData,
  Waiting,
  copy,
  money,
  time,
  code
} from './shared';

const ADMIN_PAGES = {
  '': 'Overview',
  providers: 'Providers',
  bookings: 'Bookings',
  commissions: 'Commissions',
  reports: 'Reports',
  settings: 'Settings',
  'audit-logs': 'Audit logs'
};

const NEXT_STATUS = {
  Pending: 'Contacted',
  Contacted: 'Confirmed',
  Confirmed: 'Dispatched',
  Dispatched: 'Completed'
};

const STAT_ICONS = {
  'Pending bookings': 'Bookings',
  'Pending approvals': 'clock',
  'Active providers': 'Providers',
  Completed: 'check',
  Commission: 'Commissions'
};

const REPORT_HEADER = 'Code|Booking date|Provider|Service|Status|Gross LKR|Commission LKR';
const LOGS_PER_PAGE = 15;

const sumColumn = (rows, column) =>
  rows.reduce((total, row) => total + (row[column] || 0), 0);

const renderOptions = items =>
  items.map(item => <option key={item}>{item}</option>);

// Escape formulas
function escapeCsvCell(value) {
  const sanitized = String(value).replace(/^[=+@-]/, "'$&").replaceAll('"', '""');
  return `"${sanitized}"`;
}

function downloadReportCsv(rows) {
  const csvContent = [REPORT_HEADER.split('|'), ...rows]
    .map(row => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const anchor = document.createElement('a');
  anchor.href = URL.createObjectURL(new Blob(['\ufeff', csvContent], { type: 'text/csv' }));
  anchor.download = 'RoadRescue-report.csv';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(anchor.href), 1000);
}

/* Shared */

function DataTable({ head, rows }) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {head.split('|').map(column => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={cellIndex}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No records match this view.</p>}
    </div>
  );
}

function StatsGrid({ items }) {
  return (
    <div className="stats">
      {items.map(([label, value, linkTo, format]) => {
        const displayValue = format ? (
          <CountUp value={value} format={format} />
        ) : typeof value === 'number' ? (
          <CountUp value={value} />
        ) : (
          value
        );

        const body = (
          <>
            <Icon name={STAT_ICONS[label] || 'Reports'} />
            <small>{label}</small>
            <b>{displayValue}</b>
          </>
        );

        return linkTo ? (
          <Link className="kpi-card" key={label} to={linkTo}>
            {body}
          </Link>
        ) : (
          <div className="kpi-card" key={label}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/* Providers */

function ProviderEditor({ p, d, save }) {
  const [callsEnabled, setCallsEnabled] = useState(Boolean(p.callsEnabled ?? true));
  const isPlaceholderPhone = p.demo && /^000000000[0-9]$/.test(p.phone);
  const categoryNames = d.categories.map(category => category.name);
  const needsRealVerification = p.proof === 'Sample verification';

  return (
    <Form
      submit="Save provider"
      save={(values, formData) =>
        save('provider', {
          ...values,
          id: p.id,
          active: Boolean(values.active),
          callsEnabled,
          services: formData.getAll('services')
        })
      }
    >
      {p.id && (
        <p>
          {p.contactName} · {p.registration || 'No BR reference'} · <Maps p={p} />
        </p>
      )}
      <ProviderFields
        p={p}
        services={categoryNames}
        contactControls={
          <div className="provider-contact">
            <Field
              label="Customer contact number"
              name="phone"
              type="tel"
              value={isPlaceholderPhone ? '' : p.phone}
              placeholder="07X XXX XXXX or +94..."
              required={callsEnabled || !isPlaceholderPhone}
              autoFocus={p.focusPhone}
            />
            <label>
              <input
                type="checkbox"
                name="callsEnabled"
                checked={callsEnabled}
                onChange={event => setCallsEnabled(event.target.checked)}
              />
              Enable customer calls and WhatsApp
            </label>
            <small>
              {callsEnabled
                ? 'This number will be public when the provider is approved and active.'
                : 'Customers can book online without seeing the number.'}
            </small>
            {needsRealVerification && (
              <small>
                To add a number, replace Sample verification with a Call: or BR: record after checking the
                business.
              </small>
            )}
          </div>
        }
      />
      <label>
        Verification
        <select name="verification" defaultValue={p.verification || 'Pending'}>
          {renderOptions(['Pending', 'Approved', 'Rejected', 'Suspended'])}
        </select>
      </label>
      <Field
        label="Verification record"
        name="proof"
        placeholder="Call: owner confirmed or BR: reference"
        value={p.proof}
        required={false}
      />
      <label>
        <input type="checkbox" name="active" defaultChecked={Boolean(p.active)} /> Active
        after phone or BR check and map review
      </label>
    </Form>
  );
}

function ProvidersView({ d, edit }) {
  const [statusFilter, setStatusFilter] = useState(
    new URLSearchParams(location.search).get('state') || 'All'
  );
  const [searchTerm, setSearchTerm] = useState('');

  const filteredProviders = d.providers.filter(provider => {
    const matchesSearch = `${provider.name} ${provider.city} ${provider.phone}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === 'All' ||
      statusFilter === provider.verification ||
      (statusFilter === 'Active' && provider.active) ||
      (statusFilter === 'Inactive' &&
        !provider.active &&
        provider.verification === 'Approved');

    return matchesSearch && matchesStatus;
  });

  return (
    <>
      <div className="flex filters">
        <input
          aria-label="Search providers"
          placeholder="Search name, town or phone"
          value={searchTerm}
          onChange={event => setSearchTerm(event.target.value)}
        />
        <select
          aria-label="Provider status"
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          {renderOptions(['All', 'Pending', 'Active', 'Inactive', 'Rejected', 'Suspended'])}
        </select>
        <button
          className="light"
          onClick={() => copy(location.origin + '/register-provider')}
        >
          Copy registration link
        </button>
        <button onClick={() => edit({})}>+ Add provider</button>
      </div>

      <DataTable
        head="Business|Customer calls|Town|Services|Verification|Listing|Actions"
        rows={filteredProviders.map(provider => [
          provider.name,
          <div className="phone-cell">
            <strong>{provider.phone.startsWith('00') ? 'Not set' : provider.phone}</strong>
            <small>
              {!provider.callsEnabled ? 'Off' : provider.active ? 'Enabled' : 'Inactive'}
            </small>
            <button
              className="link"
              onClick={() => edit({ ...provider, focusPhone: true })}
            >
              Edit phone
            </button>
          </div>,
          provider.city,
          provider.services.split('|').join(', '),
          <Badge>{provider.verification}</Badge>,
          provider.active ? 'Active' : 'Inactive',
          <div className="flex">
            <button className="light" onClick={() => edit(provider)}>
              Review
            </button>
            <Maps p={provider} />
          </div>
        ])}
      />
    </>
  );
}

/* Records */

function DispatchDrawer({ r, rate, save }) {
  const [priceInput, setPriceInput] = useState('');
  const nextStep = NEXT_STATUS[r.status];
  const grossCents = Math.round(Number(priceInput) * 100);
  const commissionCents = Math.round((grossCents * rate) / 10000);
  const canCancel = ['Pending', 'Contacted', 'Confirmed'].includes(r.status);

  return (
    <>
      <h3>{r.garage}</h3>
      <p>
        {!r.dispatchPhone ? (
          'Provider number unavailable'
        ) : (
          <>
            <a href={'tel:' + r.dispatchPhone}>{r.dispatchPhone}</a>{' '}
            <a href={'https://wa.me/94' + r.dispatchPhone.slice(1)} target="_blank" rel="noreferrer">WhatsApp</a>
          </>
        )}{' '}
        · {r.vehicle} · {r.service}
      </p>
      <p>
        {r.name} · {r.phone} · <Maps p={r} />
      </p>
      <p>{r.note}</p>
      <Badge>{r.status}</Badge>
      {r.commission != null && <p>Commission ({ledgerStatus(r)}) � {money(r.commission)}</p>}

      {nextStep && (
        <Form
          submit={'Mark ' + nextStep}
          save={values => save('change', { ...values, status: nextStep, id: r.id })}
        >
          {nextStep === 'Contacted' && (
            <label>
              How did you contact the provider?
              <select name="contact">{renderOptions(['Call', 'Message'])}</select>
            </label>
          )}
          {nextStep === 'Confirmed' && (
            <>
              <Field
                label="Agreed price in LKR"
                name="price"
                type="number"
                step=".01"
                min="1"
                onChange={event => setPriceInput(event.target.value)}
              />
              <div className="summary">
                Commission ({rate / 100}%) · {money(commissionCents)}
                <br />
                Provider net · {money(grossCents - commissionCents)}
              </div>
            </>
          )}
          {r.price && <p>Agreed fee · {money(r.price)}</p>}
        </Form>
      )}

      {canCancel && (
        <button
          className="link"
          onClick={() =>
            confirm('Cancel this booking?') &&
            save('change', { id: r.id, status: 'Cancelled' })
          }
        >
          Cancel booking
        </button>
      )}
    </>
  );
}

const ledgerStatus = row => row.status === 'Completed' ? row.settlement : 'Due';

function RecordsView({ d, page, edit }) {
  const isLedger = page === 'commissions';
  const isReport = page === 'reports';

  const [statusFilter, setStatusFilter] = useState(
    new URLSearchParams(location.search).get('status') || 'All'
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');

  const filteredRows = d.rows.filter(row => {
    const matchesLedger = !isLedger || row.commission != null;
    const currentStatus = isLedger ? ledgerStatus(row) : row.status;
    const matchesStatus = statusFilter === 'All' || statusFilter === currentStatus;
    const matchesProvider = !providerFilter || row.provider == providerFilter;
    const matchesService = !serviceFilter || row.service === serviceFilter;
    const matchesSearch = [code(row.id), row.name, row.phone]
      .join(' ')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    return (
      matchesLedger &&
      matchesStatus &&
      matchesProvider &&
      matchesService &&
      matchesSearch
    );
  });

  const completedRows = filteredRows.filter(row => row.status === 'Completed');
  const ratedRows = filteredRows.filter(row => row.stars);

  const reportLines = filteredRows.map(row => [
    code(row.id),
    time(row.created),
    row.garage,
    row.service,
    row.status,
    row.price == null ? '' : (row.price / 100).toFixed(2),
    row.commission == null ? '' : (row.commission / 100).toFixed(2)
  ]);

  const bookingsByDay = {};
  for (const row of filteredRows) {
    const dayLabel = time(row.created).split(',')[0];
    bookingsByDay[dayLabel] = (bookingsByDay[dayLabel] || 0) + 1;
  }
  const peakDailyCount = Math.max(1, ...Object.values(bookingsByDay));
  const statusOptions = isLedger
    ? ['All', 'Due', 'Unpaid', 'Collected', 'Waived']
    : ['All', ...Object.keys(NEXT_STATUS), 'Completed', 'Cancelled'];

  return (
    <>
      <div className="filters flex">
        <input
          aria-label="Search jobs"
          placeholder="Code, name or phone"
          onChange={event => setSearchTerm(event.target.value)}
        />
        <select
          aria-label="Filter status"
          value={statusFilter}
          onChange={event => setStatusFilter(event.target.value)}
        >
          {renderOptions(statusOptions)}
        </select>
        <select
          aria-label="Provider"
          onChange={event => setProviderFilter(event.target.value)}
        >
          <option value="">All providers</option>
          {d.providers.map(provider => (
            <option key={provider.id} value={provider.id}>
              {provider.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Category"
          onChange={event => setServiceFilter(event.target.value)}
        >
          <option value="">All categories</option>
          {renderOptions([...new Set(d.rows.map(row => row.service))])}
        </select>
        {isReport && <button onClick={() => downloadReportCsv(reportLines)}>Export CSV</button>}
      </div>

      {isLedger ? (
        <>
          <p>Commission is due at confirmation. Completed jobs can be settled. Cancelled jobs are excluded.</p>
          <StatsGrid
            items={['Due', 'Unpaid', 'Collected', 'Waived'].map(label => [
              label,
              sumColumn(
                filteredRows.filter(row => ledgerStatus(row) === label),
                'commission'
              ),
              null,
              money
            ])}
          />
          <DataTable
            head="Code|Provider|Job|Gross|Rate|Commission|Status|Receipt"
            rows={filteredRows.map(row => [
              code(row.id),
              row.garage,
              row.finished ? time(row.finished) : row.status,
              money(row.price),
              `${row.rate / 100}%`,
              money(row.commission),
              <Badge>{ledgerStatus(row)}</Badge>,
              ledgerStatus(row) === 'Unpaid' ? (
                <button onClick={() => edit(row)}>Settle</button>
              ) : (
                row.receipt || 'Awaiting completion'
              )
            ])}
          />
        </>
      ) : isReport ? (
        <>
          <StatsGrid
            items={[
              ['Bookings', filteredRows.length],
              ['Completed', completedRows.length],
              ['Gross', sumColumn(completedRows, 'price'), null, money],
              ['Due', sumColumn(filteredRows.filter(row => row.commission != null && !row.finished), 'commission'), null, money],
              ['Earned', sumColumn(completedRows, 'commission'), null, money],
              [
                'Rating',
                ratedRows.length
                  ? (sumColumn(ratedRows, 'stars') / ratedRows.length).toFixed(1)
                  : '—'
              ]
            ]}
          />
          <article>
            <h3>Bookings per day</h3>
            {Object.entries(bookingsByDay).length ? (
              Object.entries(bookingsByDay).map(([label, count]) => (
                <div className="bar-row" key={label}>
                  <span>{label}</span>
                  <div className="bar-track" aria-hidden="true">
                    <span className="bar-fill" style={{ '--pct': count / peakDailyCount }} />
                  </div>
                  <strong>{count}</strong>
                </div>
              ))
            ) : (
              <p>No bookings in this range.</p>
            )}
          </article>
          <DataTable head={REPORT_HEADER} rows={reportLines} />
        </>
      ) : (
        <DataTable
          head="Code|Created|Customer|Service|Provider|Status|Fee|Action"
          rows={filteredRows.map(row => [
            code(row.id),
            time(row.created),
            <>
              {row.name}
              <small>{row.phone}</small>
            </>,
            row.service,
            row.garage,
            <Badge>{row.status}</Badge>,
            money(row.price),
            <button className="light" onClick={() => edit(row)}>
              Manage
            </button>
          ])}
        />
      )}
    </>
  );
}

/* Settings */

function SettingsView({ d, save }) {
  return (
    <div className="columns">
      <article>
        <h2>Global defaults</h2>
        <Form save={values => save('rate', values)}>
          <Field
            type="number"
            min="0"
            max="100"
            step=".01"
            name="rate"
            label="Commission %"
            value={d.rate / 100}
          />
          <Field
            label="Default radius (km)"
            name="radius"
            type="number"
            min="1"
            max="100"
            value={d.settings.radius}
          />
          <Field
            label="Maximum radius (km)"
            name="maximum"
            type="number"
            min="1"
            max="100"
            value={d.settings.maximum}
          />
        </Form>
      </article>

      <article>
        <h2>Service categories</h2>
        {d.categories.map(category => (
          <Form
            key={category.id}
            className="flex"
            save={values =>
              save('category', {
                id: category.id,
                name: values.name,
                active: Boolean(values.active)
              })
            }
          >
            <input required aria-label="Category" name="name" defaultValue={category.name} />
            <label>
              <input name="active" type="checkbox" defaultChecked={Boolean(category.active)} />{' '}
              Active
            </label>
          </Form>
        ))}
        <Form className="flex" submit="Add" save={values => save('category', values)}>
          <input required placeholder="New service" name="name" />
        </Form>
      </article>
    </div>
  );
}

function AuditLogsView({ rows }) {
  const [offset, setOffset] = useState(0);
  const pageRows = rows.slice(offset, offset + LOGS_PER_PAGE);

  return (
    <>
      <DataTable
        head="Timestamp|Actor|Action|Details"
        rows={pageRows.map(entry => [
          time(entry.at),
          entry.action === 'Application' ? 'Applicant' : 'Admin',
          entry.action,
          entry.detail
        ])}
      />
      {rows.length > LOGS_PER_PAGE && (
        <div className="flex">
          <button disabled={!offset} onClick={() => setOffset(offset - LOGS_PER_PAGE)}>
            Previous
          </button>
          <button
            disabled={offset + LOGS_PER_PAGE >= rows.length}
            onClick={() => setOffset(offset + LOGS_PER_PAGE)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}

/* Shell */

export default function Admin({ path, url, cfg, reload }) {
  const page = path.split('/')[2] || '';
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const defaultDates = {
    from: new URL(url).searchParams.has('all')
      ? '2000-01-01'
      : cfg.day.slice(0, 8) + '01',
    to: cfg.day
  };
  const [dateRange, setDateRange] = useState(defaultDates);
  const [previousUrl, setPreviousUrl] = useState(url);

  // Reset on nav
  if (url !== previousUrl) {
    setPreviousUrl(url);
    setDateRange(defaultDates);
    setSelectedRecord(null);
    setIsMenuOpen(false);
  }

  const deskQuery = useData('desk', dateRange, 0, url);
  const desk = deskQuery.data;

  async function saveAction(endpoint, payload) {
    await api(endpoint, payload);
    setSelectedRecord(null);
    deskQuery.refresh();
    if (['rate', 'category'].includes(endpoint)) {
      reload();
    }
  }

  async function handleSignOut() {
    await api('logout');
    go('/admin/login');
    reload();
  }

  const pendingBookings = (desk?.pending ?? []).filter(row => row.status === 'Pending');
  const pendingProviders = (desk?.providers ?? []).filter(
    provider => provider.verification === 'Pending'
  );
  const bookingsUrl = '/admin/bookings';
  const providersUrl = '/admin/providers';
  const showDateFilter = ['bookings', 'commissions', 'reports'].includes(page);

  return (
    <div className={'admin ' + (isMenuOpen ? 'visible' : '')}>
      <aside>
        <Brand />
        <small className="sectionLabel">WORKSPACE</small>
        {Object.entries(ADMIN_PAGES).map(([key, label]) => (
          <Link
            key={key}
            aria-current={key === page ? 'page' : undefined}
            className={key === page ? 'active' : ''}
            to={'/admin' + (key ? '/' + key : '')}
          >
            <Icon name={label} />
            <span>{label}</span>
            {key === 'bookings' && (
              <b className={pendingBookings.length ? 'live-badge' : ''}>
                {desk ? pendingBookings.length : '\u2013'}
              </b>
            )}
            {key === 'providers' && (
              <b className={pendingProviders.length ? 'live-badge' : ''}>
                {desk ? pendingProviders.length : '\u2013'}
              </b>
            )}
          </Link>
        ))}
        <Link to="/">Customer site ↗</Link>
      </aside>

      {isMenuOpen && (
        <button
          className="shade"
          aria-label="Close navigation"
          onClick={() => setIsMenuOpen(false)}
        />
      )}

      <section className="workspace">
        <div className="row">
          <div className="flex">
            <button
              className="phoneOnly light"
              aria-label="Menu"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
            >
              ☰
            </button>
            <h1>{ADMIN_PAGES[page]}</h1>
          </div>
          <div className="flex">
            <button className="light" onClick={deskQuery.refresh}>
              Refresh
            </button>
            <button className="dark" onClick={handleSignOut}>
              Sign out
            </button>
          </div>
        </div>

        {!desk ? (
          <div className="admin-loading">
            <Waiting {...deskQuery} />
            {deskQuery.error && (
              <button
                onClick={() => {
                  setDateRange(defaultDates);
                  go('/admin');
                }}
              >
                Reset view
              </button>
            )}
          </div>
        ) : (
          <div key={url} className="admin-content">
            {showDateFilter && (
              <>
                <Form
                  className="flex dates"
                  submit="Apply dates"
                  save={values => {
                    if (values.from > values.to) throw Error('Check date range');
                    setDateRange(values);
                  }}
                >
                  <Field label="From" name="from" type="date" value={dateRange.from} />
                  <Field label="To" name="to" type="date" value={dateRange.to} />
                </Form>
                <small>Booking creation date · Sri Lanka time</small>
                <RecordsView page={page} d={desk} edit={setSelectedRecord} />
              </>
            )}

            {page === '' && (
              <>
                <p>{cfg.day} · All pending jobs · Completed jobs and commission this month</p>
                <StatsGrid
                  items={[
                    ['Pending bookings', pendingBookings.length, `${bookingsUrl}?status=Pending&all=1`],
                    ['Pending approvals', pendingProviders.length, `${providersUrl}?state=Pending`],
                    [
                      'Active providers',
                      desk.providers.filter(provider => provider.active).length,
                      `${providersUrl}?state=Active`
                    ],
                    [
                      'Completed',
                      desk.rows.filter(row => row.status === 'Completed').length,
                      `${bookingsUrl}?status=Completed`
                    ],
                    ['Earned commission', sumColumn(desk.rows.filter(row => row.status === 'Completed'), 'commission'), '/admin/commissions', money]
                  ]}
                />

                <div className="columns">
                  <article>
                    <h3>
                      <Icon name="Bookings" />
                      Dispatch queue
                    </h3>
                    {pendingBookings.slice(0, 5).map(row => (
                      <Link key={row.id} to={`${bookingsUrl}?status=Pending&all=1`}>
                        {code(row.id)} · {row.service} →
                      </Link>
                    ))}
                    {!pendingBookings.length && <p>No pending requests.</p>}
                  </article>

                  <article>
                    <h3>
                      <Icon name="check" />
                      Provider verification
                    </h3>
                    {pendingProviders.slice(0, 5).map(provider => (
                      <Link to={providersUrl} key={provider.id}>
                        {provider.name} →
                      </Link>
                    ))}
                    {!pendingProviders.length && <p>No applications waiting.</p>}
                  </article>
                </div>

                <h3>Recent activity</h3>
                <AuditLogsView rows={desk.logs.slice(0, 5)} />
              </>
            )}

            {page === 'providers' && (
              <ProvidersView d={desk} edit={setSelectedRecord} />
            )}
            {page === 'settings' && <SettingsView d={desk} save={saveAction} />}
            {page === 'audit-logs' && <AuditLogsView rows={desk.logs} />}

            {selectedRecord && (
              <Drawer
                close={() => setSelectedRecord(null)}
                title={page === 'providers' ? 'Provider details' : code(selectedRecord.id)}
              >
                {page === 'providers' ? (
                  <ProviderEditor d={desk} save={saveAction} p={selectedRecord} />
                ) : page === 'bookings' ? (
                  <DispatchDrawer r={selectedRecord} rate={desk.rate} save={saveAction} />
                ) : (
                  <Form save={values => saveAction('settle', { ...values, id: selectedRecord.id })}>
                    <h3>{money(selectedRecord.commission)}</h3>
                    <label>
                      Settlement
                      <select name="status">{renderOptions(['Collected', 'Waived'])}</select>
                    </label>
                    <Field label="Receipt reference or waiver reason" name="reference" />
                  </Form>
                )}
              </Drawer>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
