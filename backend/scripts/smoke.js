/**
 * Lightweight end-to-end smoke test against a running API.
 * Usage: node scripts/smoke.js
 */
const BASE = process.env.API_URL || 'http://localhost:5000/api';

let pass = 0;
let fail = 0;

const check = (name, ok, extra = '') => {
  if (ok) {
    pass += 1;
    console.log(`  PASS  ${name}`);
  } else {
    fail += 1;
    console.log(`  FAIL  ${name} ${extra}`);
  }
};

const api = async (path, { method = 'GET', token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
};

const main = async () => {
  const health = await api('/health');
  check('health endpoint', health.status === 200);

  const badLogin = await api('/auth/login', { method: 'POST', body: { email: 'arjun@example.com', password: 'wrong-pass1' } });
  check('rejects bad password', badLogin.status === 401);

  const member = await api('/auth/login', { method: 'POST', body: { email: 'arjun@example.com', password: 'User@1234' } });
  check('member login', member.status === 200 && Boolean(member.json.token));
  const memberToken = member.json.token;

  const companion = await api('/auth/login', { method: 'POST', body: { email: 'priya@example.com', password: 'Companion@1234' } });
  check('companion login', companion.status === 200 && Boolean(companion.json.token));
  const companionToken = companion.json.token;

  const admin = await api('/auth/login', { method: 'POST', body: { email: 'admin@companionly.test', password: 'Admin@1234' } });
  check('admin login', admin.status === 200 && admin.json.user?.role === 'admin');
  const adminToken = admin.json.token;

  const me = await api('/auth/me', { token: memberToken });
  check('me returns profile', me.status === 200 && me.json.user.email === 'arjun@example.com');

  const noAuth = await api('/bookings/my');
  check('protected route blocks anonymous', noAuth.status === 401);

  const list = await api('/profiles?city=Mumbai&verified=true');
  check(
    'profile search filters',
    list.status === 200 &&
      list.json.data.length > 0 &&
      list.json.data.every(
        (p) => p.role === 'companion' && p.location?.city === 'Mumbai' && p.isVerified === true
      ),
    JSON.stringify(list.json.pagination || {})
  );

  const priyaId = companion.json.user.id;
  const profile = await api(`/profiles/${priyaId}`, { token: memberToken });
  check('profile detail', profile.status === 200 && profile.json.data.name === 'Priya Sharma');
  check('private email not exposed on profile', !profile.json.data.email);

  const booking = await api('/bookings', {
    method: 'POST',
    token: memberToken,
    body: {
      companionId: priyaId,
      date: new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10),
      time: `19:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`,
      activity: 'Coffee Meetup',
      location: 'Bandra, Mumbai',
      message: 'Smoke test request',
    },
  });
  check('create booking', booking.status === 201 && booking.json.data.status === 'pending', JSON.stringify(booking.json));
  const bookingId = booking.json.data?.id;

  const forbidden = await api(`/bookings/${bookingId}/accept`, { method: 'PUT', token: memberToken });
  check('member cannot accept own request', forbidden.status === 403);

  const accepted = await api(`/bookings/${bookingId}/accept`, { method: 'PUT', token: companionToken, body: { responseMessage: 'See you there!' } });
  check('companion accepts booking', accepted.status === 200 && accepted.json.data.status === 'accepted', JSON.stringify(accepted.json));

  const conversations = await api('/messages/conversations', { token: memberToken });
  check('conversation list', conversations.status === 200 && Array.isArray(conversations.json.data));

  const sent = await api('/messages', {
    method: 'POST',
    token: memberToken,
    body: { receiverId: priyaId, message: 'Looking forward to it!' },
  });
  check('send message', sent.status === 201 && sent.json.data.message === 'Looking forward to it!');

  const thread = await api(`/messages/${member.json.user.id}`, { token: companionToken });
  check('read conversation', thread.status === 200 && thread.json.data.messages.length > 0);

  const favorite = await api(`/profiles/${priyaId}/favorite`, { method: 'POST', token: memberToken });
  check('toggle favorite', favorite.status === 200 || favorite.status === 201);

  const dashboard = await api('/admin/dashboard', { token: adminToken });
  check('admin dashboard', dashboard.status === 200 && dashboard.json.data.stats.totalUsers >= 10);

  const nonAdmin = await api('/admin/dashboard', { token: memberToken });
  check('admin routes are role protected', nonAdmin.status === 403);

  const reports = await api('/admin/reports', { token: adminToken });
  check('admin reports list', reports.status === 200 && reports.json.data.length > 0);

  const suspended = await api(`/admin/users/${priyaId}/status`, {
    method: 'PUT',
    token: adminToken,
    body: { isActive: false },
  });
  check('admin suspends account', suspended.status === 200 && suspended.json.data.isActive === false);

  const blockedLogin = await api('/auth/login', { method: 'POST', body: { email: 'priya@example.com', password: 'Companion@1234' } });
  check('suspended account cannot log in', blockedLogin.status === 403);

  await api(`/admin/users/${priyaId}/status`, { method: 'PUT', token: adminToken, body: { isActive: true } });

  const register = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Smoke Tester',
      email: `smoke-${Date.now()}@example.com`,
      password: 'Smoke@1234',
      dateOfBirth: '1998-04-12',
      gender: 'male',
      role: 'user',
      location: { city: 'Mumbai', country: 'India' },
    },
  });
  check('registration + dev verification code', register.status === 201 && Boolean(register.json.devCode));

  const underage = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Too Young',
      email: `young-${Date.now()}@example.com`,
      password: 'Smoke@1234',
      dateOfBirth: new Date(Date.now() - 86400000 * 365 * 16).toISOString().slice(0, 10),
      gender: 'male',
      role: 'user',
    },
  });
  check('18+ registration gate', underage.status === 400);

  console.log(`\n  ${pass} passed, ${fail} failed\n`);
  process.exit(fail ? 1 : 0);
};

main().catch((err) => {
  console.error('Smoke test crashed:', err.message);
  process.exit(1);
});
