/* ================= HELPERS ================= */
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const rand = (a, b) => a + Math.random() * (b - a);

/* ================= LOADER (metallic gears) ================= */
function gearPath(cx, cy, teeth, ro, ri, hole) {
  const step = (Math.PI * 2) / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts = [[ri, a], [ro, a + step * 0.18], [ro, a + step * 0.42], [ri, a + step * 0.6]];
    pts.forEach(([r, ang], j) => {
      const x = cx + r * Math.cos(ang), y = cy + r * Math.sin(ang);
      d += (i === 0 && j === 0 ? 'M' : 'L') + x.toFixed(2) + ' ' + y.toFixed(2) + ' ';
    });
  }
  d += 'Z ';
  d += `M${cx + hole} ${cy} A${hole} ${hole} 0 1 0 ${cx - hole} ${cy} A${hole} ${hole} 0 1 0 ${cx + hole} ${cy} Z`;
  return d;
}
$('#gearA path').setAttribute('d', gearPath(78, 72, 14, 50, 40, 12));
$('#gearB path').setAttribute('d', gearPath(148, 72, 10, 34, 26, 8));

document.body.classList.add('loading');
let pct = 0;
const loadTimer = setInterval(() => {
  pct = Math.min(100, pct + rand(1, 4));
  $('#loadFill').style.width = pct + '%';
  $('#loadPct').textContent = Math.floor(pct) + '%';
  if (pct >= 100) {
    clearInterval(loadTimer);
    setTimeout(() => {
      $('#loader').classList.add('done');
      document.body.classList.remove('loading');
      initReveal();
    }, 350);
  }
}, 45);

/* ================= THEME + ACCENT ================= */
const root = document.documentElement;
$('#themeSwitch').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('theme', root.dataset.theme);
  setTimeout(refreshCharts, 50);
});
$$('#swatches button').forEach(b => b.addEventListener('click', () => setAccent(b.dataset.c)));
function setAccent(c) {
  root.style.setProperty('--accent', c);
  $$('#swatches button').forEach(x => x.classList.toggle('on', x.dataset.c === c));
  localStorage.setItem('accent', c);
  refreshCharts();
}
if (localStorage.getItem('theme')) root.dataset.theme = localStorage.getItem('theme');

/* ================= TERRAIN BACKGROUND ================= */
const cv = $('#terrain'), ctx = cv.getContext('2d');
let W, H, mouse = { x: 0, y: 0 }, cam = { x: 0, y: 0 };
function resize() { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; }
resize(); addEventListener('resize', resize);
addEventListener('mousemove', e => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = (e.clientY / innerHeight) * 2 - 1;
});
const COLS = 70, ROWS = 42;
function height(x, z, t) {
  return Math.sin(x * 1.6 + t * 0.3) * Math.cos(z * 0.35 + t * 0.2) * 0.9
       + Math.sin(x * 3.1 - z * 0.5 + t * 0.4) * 0.35
       + Math.cos(z * 0.9 + x * 0.7) * 0.5;
}
function drawTerrain(time) {
  const t = time / 1000;
  cam.x += (mouse.x - cam.x) * 0.04;
  cam.y += (mouse.y - cam.y) * 0.04;
  ctx.clearRect(0, 0, W, H);
  ctx.strokeStyle = css('--terrain');
  ctx.lineWidth = 0.7 * devicePixelRatio;
  const horizon = H * 0.58 - cam.y * 30 * devicePixelRatio, fov = H * 0.9, camH = 2.4 + cam.y * 0.4;
  const pts = [];
  for (let r = 0; r < ROWS; r++) {
    const z = 1.2 + r * 0.55, row = [];
    for (let c = 0; c < COLS; c++) {
      const x = (c / (COLS - 1) - 0.5) * 34;
      const y = height(x * 0.25 + cam.x * 0.6, z + t * 0.4, t) * (1 + Math.abs(cam.x) * 0.4);
      row.push([W / 2 + ((x - cam.x * 3) * fov) / z / 4, horizon + ((camH - y) * fov) / z / 4]);
    }
    pts.push(row);
  }
  ctx.beginPath();
  for (let r = 0; r < ROWS; r++) pts[r].forEach((p, c) => (c ? ctx.lineTo(...p) : ctx.moveTo(...p)));
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) (r ? ctx.lineTo(...pts[r][c]) : ctx.moveTo(...pts[r][c]));
  ctx.stroke();
  requestAnimationFrame(drawTerrain);
}
requestAnimationFrame(drawTerrain);

/* ================= SCROLL REVEAL + COUNTERS ================= */
function initReveal() {
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    const n = e.target.querySelector('[data-count]');
    if (n) countUp(n);
    io.unobserve(e.target);
  }), { threshold: 0.15 });
  $$('.reveal').forEach(el => io.observe(el));
}
function countUp(el) {
  const end = +el.dataset.count, dec = +el.dataset.dec, pre = el.dataset.pre || '', suf = el.dataset.suf || '';
  const t0 = performance.now();
  (function tick(now) {
    const p = Math.min(1, (now - t0) / 1600), e = 1 - Math.pow(1 - p, 3);
    el.textContent = pre + (end * e).toFixed(dec) + suf;
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
}

/* ================= SIMULATED DATA ================= */
const days = [...Array(30)].map((_, i) => {
  const d = new Date(2026, 10, 10 + i);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
});
const volume = days.map((_, i) => {
  const dow = (i + 2) % 7, weekend = dow === 5 || dow === 6;
  return Math.round((weekend ? 158000 : 214000) + i * 900 + rand(-9000, 9000));
});
const failed = volume.map(v => Math.round(v * rand(0.018, 0.028)));
const hourly = {
  wk: [8, 5, 3, 2, 2, 4, 14, 38, 62, 71, 74, 79, 92, 85, 73, 70, 72, 81, 88, 76, 58, 41, 26, 14].map(v => v * 410),
  we: [12, 8, 5, 3, 2, 3, 6, 14, 28, 46, 63, 75, 81, 79, 74, 71, 68, 66, 64, 60, 52, 40, 28, 17].map(v => v * 410)
};
const suspicious = [...Array(70)].map(() => {
  const risk = Math.random();
  return { x: risk > 0.8 ? rand(0, 5) : rand(0, 24), y: risk > 0.8 ? rand(18000, 95000) : rand(800, 22000), risk };
});
const flags = [
  { id: 'TX-90412', info: 'Offshore transfer · 02:14', amt: '€84,200', lvl: 'High' },
  { id: 'TX-90388', info: 'New beneficiary · 03:41', amt: '€61,750', lvl: 'High' },
  { id: 'TX-90251', info: 'Rapid split payments ×9', amt: '€27,900', lvl: 'Med' },
  { id: 'TX-90177', info: 'Geo mismatch · login FR / tx SG', amt: '€19,400', lvl: 'Med' }
];
$('#flagList').innerHTML = flags.map(f => `
  <li><div><b>${f.amt}</b><span>${f.id} · ${f.info}</span></div>
  <em class="risk ${f.lvl === 'Med' ? 'med' : ''}">${f.lvl}</em></li>`).join('');

/* ================= CHARTS ================= */
Chart.defaults.font.family = 'Inter';
Chart.defaults.plugins.legend.labels.usePointStyle = true;
const charts = {};
const hexA = (hex, a) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
const fmtK = v => (v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v);

function baseOpts(extra = {}) {
  const grid = css('--line'), txt = css('--muted');
  return {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: txt } },
      tooltip: { backgroundColor: '#111', padding: 12, cornerRadius: 8, titleFont: { weight: 600 } }
    },
    scales: {
      x: { grid: { color: grid }, ticks: { color: txt } },
      y: { grid: { color: grid }, ticks: { color: txt, callback: fmtK } }
    },
    ...extra
  };
}

function buildCharts() {
  const A = css('--accent');

  // 01 Volume
  charts.vol = new Chart($('#volChart'), {
    type: 'line',
    data: {
      labels: days,
      datasets: [
        { label: 'Transactions', data: volume, borderColor: A, borderWidth: 2.5, tension: 0.4, pointRadius: 0, pointHoverRadius: 6, fill: true,
          backgroundColor: c => {
            const g = c.chart.ctx.createLinearGradient(0, 0, 0, 360);
            g.addColorStop(0, hexA(css('--accent'), 0.35)); g.addColorStop(1, hexA(css('--accent'), 0));
            return g;
          } },
        { label: 'Failed', data: failed, borderColor: '#ef4444', borderWidth: 2, borderDash: [5, 5], tension: 0.4, pointRadius: 0, yAxisID: 'y2' }
      ]
    },
    options: baseOpts({
      scales: {
        x: { grid: { display: false }, ticks: { color: css('--muted'), maxTicksLimit: 10 } },
        y: { grid: { color: css('--line') }, ticks: { color: css('--muted'), callback: fmtK } },
        y2: { position: 'right', grid: { display: false }, ticks: { color: '#ef4444', callback: fmtK } }
      }
    })
  });

  // 02 Payment mix
  charts.pay = new Chart($('#payChart'), {
    type: 'doughnut',
    data: {
      labels: ['Card', 'SEPA Transfer', 'Instant Payment', 'Mobile Wallet', 'Direct Debit'],
      datasets: [{ data: [46, 24, 15, 11, 4], borderWidth: 0, hoverOffset: 14,
        backgroundColor: [A, hexA(A, 0.75), hexA(A, 0.5), hexA(A, 0.3), hexA(A, 0.15)] }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '68%',
      plugins: {
        legend: { position: 'right', labels: { color: css('--muted'), padding: 14 } },
        tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw}%` } }
      }
    }
  });

  // 03 Customer activity
  charts.cust = new Chart($('#custChart'), {
    type: 'bar',
    data: {
      labels: [...Array(24)].map((_, h) => String(h).padStart(2, '0') + 'h'),
      datasets: [{ label: 'Active customers', data: hourly.wk, borderRadius: 4,
        backgroundColor: hourly.wk.map(v => (v > 34000 ? A : hexA(A, 0.35))) }]
    },
    options: baseOpts({ plugins: { legend: { display: false } } })
  });

  // 04 Failed reasons
  charts.fail = new Chart($('#failChart'), {
    type: 'bar',
    data: {
      labels: ['Insufficient funds', 'Authentication timeout', 'Card limit exceeded', 'Invalid IBAN', 'Network / gateway error'],
      datasets: [{ label: 'Failed transactions · 30D', data: [52840, 31260, 22410, 14980, 9730], borderRadius: 6,
        backgroundColor: ['#ef4444', hexA('#ef4444', 0.75), hexA('#ef4444', 0.55), hexA('#ef4444', 0.4), A] }]
    },
    options: baseOpts({ indexAxis: 'y', plugins: { legend: { display: false } },
      scales: {
        x: { grid: { color: css('--line') }, ticks: { color: css('--muted'), callback: fmtK } },
        y: { grid: { display: false }, ticks: { color: css('--text') } }
      } })
  });

  // 05 Suspicious
  charts.sus = new Chart($('#susChart'), {
    type: 'scatter',
    data: {
      datasets: [
        { label: 'Normal', data: suspicious.filter(p => p.risk <= 0.8), backgroundColor: hexA(A, 0.55), pointRadius: 5 },
        { label: 'Flagged', data: suspicious.filter(p => p.risk > 0.8), backgroundColor: '#ef4444', pointRadius: 8, pointHoverRadius: 11 }
      ]
    },
    options: baseOpts({
      interaction: { mode: 'nearest', intersect: true },
      plugins: {
        legend: { labels: { color: css('--muted') } },
        tooltip: { callbacks: { label: c => ` €${Math.round(c.raw.y).toLocaleString()} at ${c.raw.x.toFixed(1)}h` } }
      },
      scales: {
        x: { min: 0, max: 24, title: { display: true, text: 'Hour of day', color: css('--muted') }, grid: { color: css('--line') }, ticks: { color: css('--muted') } },
        y: { title: { display: true, text: 'Amount (€)', color: css('--muted') }, grid: { color: css('--line') }, ticks: { color: css('--muted'), callback: fmtK } }
      }
    })
  });
}

function refreshCharts() {
  if (!charts.vol) return;
  Object.values(charts).forEach(c => c.destroy());
  buildCharts();
}
buildCharts();
setAccent(localStorage.getItem('accent') || '#00d4a6');

// Interactions
$$('#rangeSeg button').forEach(b => b.addEventListener('click', () => {
  $$('#rangeSeg button').forEach(x => x.classList.toggle('on', x === b));
  const n = +b.dataset.r;
  charts.vol.data.labels = days.slice(-n);
  charts.vol.data.datasets[0].data = volume.slice(-n);
  charts.vol.data.datasets[1].data = failed.slice(-n);
  charts.vol.update();
}));
$$('#daySeg button').forEach(b => b.addEventListener('click', () => {
  $$('#daySeg button').forEach(x => x.classList.toggle('on', x === b));
  const d = hourly[b.dataset.d], A = css('--accent');
  charts.cust.data.datasets[0].data = d;
  charts.cust.data.datasets[0].backgroundColor = d.map(v => (v > 34000 ? A : hexA(A, 0.35)));
  charts.cust.update();
}));

/* ================= STEP POPUP WINDOWS ================= */
const steps = {
  1: { title: 'Transaction Volume', text: 'Daily transaction count over the last 30 days, with failed transactions on a second axis.',
       list: ['Weekday peaks around 215k transactions/day', 'Weekend dips are expected (≈ −25%)', 'Failed line should stay flat — spikes signal incidents'] },
  2: { title: 'Payment Mix', text: 'Share of transactions by payment channel. Tracks adoption trends across products.',
       list: ['Cards remain dominant at 46%', 'Instant payments growing fastest (+3 pts QoQ)', 'Hover a slice to see its exact share'] },
  3: { title: 'Customer Activity', text: 'Active customers per hour. Highlighted bars mark peak load windows.',
       list: ['Weekday peaks: 12h lunch and 18h evening', 'Weekend activity is flatter and later', 'Used for capacity and support staffing'] },
  4: { title: 'Failed Transactions', text: 'Root causes of failures over 30 days, ranked by volume.',
       list: ['Insufficient funds = customer-side, not system', 'Auth timeouts point to 3-D Secure friction', 'Gateway errors are the only pure tech failures'] },
  5: { title: 'Suspicious Transfers', text: 'Each dot is a transfer plotted by hour and amount. Red dots were flagged by risk rules.',
       list: ['High amounts at night (00h–05h) are the main pattern', 'Rules: new beneficiary, geo mismatch, split payments', 'Top flagged cases are listed for analyst review'] }
};
let current = 1;
function openStep(n) {
  current = n;
  const s = steps[n];
  $('#winTitle').textContent = `step-0${n}.info`;
  $('#winStep').textContent = '0' + n;
  $('#winHead').textContent = s.title;
  $('#winText').textContent = s.text;
  $('#winList').innerHTML = s.list.map(l => `<li>${l}</li>`).join('');
  $('#modal').classList.add('open');
}
const closeModal = () => $('#modal').classList.remove('open');
$$('.info').forEach(b => b.addEventListener('click', () => openStep(+b.dataset.step)));
$('#closeModal').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
$('#nextStep').addEventListener('click', () => openStep(current % 5 + 1));
$('#prevStep').addEventListener('click', () => openStep(current === 1 ? 5 : current - 1));
addEventListener('keydown', e => {
  if (!$('#modal').classList.contains('open')) return;
  if (e.key === 'Escape') closeModal();
  if (e.key === 'ArrowRight') $('#nextStep').click();
  if (e.key === 'ArrowLeft') $('#prevStep').click();
});
