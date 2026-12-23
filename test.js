import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

test('Stage 01 end-to-end API', async t => {
  const server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, PORT: '0', RR_TEST: '1' }
  });
  t.after(() => server.kill());

  let output = '';
  while (!output.includes('password:')) {
    output += (await once(server.stdout, 'data'))[0];
  }

  const baseUrl = output.match(/http:\S+/)[0];
  const adminPassword = output.split('password: ')[1].trim();
  let sessionCookie = '';

  async function post(path, payload = {}, expectedStatus = 200) {
    const response = await fetch(`${baseUrl}/${path}`, {
      method: 'POST',
      headers: {
        cookie: sessionCookie,
        'content-type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (response.headers.has('set-cookie')) {
      sessionCookie = response.headers.get('set-cookie').split(';')[0];
    }

    const body = await response.json();
    assert.equal(response.status, expectedStatus, `${path} ${JSON.stringify(body.error)}`);
    return body;
  }

  const searchPoint = { lat: 7.4863, lng: 80.3647, radius: 25 };
  const today = (await post('init')).day;
  const dateRange = { from: today, to: today };

  await t.test('admin protection and login', async () => {
    await post('desk', dateRange, 401);
    await post('login', { password: 'bad' }, 401);
    await post('login', { password: adminPassword });
  });

  await t.test('provider phone publication and withdrawal', async () => {
    const { providers } = await post('desk', dateRange);
    const sampleProvider = providers.find(item => item.demo && item.city === 'Kurunegala');
    const fetchDetails = () => post('detail', { ...searchPoint, id: sampleProvider.id });

    // Hidden initially
    assert.equal((await fetchDetails()).phone, null);

    const updatedProvider = {
      ...sampleProvider,
      services: sampleProvider.services.split('|'),
      callsEnabled: true
    };

    // Proof required
    await post('provider', { ...updatedProvider, phone: '0710000000' }, 400);
    updatedProvider.proof = 'Call: checked';
    await post('provider', updatedProvider, 400);

    updatedProvider.phone = '+94 71 000 0000';
    await post('provider', updatedProvider);
    assert.equal((await fetchDetails()).phone, '0710000000');

    // Hidden again
    await post('provider', { ...updatedProvider, callsEnabled: false });
    assert.equal((await fetchDetails()).phone, null);

    const searchResults = await post('find', searchPoint);
    assert.equal(searchResults.find(item => item.id === sampleProvider.id).phone, null);
  });

  const provider = {
    ...searchPoint,
    services: ['Battery'],
    phone: '0710000000',
    name: 'Example',
    active: true
  };

  await t.test('verification, map validation, activation and filtering', async () => {
    await post('provider', provider, 400);

    provider.proof = 'Call: verified';
    await post('provider', { ...provider, lng: '' }, 400);
    await post('provider', provider);

    provider.id = (await post('desk', dateRange)).providers[0].id;
    const nearest = await post('find', { ...searchPoint, sort: 'Nearest' });
    assert.equal(nearest[0].id, provider.id);
    assert.equal(nearest[0].km, 0);

    const towingResults = await post('find', { ...searchPoint, service: 'Towing' });
    assert.ok(towingResults.every(item => item.services.includes('Towing')));

    await post('provider', { ...provider, active: false });
    const afterDeactivate = await post('find', searchPoint);
    assert.ok(!afterDeactivate.some(item => item.id === provider.id));

    await post('provider', provider);
  });

  await t.test('BR upload is validated, private and retained across edits', async () => {
    const application = { ...provider, name: 'BR garage', city: 'Kandy', contactName: 'Owner', registration: '123' };
    const certificate = Buffer.from('%PDF-1.4 demo').toString('base64');
    await post('register', { ...application, certificate: 'YWJj' }, 400);
    await post('register', { ...application, certificate });
    const entry = (await post('desk', dateRange)).providers[0];
    assert.equal(entry.active, 0);
    assert.equal(entry.certificateType, 'pdf');
    assert.equal(entry.certificate, undefined);
    await post('provider', { ...application, id: entry.id, proof: 'BR: 123' });
    assert.equal((await post('certificate', { id: entry.id })).data, certificate);
    const cookie = sessionCookie;
    sessionCookie = '';
    await post('certificate', { id: entry.id }, 401);
    sessionCookie = cookie;
    await post('provider', { ...application, id: entry.id, active: false });
  });

  const bookingPayload = {
    ...searchPoint,
    provider: provider.id,
    service: 'Battery',
    name: 'Test',
    phone: '0710000000',
    vehicle: 'Bike'
  };

  const { id: bookingId, token } = await post('book', bookingPayload);
  const transitionTo = (status, extra = {}, expectedStatus) =>
    post('change', { id: bookingId, status, ...extra }, expectedStatus);

  await t.test('guest tracking and invalid transitions', async () => {
    await post('book', { ...bookingPayload, phone: '1' }, 400);
    await post('track', { token: '0'.repeat(48) }, 404);
    await post('review', { token, stars: 5 }, 409);

    await transitionTo('Completed', {}, 409);
    await transitionTo('Contacted', { contact: 'Call' });
    await transitionTo('Confirmed', { price: 2500 });
    assert.equal((await post('desk', dateRange)).rows[0].commission, 25000);
    await post('settle', { id: bookingId, status: 'Collected', reference: 'early' }, 400);
    await post('rate', { rate: 15 });
    await transitionTo('Dispatched');
    await transitionTo('Completed');
    await transitionTo('Completed', {}, 409);

    const tracked = await post('track', { token });
    assert.equal(tracked.events.length, 5);
    assert.equal(tracked.dispatchPhone, undefined);
    assert.equal((await post('desk', dateRange)).rows[0].dispatchPhone, provider.phone);
  });

  await t.test('single verified rating', async () => {
    await post('review', { token, stars: 4 });
    await post('review', { token, stars: 5 }, 409);

    const nearest = await post('find', { ...searchPoint, sort: 'Nearest' });
    assert.equal(nearest[0].rating, 4);
  });

  await t.test('rate snapshot, cancellation and date filtering', async () => {
    const cancelledBooking = await post('book', bookingPayload);
    await post('change', { id: cancelledBooking.id, status: 'Contacted', contact: 'Message' });
    await post('change', { id: cancelledBooking.id, status: 'Confirmed', price: 2000 });
    assert.equal((await post('desk', dateRange)).rows[0].commission, 30000);
    await post('change', { id: cancelledBooking.id, status: 'Cancelled' });

    const rows = (await post('desk', dateRange)).rows;
    assert.equal(rows.length, 2);
    assert.equal(rows[0].commission, null);
    assert.equal(rows[1].commission, 25000);
    assert.equal(rows[1].rate, 1000);

    const emptyReport = await post('desk', { from: '2000-01-01', to: '2000-01-01' });
    assert.equal(emptyReport.rows.length, 0);

    await post('desk', { from: today, to: '2000-01-01' }, 400);
    await post('logout');
    await post('desk', dateRange, 401);
  });
});
