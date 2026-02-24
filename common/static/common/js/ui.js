/* ===================================================
   IRCTC Mini — User App JS  (static/common/js/ui.js)
   =================================================== */
const TK = 'irctc_jwt', UK = 'irctc_user';
let seats = 1;

const $ = id => document.getElementById(id);
const gT = () => localStorage.getItem(TK) || '';
const gU = () => { try { return JSON.parse(localStorage.getItem(UK) || '{}'); } catch { return {}; } };
function sv(t, u) { localStorage.setItem(TK, t); localStorage.setItem(UK, JSON.stringify(u)); }
function cl() { localStorage.removeItem(TK); localStorage.removeItem(UK); }

function toast(m, tp = 'info') {
  const e = document.createElement('div');
  e.className = `ti ${tp}`; e.textContent = m;
  $('toast').appendChild(e); setTimeout(() => e.remove(), 3500);
}
function sA(id, m, tp = 'err') { const e = $(id); e.textContent = m; e.className = `alert ${tp}`; }
function hA(id) { const e = $(id); e.className = 'alert'; e.textContent = ''; }

async function api(p, { method = 'GET', body, auth = true } = {}) {
  const h = { 'Content-Type': 'application/json' };
  if (auth) { const t = gT(); if (t) h['Authorization'] = 'Bearer ' + t; }
  const r = await fetch(p, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const ct = r.headers.get('content-type') || '';
  return { ok: r.ok, status: r.status, data: ct.includes('json') ? await r.json() : await r.text() };
}

/* ── Auth Gate ─────────────────────────────────── */
function showApp() {
  $('authScreen').style.display = 'none'; $('appScreen').style.display = 'block';
  const u = gU(); $('nUN').textContent = u.name || u.email || 'User'; $('nUE').textContent = u.email || '';
}
function showAuth() { $('appScreen').style.display = 'none'; $('authScreen').style.display = 'flex'; }
gT() ? showApp() : showAuth();

/* ── Auth Tabs ─────────────────────────────────── */
$('tabL').addEventListener('click', () => {
  $('tabL').classList.add('active'); $('tabR').classList.remove('active');
  $('fL').classList.add('active'); $('fR').classList.remove('active');
});
$('tabR').addEventListener('click', () => {
  $('tabR').classList.add('active'); $('tabL').classList.remove('active');
  $('fR').classList.add('active'); $('fL').classList.remove('active');
});

/* ── Login ─────────────────────────────────────── */
$('btnL').addEventListener('click', async () => {
  hA('lA');
  const { ok, data } = await api('/api/login/', {
    method: 'POST', body: { email: $('lE').value.trim(), password: $('lP').value }, auth: false
  });
  if (ok) { sv(data.access, { email: $('lE').value.trim() }); toast('🔐 Logged in!', 'ok'); showApp(); }
  else sA('lA', data.non_field_errors?.[0] || data.detail || 'Login failed.', 'err');
});

/* ── Register ──────────────────────────────────── */
$('btnR').addEventListener('click', async () => {
  hA('rA');
  const n = $('rN').value.trim(), e = $('rE').value.trim(), p = $('rP').value;
  if (!n || !e || !p) { sA('rA', 'All fields are required.', 'err'); return; }
  const { ok, data } = await api('/api/register/', { method: 'POST', body: { name: n, email: e, password: p }, auth: false });
  if (ok) { sv(data.access, { name: data.user?.name || n, email: e }); toast('✅ Account created!', 'ok'); showApp(); }
  else sA('rA', data.email?.[0] || data.password?.[0] || data.non_field_errors?.[0] || JSON.stringify(data), 'err');
});

/* ── Logout ────────────────────────────────────── */
$('btnOut').addEventListener('click', () => { cl(); showAuth(); toast('👋 Signed out', 'info'); });

/* ── Navigation ────────────────────────────────── */
document.querySelectorAll('.nn[data-page]').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('.nn').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); $('page-' + b.dataset.page).classList.add('active');
    if (b.dataset.page === 'mybookings') loadMB();
  });
});

/* ── Search Trains ─────────────────────────────── */
$('btnSr').addEventListener('click', async () => {
  hA('sA');
  const src = $('tF').value.trim(), dst = $('tT').value.trim();
  if (!src || !dst) { sA('sA', 'Source and destination are required.', 'err'); return; }
  const p = new URLSearchParams({ source: src, destination: dst });
  if ($('tD').value) p.set('date', $('tD').value);
  const { ok, data } = await api('/api/trains/search/?' + p);
  if (!ok) { sA('sA', data.error || 'Search failed.', 'err'); return; }
  renderT(data);
});

function renderT(list) {
  const el = $('sR');
  if (!list?.length) { el.innerHTML = `<div class="em"><div class="ei">🚆</div><p>No trains found.</p></div>`; return; }
  el.innerHTML = list.map(t => {
    const a = t.available_seats, c = a > 20 ? 'good' : a > 0 ? 'low' : 'none';
    return `<div class="tc" onclick="selT(${t.id})">
      <div class="tr"><span class="st">${t.source}</span><div class="rl"></div><span class="ra">▶</span><span class="st">${t.destination}</span><span class="ab2 ${c}">${a > 0 ? a + ' seats' : 'Full'}</span></div>
      <div class="tm">
        <span class="ch">🚆 <strong>${t.train_number}</strong></span>
        <span class="ch">📛 <strong>${t.name}</strong></span>
        <span class="ch">🕐 <strong>${t.departure_time}</strong></span>
        <span class="ch">🕕 <strong>${t.arrival_time}</strong></span>
        ${t.journey_date ? `<span class="ch">📅 <strong>${t.journey_date}</strong></span>` : ''}
        <span class="ch" style="margin-left:auto;color:var(--dim)">ID ${t.id}</span>
      </div></div>`;
  }).join('');
}

function selT(id) {
  $('bTI').value = id;
  document.querySelectorAll('.nn').forEach(x => x.classList.remove('active'));
  document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
  document.querySelector('[data-page="book"]').classList.add('active');
  $('page-book').classList.add('active');
  toast('🎫 Train #' + id + ' selected', 'info');
}

/* ── Seat Counter ──────────────────────────────── */
$('sM').addEventListener('click', () => { if (seats > 1) { seats--; $('sCnt').textContent = seats; } });
$('sP').addEventListener('click', () => { if (seats < 20) { seats++; $('sCnt').textContent = seats; } });

/* ── Book Ticket ───────────────────────────────── */
$('btnBk').addEventListener('click', async () => {
  hA('bA'); $('bR').style.display = 'none';
  const tid = $('bTI').value.trim();
  if (!tid) { sA('bA', 'Please enter or select a Train ID.', 'err'); return; }
  const { ok, data } = await api('/api/bookings/', { method: 'POST', body: { train_id: tid, seats } });
  if (ok) {
    toast('🎫 Confirmed!', 'ok');
    $('bRC').innerHTML = `
      <div class="tr" style="margin-bottom:10px">
        <span class="st">${data.source || ''}</span><div class="rl"></div><span class="ra">▶</span><span class="st">${data.destination || ''}</span>
      </div>
      <div class="tm">
        <span class="ch">🆔 <strong>#${data.booking_id}</strong></span>
        <span class="ch">🚆 <strong>${data.train_number} – ${data.train_name}</strong></span>
        <span class="ch">🪑 <strong>${data.seats_booked} seat(s)</strong></span>
        <span class="ch">✅ <strong>${data.status}</strong></span>
      </div>`;
    $('bR').style.display = 'block';
  } else sA('bA', data.error || 'Booking failed.', 'err');
});

/* ── My Bookings ───────────────────────────────── */
async function loadMB() {
  const { ok, data } = await api('/api/bookings/my/');
  if (!ok) { sA('mbA', 'Failed to load.', 'err'); return; }
  const el = $('mbL');
  if (!data?.length) { el.innerHTML = `<div class="em"><div class="ei">📭</div><p>No bookings yet.</p></div>`; return; }
  el.innerHTML = data.map(b => `
    <div class="bkc">
      <span class="bs ${b.status}">${b.status}</span>
      <div class="bi">
        <div class="br">🚆 ${b.train.source} → ${b.train.destination}</div>
        <div class="bd">${b.train.train_number} · ${b.train.name} · ${b.seats_booked} seat(s)<br>
          Dep: ${b.train.departure_time} · Arr: ${b.train.arrival_time}${b.train.journey_date ? ' · 📅 ' + b.train.journey_date : ''}<br>
          Booked: ${new Date(b.booking_time).toLocaleString('en-IN')}
        </div>
      </div>
      <div style="font-size:12px;color:var(--dim)">#${b.id}</div>
    </div>`).join('');
}
$('btnRef').addEventListener('click', loadMB);
