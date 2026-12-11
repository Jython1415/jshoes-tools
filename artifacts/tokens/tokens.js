// joshuashew.com/artifacts/tokens/: totals only, from /data/llm-usage.json (a daily allow-listed export from Tau Ceti's usage-page; source of this page: tau-ceti pkgs/usage-page/public.*).
// Provider-neutral: every chart is about tokens and models; a model row may carry `provider` (else inferred),
// and meta.sources (else "Claude Code") names where the tokens came from, so other providers can join later.
'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sv = (t, a) => { const e = document.createElementNS(NS, t); for (const k in a || {}) e.setAttribute(k, a[k]); return e; };
  const tok = (b) => (b >= 1 ? (b >= 100 ? Math.round(b) : +b.toFixed(1)) + 'B' : b >= 0.001 ? Math.round(b * 1000) + 'M' : b > 0 ? '<1M' : '0');
  const usd = (v) => (v >= 1000 ? '$' + (v >= 1e5 || v % 1000 === 0 ? Math.round(v / 1000) : (v / 1000).toFixed(1)) + 'K' : '$' + Math.round(v));
  const pct = (v) => (v * 100).toFixed(1) + '%';
  const mlabel = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short' });
  const mlong = (m) => new Date(m + '-01T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', year: 'numeric' });
  const day = (k, o) => new Date(k + 'T00:00:00Z').toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, o));
  const PROVIDER = (m) => m.provider || (/^(opus|sonnet|haiku|fable|claude)/i.test(m.model) ? 'Anthropic' : 'Other');

  const tip = $('tip');
  const show = (ev, text) => { tip.textContent = text; tip.classList.add('on');
    const x = Math.min(ev.clientX + 12, innerWidth - tip.offsetWidth - 8); tip.style.left = x + 'px'; tip.style.top = (ev.clientY - 34) + 'px'; };
  const hide = () => tip.classList.remove('on');
  const hover = (node, text) => { node.addEventListener('pointermove', (e) => show(e, text)); node.addEventListener('pointerleave', hide);
    node.addEventListener('pointerdown', (e) => show(e, text)); };

  // Vertical bars over months. series: [{key, cls, label}], stacked bottom-up. One y-axis, 4 gridlines.
  function bars(host, rows, series, fmt, tipText) {
    const W = Math.max(280, host.clientWidth || 600), H = 190, L = 44, R = 6, T = 8, B = 22, w = W - L - R, h = H - T - B;
    const tot = rows.map((r) => series.reduce((s, x) => s + (+r[x.key] || 0), 0));
    const max = Math.max(...tot) || 1, step = niceStep(max / 4), top = Math.ceil(max / step) * step;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    for (let v = 0; v <= top + 1e-9; v += step) { const y = T + h - (v / top) * h;
      svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'grid' }));
      const t = sv('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = fmt(v); svg.append(t); }
    const bw = w / rows.length, gap = Math.max(2, bw * 0.22);
    rows.forEach((r, i) => {
      const x = L + i * bw + gap / 2, bwi = bw - gap; let y0 = T + h;
      const g = sv('g');
      series.forEach((s, si) => { const v = +r[s.key] || 0; if (!v) return; const hh = (v / top) * h; const top_ = si === series.length - 1 || series.slice(si + 1).every((n) => !(+r[n.key]));
        const y = y0 - hh + (si ? 1 : 0); // 2px surface gap between stacked fills (1px each side)
        g.append(sv('path', { d: rbar(x, y, bwi, Math.max(0, hh - (si ? 1 : 0) - (top_ ? 0 : 1)), top_ ? Math.min(4, bwi / 2) : 0), class: s.cls }));
        y0 -= hh; });
      const hit = sv('rect', { x: L + i * bw, y: T, width: bw, height: h, class: 'hit' });
      const hl = sv('rect', { x: L + i * bw, y: T, width: bw, height: h, class: 'hl' });
      hover(hit, tipText(r, tot[i]));
      svg.append(g, hit, hl);
      if (bw >= 34 || i % Math.ceil(34 / bw) === (rows.length - 1) % Math.ceil(34 / bw)) {
        const t = sv('text', { x: L + i * bw + bw / 2, y: H - 6, 'text-anchor': 'middle' }); t.textContent = mlabel(r.month); svg.append(t); }
    });
    host.replaceChildren(svg);
  }
  function rbar(x, y, w, h, r) { // rounded top only, anchored to the baseline
    r = Math.min(r, h); return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`; }
  function niceStep(raw) { const p = Math.pow(10, Math.floor(Math.log10(raw || 1))); const f = raw / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }

  function line(host, rows, key, lo, hi, fmt, tipText) {
    const W = Math.max(280, host.clientWidth || 600), H = 190, L = 40, R = 10, T = 10, B = 22, w = W - L - R, h = H - T - B;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    const Y = (v) => T + h - ((v - lo) / (hi - lo)) * h, X = (i) => L + (rows.length < 2 ? w / 2 : (i / (rows.length - 1)) * w);
    const nk = Math.round((hi - lo) / 0.05);
    for (let k = 0; k <= nk; k++) { const v = lo + k * 0.05, y = Y(v);
      svg.append(sv('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'grid' }));
      const t = sv('text', { x: L - 6, y: y + 4, 'text-anchor': 'end' }); t.textContent = fmt(v); svg.append(t); }
    svg.append(sv('path', { d: rows.map((r, i) => (i ? 'L' : 'M') + X(i) + ',' + Y(r[key])).join(''), class: 'ln' }));
    rows.forEach((r, i) => {
      const c = sv('circle', { cx: X(i), cy: Y(r[key]), r: 4, class: 'dot' }); svg.append(c);
      const span = w / Math.max(1, rows.length - 1);
      const hit = sv('rect', { x: X(i) - span / 2, y: T, width: span, height: h, class: 'hit' }); hover(hit, tipText(r)); svg.append(hit);
      if (w / rows.length >= 34 || i % Math.ceil(34 * rows.length / w) === (rows.length - 1) % Math.ceil(34 * rows.length / w)) { const t = sv('text', { x: X(i), y: H - 6, 'text-anchor': 'middle' }); t.textContent = mlabel(r.month); svg.append(t); }
    });
    host.replaceChildren(svg);
  }

  function heatmap(d) {
    const by = new Map(d.daily.map((r) => [r.day, +r.claude_code_B]));
    const first = d.daily.map((r) => r.day).sort()[0];
    const start = new Date(first.slice(0, 7) + '-01T00:00:00Z'), end = new Date(d.meta.through + 'T00:00:00Z');
    const vals = [...by.values()].filter((v) => v > 0).sort((a, b) => a - b);
    const q = (p) => vals[Math.min(vals.length - 1, Math.floor(p * vals.length))] || 0;
    const cuts = [q(0.2), q(0.4), q(0.6), q(0.8)];
    const heat = $('heat'), mon = $('hmonths'); heat.replaceChildren(); mon.replaceChildren();
    const lead = (start.getUTCDay() + 6) % 7;
    for (let i = 0; i < lead; i++) heat.appendChild(el('i', 'pad'));
    let col = 0, n = lead, lastM = '';
    for (let t = start; t <= end; t = new Date(t.getTime() + 864e5), n++) {
      const k = t.toISOString().slice(0, 10), v = by.get(k) || 0;
      if (n % 7 === 0 || n === lead) { col = Math.floor(n / 7); }
      if (k.slice(0, 7) !== lastM && t.getUTCDate() <= 7) { lastM = k.slice(0, 7); const s = el('span', '', mlabel(lastM)); s.style.gridColumn = (col + 1) + ' / span 4'; mon.appendChild(s); }
      const lv = v <= 0 ? 0 : 1 + cuts.filter((c) => v > c).length;
      const c = el('i', lv ? 'l' + lv : ''); hover(c, day(k, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + (v ? tok(v) + ' tokens' : 'none'));
      heat.appendChild(c);
    }
    heat.setAttribute('aria-label', 'Tokens per day, darker is more');
    const leg = $('hleg'); leg.replaceChildren(el('span', '', 'Less'));
    ['h0', 'h1', 'h2', 'h3', 'h4', 'h5'].forEach((v) => { const i = el('i'); i.style.background = `var(--${v})`; leg.appendChild(i); });
    leg.appendChild(el('span', '', 'More'));
  }

  function models(d) {
    const host = $('c-models'); host.replaceChildren();
    const groups = new Map();
    d.models.forEach((m) => { const p = PROVIDER(m); if (!groups.has(p)) groups.set(p, []); groups.get(p).push(m); });
    const max = Math.max(...d.models.map((m) => m.share)) || 1;
    for (const [p, ms] of groups) {
      if (groups.size > 1 || p !== 'Other') host.appendChild(el('p', 'k', p));
      ms.forEach((m) => {
        const row = el('div', 'mrow'); const t = el('div', 't'); const i = el('i'); i.style.width = (m.share / max * 100) + '%'; t.appendChild(i);
        row.append(el('span', '', m.model), t, el('span', 'v', (m.share < 0.01 ? '<1%' : Math.round(m.share * 100) + '%') + ' · ' + tok(m.claude_code_B)));
        hover(row, m.model + ': ' + tok(m.claude_code_B) + ' tokens, ' + pct(m.share) + ', ' + usd(m.api_value_usd));
        host.appendChild(row);
      });
    }
  }

  async function load() {
    let d;
    try { const r = await fetch('/data/llm-usage.json', { cache: 'no-store' }); d = await r.json(); if (!r.ok) throw 0; } catch (e) { setTimeout(load, 15000); return; }
    // Months: from the first with at least 0.1B tokens; the current month is partial.
    const fi = d.monthly.findIndex((m) => m.claude_code_B >= 0.1);
    const ms = d.monthly.slice(fi < 0 ? 0 : fi).map((m) => Object.assign({}, m, { uncached_B: Math.max(0, m.fresh_B - m.output_B) }));
    const cur = d.meta.through.slice(0, 7), part = (m) => (m.month === cur ? ' (to date)' : '');
    const S = [{ key: 'cache_read_B', cls: 's1', label: 'Cache reads' }, { key: 'uncached_B', cls: 's2', label: 'Uncached input + cache writes' }];
    const lg = $('leg-month'); lg.replaceChildren();
    S.forEach((s) => { const sp = el('span'); const b = el('b'); b.style.background = `var(--${s.cls})`; sp.append(b, s.label); lg.appendChild(sp); });
    bars($('c-month'), ms, S, tok, (r, t) => mlong(r.month) + part(r) + ' · ' + tok(t) + ' total · cache reads ' + tok(r.cache_read_B) + ' · uncached ' + tok(r.uncached_B));
    const cm = ms.filter((m) => m.claude_code_B >= 0.1).map((m) => Object.assign({ share: m.cache_read_B / m.claude_code_B }, m));
    const lo = Math.floor(Math.min(...cm.map((m) => m.share)) * 20) / 20;
    line($('c-cache'), cm, 'share', lo, 1, (v) => Math.round(v * 100) + '%', (r) => mlong(r.month) + part(r) + ' · ' + pct(r.share) + ' cache reads');
    bars($('c-out'), ms, [{ key: 'output_B', cls: 's1' }], tok, (r) => mlong(r.month) + part(r) + ' · ' + tok(r.output_B) + ' output tokens');
    bars($('c-usd'), ms, [{ key: 'api_value_usd', cls: 's1' }], usd, (r) => mlong(r.month) + part(r) + ' · ' + usd(r.api_value_usd) + ' at API list prices');
    heatmap(d);
    models(d);
    const srcs = (d.meta.sources || ['Claude Code']).join(', ');
    $('span').textContent = mlong(d.monthly[0].month) + ' – ' + day(d.meta.through, { month: 'long', day: 'numeric', year: 'numeric' });
    $('foot').textContent = 'Sources: ' + srcs + '. Prices as of ' + day(d.meta.prices_as_of, { month: 'short', day: 'numeric', year: 'numeric' }) + '.';
  }
  let last = null; const _load = load;
  load();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(load, 200); });
})();
