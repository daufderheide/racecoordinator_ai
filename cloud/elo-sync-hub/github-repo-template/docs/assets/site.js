// Driver Rankings site: a static page that reads the JSON the rebuild script publishes in data/.
// Routes: #/ (clubs), #/drivers (all drivers), #/about, #/club/<id>, #/club/<id>/driver/<key>,
// #/club/<id>/race/<fingerprint> (a race with lap times, #1328).
//
// Every chart is worked out here from the snapshot each club already sends (ratings + rating
// history per driver); the snapshot format doesn't change.
(function () {
  "use strict";

  const view = document.getElementById("view");
  const cache = new Map();
  const DAY = 86400000;
  const START = 1500; // every driver starts here

  // Series colours, in a fixed order (never by rank). Checked for colour-blind separation;
  // the neon ones are brighter than usual on purpose: that's the Race Results look.
  const SERIES = {
    race: ["#00e5ff", "#ff2bd6", "#ffd600", "#2979ff", "#ff6d00", "#00e676"],
    classic: ["#38bdf8", "#f472b6", "#fbbf24", "#818cf8", "#fb923c", "#4ade80"],
  };

  function load(path) {
    if (!cache.has(path)) {
      cache.set(
        path,
        fetch("data/" + path, { cache: "no-cache" }).then((r) => {
          if (!r.ok) throw new Error(path + ": " + r.status);
          return r.json();
        }),
      );
    }
    return cache.get(path);
  }

  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  const fmtRating = (n) => Math.round(n).toLocaleString();
  const fmtDate = (t) =>
    t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "–";
  const fmtDay = (t) => new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const signed = (n, digits = 0) => (n > 0 ? "+" : n < 0 ? "−" : "±") + Math.abs(n).toFixed(digits);
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  function ago(t) {
    if (!t) return "never";
    const days = Math.floor((Date.now() - t) / DAY);
    if (days <= 0) return "today";
    if (days === 1) return "yesterday";
    if (days < 30) return days + " days ago";
    return fmtDate(t);
  }

  function change(n) {
    if (!n) return '<span class="flat">±0</span>';
    const cls = n > 0 ? "up" : "down";
    return `<span class="${cls}">${n > 0 ? "▲" : "▼"} ${Math.abs(n).toFixed(1)}</span>`;
  }

  const initials = (name) =>
    String(name)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("");

  const pos = (p) => `<span class="pos ${p <= 3 ? "p" + p : ""}">${p}</span>`;
  const driverHref = (clubId, key) => `#/club/${encodeURIComponent(clubId)}/driver/${encodeURIComponent(key)}`;

  function band(title, text) {
    return `<div class="band"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
  }

  function stat(value, label, sub) {
    const words = /[a-z]{3,}/i.test(String(value)); // "2 days ago" gets a smaller size than a number
    return `<div class="stat${words ? " words" : ""}"><b>${esc(value)}</b><span>${esc(label)}</span>${sub ? `<em>${sub}</em>` : ""}</div>`;
  }

  function panel(title, sub, body, extra = "") {
    return `<section class="card panel ${extra}"><div class="panel-head"><h3 class="panel-title">${esc(title)}</h3>${
      sub ? `<p class="panel-sub">${esc(sub)}</p>` : ""
    }</div>${body}</section>`;
  }

  const theme = () => document.documentElement.dataset.theme || "race";
  const palette = () => SERIES[theme()] || SERIES.race;
  const isRace = () => theme() === "race";
  let chartId = 0;
  const glow = (id) =>
    isRace()
      ? `<defs><filter id="${id}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="3000" height="2000"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
      : "";
  const tipAttr = (html) => `data-tip="${esc(html)}"`;

  // ---------- what the charts are made from ----------
  // Works out, once per club: every race moment, each driver's change per race, form, peak,
  // 30-day change, streak, and everyone's position after every race.
  function clubModel(c) {
    if (c._m) return c._m;
    const drivers = c.leaderboard;
    const field = new Map();
    for (const d of drivers) for (const p of d.history) field.set(p[0], (field.get(p[0]) || 0) + 1);
    const events = [...field.keys()].sort((a, b) => a - b);
    const lastEvent = events.length ? events[events.length - 1] : c.updated_at || Date.now();
    const cutoff = lastEvent - 30 * DAY;

    for (const d of drivers) {
      const h = d.history;
      d._changes = h.map((p, i) => [p[0], p[1] - (i ? h[i - 1][1] : START), p[1]]);
      d._peak = h.length ? h.reduce((m, p) => (p[1] > m[1] ? p : m)) : [d.last_raced, d.rating];
      const before = h.filter((p) => p[0] <= cutoff);
      const inWindow = h.some((p) => p[0] > cutoff);
      d._d30 = inWindow ? d.rating - (before.length ? before[before.length - 1][1] : START) : 0;
      d._races30 = h.filter((p) => p[0] > cutoff).length;
      let streak = 0;
      const ch = d._changes;
      if (ch.length) {
        const sign = Math.sign(ch[ch.length - 1][1]);
        for (let i = ch.length - 1; i >= 0 && Math.sign(ch[i][1]) === sign && sign !== 0; i--) streak++;
        d._streak = sign * streak;
      } else d._streak = 0;
    }

    // Position after every race: replay everyone's latest rating at that moment.
    const ptr = new Map(drivers.map((d) => [d.key, 0]));
    const ranks = new Map(drivers.map((d) => [d.key, []]));
    for (const t of events) {
      const live = [];
      for (const d of drivers) {
        let i = ptr.get(d.key);
        while (i < d.history.length && d.history[i][0] <= t) i++;
        ptr.set(d.key, i);
        if (i > 0) live.push([d, d.history[i - 1][1]]);
      }
      live.sort((a, b) => b[1] - a[1]);
      live.forEach(([d], r) => ranks.get(d.key).push([t, r + 1]));
    }

    const byDay = new Map();
    for (const t of events) {
      const day = new Date(t).setHours(0, 0, 0, 0);
      byDay.set(day, (byDay.get(day) || 0) + 1);
    }

    const ratings = drivers.map((d) => d.rating);
    c._m = {
      events,
      lastEvent,
      cutoff,
      ranks,
      byDay,
      avgField: events.length ? [...field.values()].reduce((a, b) => a + b, 0) / events.length : 0,
      races30: events.filter((t) => t > cutoff).length,
      spread: ratings.length ? Math.max(...ratings) - Math.min(...ratings) : 0,
      // Form bars scale to a typical big change (90th percentile), so one wild race doesn't flatten the rest.
      maxAbsChange: (() => {
        const all = drivers.flatMap((d) => d._changes.slice(-6).map((x) => Math.abs(x[1]))).sort((a, b) => a - b);
        return Math.max(1, all[Math.floor(all.length * 0.9)] || 1);
      })(),
    };
    return c._m;
  }

  // ---------- small charts ----------
  function sparkline(history) {
    if (!history || history.length < 2) return "";
    const pts = history.slice(-20);
    const ys = pts.map((p) => p[1]);
    const min = Math.min(...ys);
    const max = Math.max(...ys);
    const span = max - min || 1;
    const d = pts
      .map((p, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 106 + 2).toFixed(1)},${(26 - ((p[1] - min) / span) * 24).toFixed(1)}`)
      .join(" ");
    return `<svg class="spark" viewBox="0 0 110 28" aria-hidden="true"><path d="${d}"/></svg>`;
  }

  // Form: the last races as little bars, up above the line for a gain, down below it for a loss.
  function formBars(d, maxAbs, n = 6) {
    const last = d._changes.slice(-n);
    if (!last.length) return "";
    const W = 12;
    const mid = 15;
    const scale = (v) => Math.max(2.5, (Math.min(Math.abs(v), maxAbs) / maxAbs) * 13);
    const bars = last
      .map(([t, v], i) => {
        const h = scale(v);
        const y = v >= 0 ? mid - h : mid + 1;
        return `<rect class="${v >= 0 ? "f-up" : "f-down"}" x="${i * W + 1}" y="${y.toFixed(1)}" width="8" height="${h.toFixed(1)}" rx="2"/>`;
      })
      .join("");
    const tip = `<b>Form, last ${last.length} races</b><br>${last.map(([t, v]) => `${fmtDay(t)}: ${signed(v, 1)}`).join("<br>")}`;
    return `<svg class="form" viewBox="0 0 ${n * W} 30" ${tipAttr(tip)} role="img" aria-label="Form"><line x1="0" x2="${n * W}" y1="${mid + 0.5}" y2="${mid + 0.5}"/>${bars}</svg>`;
  }

  // Club card: races per week for the last 12 weeks.
  function weekBars(weeks) {
    if (!weeks || !weeks.length) return "";
    const max = Math.max(1, ...weeks.map((w) => w[1]));
    const W = 12;
    return `<svg class="week-bars" viewBox="0 0 ${weeks.length * W} 30" preserveAspectRatio="none" role="img" aria-label="Races per week">${weeks
      .map(([t, n], i) => {
        const h = n ? Math.max(3, (n / max) * 28) : 1.5;
        return `<rect x="${i * W + 1.5}" y="${30 - h}" width="${W - 3}" height="${h}" rx="2" class="${n ? "" : "zero"}" ${tipAttr(
          `Week of ${fmtDay(t)}: <b>${n}</b> race${n === 1 ? "" : "s"}`,
        )}/>`;
      })
      .join("")}</svg>`;
  }

  // ---------- big charts ----------
  function xTicks(x0, x1, sx, H, B, n = 4) {
    let out = "";
    for (let i = 0; i <= n; i++) {
      const t = x0 + ((x1 - x0) * i) / n;
      out += `<text x="${sx(t)}" y="${H - B + 18}" text-anchor="${i === 0 ? "start" : i === n ? "end" : "middle"}">${fmtDay(t)}</text>`;
    }
    return out;
  }

  // Ratings over time for a few drivers (the club's top 5). Dots show the value on hover.
  function lineChart(series, W = 700, opts = {}) {
    const all = series.flatMap((s) => s.points);
    if (all.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const colors = palette();
    const H = opts.height || 280;
    const [L, R, T, B] = [52, 14, 14, 30];
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.floor((Math.min(...ys) - 20) / 50) * 50;
    const y1 = Math.ceil((Math.max(...ys) + 20) / 50) * 50;
    const sx = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0 || 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    let grid = "";
    let axis = "";
    for (let y = y0; y <= y1; y += 50) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
      if ((y - y0) % 100 === 0) axis += `<text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
    }
    axis += xTicks(x0, x1, sx, H, B);
    const lines = series
      .map((s, i) => {
        const c = colors[i % colors.length];
        const d = s.points.map((p, j) => `${j ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
        const hits = s.points
          .map(
            (p) =>
              `<circle class="hit" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="7" ${tipAttr(
                `<b>${esc(s.label)}</b><br>${fmtRating(p[1])} · ${esc(fmtDate(p[0]))}`,
              )}/>`,
          )
          .join("");
        return `<g class="series" data-series="${i}"><path class="line" stroke="${c}" d="${d}"${isRace() ? ` filter="url(#${id})"` : ""}/>${hits}</g>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating over time">${glow(id)}<g class="grid">${grid}</g><g class="axis">${axis}</g>${lines}</svg>`;
  }

  function legend(series) {
    const colors = palette();
    return `<div class="legend">${series
      .map(
        (s, i) =>
          `<button type="button" data-series="${i}" style="color:${colors[i % colors.length]}" title="Click to hide or show"><i></i><span style="color:var(--text)">${esc(s.label)}</span></button>`,
      )
      .join("")}</div>`;
  }

  // Battle for the top: each top driver's position after each of the last races.
  function bumpChart(c, m, n = 6, races = 20) {
    const top = c.leaderboard.slice(0, n);
    const ev = m.events.slice(-races);
    if (ev.length < 3 || top.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const colors = palette();
    const W = 1100;
    const [L, R, T, B] = [46, 150, 16, 30];
    const series = top.map((d) => ({ d, pts: m.ranks.get(d.key).filter((p) => p[0] >= ev[0]) }));
    const maxRank = Math.max(n, ...series.flatMap((s) => s.pts.map((p) => p[1])));
    const shownMax = Math.min(maxRank, n + 4);
    const H = T + B + shownMax * 34;
    const sx = (t) => L + (ev.indexOf(t) / (ev.length - 1)) * (W - L - R);
    const sy = (r) => T + ((Math.min(r, shownMax + 0.6) - 1) / (shownMax - 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    let grid = "";
    for (let r = 1; r <= shownMax; r++)
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(r)}" y2="${sy(r)}"/><text class="rank-label" x="${L - 12}" y="${sy(r) + 4}" text-anchor="end">P${r}</text>`;
    const axis = `<text x="${L}" y="${H - 8}">${fmtDay(ev[0])}</text><text x="${W - R}" y="${H - 8}" text-anchor="end">${fmtDay(ev[ev.length - 1])}</text><text x="${(L + W - R) / 2}" y="${H - 8}" text-anchor="middle" class="axis-title">Last ${ev.length} races</text>`;
    const lines = series
      .map(({ d, pts }, i) => {
        const col = colors[i % colors.length];
        const path = pts.map((p, j) => `${j ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
        const dots = pts
          .map(
            (p) =>
              `<circle class="dot" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="5" fill="${col}"/><circle class="hit" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="11" ${tipAttr(
                `<b>${esc(d.display)}</b><br>P${p[1]} after ${esc(fmtDate(p[0]))}`,
              )}/>`,
          )
          .join("");
        const lastP = pts[pts.length - 1];
        const label = lastP
          ? `<text class="end-label" x="${W - R + 14}" y="${sy(lastP[1]) + 5}"><tspan class="end-pos">P${lastP[1]}</tspan> ${esc(d.display)}</text>`
          : "";
        return `<g class="series" data-series="${i}"><path class="line" stroke="${col}" d="${path}"${isRace() ? ` filter="url(#${id})"` : ""}/>${dots}${label}</g>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Positions over the last races">${glow(id)}<g class="grid">${grid}</g><g class="axis">${axis}</g>${lines}</svg>`;
  }

  // Rating ladder: every driver as a dot on one rating line, so you see who's close to whom.
  function ladder(c, highlightKey) {
    const ds = c.leaderboard;
    if (!ds.length) return "";
    const W = 1100;
    const [L, R] = [30, 30];
    const r = 8;
    const ratings = ds.map((d) => d.rating);
    const x0 = Math.floor((Math.min(...ratings, START) - 15) / 25) * 25;
    const x1 = Math.ceil((Math.max(...ratings, START) + 15) / 25) * 25;
    const sx = (v) => L + ((v - x0) / (x1 - x0 || 1)) * (W - L - R);
    // Place dots in a swarm: nearest free row to the centre line.
    const placed = [];
    const sorted = [...ds].sort((a, b) => a.rating - b.rating);
    for (const d of sorted) {
      const x = sx(d.rating);
      for (let k = 0; k < 40; k++) {
        const off = k === 0 ? 0 : Math.ceil(k / 2) * (k % 2 ? -1 : 1);
        const y = off * (r * 2 + 3);
        if (!placed.some((p) => Math.abs(p.x - x) < r * 2 + 2 && p.y === y)) {
          placed.push({ d, x, y });
          break;
        }
      }
    }
    const minY = Math.min(...placed.map((p) => p.y));
    const maxY = Math.max(...placed.map((p) => p.y));
    const top = 30;
    const H = top + (maxY - minY) + r * 2 + 40;
    const cy = (y) => top + r + (y - minY);
    let axis = "";
    for (let v = x0; v <= x1; v += 25) {
      const major = v % 100 === 0;
      axis += `<line class="${major ? "major" : ""}" x1="${sx(v)}" x2="${sx(v)}" y1="${top - 6}" y2="${H - 26}"/>`;
      if (major) axis += `<text x="${sx(v)}" y="${H - 8}" text-anchor="middle">${v}</text>`;
    }
    const startLine = `<line class="start" x1="${sx(START)}" x2="${sx(START)}" y1="${top - 14}" y2="${H - 26}"/><text class="start-label" x="${sx(START)}" y="${top - 18}" text-anchor="middle">START ${START}</text>`;
    const dots = placed
      .map(({ d, x, y }) => {
        const cls = ["ld", d.position <= 3 ? "p" + d.position : "", d.provisional ? "prov" : "", d.key === highlightKey ? "me" : ""].join(" ");
        return `<a href="${driverHref(c.id, d.key)}"><circle class="${cls}" cx="${x.toFixed(1)}" cy="${cy(y)}" r="${d.key === highlightKey ? r + 2 : r}" ${tipAttr(
          `<b>P${d.position} ${esc(d.display)}</b><br>${fmtRating(d.rating)} · ${d.races} races${d.provisional ? " · new" : ""}`,
        )}/></a>`;
      })
      .join("");
    const me = highlightKey && placed.find((p) => p.d.key === highlightKey);
    const meLabel = me
      ? `<text class="me-label" x="${me.x}" y="${cy(me.y) - r - 8}" text-anchor="middle">${esc(me.d.display)}</text>`
      : "";
    return `<svg class="ladder" viewBox="0 0 ${W} ${H}" role="img" aria-label="Every driver's rating">${`<g class="axis">${axis}</g>`}${startLine}${dots}${meLabel}</svg>`;
  }

  // Biggest movers: rating won or lost over the last 30 days of racing.
  function movers(c, m) {
    const moved = c.leaderboard.filter((d) => d._d30);
    const gains = moved.filter((d) => d._d30 > 0).sort((a, b) => b._d30 - a._d30).slice(0, 5);
    const losses = moved.filter((d) => d._d30 < 0).sort((a, b) => a._d30 - b._d30).slice(0, 5).reverse();
    const rows = [...gains, ...losses];
    if (!rows.length) return '<p class="empty">No races in the last 30 days.</p>';
    const W = 520;
    const rowH = 30;
    const labelW = 130;
    const mid = labelW + (W - labelW) / 2;
    const half = (W - labelW) / 2 - 46;
    const max = Math.max(...rows.map((d) => Math.abs(d._d30)));
    const H = rows.length * rowH + (gains.length && losses.length ? 10 : 0) + 6;
    let y = 4;
    const out = rows
      .map((d, i) => {
        if (i === gains.length && gains.length) y += 10;
        const w = Math.max(3, (Math.abs(d._d30) / max) * half);
        const up = d._d30 > 0;
        const x = up ? mid : mid - w;
        const row = `<g ${tipAttr(`<b>${esc(d.display)}</b><br>${signed(d._d30, 1)} in ${d._races30} race${d._races30 === 1 ? "" : "s"}<br>now ${fmtRating(d.rating)}`)}>
          <rect class="row-hit" x="0" y="${y}" width="${W}" height="${rowH - 4}"/>
          <text class="mv-name" x="${labelW - 10}" y="${y + rowH / 2 + 2}" text-anchor="end">${esc(d.display)}</text>
          <rect class="${up ? "b-up" : "b-down"}" x="${x.toFixed(1)}" y="${y + 6}" width="${w.toFixed(1)}" height="${rowH - 16}" rx="3"/>
          <text class="mv-val ${up ? "up" : "down"}" x="${up ? x + w + 6 : x - 6}" y="${y + rowH / 2 + 2}" text-anchor="${up ? "start" : "end"}">${up ? "▲" : "▼"} ${Math.abs(d._d30).toFixed(1)}</text>
        </g>`;
        y += rowH;
        return row;
      })
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating change over the last 30 days"><line class="zero" x1="${mid}" x2="${mid}" y1="0" y2="${H}"/>${out}</svg>`;
  }

  // Race calendar: one square per day, brighter for more races (last 26 weeks).
  function calendar(m, weeks = 26) {
    const size = 15;
    const gap = 3;
    const end = new Date(m.lastEvent || Date.now());
    end.setHours(0, 0, 0, 0);
    const endDow = (end.getDay() + 6) % 7; // Monday = 0
    const start = new Date(end.getTime() - ((weeks - 1) * 7 + endDow) * DAY);
    const L = 30;
    const T = 20;
    const W = L + weeks * (size + gap);
    const H = T + 7 * (size + gap) + 4;
    const max = Math.max(1, ...m.byDay.values());
    let cells = "";
    let months = "";
    let lastMonth = -1;
    for (let w = 0; w < weeks; w++) {
      for (let d = 0; d < 7; d++) {
        const day = new Date(start.getTime() + (w * 7 + d) * DAY);
        day.setHours(0, 0, 0, 0);
        if (day > end) continue;
        const n = m.byDay.get(day.getTime()) || 0;
        const lvl = n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4));
        cells += `<rect class="cal l${lvl}" x="${L + w * (size + gap)}" y="${T + d * (size + gap)}" width="${size}" height="${size}" rx="3" ${tipAttr(
          `${day.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}: <b>${n || "no"}</b> race${n === 1 ? "" : "s"}`,
        )}/>`;
        if (d === 0 && day.getMonth() !== lastMonth) {
          lastMonth = day.getMonth();
          months += `<text x="${L + w * (size + gap)}" y="${T - 7}">${day.toLocaleDateString(undefined, { month: "short" })}</text>`;
        }
      }
    }
    const days = ["Mon", "", "Wed", "", "Fri", "", "Sun"]
      .map((t, i) => (t ? `<text x="0" y="${T + i * (size + gap) + 12}">${t}</text>` : ""))
      .join("");
    const key = `<div class="cal-key"><span>Less</span>${[0, 1, 2, 3, 4]
      .map((l) => `<svg viewBox="0 0 12 12"><rect class="cal l${l}" width="12" height="12" rx="2.5"/></svg>`)
      .join("")}<span>More</span></div>`;
    return `<svg class="calendar" viewBox="0 0 ${W} ${H}" role="img" aria-label="Race days"><g class="axis">${months}${days}</g>${cells}</svg>${key}`;
  }

  // Experience vs rating: races on the bottom, rating up the side, bigger dot = more wins.
  function scatter(c) {
    const ds = c.leaderboard.filter((d) => d.races > 0);
    if (ds.length < 3) return '<p class="empty">Not enough drivers yet.</p>';
    const W = 520;
    const H = 300;
    const [L, R, T, B] = [52, 16, 14, 40];
    const xMax = Math.ceil((Math.max(...ds.map((d) => d.races)) + 1) / 5) * 5;
    const xMin = Math.max(0, Math.floor((Math.min(...ds.map((d) => d.races)) - 2) / 5) * 5);
    const ys = ds.map((d) => d.rating);
    const y0 = Math.floor((Math.min(...ys) - 15) / 50) * 50;
    const y1 = Math.ceil((Math.max(...ys) + 15) / 50) * 50;
    const sx = (v) => L + ((v - xMin) / (xMax - xMin || 1)) * (W - L - R);
    const sy = (v) => T + (1 - (v - y0) / (y1 - y0 || 1)) * (H - T - B);
    const maxWins = Math.max(1, ...ds.map((d) => d.wins));
    let grid = "";
    let axis = "";
    for (let y = y0; y <= y1; y += 50) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
      axis += `<text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
    }
    const step = xMax - xMin <= 25 ? 5 : 10;
    for (let x = xMin; x <= xMax; x += step) axis += `<text x="${sx(x)}" y="${H - B + 18}" text-anchor="middle">${x}</text>`;
    const titles = `<text class="axis-title" x="${(L + W - R) / 2}" y="${H - 4}" text-anchor="middle">Races</text>`;
    const startY = START >= y0 && START <= y1 ? `<line class="start" x1="${L}" x2="${W - R}" y1="${sy(START)}" y2="${sy(START)}"/>` : "";
    const dots = [...ds]
      .sort((a, b) => b.wins - a.wins)
      .map((d) => {
        const rr = 5 + Math.sqrt(d.wins / maxWins) * 11;
        const cls = ["sc", d.position <= 3 ? "p" + d.position : "", d.provisional ? "prov" : ""].join(" ");
        return `<a href="${driverHref(c.id, d.key)}"><circle class="${cls}" cx="${sx(d.races).toFixed(1)}" cy="${sy(d.rating).toFixed(1)}" r="${rr.toFixed(1)}" ${tipAttr(
          `<b>P${d.position} ${esc(d.display)}</b><br>${fmtRating(d.rating)} · ${d.races} races · ${d.wins} wins (${pct(d.wins, d.races)}%)`,
        )}/></a>`;
      })
      .join("");
    const labels = c.leaderboard
      .slice(0, 3)
      .map((d) => {
        const rr = 5 + Math.sqrt(d.wins / maxWins) * 11;
        const right = sx(d.races) > W - R - 110; // near the edge: put the name on the left
        const x = right ? sx(d.races) - rr - 6 : sx(d.races) + rr + 6;
        return `<text class="sc-label" x="${x.toFixed(1)}" y="${(sy(d.rating) + 4).toFixed(1)}" text-anchor="${right ? "end" : "start"}">${esc(d.display)}</text>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Races against rating"><g class="grid">${grid}</g>${startY}<g class="axis">${axis}${titles}</g>${dots}${labels}</svg>`;
  }

  // One driver's rating with a crosshair you can move along it, the peak marked.
  function ratingChart(d) {
    const pts = d.history;
    if (pts.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const W = 1100;
    const H = 300;
    const [L, R, T, B] = [56, 20, 24, 30];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]).concat(START);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const y0 = Math.floor((Math.min(...ys) - 15) / 50) * 50;
    const y1 = Math.ceil((Math.max(...ys) + 25) / 50) * 50;
    const sx = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0 || 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    const gid = "fill" + chartId;
    let grid = "";
    let axis = "";
    for (let y = y0; y <= y1; y += 50) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
      axis += `<text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
    }
    axis += xTicks(x0, x1, sx, H, B, 5);
    const line = pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
    const area = `${line} L${sx(x1).toFixed(1)},${H - B} L${sx(x0).toFixed(1)},${H - B} Z`;
    const peak = d._peak;
    const peakMark = `<g class="peak"><circle cx="${sx(peak[0])}" cy="${sy(peak[1])}" r="6"/><text x="${Math.min(sx(peak[0]), W - R - 60)}" y="${sy(peak[1]) - 12}" text-anchor="middle">PEAK ${fmtRating(peak[1])}</text></g>`;
    const start = `<line class="start" x1="${L}" x2="${W - R}" y1="${sy(START)}" y2="${sy(START)}"/><text class="start-label" x="${W - R}" y="${sy(START) - 6}" text-anchor="end">START ${START}</text>`;
    const data = pts.map((p, i) => [+sx(p[0]).toFixed(1), +sy(p[1]).toFixed(1), p[0], p[1], d._changes[i][1]]);
    return `<svg class="xh-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating over time" data-pts='${JSON.stringify(data)}' data-name="${esc(d.display)}">
      ${glow(id)}<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="area-top"/><stop offset="1" class="area-bottom"/></linearGradient></defs>
      <g class="grid">${grid}</g><g class="axis">${axis}</g>${start}
      <path class="area" d="${area}" fill="url(#${gid})"/>
      <path class="line main" d="${line}"${isRace() ? ` filter="url(#${id})"` : ""}/>${peakMark}
      <g class="xh" style="display:none"><line y1="${T}" y2="${H - B}"/><circle r="6"/></g>
      <rect class="xh-hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}"/></svg>`;
  }

  // Race by race: how much the rating moved in each of the last races.
  function changeBars(d, n = 50) {
    const ch = d._changes.slice(-n);
    if (!ch.length) return '<p class="empty">No races yet.</p>';
    const W = 1100;
    const H = 220;
    const [L, R, T, B] = [40, 8, 12, 26];
    const max = Math.max(5, ...ch.map((x) => Math.abs(x[1])));
    const lim = Math.ceil(max / 5) * 5;
    const mid = T + (H - T - B) / 2;
    const sy = (v) => mid - (v / lim) * ((H - T - B) / 2);
    const slot = (W - L - R) / ch.length;
    const bw = Math.max(3, Math.min(14, slot - 3));
    const bars = ch
      .map(([t, v, after], i) => {
        const x = L + i * slot + (slot - bw) / 2;
        const y = v >= 0 ? sy(v) : mid;
        const h = Math.max(1.5, Math.abs(sy(v) - mid));
        return `<rect class="${v >= 0 ? "b-up" : "b-down"}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="2"/><rect class="row-hit" x="${(L + i * slot).toFixed(1)}" y="${T}" width="${slot.toFixed(1)}" height="${H - T - B}" ${tipAttr(
          `<b>${esc(fmtDate(t))}</b><br>${v >= 0 ? "▲" : "▼"} ${Math.abs(v).toFixed(1)} → ${fmtRating(after)}`,
        )}/>`;
      })
      .join("");
    const axis = `<text x="${L - 6}" y="${sy(lim) + 4}" text-anchor="end">+${lim}</text><text x="${L - 6}" y="${mid + 4}" text-anchor="end">0</text><text x="${L - 6}" y="${sy(-lim) + 4}" text-anchor="end">−${lim}</text><text x="${L}" y="${H - 6}">${fmtDay(ch[0][0])}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${fmtDay(ch[ch.length - 1][0])}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating change per race"><g class="axis">${axis}</g><line class="zero" x1="${L}" x2="${W - R}" y1="${mid}" y2="${mid}"/>${bars}</svg>`;
  }

  // One driver's position after each race (P1 at the top).
  function positionChart(c, m, d) {
    const pts = m.ranks.get(d.key) || [];
    if (pts.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const W = 520;
    const H = 200;
    const [L, R, T, B] = [40, 12, 14, 26];
    const maxR = Math.max(3, ...pts.map((p) => p[1]));
    const x0 = pts[0][0];
    const x1 = pts[pts.length - 1][0];
    const sx = (t) => L + ((t - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (r) => T + ((r - 1) / (maxR - 1 || 1)) * (H - T - B);
    let grid = "";
    const step = maxR <= 8 ? 1 : Math.ceil(maxR / 6);
    for (let r = 1; r <= maxR; r += step)
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(r)}" y2="${sy(r)}"/><text class="rank-label" x="${L - 8}" y="${sy(r) + 4}" text-anchor="end">P${r}</text>`;
    let path = "";
    pts.forEach((p, i) => {
      const x = sx(p[0]).toFixed(1);
      const y = sy(p[1]).toFixed(1);
      path += i ? `H${x}V${y}` : `M${x},${y}`;
    });
    const best = Math.min(...pts.map((p) => p[1]));
    const hits = pts
      .map((p) => `<circle class="hit" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="6" ${tipAttr(`P${p[1]} after ${esc(fmtDate(p[0]))}`)}/>`)
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Position over time"><g class="grid">${grid}</g><g class="axis"><text x="${L}" y="${H - 6}">${fmtDay(x0)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">${fmtDay(x1)}</text></g><path class="line main step" d="${path}"/>${hits}<text class="best-label" x="${W - R}" y="${T - 2}" text-anchor="end">Best: P${best}</text></svg>`;
  }

  // The top three on a podium, like the Race Results screen.
  function podium(c) {
    const top = c.leaderboard.slice(0, 3);
    if (top.length < 3) return "";
    const order = [top[1], top[0], top[2]];
    return `<div class="podium-stage">${order
      .map(
        (d) => `
        <a class="step-${d.position}" href="${driverHref(c.id, d.key)}">
          <span class="pod-name">${esc(d.display)}</span>
          <span class="pod-rating">${fmtRating(d.rating)}</span>
          <span class="pod-meta">${d.wins} wins · ${d.podiums} podiums</span>
          <span class="pod-block"><span class="pos p${d.position}">${d.position}</span></span>
        </a>`,
      )
      .join("")}</div>`;
  }

  // ---------- driver extras: compare, highlights, own calendar, photo finish ----------
  // A rating "at" a moment: the last value at or before it (ratings only change at races).
  function valueAt(history, t) {
    let v = null;
    for (const p of history) {
      if (p[0] > t) break;
      v = p[1];
    }
    return v;
  }

  // Two drivers' ratings in one chart, plus a strip showing who was ahead after each race.
  function compareBlock(d, o) {
    if (!o) return '<p class="empty">No other drivers in this club yet.</p>';
    const A = d.history;
    const O = o.history;
    if (A.length < 2 || O.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const [cA, cB] = palette();
    const W = 1100;
    const H = 300;
    const [L, R, T, B] = [56, 150, 16, 30];
    const all = A.concat(O);
    const x0 = Math.min(...all.map((p) => p[0]));
    const x1 = Math.max(...all.map((p) => p[0]));
    const ys = all.map((p) => p[1]);
    const y0 = Math.floor((Math.min(...ys) - 15) / 50) * 50;
    const y1 = Math.ceil((Math.max(...ys) + 15) / 50) * 50;
    const sx = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0 || 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    let grid = "";
    let axis = "";
    for (let y = y0; y <= y1; y += 50) {
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
      axis += `<text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
    }
    axis += xTicks(x0, x1, sx, H, B, 5);
    const line = (h, col, who) => {
      const path = h.map((p, j) => `${j ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
      const hits = h
        .map((p) => `<circle class="hit" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="7" ${tipAttr(`<b>${esc(who)}</b><br>${fmtRating(p[1])} · ${esc(fmtDate(p[0]))}`)}/>`)
        .join("");
      return `<g class="series"><path class="line" stroke="${col}" d="${path}"${isRace() ? ` filter="url(#${id})"` : ""}/>${hits}</g>`;
    };
    // End labels, pushed apart when the two lines finish close together.
    let ya = sy(A[A.length - 1][1]);
    let yb = sy(O[O.length - 1][1]);
    if (Math.abs(ya - yb) < 18) {
      const midY = (ya + yb) / 2;
      ya = midY + (ya <= yb ? -9 : 9);
      yb = midY + (ya <= yb ? 9 : -9);
    }
    const labels = `<text class="end-label" x="${W - R + 12}" y="${ya + 5}"><tspan fill="${cA}">●</tspan> ${esc(d.display)}</text><text class="end-label" x="${W - R + 12}" y="${yb + 5}"><tspan fill="${cB}">●</tspan> ${esc(o.display)}</text>`;

    // Who was ahead after each race both had started racing by.
    const from = Math.max(A[0][0], O[0][0]);
    const times = [...new Set(all.map((p) => p[0]).filter((t) => t >= from))].sort((a, b) => a - b);
    let aheadA = 0;
    let changes = 0;
    let lastSign = 0;
    let bestA = [0, 0];
    let bestO = [0, 0];
    let strip = "";
    times.forEach((t, i) => {
      const gap = valueAt(A, t) - valueAt(O, t);
      const sign = Math.sign(gap);
      if (sign > 0) aheadA++;
      if (sign && lastSign && sign !== lastSign) changes++;
      if (sign) lastSign = sign;
      if (gap > bestA[0]) bestA = [gap, t];
      if (-gap > bestO[0]) bestO = [-gap, t];
      const xa = sx(t);
      const xb = i + 1 < times.length ? sx(times[i + 1]) : W - R;
      strip += `<rect x="${xa.toFixed(1)}" y="0" width="${Math.max(1, xb - xa).toFixed(1)}" height="14" fill="${sign > 0 ? cA : sign < 0 ? cB : "rgba(148,163,184,0.4)"}" ${tipAttr(
        `${esc(fmtDate(t))}: ${sign === 0 ? "level" : `<b>${esc(sign > 0 ? d.display : o.display)}</b> ahead by ${Math.abs(gap).toFixed(0)}`}`,
      )}/>`;
    });
    const nowGap = d.rating - o.rating;
    const stats = `<div class="cmp-stats">
      ${stat(`${pct(aheadA, times.length)}%`, `${d.display} ahead`, `after ${aheadA} of ${times.length} races`)}
      ${stat(changes, "Lead changes")}
      ${stat(bestA[0] ? "+" + bestA[0].toFixed(0) : "–", `Biggest lead, ${d.display}`, bestA[0] ? esc(fmtDate(bestA[1])) : "")}
      ${stat(bestO[0] ? "+" + bestO[0].toFixed(0) : "–", `Biggest lead, ${o.display}`, bestO[0] ? esc(fmtDate(bestO[1])) : "")}
      ${stat(signed(nowGap), "Gap now", nowGap > 0 ? `${esc(d.display)} ahead` : nowGap < 0 ? `${esc(o.display)} ahead` : "level")}
    </div>`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Ratings compared">${glow(id)}<g class="grid">${grid}</g><g class="axis">${axis}</g>${line(O, cB, o.display)}${line(A, cA, d.display)}${labels}</svg>`;
    // Same width and margins as the chart above, so each block sits under its race.
    const lead = `<div class="lead-strip"><span>Who was ahead</span><svg viewBox="0 0 ${W} 14" preserveAspectRatio="none">${strip}</svg></div>`;
    return `${stats}<div class="chart">${svg}${lead}</div>`;
  }

  // Career highlights: the records worth bragging about.
  function highlights(c, m, d) {
    const ch = d._changes;
    if (!ch.length) return '<p class="empty">No races yet.</p>';
    const gain = ch.reduce((a, b) => (b[1] > a[1] ? b : a));
    const drop = ch.reduce((a, b) => (b[1] < a[1] ? b : a));
    let run = 0;
    let best = [0, 0];
    for (const [t, v] of ch) {
      run = v > 0 ? run + 1 : 0;
      if (run > best[0]) best = [run, t];
    }
    const ranks = m.ranks.get(d.key) || [];
    const top = ranks.length ? ranks.reduce((a, b) => (b[1] < a[1] ? b : a)) : null;
    const firstPodium = ranks.find((p) => p[1] <= 3);
    const months = new Map();
    for (const [t] of ch) {
      const k = new Date(t).toLocaleDateString(undefined, { month: "short", year: "numeric" });
      months.set(k, (months.get(k) || 0) + 1);
    }
    const busy = [...months.entries()].reduce((a, b) => (b[1] > a[1] ? b : a));
    const card = (icon, value, label, sub, cls = "") =>
      `<div class="hl ${cls}"><i aria-hidden="true">${icon}</i><b>${value}</b><span>${esc(label)}</span><em>${sub}</em></div>`;
    return `<div class="highlights">
      ${card("⛰", fmtRating(d._peak[1]), "Highest rating", esc(fmtDate(d._peak[0])), "gold")}
      ${card("🏆", top ? "P" + top[1] : "–", "Best position", top ? `first on ${esc(fmtDate(top[0]))}` : "")}
      ${card("🥉", firstPodium ? "Top 3" : "Not yet", "First time in the top 3", firstPodium ? esc(fmtDate(firstPodium[0])) : "keep racing!")}
      ${card("▲", "+" + gain[1].toFixed(1), "Biggest gain in one race", esc(fmtDate(gain[0])), "up")}
      ${card("▼", drop[1] < 0 ? "−" + Math.abs(drop[1]).toFixed(1) : "–", "Biggest drop in one race", drop[1] < 0 ? esc(fmtDate(drop[0])) : "never lost rating", "down")}
      ${card("🔥", best[0], "Longest run of gains", best[0] ? `races in a row, until ${esc(fmtDay(best[1]))}` : "")}
      ${card("📅", busy[1], "Busiest month", `races in ${esc(busy[0])}`)}
      ${card("🏁", esc(fmtDate(ch[0][0])), "Racing since", `${d.races} races so far`)}
    </div>`;
  }

  // The driver's own race days, on the same 26 weeks as the club calendar.
  function driverCalendar(m, d) {
    const byDay = new Map();
    for (const [t] of d.history) {
      const day = new Date(t).setHours(0, 0, 0, 0);
      byDay.set(day, (byDay.get(day) || 0) + 1);
    }
    const since = m.lastEvent - 26 * 7 * DAY;
    const days = [...byDay.keys()].filter((t) => t > since);
    const clubDays = [...m.byDay.keys()].filter((t) => t > since).length;
    const dow = new Map();
    for (const t of days) {
      const name = new Date(t).toLocaleDateString(undefined, { weekday: "long" });
      dow.set(name, (dow.get(name) || 0) + 1);
    }
    const fav = dow.size ? [...dow.entries()].reduce((a, b) => (b[1] > a[1] ? b : a))[0] : "–";
    return `<div class="cal-wrap"><div class="cal-summary">${stat(days.length, "Race days", `of the club's ${clubDays}`)}${stat(`${pct(days.length, clubDays)}%`, "Turned up")}${stat(fav, "Favourite day")}</div><div class="chart">${calendar({ byDay, lastEvent: m.lastEvent })}</div></div>`;
  }

  // Photo finish: the rivals around this driver as cars at the line; the gap is the rating difference.
  function photoFinish(c, d, group) {
    if (group.length < 2) return '<p class="empty">No rivals yet.</p>';
    const W = 1100;
    const lane = 50;
    const T = 34;
    const H = T + group.length * lane + 34;
    const nameW = 210;
    const finish = W - 110;
    const startX = nameW + 110; // the furthest car still leaves room for its trail
    const carW = 46;
    const carH = 24;
    const trailFrom = nameW + 6;
    const maxR = Math.max(...group.map((g) => g.rating));
    const minR = Math.min(...group.map((g) => g.rating));
    const k = (finish - startX) / Math.max(20, maxR - minR);
    const nose = (r) => finish - (maxR - r) * k;
    const glowId = "pfglow" + ++chartId;
    let grads = "";
    let lanes = "";
    group.forEach((g, i) => {
      const y = T + i * lane + lane / 2;
      const x = nose(g.rating);
      const tail = x - carW;
      const me = g.key === d.key;
      // Car colour: cyan for this driver, medal colours for the top 3, neon magenta for the rest.
      const col = me ? "var(--cyan)" : g.position === 1 ? "var(--gold)" : g.position === 2 ? "var(--silver)" : g.position === 3 ? "var(--bronze)" : "var(--pf-other)";
      const gid = `${glowId}-t${i}`;
      grads += `<linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${trailFrom}" x2="${tail.toFixed(1)}" y1="0" y2="0"><stop offset="0" style="stop-color:${col};stop-opacity:0"/><stop offset="0.7" style="stop-color:${col};stop-opacity:0.45"/><stop offset="1" style="stop-color:${col};stop-opacity:1"/></linearGradient>`;
      const gap = g.rating - d.rating;
      const label = me ? "YOU" : `${gap > 0 ? "+" : "−"}${Math.abs(gap).toFixed(0)}`;
      const ahead = i > 0 ? group[i - 1].rating - g.rating : 0;
      lanes += `<g class="lane ${me ? "me" : ""}" ${tipAttr(
        `<b>P${g.position} ${esc(g.display)}</b><br>${fmtRating(g.rating)}${me ? "" : `<br>${Math.abs(gap).toFixed(0)} ${gap > 0 ? "ahead of" : "behind"} ${esc(d.display)}`}${i > 0 ? `<br>${ahead.toFixed(0)} behind the car in front` : ""}`,
      )}>
        <rect class="lane-bg" x="0" y="${y - lane / 2}" width="${W}" height="${lane}"/>
        <line class="lane-line" x1="${nameW}" x2="${W}" y1="${y + lane / 2}" y2="${y + lane / 2}"/>
        <text class="pf-pos" x="16" y="${y + 5}">P${g.position}</text>
        <text class="pf-name" x="58" y="${y + 5}">${esc(g.display)}</text>
        <line class="nose-line" x1="${x}" x2="${x}" y1="${T - 6}" y2="${H - 26}"/>
        <rect class="trail-glow" x="${trailFrom}" y="${y - 5}" width="${Math.max(0, tail - trailFrom).toFixed(1)}" height="10" rx="5" fill="url(#${gid})" filter="url(#${glowId})"/>
        <rect class="trail" x="${trailFrom}" y="${y - 2}" width="${Math.max(0, tail - trailFrom).toFixed(1)}" height="4" rx="2" fill="url(#${gid})"/>
        <rect class="pf-car ${me ? "me" : ""}" x="${tail.toFixed(1)}" y="${y - carH / 2}" width="${carW}" height="${carH}" rx="7" style="fill:${col}" filter="url(#${glowId})"/>
        <text class="pf-car-num" x="${(x - carW / 2).toFixed(1)}" y="${y + 5}" text-anchor="middle">${g.position}</text>
        <text class="pf-gap ${me ? "me" : gap > 0 ? "ahead" : "behind"}" x="${(tail - 8).toFixed(1)}" y="${y - 10}" text-anchor="end">${label}</text>
      </g>`;
    });
    const last = new Date(Math.max(...group.map((g) => g.last_raced || 0)) || Date.now());
    const head = `<text class="pf-head" x="16" y="20">PHOTO FINISH</text><text class="pf-time" x="${W - 16}" y="20" text-anchor="end">STANDINGS AFTER ${esc(fmtDate(last.getTime()).toUpperCase())}</text>`;
    const line = `<rect class="finish" x="${finish + 6}" y="${T - 8}" width="10" height="${H - T - 18}"/>`;
    const scaleY = H - 12;
    let scale = "";
    const step = maxR - minR > 120 ? 50 : maxR - minR > 50 ? 25 : 10;
    for (let v = 0; v <= maxR - minR + 0.01; v += step) {
      scale += `<text class="pf-scale" x="${(finish - v * k).toFixed(1)}" y="${scaleY}" text-anchor="middle">${v ? "−" + v : "0"}</text>`;
    }
    const id = "chk" + ++chartId;
    const defs = `<defs><filter id="${glowId}" filterUnits="userSpaceOnUse" x="-50" y="-50" width="${W + 100}" height="${H + 100}"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>${grads}<pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="#fff"/><rect x="5" y="5" width="5" height="5" fill="#fff"/><rect x="5" width="5" height="5" fill="#111"/><rect y="5" width="5" height="5" fill="#111"/></pattern></defs>`;
    return `<svg class="photo-finish" viewBox="0 0 ${W} ${H}" role="img" aria-label="Photo finish of the closest rivals">${defs}<rect class="pf-bg" width="${W}" height="${H}"/>${head}${lanes}${line.replace('class="finish"', `class="finish" fill="url(#${id})"`)}${scale}<text class="pf-scale unit" x="${startX - 40}" y="${scaleY}" text-anchor="end">points behind</text></svg>`;
  }

  // The page remembers which driver is open, so the Compare picker can redraw just its panel.
  let current = null;
  view.addEventListener("change", (e) => {
    const sel = e.target.closest(".cmp-select");
    if (!sel || !current) return;
    const o = current.c.leaderboard.find((x) => x.key === sel.value);
    document.getElementById("cmp-body").innerHTML = compareBlock(current.d, o);
  });

  // ---------- tooltip + crosshair ----------
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);
  function showTip(html, x, y) {
    tip.innerHTML = html;
    tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let left = x + 14;
    let top = y + 14;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top + r.height > innerHeight - 8) top = y - r.height - 14;
    tip.style.left = left + "px";
    tip.style.top = top + "px";
  }
  const hideTip = () => (tip.style.display = "none");

  view.addEventListener("mousemove", (e) => {
    const hit = e.target.closest(".xh-hit");
    if (hit) return crosshair(hit, e);
    const el = e.target.closest("[data-tip]");
    if (el) showTip(el.getAttribute("data-tip"), e.clientX, e.clientY);
    else hideTip();
  });
  view.addEventListener("mouseleave", hideTip);
  window.addEventListener("scroll", hideTip, { passive: true });

  function crosshair(hit, e) {
    const svg = hit.ownerSVGElement;
    const pts = JSON.parse(svg.dataset.pts);
    const p = svg.createSVGPoint();
    p.x = e.clientX;
    p.y = e.clientY;
    const loc = p.matrixTransform(svg.getScreenCTM().inverse());
    let best = pts[0];
    for (const q of pts) if (Math.abs(q[0] - loc.x) < Math.abs(best[0] - loc.x)) best = q;
    const g = svg.querySelector(".xh");
    g.style.display = "";
    g.querySelector("line").setAttribute("x1", best[0]);
    g.querySelector("line").setAttribute("x2", best[0]);
    g.querySelector("circle").setAttribute("cx", best[0]);
    g.querySelector("circle").setAttribute("cy", best[1]);
    const v = best[4];
    showTip(
      `<b>${fmtRating(best[3])}</b> <span class="${v >= 0 ? "up" : "down"}">${v >= 0 ? "▲" : "▼"} ${Math.abs(v).toFixed(1)}</span><br>${esc(fmtDate(best[2]))}`,
      e.clientX,
      e.clientY,
    );
  }
  view.addEventListener("mouseout", (e) => {
    const hit = e.target.closest && e.target.closest(".xh-hit");
    if (hit) {
      hit.ownerSVGElement.querySelector(".xh").style.display = "none";
      hideTip();
    }
  });

  // Legend: hover highlights a driver, click hides or shows them.
  view.addEventListener("click", (e) => {
    const btn = e.target.closest(".legend button");
    if (!btn) return;
    const chart = btn.closest(".card").querySelector(".chart");
    const g = chart.querySelector(`.series[data-series="${btn.dataset.series}"]`);
    btn.classList.toggle("off");
    g?.classList.toggle("off");
  });
  view.addEventListener("mouseover", (e) => {
    const btn = e.target.closest(".legend button");
    if (!btn) return;
    const chart = btn.closest(".card").querySelector(".chart");
    chart.classList.add("focus");
    chart.querySelectorAll(".series").forEach((g) => g.classList.toggle("on", g.dataset.series === btn.dataset.series));
  });
  view.addEventListener("mouseout", (e) => {
    const btn = e.target.closest(".legend button");
    if (!btn) return;
    btn.closest(".card").querySelector(".chart").classList.remove("focus");
  });

  // ---------- views ----------
  async function home() {
    const site = await load("site.json");
    const t = site.totals;
    const clubs = site.clubs
      .map(
        (c) => `
        <a class="card club-card" href="#/club/${encodeURIComponent(c.id)}">
          <div class="club-head">
            <span class="club-badge">${esc(initials(c.name))}</span>
            <span class="club-id"><span class="club-name">${esc(c.name)}</span><br><span class="club-where">${esc(c.location || "")}</span></span>
          </div>
          <div class="club-nums">
            <div><b>${c.drivers}</b><span>Drivers</span></div>
            <div><b>${c.races}</b><span>Races</span></div>
            <div><b>${c.tracks}</b><span>${c.tracks === 1 ? "Track" : "Tracks"}</span></div>
          </div>
          ${c.weeks ? `<div class="club-activity"><span>Races per week</span>${weekBars(c.weeks)}</div>` : ""}
          ${
            c.top3 && c.top3.length
              ? `<ol class="club-top">${c.top3.map((d, i) => `<li>${pos(i + 1)}<span>${esc(d.display)}</span><b>${fmtRating(d.rating)}</b></li>`).join("")}</ol>`
              : `<div class="club-leader"><span>No races yet</span></div>`
          }
          ${
            c.fastest_lap
              ? `<div class="club-fastest" title="${esc([c.fastest_lap.track, c.fastest_lap.car].filter(Boolean).join(" · "))}"><span class="cf-label">Fastest lap</span><b>${fmtLap(c.fastest_lap.ms)}<small>s</small></b><span class="cf-who">${esc(c.fastest_lap.display)}${
                  c.fastest_lap.track ? `<br><small>${esc(c.fastest_lap.track)}</small>` : ""
                }</span></div>`
              : ""
          }
          <div class="club-leader"><span>Last race</span><span>${esc(ago(c.last_race_at))}</span></div>
        </a>`,
      )
      .join("");
    return `
      <section class="card hero">
        <div>
          <h1>Slot car <em>driver rankings</em></h1>
          <p>ELO ratings from clubs that share them through Race Coordinator AI. They're the same ratings the club sees in the app, and this page updates on its own after every race.</p>
        </div>
        <div class="stats">${stat(t.clubs, "Clubs")}${stat(t.drivers, "Drivers")}${stat(t.races.toLocaleString(), "Races", t.races_30d != null ? `${t.races_30d} in the last 30 days` : "")}</div>
      </section>
      ${band("Clubs", "Pick a club to see its leaderboard")}
      <div class="club-grid">${clubs || '<p class="empty">No clubs are sharing yet.</p>'}</div>`;
  }

  async function drivers() {
    const data = await load("combined.json");
    const rows = data.drivers
      .map(
        (d) => `
        <tr>
          <td>${pos(d.position)}</td>
          <td><a class="driver" href="${driverHref(d.club_id, d.key)}">${esc(d.display)}</a></td>
          <td><a class="club-link" href="#/club/${encodeURIComponent(d.club_id)}">${esc(d.club_name)}</a></td>
          <td class="num rating">${fmtRating(d.rating)}</td>
          <td class="num">${d.races}</td>
          <td class="num hide-sm">${d.wins}</td>
        </tr>`,
      )
      .join("");
    return `
      ${band("All drivers", "The best-rated drivers of every club")}
      <p class="note"><b>!</b><span>Ratings only compare drivers who race each other. A driver's rating says how they do <em>at their own club</em>, so a 1600 at one club and a 1550 at another can't be compared directly.</span></p>
      <div class="card table-card"><table>
        <thead><tr><th>#</th><th>Driver</th><th>Club</th><th class="num">Rating</th><th class="num">Races</th><th class="num hide-sm">Wins</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>`;
  }

  // ---------- race data (#1328): laps, lap times, cars, lanes ----------
  // Clubs that send race data get these views; times are whole milliseconds.
  const fmtLap = (ms) => (ms == null ? "–" : (ms / 1000).toFixed(3));
  const fmtHours = (ms) => {
    const m = Math.round((ms || 0) / 60000);
    return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  };
  const raceHref = (clubId, fp) => `#/club/${encodeURIComponent(clubId)}/race/${encodeURIComponent(fp)}`;

  // A line chart for times or percentages: x is a date or a lap number, y any number.
  function timeChart(series, opts = {}) {
    const all = series.flatMap((s) => s.points);
    if (all.length < 2) return '<p class="empty">Not enough races with lap data yet.</p>';
    const W = opts.width || 700;
    const H = opts.height || 260;
    const [L, R, T, B] = [56, 14, 14, 30];
    const fmt = opts.fmt || fmtLap;
    const colors = palette();
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const pad = (Math.max(...ys) - Math.min(...ys)) * 0.08 || 1;
    const y0 = Math.min(...ys) - pad;
    const y1 = Math.max(...ys) + pad;
    const sx = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0 || 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    let grid = "";
    let axis = "";
    for (let k = 0; k <= 4; k++) {
      const y = y0 + ((y1 - y0) * k) / 4;
      grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
      axis += `<text x="${L - 8}" y="${sy(y) + 4}" text-anchor="end">${esc(fmt(y))}</text>`;
    }
    if (opts.xKind === "lap") {
      const step = Math.max(1, Math.ceil((x1 - x0) / 8));
      for (let x = Math.ceil(x0); x <= x1; x += step) axis += `<text x="${sx(x)}" y="${H - 10}" text-anchor="middle">${x}</text>`;
    } else {
      axis += xTicks(x0, x1, sx, H, B);
    }
    const lines = series
      .map((s, i) => {
        const c = colors[i % colors.length];
        const d = s.points.map((p, j) => `${j ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
        const dots = s.points
          .map(
            (p) =>
              `<circle class="hit" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="${opts.dots ? 3 : 6}" ${
                opts.dots ? `fill="${c}" ` : ""
              }${tipAttr(`<b>${esc(s.label)}</b><br>${esc(fmt(p[1]))}${opts.unit || ""} · ${esc(opts.xKind === "lap" ? "lap " + p[0] : fmtDate(p[0]))}${p[2] ? "<br>" + esc(p[2]) : ""}`)}/>`,
          )
          .join("");
        return `<g class="series" data-series="${i}"><path class="line" stroke="${c}" d="${d}"${isRace() ? ` filter="url(#${id})"` : ""}/>${dots}</g>`;
      })
      .join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label || "Times")}">${glow(id)}<g class="grid">${grid}</g><g class="axis">${axis}</g>${lines}</svg>`;
  }

  // A ranked list with bars: rows [{ label, value, sub, href }]; the longest bar is the biggest value
  // (or the smallest when lower is better).
  function hbars(rows, fmt, lowerIsBetter = false) {
    if (!rows.length) return '<p class="empty">Nothing yet.</p>';
    const vals = rows.map((r) => r.value);
    const hi = Math.max(...vals);
    const lo = Math.min(...vals);
    const width = (v) => (lowerIsBetter ? (hi === lo ? 100 : 30 + (70 * (hi - v)) / (hi - lo)) : hi ? (100 * v) / hi : 0);
    return `<ol class="hbars">${rows
      .map(
        (r, i) => `<li><span class="hb-rank">${i + 1}</span><span class="hb-label">${r.href ? `<a href="${r.href}">${esc(r.label)}</a>` : esc(r.label)}${
          r.sub ? `<small>${esc(r.sub)}</small>` : ""
        }</span><span class="hb-bar"><i style="width:${width(r.value).toFixed(1)}%"></i></span><b>${esc(fmt(r.value))}</b></li>`,
      )
      .join("")}</ol>`;
  }

  // Best lap per lane as a record board: one row per lane, the quickest lane gets the record badge
  // and every other lane its gap to it. Gaps of a few hundredths are shown as gaps, not as bars that
  // make them look several times bigger.
  function laneBoard(lanes, opts = {}) {
    const ls = lanes.filter((l) => l && l.best_ms).sort((a, b) => a.lane - b.lane);
    if (!ls.length) return '<p class="empty">No lane times yet.</p>';
    const colors = palette();
    const best = Math.min(...ls.map((l) => l.best_ms));
    const maxGap = Math.max(...ls.map((l) => l.best_ms - best)) || 1;
    const rows = ls
      .map((l) => {
        const gap = l.best_ms - best;
        const isBest = gap === 0;
        const who = opts.who ? opts.who(l) : "";
        return `<li class="lb-row${isBest ? " is-best" : ""}" style="--lane:${colors[l.lane % colors.length]}" ${tipAttr(
          `<b>Lane ${l.lane + 1}</b><br>${fmtLap(l.best_ms)} s${isBest ? " · quickest lane" : ` · ${fmtLap(gap)} s slower`}${l.laps != null ? `<br>${l.laps} laps` : ""}`,
        )}>
          <span class="lb-lane"><i></i>Lane ${l.lane + 1}</span>
          <b class="lb-time">${fmtLap(l.best_ms)}<small>s</small></b>
          <span class="lb-gap">${isBest ? `<em class="lb-badge">${opts.badge || "Record"}</em>` : `+${fmtLap(gap)}`}</span>
          <span class="lb-meter" aria-hidden="true"><i style="left:${((gap / maxGap) * 100).toFixed(1)}%"></i></span>
          <span class="lb-who">${who}</span>
        </li>`;
      })
      .join("");
    return `<ol class="lane-board" aria-label="${esc(opts.label || "Best lap per lane")}">${rows}</ol>`;
  }

  // How far a driver's laps are from their best: bars for 0-2 %, 2-4 % … 20 %+ slower.
  function spreadChart(bins) {
    const total = bins.reduce((a, b) => a + b, 0);
    if (!total) return '<p class="empty">No lap times yet.</p>';
    const W = 560;
    const H = 190;
    const max = Math.max(...bins);
    const bw = (W - 40) / bins.length;
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Lap spread">${bins
      .map((n, i) => {
        const h = max ? (120 * n) / max : 0;
        const x = 20 + i * bw + 4;
        const label = i === 10 ? "20%+" : `${i * 2}–${i * 2 + 2}%`;
        return `<g ${tipAttr(`<b>${label} slower than best</b><br>${n} laps (${pct(n, total)}%)`)}><rect class="spread-bar${i === 0 ? " best" : ""}" x="${x}" y="${H - 34 - h}" width="${bw - 8}" height="${h}" rx="4"/><text x="${x + (bw - 8) / 2}" y="${H - 16}" text-anchor="middle" class="lane-name">${label}</text></g>`;
      })
      .join("")}</svg>`;
  }

  function clubTrackData(c) {
    const r = c.race_data;
    const name = (key, fallback) => (c.leaderboard.find((d) => d.key === key) || {}).display || fallback || "";
    const link = (key) => (key ? driverHref(c.id, key) : null);
    const records = r.tracks
      .map(
        (t) => `<div class="record-track">
          <div class="rt-head"><h4>${esc(t.track || "Track")}</h4>${
            t.best ? `<span class="rt-record">🏆 ${fmtLap(t.best.ms)} s <small>${esc(name(t.best.key, t.best.display))}</small></span>` : ""
          }</div>
          ${laneBoard(
            t.lanes.map((l) => ({ ...l, best_ms: l.ms })),
            {
              label: `Lane records on ${t.track || "the track"}`,
              who: (l) => `${l.key ? `<a href="${link(l.key)}">${esc(name(l.key, l.display))}</a>` : esc(name(l.key, l.display))}<small>${esc(fmtDate(l.date))}</small>`,
            },
          )}
        </div>`,
      )
      .join("");
    const cars = r.cars.slice(0, 8).map((x) => ({ label: x.name, value: x.races, sub: [x.brand, x.class].filter(Boolean).join(" · ") + (x.best_ms ? ` · best ${fmtLap(x.best_ms)} s` : "") }));
    const races = r.recent
      .slice(0, 10)
      .map(
        (x) => `<li>
          <div class="race-top">${x.has_laps ? `<a href="${raceHref(c.id, x.fp)}">${esc(x.name)}</a>` : esc(x.name)} <span>${esc(fmtDate(x.date))}</span></div>
          <div class="race-meta">${esc(x.track)} · ${x.drivers} drivers${x.fastest ? ` · fastest lap ${fmtLap(x.fastest.ms)} s (${esc(x.fastest.display)})` : ""}</div>
          <div class="race-podium">${x.podium.map((p, i) => `<span class="rp rp${i + 1}"><i>${i + 1}</i>${esc(p.display)}</span>`).join("")}${
            x.has_laps ? `<a class="race-link" href="${raceHref(c.id, x.fp)}">Lap chart →</a>` : ""
          }</div>
        </li>`,
      )
      .join("");
    return `
      ${band("On the track", "Laps, records and cars from the races this club shares")}
      <div class="kpis">
        ${stat(r.laps.toLocaleString(), "Laps raced")}
        ${stat(fmtHours(r.time_ms), "On the track")}
        ${r.fastest ? stat(fmtLap(r.fastest.ms), "Fastest lap", esc(`${name(r.fastest.key, r.fastest.display)}${r.fastest.car ? " · " + r.fastest.car : ""}`)) : stat("–", "Fastest lap")}
        ${stat(r.cars.length, "Cars raced")}
        ${stat(r.races_with_laps, "Races with lap times", r.races_with_laps ? "" : "switched off")}
      </div>
      <section class="card"><div class="panel-head"><h3 class="panel-title">Track records</h3><p class="panel-sub">The best lap on every lane</p></div><div class="records">${records}</div></section>
      <div class="two-col even" style="margin-top:16px">
        ${panel("Most raced cars", "Races per car", hbars(cars, (v) => `${v} races`))}
        ${panel("Steadiest drivers", "Average consistency, at least 3 races", hbars(r.consistency.map((x) => ({ label: name(x.key, x.display), value: x.value, href: link(x.key) })), (v) => `${v.toFixed(1)}%`))}
      </div>
      <div class="two-col even" style="margin-top:16px">
        ${panel("Most laps", "Every lap ever raced", hbars(r.most_laps.map((x) => ({ label: name(x.key, x.display), value: x.value, href: link(x.key) })), (v) => v.toLocaleString()))}
        ${panel("Quickest starters", "Average reaction time, at least 3 races", hbars(r.reaction.map((x) => ({ label: name(x.key, x.display), value: x.value, href: link(x.key) })), (v) => `${(v / 1000).toFixed(3)} s`, true))}
      </div>
      ${panel("Laps led", "Laps spent in the lead", hbars(r.laps_led.map((x) => ({ label: name(x.key, x.display), value: x.value, href: link(x.key) })), (v) => v.toLocaleString()), "wide-panel")}
      ${band("Race results", r.races_with_laps ? "Races with lap times have a lap chart" : "")}
      <section class="card"><ul class="races grid-races">${races}</ul></section>`;
  }

  function driverTrackData(c, d, s) {
    const main = Object.keys(s.lanes).sort((a, b) => s.best_series.filter((p) => p[2] === b).length - s.best_series.filter((p) => p[2] === a).length)[0];
    const bestPoints = s.best_series.filter((p) => p[2] === main);
    const cars = s.cars
      .map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.class || "")}</td><td class="num">${x.races}</td><td class="num">${fmtLap(x.best_ms)}</td></tr>`)
      .join("");
    return `
      ${band("On the track", "Laps, lap times and cars from the shared races")}
      <div class="driver-stats">
        ${stat(s.laps.toLocaleString(), "Laps")}
        ${stat(fmtHours(s.time_ms), "On the track")}
        ${s.best ? stat(fmtLap(s.best.ms), "Best lap", esc(`${s.best.track}${s.best.car ? " · " + s.best.car : ""}`)) : stat("–", "Best lap")}
        ${stat(s.consistency != null ? s.consistency.toFixed(1) + "%" : "–", "Consistency", "average")}
        ${stat(s.laps_led.toLocaleString(), "Laps led")}
        ${stat(s.reaction_ms ? (s.reaction_ms / 1000).toFixed(3) + " s" : "–", "Reaction", "average")}
        ${stat(s.false_starts, "False starts")}
      </div>
      <div class="two-col even">
        ${panel("Best lap per race", `On ${main || "their main track"}`, `<div class="chart">${timeChart([{ label: d.display, points: bestPoints }], { width: 520, label: "Best lap per race", unit: " s" })}</div>`)}
        ${panel("Consistency per race", "Higher is steadier", `<div class="chart">${timeChart([{ label: d.display, points: s.consistency_series }], { width: 520, fmt: (v) => v.toFixed(1) + "%", label: "Consistency per race" })}</div>`)}
      </div>
      <div class="two-col even" style="margin-top:16px">
        ${panel("Lanes", `Best lap and laps per lane on ${main || "the main track"}`, laneBoard(s.lanes[main] || [], { badge: "Best", label: "Best lap per lane", who: (l) => `${(l.laps || 0).toLocaleString()}<small>laps</small>` }))}
        ${panel("Cars", "What they raced with", cars ? `<table class="mini"><thead><tr><th>Car</th><th>Class</th><th class="num">Races</th><th class="num">Best</th></tr></thead><tbody>${cars}</tbody></table>` : '<p class="empty">No cars chosen.</p>')}
      </div>
      ${s.lap_spread ? panel("Lap spread", "How far each lap was from the best lap of that heat", `<div class="chart">${spreadChart(s.lap_spread)}</div>`, "wide-panel") : ""}`;
  }

  async function raceView(clubId, fp) {
    const c = await load("clubs/" + clubId + ".json");
    const r = await load("races/" + clubId + "/" + fp + ".json");
    const series = r.entries.slice(0, 8).map((e) => {
      let n = 0;
      const points = [];
      for (const h of r.heats) {
        for (const l of h.lanes) {
          if ((l.key && l.key === e.key) || (!l.key && l.display === e.display)) {
            // Left out, but still counted as laps: the standing start, drift laps, and crashes
            // (a lap more than 25% slower than this driver's typical lap in this heat).
            const sorted = [...l.laps_ms].sort((a, b) => a - b);
            const typical = sorted[Math.floor(sorted.length / 2)] || 0;
            l.laps_ms.forEach((ms, i) => {
              n++;
              if (i === 0 || (l.drift || []).includes(i) || ms > typical * 1.25) return;
              points.push([n, ms, `Heat ${h.heat} · lane ${l.lane + 1}`]);
            });
          }
        }
      }
      // A 5-lap average keeps 4+ lines readable over 100+ laps.
      const avg = points.map((p, i) => {
        const w = points.slice(Math.max(0, i - 4), i + 1);
        return [p[0], Math.round(w.reduce((t, q) => t + q[1], 0) / w.length), p[2]];
      });
      return { label: e.display, points: avg };
    });
    const rows = r.entries
      .map(
        (e) => `<tr><td>${pos(e.rank)}</td><td>${e.key ? `<a class="driver" href="${driverHref(c.id, e.key)}">${esc(e.display)}</a>` : esc(e.display)}</td><td class="hide-sm">${esc(e.car || "")}</td><td class="num">${e.laps ?? "–"}</td><td class="num">${fmtLap(e.best_ms)}</td><td class="num hide-sm">${fmtLap(e.avg_ms)}</td><td class="num hide-sm">${e.consistency != null ? e.consistency.toFixed(1) + "%" : "–"}</td><td class="num hide-sm">${e.laps_led ?? "–"}</td></tr>`,
      )
      .join("");
    const f = r.format || {};
    return `
      <div class="crumbs"><a href="#/">Clubs</a> / <a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a> / ${esc(r.name)}</div>
      <section class="card page-head">
        <span class="club-badge">🏁</span>
        <div><h1>${esc(r.name)}</h1><p>${esc(fmtDate(r.date))} · ${esc(r.track)}</p>
          <div class="chips">${f.finish ? `<span class="chip">${f.finish === "timed" ? `Timed, ${Math.round((f.finish_value || 0) / 60)} min heats` : `${f.finish_value} laps`}</span>` : ""}${f.heats ? `<span class="chip">${f.heats} heats</span>` : ""}${
            f.team ? '<span class="chip">Team race</span>' : ""
          }${f.fuel ? '<span class="chip">Fuel</span>' : ""}</div></div>
      </section>
      ${band("Results")}
      <div class="card table-card"><table>
        <thead><tr><th>#</th><th>Driver</th><th class="hide-sm">Car</th><th class="num">Laps</th><th class="num">Best</th><th class="num hide-sm">Average</th><th class="num hide-sm">Consistency</th><th class="num hide-sm">Led</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      ${band("Lap chart", "Average of the last 5 laps, heat after heat; standing starts, crashes and drift laps are left out")}
      <section class="card"><div class="chart">${timeChart(series, { xKind: "lap", height: 320, label: "Lap times", unit: " s" })}</div>${legend(series)}</section>`;
  }

  async function club(id) {
    const c = await load("clubs/" + id + ".json");
    const m = clubModel(c);
    const climber = [...c.leaderboard].sort((a, b) => b._d30 - a._d30)[0];
    const busiest = [...c.leaderboard].sort((a, b) => b._races30 - a._races30)[0];
    const rows = c.leaderboard
      .map(
        (d) => `
        <tr>
          <td>${pos(d.position)}</td>
          <td><a class="driver" href="${driverHref(c.id, d.key)}">${esc(d.display)}</a>${d.provisional ? '<span class="tag" title="Fewer than 5 races">New</span>' : ""}</td>
          <td class="num rating">${fmtRating(d.rating)}</td>
          <td class="num">${change(d.change)}</td>
          <td class="hide-sm">${formBars(d, m.maxAbsChange)}</td>
          <td class="hide-sm">${sparkline(d.history)}</td>
          <td class="num">${d.races}</td>
          <td class="num hide-sm">${d.wins} <small class="muted">${pct(d.wins, d.races)}%</small></td>
          <td class="hide-sm">${esc(ago(d.last_raced))}</td>
        </tr>`,
      )
      .join("");
    const top = c.leaderboard.slice(0, 5).map((d) => ({ label: d.display, points: d.history }));
    const races = c.recent_races
      .slice(0, 8)
      .map(
        (r) => `
        <li>
          <div class="race-top">${esc(r.name)} <span>${esc(fmtDate(r.date))}</span></div>
          <div class="race-meta">${esc(r.track)} · ${r.drivers} drivers</div>
          <div class="race-podium">${r.podium
            .map((p, i) => `<span class="rp rp${i + 1}"><i>${i + 1}</i>${esc(p)}</span>`)
            .join("")}</div>
        </li>`,
      )
      .join("");
    return `
      <div class="crumbs"><a href="#/">Clubs</a> / ${esc(c.name)}</div>
      <section class="card page-head">
        <span class="club-badge">${esc(initials(c.name))}</span>
        <div>
          <h1>${esc(c.name)}</h1>
          <p>${esc(c.location || "")}</p>
          <div class="chips">${c.tracks.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
        </div>
        <div class="stats">${stat(c.driver_count, "Drivers")}${stat(c.race_count, "Races")}${stat(ago(c.updated_at), "Updated")}</div>
      </section>
      ${
        c.leaderboard.length
          ? ""
          : `<p class="empty">No races shared yet. The leaderboard and charts appear after this club's first race.</p>`
      }
      ${c.leaderboard.length ? clubCharts() : ""}`;

    // Everything below the club header; only drawn once the club has drivers.
    function clubCharts() {
      return `
      <div class="kpis">
        ${stat(m.races30, "Races, 30 days")}
        ${stat(m.avgField.toFixed(1), "Avg. field size")}
        ${stat(fmtRating(m.spread), "Rating spread", "top to bottom")}
        ${climber && climber._d30 > 0 ? stat(signed(climber._d30), "Top climber", esc(climber.display)) : stat("–", "Top climber")}
        ${busiest && busiest._races30 ? stat(busiest._races30, "Most races, 30 days", esc(busiest.display)) : stat("–", "Most races")}
      </div>
      ${podium(c)}
      ${band("Leaderboard", "Every finished race moves the ratings")}
      <div class="card table-card"><table>
        <thead><tr><th>#</th><th>Driver</th><th class="num">Rating</th><th class="num">Last race</th><th class="hide-sm">Form</th><th class="hide-sm">Trend</th><th class="num">Races</th><th class="num hide-sm">Wins</th><th class="hide-sm">Last raced</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      ${band("Battle for the top", "Where the top 6 stood after each of the last races")}
      <section class="card"><div class="chart">${bumpChart(c, m)}</div></section>
      ${band("Rating ladder", "Every driver on one line: the closer the dots, the closer the fight")}
      <section class="card"><div class="chart">${ladder(c)}</div>
        <div class="ladder-key"><span><i class="k p1"></i>P1</span><span><i class="k p2"></i>P2</span><span><i class="k p3"></i>P3</span><span><i class="k"></i>Driver</span><span><i class="k prov"></i>New (under 5 races)</span></div></section>
      ${band("Form & activity")}
      <div class="two-col even">
        ${panel("Biggest movers", "Rating won or lost in the last 30 days", `<div class="chart">${movers(c, m)}</div>`)}
        ${panel("Race days", "The last 26 weeks", `<div class="chart">${calendar(m)}</div>`)}
      </div>
      <div class="two-col even" style="margin-top:16px">
        <section class="card"><div class="panel-head"><h3 class="panel-title">Top 5 over time</h3></div><div class="chart">${lineChart(top, 520, { height: 300 })}</div>${legend(top)}</section>
        ${panel("Experience vs rating", "Bigger dot = more wins", `<div class="chart">${scatter(c)}</div>`)}
      </div>
      ${c.race_data ? clubTrackData(c) : `${band("Recent races")}
      <section class="card"><ul class="races grid-races">${races}</ul></section>`}`;
    }
  }

  async function driver(clubId, key) {
    const c = await load("clubs/" + clubId + ".json");
    const m = clubModel(c);
    const d = c.leaderboard.find((x) => x.key === key);
    if (!d) return '<p class="empty">Driver not found.</p>';
    const i = c.leaderboard.indexOf(d);
    const rivals = c.leaderboard.slice(Math.max(0, i - 2), i + 3);
    const other = c.leaderboard[i - 1] || c.leaderboard[i + 1]; // the driver just ahead, or just behind for P1
    current = { c, d };
    const ahead = c.leaderboard.length > 1 ? Math.round((1 - (d.position - 1) / (c.leaderboard.length - 1)) * 100) : 100;
    const streak = d._streak ? `${d._streak > 0 ? "▲" : "▼"} ${Math.abs(d._streak)}` : "–";
    const rivalRows = rivals
      .map(
        (r) => `
        <li class="${r.key === d.key ? "me" : ""}">
          ${pos(r.position)}
          <a href="${driverHref(c.id, r.key)}">${esc(r.display)}</a>
          <b>${fmtRating(r.rating)}</b>
          <span class="gap">${r.key === d.key ? "" : `${Math.abs(r.rating - d.rating).toFixed(0)} ${r.rating > d.rating ? "ahead" : "behind"}`}</span>
        </li>`,
      )
      .join("");
    return `
      <div class="crumbs"><a href="#/">Clubs</a> / <a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a> / ${esc(d.display)}</div>
      <section class="card page-head">
        <span class="club-badge driver-pos ${d.position <= 3 ? "p" + d.position : ""}">${d.position}</span>
        <div>
          <h1>${esc(d.display)}</h1>
          <p>${esc(c.name)} · position ${d.position} of ${c.driver_count}${d.provisional ? " · new driver, rating still settling" : ""}</p>
          <div class="chips"><span class="chip">Ahead of ${ahead}% of the club</span>${d._streak > 1 ? `<span class="chip hot">🔥 ${d._streak} gains in a row</span>` : ""}</div>
        </div>
        <div class="stat big"><b>${fmtRating(d.rating)}</b><span>Rating</span><em>${change(d.change)} last race</em></div>
      </section>
      <div class="driver-stats">
        ${stat(d.races, "Races")}${stat(d.wins, "Wins", `${pct(d.wins, d.races)}% of races`)}${stat(d.podiums, "Podiums", `${pct(d.podiums, d.races)}% of races`)}${stat(
          fmtRating(d._peak[1]),
          "Best rating",
          esc(fmtDate(d._peak[0])),
        )}${stat(signed(d._d30), "Last 30 days", `${d._races30} races`)}${stat(streak, "Streak", d._streak ? (d._streak > 0 ? "gains in a row" : "losses in a row") : "")}${stat(ago(d.last_raced), "Last raced")}
      </div>
      ${band("Rating over time", "Move along the line to see every race")}
      <section class="card"><div class="chart">${ratingChart(d)}</div></section>
      ${band("Race by race", "Rating won or lost in each of the last 50 races")}
      <section class="card"><div class="chart">${changeBars(d)}</div></section>
      ${c.driver_stats && c.driver_stats[d.key] ? driverTrackData(c, d, c.driver_stats[d.key]) : ""}
      ${band("Career highlights")}
      ${highlights(c, m, d)}
      ${band("Photo finish", "The closest rivals at the line: the gap is the rating difference")}
      <section class="card pf-card">${photoFinish(c, d, rivals)}</section>
      <div class="two-col even" style="margin-top:16px">
        ${panel("Position over time", "Where they stood in the club after each race", `<div class="chart">${positionChart(c, m, d)}</div>`)}
        ${panel("Closest rivals", "Who's just ahead and just behind", `<ul class="rivals">${rivalRows}</ul>`)}
      </div>
      ${band("Compare with…", "Pick another driver to put both ratings side by side")}
      <section class="card cmp-card">
        <div class="cmp-head"><label>Compare <b>${esc(d.display)}</b> with
          <select class="cmp-select">${c.leaderboard
            .filter((x) => x.key !== d.key)
            .map((x) => `<option value="${esc(x.key)}"${x === other ? " selected" : ""}>P${x.position} ${esc(x.display)} (${fmtRating(x.rating)})</option>`)
            .join("")}</select></label></div>
        <div id="cmp-body">${compareBlock(d, other)}</div>
      </section>
      ${band("Race calendar", "The days this driver raced, over the last 26 weeks")}
      <section class="card">${driverCalendar(m, d)}</section>
      ${band("Place on the ladder", "Every driver in the club; this driver is highlighted")}
      <section class="card"><div class="chart">${ladder(c, d.key)}</div></section>`;
  }

  function about() {
    return `
      ${band("How it works", "Ratings from clubs that choose to share")}
      <div class="steps">
        <section class="card step"><b>1</b><h3>A club switches on sharing</h3><p>In Race Coordinator AI, open the ELO Explorer and switch on Club Sync. The club registers itself; no account or setup needed.</p></section>
        <section class="card step"><b>2</b><h3>Ratings are sent</h3><p>When the app starts and after each race, it sends the club's current ratings, exactly as they are in the app.</p></section>
        <section class="card step"><b>3</b><h3>This page updates</h3><p>Within a few minutes the new ratings are on this page. Nothing is recalculated here.</p></section>
      </div>
      ${band("Good to know")}
      <section class="card prose"><ul>
        <li>Drivers are shown by their nickname.</li>
        <li>Ratings compare drivers within a club. The All drivers list puts clubs side by side, but ratings from different clubs aren't directly comparable.</li>
        <li>A new driver's rating moves faster for their first 5 races, marked <span class="tag">New</span>.</li>
        <li>A club can stop sharing at any time in Race Coordinator AI.</li>
      </ul></section>`;
  }

  // ---------- router ----------
  async function render() {
    hideTip();
    const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    let route = parts[0] || "home";
    let html;
    try {
      if (route === "club" && parts[2] === "driver") html = await driver(parts[1], parts[3]);
      else if (route === "club" && parts[2] === "race") html = await raceView(parts[1], parts[3]);
      else if (route === "club") html = await club(parts[1]);
      else if (route === "drivers") html = await drivers();
      else if (route === "about") html = about();
      else {
        route = "home";
        html = await home();
      }
    } catch (err) {
      html = `<p class="empty">Couldn't load this page (${esc(err.message)}).</p>`;
    }
    view.innerHTML = html;
    document.querySelectorAll(".tabs a").forEach((a) => {
      const active = a.dataset.route === (route === "club" ? "home" : route);
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
  }

  load("site.json")
    .then((s) => {
      document.getElementById("updated").textContent = "Updated " + new Date(s.generated_at).toLocaleString();
    })
    .catch(() => {});
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = theme() === "race" ? "classic" : "race";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("rcai-rankings-theme", next);
    } catch (e) {}
    render();
  });
  window.addEventListener("hashchange", () => render().then(() => window.scrollTo(0, 0)));
  render();
})();
