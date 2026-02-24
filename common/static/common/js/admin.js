/* ===================================================
   IRCTC Admin Panel — JS  (static/common/js/admin.js)
   =================================================== */
const ATK = 'irctc_admin_jwt', AEK = 'irctc_admin_email';
const $ = id => document.getElementById(id);
const gT = () => localStorage.getItem(ATK) || '';
function sv(t) { localStorage.setItem(ATK, t); }
function cl() { localStorage.removeItem(ATK); localStorage.removeItem(AEK); }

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
function showPanel(email) {
    $('aS').style.display = 'none'; $('aA').style.display = 'block';
    $('aNE').textContent = email; loadDashboard();
}
function showLogin() { $('aA').style.display = 'none'; $('aS').style.display = 'flex'; }

if (gT()) { showPanel(localStorage.getItem(AEK) || 'admin'); } else { showLogin(); }

$('btnAL').addEventListener('click', async () => {
    hA('aLA');
    const email = $('aE').value.trim(), pass = $('aP').value;
    if (!email || !pass) { sA('aLA', 'Email and password are required.', 'err'); return; }
    const { ok, data } = await api('/api/login/', { method: 'POST', body: { email, password: pass }, auth: false });
    if (!ok) { sA('aLA', data.non_field_errors?.[0] || data.detail || 'Login failed.', 'err'); return; }
    sv(data.access); localStorage.setItem(AEK, email);
    const chk = await api('/api/trains/list/');
    if (!chk.ok && chk.status === 403) { cl(); sA('aLA', 'Access denied — this account is not an admin.', 'err'); return; }
    toast('⚙️ Admin login successful!', 'ok'); showPanel(email);
});
$('btnAO').addEventListener('click', () => { cl(); showLogin(); toast('👋 Signed out', 'info'); });

/* ── Navigation ────────────────────────────────── */
function sp(name) {
    document.querySelectorAll('.nn').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.page').forEach(x => x.classList.remove('active'));
    const b = document.querySelector(`[data-page="${name}"]`); if (b) b.classList.add('active');
    const pg = $('page-' + name); if (pg) pg.classList.add('active');
    if (name === 'trains') loadTrains();
    if (name === 'dashboard') loadDashboard();
    if (name === 'analytics') loadAnalytics();
}
document.querySelectorAll('.nn[data-page]').forEach(b => b.addEventListener('click', () => sp(b.dataset.page)));

/* ── Dashboard ─────────────────────────────────── */
async function loadDashboard() {
    const tr = await api('/api/trains/list/?limit=5');
    if (tr.ok) {
        $('stT').textContent = tr.data.total;
        const recent = tr.data.trains;
        $('dbTrains').innerHTML = recent.length ? recent.map(t => `
      <div style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid var(--bo)">
        <span style="font-weight:700;color:var(--ac);min-width:30px">#${t.id}</span>
        <span style="font-weight:600">${t.train_number}</span>
        <span style="color:var(--mu)">${t.name}</span>
        <span style="margin-left:auto;font-size:12px;color:var(--mu)">${t.source} → ${t.destination}</span>
        <span class="av ${t.available_seats > 20 ? 'good' : t.available_seats > 0 ? 'low' : 'none'}">${t.available_seats}</span>
      </div>`).join('') : '<p style="color:var(--mu);font-size:13px">No trains yet.</p>';
    }
    const bk = await api('/api/bookings/stats/');
    if (bk.ok) {
        $('stB').textContent = bk.data.total;
        $('stB').title = `✅ Confirmed: ${bk.data.confirmed}  ❌ Cancelled: ${bk.data.cancelled}`;
    } else { $('stB').textContent = '—'; }
    const an = await api('/api/analytics/top-routes/');
    $('stR').textContent = an.ok && an.data?.length ? an.data.reduce((s, d) => s + (d.count || 0), 0) : '—';
}

/* ── Manage Trains ─────────────────────────────── */
let tPage = 0, tPerPage = 15, tTotal = 0, tQuery = '', searchTimer = null;
function debounceSearch() { clearTimeout(searchTimer); searchTimer = setTimeout(() => { tPage = 0; loadTrains(); }, 350); }

async function loadTrains() {
    const tb = $('tTB');
    tb.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--mu)">Loading trains…</td></tr>`;
    tQuery = $('tQ').value.trim();
    const p = new URLSearchParams({ limit: tPerPage, offset: tPage * tPerPage });
    if (tQuery) p.set('q', tQuery);
    const { ok, data } = await api('/api/trains/list/?' + p);
    if (!ok) { tb.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:24px;color:var(--dn)">Failed to load trains.</td></tr>`; return; }
    tTotal = data.total;
    $('tCount').textContent = `${tTotal} train${tTotal !== 1 ? 's' : ''} found`;
    $('stT').textContent = tTotal;
    if (!data.trains.length) {
        tb.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:30px;color:var(--mu)">No trains found. Add one using "Add / Edit Train".</td></tr>`;
    } else {
        tb.innerHTML = data.trains.map(t => {
            const a = t.available_seats, c = a > 20 ? 'good' : a > 0 ? 'low' : 'none';
            return `<tr>
        <td class="tn">#${t.id}</td>
        <td><strong>${t.train_number}</strong></td>
        <td>${t.name}</td>
        <td>${t.source} → ${t.destination}</td>
        <td>${t.departure_time}</td>
        <td>${t.arrival_time}</td>
        <td>${t.total_seats}</td>
        <td><span class="av ${c}">${a}</span></td>
        <td>${t.journey_date || '—'}</td>
        <td><button class="eb" onclick='editT(${JSON.stringify(t).replace(/'/g, "&#39;")})'>✏️ Edit</button></td>
      </tr>`;
        }).join('');
    }
    const totalPages = Math.max(1, Math.ceil(tTotal / tPerPage));
    $('pgInfo').textContent = `Page ${tPage + 1} of ${totalPages}`;
    $('pgPrev').disabled = tPage === 0;
    $('pgNext').disabled = (tPage + 1) >= totalPages;
}
function changePage(d) { tPage = Math.max(0, tPage + d); loadTrains(); }
$('btnTR').addEventListener('click', () => { tPage = 0; loadTrains(); });

/* ── Edit Train (fill form) ────────────────────── */
function editT(t) {
    $('tuId').value = t.id || ''; $('tuNum').value = t.train_number || '';
    $('tuName').value = t.name || ''; $('tuSrc').value = t.source || '';
    $('tuDest').value = t.destination || ''; $('tuDep').value = t.departure_time || '';
    $('tuArr').value = t.arrival_time || ''; $('tuTotal').value = t.total_seats || '';
    $('tuAvail').value = t.available_seats || ''; $('tuDate').value = t.journey_date || '';
    sp('addtrain'); toast('✏️ Train loaded for editing', 'info');
}

/* ── Save Train ────────────────────────────────── */
$('btnST').addEventListener('click', async () => {
    hA('atA');
    const body = {};
    if ($('tuId').value) body.id = $('tuId').value;
    if ($('tuNum').value) body.train_number = $('tuNum').value;
    if ($('tuName').value) body.name = $('tuName').value;
    if ($('tuSrc').value) body.source = $('tuSrc').value;
    if ($('tuDest').value) body.destination = $('tuDest').value;
    if ($('tuDep').value) body.departure_time = $('tuDep').value;
    if ($('tuArr').value) body.arrival_time = $('tuArr').value;
    if ($('tuTotal').value) body.total_seats = $('tuTotal').value;
    if ($('tuAvail').value) body.available_seats = $('tuAvail').value;
    if ($('tuDate').value) body.journey_date = $('tuDate').value;
    const { ok, data } = await api('/api/trains/', { method: 'POST', body });
    if (ok) {
        toast(`✅ Train "${data.name}" ${data.created ? 'created' : 'updated'}!`, 'ok');
        sA('atA', `Train "${data.name}" (${data.train_number}) — ID #${data.id} ${data.created ? 'created' : 'updated'} successfully.`, 'ok');
    } else { sA('atA', data.error || data.detail || JSON.stringify(data), 'err'); }
});

$('btnCF').addEventListener('click', () => {
    ['tuId', 'tuNum', 'tuName', 'tuSrc', 'tuDest', 'tuDep', 'tuArr', 'tuTotal', 'tuAvail', 'tuDate'].forEach(id => $(id).value = '');
    hA('atA');
});

/* ── Analytics (Chart.js) ────────────────────── */
let chartRoutes = null, chartBookings = null, chartSeats = null;

function destroyCharts() {
    if (chartRoutes) { chartRoutes.destroy(); chartRoutes = null; }
    if (chartBookings) { chartBookings.destroy(); chartBookings = null; }
    if (chartSeats) { chartSeats.destroy(); chartSeats = null; }
}

async function loadAnalytics() {
    hA('anA');
    $('anCharts').style.display = 'none';
    $('anLoading').style.display = 'block';
    destroyCharts();

    const [routeRes, bkRes, trainRes] = await Promise.all([
        api('/api/analytics/top-routes/'),
        api('/api/bookings/stats/'),
        api('/api/trains/list/?limit=100'),
    ]);
    $('anLoading').style.display = 'none';

    if (!routeRes.ok && !bkRes.ok) { sA('anA', 'Failed to load analytics data.', 'err'); return; }
    $('anCharts').style.display = 'block';

    // Chart 1: Top Routes (horizontal bar)
    if (routeRes.ok && routeRes.data?.length) {
        const routes = routeRes.data.slice(0, 8);
        chartRoutes = new Chart($('chartRoutes'), {
            type: 'bar',
            data: {
                labels: routes.map(r => `${r.source || '?'} → ${r.destination || '?'}`),
                datasets: [{
                    label: 'Searches',
                    data: routes.map(r => r.count),
                    backgroundColor: routes.map((_, i) => `hsla(${28 + i * 18}, 90%, 60%, 0.82)`),
                    borderColor: routes.map((_, i) => `hsla(${28 + i * 18}, 90%, 55%, 1)`),
                    borderWidth: 1, borderRadius: 8,
                }]
            },
            options: {
                indexAxis: 'y', responsive: true,
                animation: { duration: 800, easing: 'easeOutQuart' },
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: ctx => ` ${ctx.raw} searches` } }
                },
                scales: {
                    x: { grid: { color: 'rgba(255,160,60,.08)' }, ticks: { color: '#9a8a7a' } },
                    y: { grid: { display: false }, ticks: { color: '#f0e8dc', font: { weight: '600' } } }
                }
            }
        });
    } else {
        $('chartRoutes').parentElement.innerHTML += '<p style="color:var(--mu);font-size:13px;margin-top:8px">No search logs yet — search for trains in the User App first!</p>';
    }

    // Chart 2: Booking status (doughnut)
    if (bkRes.ok) {
        const { confirmed = 0, cancelled = 0 } = bkRes.data;
        chartBookings = new Chart($('chartBookings'), {
            type: 'doughnut',
            data: {
                labels: ['Confirmed', 'Cancelled'],
                datasets: [{
                    data: [confirmed, cancelled],
                    backgroundColor: ['rgba(34,211,165,.8)', 'rgba(244,63,94,.8)'],
                    borderColor: ['#22d3a5', '#f43f5e'],
                    borderWidth: 2, hoverOffset: 12,
                }]
            },
            options: {
                cutout: '68%',
                animation: { duration: 900, easing: 'easeOutBounce' },
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw}` } }
                }
            }
        });
        $('bkLegend').innerHTML =
            `<span style="color:#22d3a5">✅ Confirmed: <strong>${confirmed}</strong></span>` +
            `<span style="color:#f43f5e">❌ Cancelled: <strong>${cancelled}</strong></span>`;
    }

    // Chart 3: Seat availability per train (grouped bar)
    if (trainRes.ok && trainRes.data.trains?.length) {
        const trains = trainRes.data.trains.slice(0, 10);
        chartSeats = new Chart($('chartSeats'), {
            type: 'bar',
            data: {
                labels: trains.map(t => t.train_number),
                datasets: [
                    {
                        label: 'Available Seats',
                        data: trains.map(t => t.available_seats),
                        backgroundColor: 'rgba(34,211,165,.75)', borderColor: '#22d3a5',
                        borderWidth: 1, borderRadius: 6,
                    },
                    {
                        label: 'Booked Seats',
                        data: trains.map(t => t.total_seats - t.available_seats),
                        backgroundColor: 'rgba(244,63,94,.65)', borderColor: '#f43f5e',
                        borderWidth: 1, borderRadius: 6,
                    }
                ]
            },
            options: {
                responsive: true,
                animation: { duration: 700, easing: 'easeOutQuart' },
                plugins: { legend: { display: true, labels: { color: '#f0e8dc', font: { size: 12 } } } },
                scales: {
                    x: { grid: { color: 'rgba(255,160,60,.08)' }, ticks: { color: '#9a8a7a' } },
                    y: { grid: { color: 'rgba(255,160,60,.06)' }, ticks: { color: '#9a8a7a' } }
                }
            }
        });
    }
}
