// Driver Rankings site: a static page that reads the JSON the rebuild script publishes in data/.
// Routes: #/ (clubs), #/drivers (all drivers), #/about, #/club/<id>, #/club/<id>/driver/<key>.
(function () {
  "use strict";

  const view = document.getElementById("view");
  const cache = new Map();
  const COLORS = ["#38bdf8", "#fbbf24", "#a78bfa", "#22c55e", "#f472b6"];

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

  function ago(t) {
    if (!t) return "never";
    const days = Math.floor((Date.now() - t) / 86400000);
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

  function band(title, text) {
    return `<div class="band"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ""}</div>`;
  }

  function stat(value, label) {
    return `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  }

  // ---------- charts ----------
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

  const NEON = ["#00ffff", "#ff00ff", "#ffff00", "#00ff00", "#ff3d00", "#3d5afe", "#d500f9", "#1de9b6", "#ff9100", "#c6ff00"];
  const theme = () => document.documentElement.dataset.theme || "race";
  const palette = () => (theme() === "race" ? NEON : COLORS);
  let chartId = 0;

  // A line chart of ratings over time. Each driver is a <g class="series"> the legend can hide or highlight.
  function lineChart(series, W = 700, opts = {}) {
    const all = series.flatMap((s) => s.points);
    if (all.length < 2) return '<p class="empty">Not enough races yet.</p>';
    const race = theme() === "race";
    const colors = palette();
    const H = opts.height || 280;
    const L = 62;
    const R = 14;
    const T = 14;
    const B = 46;
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs);
    const x1 = Math.max(...xs);
    const yPad = 20;
    const y0 = Math.floor((Math.min(...ys) - yPad) / 50) * 50;
    const y1 = Math.ceil((Math.max(...ys) + yPad) / 50) * 50;
    const sx = (x) => L + ((x - x0) / (x1 - x0 || 1)) * (W - L - R);
    const sy = (y) => T + (1 - (y - y0) / (y1 - y0 || 1)) * (H - T - B);
    const id = "glow" + ++chartId;
    let grid = "";
    for (let y = y0; y <= y1; y += 50) grid += `<line x1="${L}" x2="${W - R}" y1="${sy(y)}" y2="${sy(y)}"/>`;
    for (let i = 0; i <= 4; i++) {
      const x = L + ((W - L - R) * i) / 4;
      grid += `<line x1="${x}" x2="${x}" y1="${T}" y2="${H - B}"/>`;
    }
    let axis = "";
    for (let y = y0; y <= y1; y += 100) axis += `<text x="${L - 10}" y="${sy(y) + 4}" text-anchor="end">${y}</text>`;
    for (let i = 0; i <= 4; i++) {
      const t = x0 + ((x1 - x0) * i) / 4;
      axis += `<text x="${sx(t)}" y="${H - B + 18}" text-anchor="${i === 0 ? "start" : i === 4 ? "end" : "middle"}">${new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</text>`;
    }
    const titles = `<text class="axis-title" transform="translate(14 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">Rating</text><text class="axis-title" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">Date</text>`;
    const dots = opts.dots ?? series.length === 1;
    const lines = series
      .map((s, i) => {
        const c = colors[i % colors.length];
        const d = s.points.map((p, j) => `${j ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
        const pts = dots
          ? s.points
              .map((p) => `<circle class="dot" cx="${sx(p[0]).toFixed(1)}" cy="${sy(p[1]).toFixed(1)}" r="${race ? 4.5 : 3}" fill="${c}"><title>${esc(s.label)}: ${fmtRating(p[1])} · ${esc(fmtDate(p[0]))}</title></circle>`)
              .join("")
          : "";
        return `<g class="series" data-series="${i}"><path class="line" stroke="${c}" d="${d}"${race ? ` filter="url(#${id})"` : ""}/>${pts}</g>`;
      })
      .join("");
    const defs = race
      ? `<defs><filter id="${id}" x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
      : "";
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating over time">${defs}<g class="grid">${grid}</g><g class="axis">${axis}</g>${titles}${lines}</svg>`;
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
          <div class="club-leader">
            <span>${c.leader ? `Leader: <b>${esc(c.leader.display)}</b> · ${fmtRating(c.leader.rating)}` : "No races yet"}</span>
            <span>${esc(ago(c.last_race_at))}</span>
          </div>
        </a>`,
      )
      .join("");
    return `
      <section class="card hero">
        <div>
          <h1>Slot car <em>driver rankings</em></h1>
          <p>ELO ratings from clubs that share them through Race Coordinator AI. They're the same ratings the club sees in the app, and this page updates on its own after every race.</p>
        </div>
        <div class="stats">${stat(t.clubs, "Clubs")}${stat(t.drivers, "Drivers")}${stat(t.races.toLocaleString(), "Races")}</div>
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
          <td><a class="driver" href="#/club/${encodeURIComponent(d.club_id)}/driver/${encodeURIComponent(d.key)}">${esc(d.display)}</a></td>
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

  async function club(id) {
    const c = await load("clubs/" + id + ".json");
    const rows = c.leaderboard
      .map(
        (d) => `
        <tr>
          <td>${pos(d.position)}</td>
          <td><a class="driver" href="#/club/${encodeURIComponent(c.id)}/driver/${encodeURIComponent(d.key)}">${esc(d.display)}</a>${d.provisional ? '<span class="tag" title="Fewer than 5 races">New</span>' : ""}</td>
          <td class="num rating">${fmtRating(d.rating)}</td>
          <td class="num">${change(d.change)}</td>
          <td class="hide-sm">${sparkline(d.history)}</td>
          <td class="num">${d.races}</td>
          <td class="num hide-sm">${d.wins}</td>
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
          <div class="podium">${esc(r.track)} · ${r.drivers} drivers · ${r.podium
            .map((p, i) => `${["1st", "2nd", "3rd"][i]} <b>${esc(p)}</b>`)
            .join(", ")}</div>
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
      ${band("Leaderboard", "Every finished race moves the ratings")}
      <div class="card table-card"><table>
        <thead><tr><th>#</th><th>Driver</th><th class="num">Rating</th><th class="num">Last race</th><th class="hide-sm">Trend</th><th class="num">Races</th><th class="num hide-sm">Wins</th><th class="hide-sm">Last raced</th></tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="two-col" style="margin-top:16px">
        <section class="card"><h3 class="panel-title">Top 5 over time</h3><div class="chart">${lineChart(top)}</div>${legend(top)}</section>
        <section class="card"><h3 class="panel-title">Recent races</h3><ul class="races">${races}</ul></section>
      </div>`;
  }

  async function driver(clubId, key) {
    const c = await load("clubs/" + clubId + ".json");
    const d = c.leaderboard.find((x) => x.key === key);
    if (!d) return '<p class="empty">Driver not found.</p>';
    const best = Math.max(...d.history.map((p) => p[1]));
    return `
      <div class="crumbs"><a href="#/">Clubs</a> / <a href="#/club/${encodeURIComponent(c.id)}">${esc(c.name)}</a> / ${esc(d.display)}</div>
      <section class="card page-head">
        <span class="club-badge driver-pos ${d.position <= 3 ? "p" + d.position : ""}">${d.position}</span>
        <div>
          <h1>${esc(d.display)}</h1>
          <p>${esc(c.name)} · position ${d.position} of ${c.driver_count}${d.provisional ? " · new driver, rating still settling" : ""}</p>
        </div>
        <div class="stat"><b>${fmtRating(d.rating)}</b><span>Rating</span></div>
      </section>
      <div class="driver-stats">
        ${stat(d.races, "Races")}${stat(d.wins, "Wins")}${stat(d.podiums, "Podiums")}${stat(fmtRating(best), "Best rating")}${stat(ago(d.last_raced), "Last raced")}
      </div>
      ${band("Rating over time")}
      <section class="card"><div class="chart">${lineChart([{ label: d.display, points: d.history }], 1100)}</div></section>`;
  }

  function about() {
    return `
      ${band("How it works", "Ratings from clubs that choose to share")}
      <div class="steps">
        <section class="card step"><b>1</b><h3>A club switches on sharing</h3><p>In Race Coordinator AI, open the ELO Explorer and switch on community sharing. The club registers itself; no account or setup needed.</p></section>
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
    const parts = location.hash.replace(/^#\/?/, "").split("/").map(decodeURIComponent);
    let route = parts[0] || "home";
    let html;
    try {
      if (route === "club" && parts[2] === "driver") html = await driver(parts[1], parts[3]);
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
