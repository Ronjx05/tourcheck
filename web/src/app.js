{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = n => Math.round(n).toLocaleString("en-US");
const km = m => (m / 1000).toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " km";
const dur = h => { const t = Math.round(h * 60); return `${Math.floor(t / 60)} h ${String(t % 60).padStart(2, "0")} min`; };
const dateLabel = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const shortDay = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
const store = { get(k, d) { try { const v = localStorage.getItem("tourcheck2." + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
                set(k, v) { try { localStorage.setItem("tourcheck2." + k, JSON.stringify(v)); } catch (e) {} } };
const cls = r => r === "Go" ? "go" : r === "No-go" ? "nogo" : "cv";
const todayISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };

/* ---------- decision rendering (shared) ---------- */
function compassSVG(aspects, size = 64) {
  const c = size / 2, r = c - 3;
  const seg = ASPECTS.map((a, i) => {
    const a0 = (i * 45 - 22.5 - 90) * Math.PI / 180, a1 = (i * 45 + 22.5 - 90) * Math.PI / 180;
    return `<path d="M${c},${c} L${(c + r * Math.cos(a0)).toFixed(1)},${(c + r * Math.sin(a0)).toFixed(1)} A${r},${r} 0 0 1 ${(c + r * Math.cos(a1)).toFixed(1)},${(c + r * Math.sin(a1)).toFixed(1)} Z" fill="${aspects.includes(a) ? "#ef6a5f" : "#3d3b38"}" stroke="#1e1d1c" stroke-width="1.5"/>`;
  }).join("");
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Critical aspects: ${aspects.join(", ")}">${seg}<text x="${c}" y="11" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">N</text></svg>`;
}
function uvHTML(uv) {
  if (!uv) return "";
  const col = uv.value <= 2 ? "#7cc46a" : uv.value <= 5 ? "#f2d22e" : uv.value <= 7 ? "#f39c12" : uv.value <= 10 ? "#ef6a5f" : "#a66cf0";
  const tip = uv.snow ? "Snow reflects up to 90 % of the sun, so you get burned from below too. Sunscreen SPF 50 (also under the chin and nose), lip balm and sunglasses category 3–4, even if it feels cold."
    : uv.value >= 3 ? "Sunscreen SPF 30–50, sunglasses and a hat. UV gets stronger the higher you go." : "Low UV, but take sunglasses for the way up.";
  return `<div class="tip"><span class="uv" style="background:${col}">UV ${uv.value}</span><div><b>UV index ${uv.value} (${uv.cat}) at the top</b><br><span class="note">${tip}</span></div></div>`;
}
function adviceHTML(r, opts = {}) {
  if (r.overall === "Cannot be verified") return `<div class="advice">${esc(r.note)}</div>`;
  if (r.overall === "Go") {
    const w = r.window, t = r.turnaround;
    let a = `Start <b>${w.from === w.to ? "at " + hh(w.from) : "between " + hh(w.from) + " and " + hh(w.to)}</b> and be ${opts.toHut ? "at the hut" : "back down"} <b>by ${hh(w.backBy)}</b>.`;
    if (t && !opts.toHut) a += `<div class="turn">↩ Turn around by <b>${hm(t.at)}</b> at the latest.</div>`;
    return `<div class="advice">${a}</div>`;
  }
  const bad = r.hours.find(x => !x.ok && !x.wx.dark) || r.hours[0];
  return `<div class="advice">No safe ${r.need}-hour window on this day.<div class="note" style="margin-top:4px">${esc([!bad.av.ok && bad.av.reason, !bad.wx.ok && bad.wx.reason].filter(Boolean).join("; "))}.</div></div>`;
}
function timelineHTML(r) {
  if (!r.hours.length) return "";
  const inWin = h => r.window && h >= r.window.from && h < r.window.backBy;
  const ref = r.window ? r.hours.find(x => x.h === r.window.from) : r.hours.find(x => !x.wx.dark) || r.hours[0];
  return `<div class="timeline" aria-label="Hourly check from 06:00 to 20:00">
    <div class="tl">${r.hours.map(x => `<div class="${x.ok ? "ok" : x.wx.dark ? "dark" : "bad"}${inWin(x.h) ? " win" : ""}" title="${hh(x.h)} · ${esc(x.ok ? "Go" : [!x.av.ok && x.av.reason, !x.wx.ok && x.wx.reason].filter(Boolean).join("; "))}"></div>`).join("")}</div>
    <div class="tlx">${r.hours.map(x => `<span>${x.h % 2 === 0 ? x.h : ""}</span>`).join("")}</div>
    <div class="legend"><span><i class="sw" style="background:var(--go)"></i>Go</span><span><i class="sw" style="background:var(--nogo)"></i>No-go</span><span><i class="sw" style="background:#4a4845"></i>dark</span>${r.window ? `<span><i class="sw" style="background:transparent;outline:2px solid #fff"></i>your time window</span>` : ""}</div>
   </div>`;
}
/* the hour the key values refer to: start of the time window, else the first hour that fails */
function refHour(r) { return r.window ? r.hours.find(x => x.h === r.window.from) : r.hours.find(x => !x.ok && !x.wx.dark) || r.hours.find(x => !x.wx.dark) || r.hours[0]; }
function reasonsHTML(r) {
  const ref = refHour(r); if (!ref) return "";
  return `<div class="reasons"><div><b>Avalanche</b>${esc(ref.av.reason)}${ref.av.level ? " → " + (ref.av.ok ? "Go" : "No-go") : ""}</div><div><b>Weather</b>${esc(ref.wx.reason)} at ${hh(ref.h)} → ${ref.wx.ok ? "Go" : "No-go"}</div></div>`;
}
/* key values in one row: avalanche level, steepest slope, weather, UV – each with Go / No-go */
function keyValuesHTML(r) {
  const ref = refHour(r); if (!ref) return "";
  const mark = ok => `<em class="kv-mark ${ok ? "go" : "nogo"}">${ok ? "Go" : "No-go"}</em>`;
  const parts = String(ref.av.reason).split(", ");
  const tiles = [];
  if (ref.av.level) {
    const band = parts[0].replace(/^level \d\s*/, "");
    tiles.push(`<div class="kv${ref.av.ok ? "" : " bad"}"><small>Avalanche</small><b><i class="dot" style="background:${LEVELS[ref.av.level][1]}"></i>Level ${ref.av.level}</b><span>${esc(band)} ${mark(ref.av.ok)}</span></div>`);
    const sl = parts.slice(1).join(", "), m = sl.match(/slope (\d+)°/);
    tiles.push(`<div class="kv${ref.av.ok ? "" : " bad"}"><small>Steepest slope</small><b>${m ? m[1] + "°" : "–"}</b><span>${esc(sl.replace(/^slope \d+°\s*/, "") || "–")} ${mark(ref.av.ok)}</span></div>`);
  } else tiles.push(`<div class="kv"><small>Avalanche</small><b>–</b><span>not checked (hike)</span></div>`);
  const wp = String(ref.wx.reason).split(", ");
  tiles.push(`<div class="kv${ref.wx.ok ? "" : " bad"}"><small>Weather ${hh(ref.h)}</small><b>${esc(wp[0][0].toUpperCase() + wp[0].slice(1))}</b><span>${esc(wp.slice(1).join(", ") || "")} ${mark(ref.wx.ok)}</span></div>`);
  if (r.uv) tiles.push(`<div class="kv"><small>UV at the top</small><b>${r.uv.value}</b><span>${esc(r.uv.cat)}</span></div>`);
  return `<div class="kvs">${tiles.join("")}</div>`;
}
function problemHTML(b) {
  if (!b || !PROBLEMS[b.problem]) return "";
  return `<details class="prob"><summary>Avalanche problem: <b>${esc(b.problem)}</b> <span class="note">· tap for explanation</span></summary><p>${esc(PROBLEMS[b.problem])}</p></details>`;
}
function decisionHTML(r, opts = {}) {
  const extra = [];
  if (r.overall === "Go" && r.turnaround && !opts.toHut) extra.push(`<p class="note" style="margin:0 0 8px">Turn around by ${hm(r.turnaround.at)} even if you are not at the top yet. If you start at ${hh(r.window.from)} you should be at the top around ${hm(r.turnaround.topAt)}.</p>`);
  if (r.overall === "Go" && r.limit) extra.push(`<p class="note" style="margin:0 0 8px">From ${hh(r.limit.h)}: ${esc(r.limit.reason)}.</p>`);
  const ok = r.overall !== "Cannot be verified";
  const more = extra.join("") + (ok ? reasonsHTML(r) + uvHTML(r.uv) + (opts.cond ? "" : problemHTML(r.bulletin)) : "") + (opts.cond ? `<h4 style="margin:14px 0 8px">Conditions used (simulated)</h4>` + opts.cond : "");
  return `<div class="verdict"><span class="badge ${cls(r.overall)}">${r.overall}</span>${adviceHTML(r, opts)}</div>` + (ok ? timelineHTML(r) + keyValuesHTML(r) : "") +
    (more ? `<details class="more"><summary>Explanation <span class="note">· why, UV tips, avalanche problem${opts.cond ? ", all conditions" : ""}</span></summary><div class="morebody">${more}</div></details>` : "");
}
/* result for a tour with one or more days */
function tourResultHTML(tr, t) {
  if (tr.days.length === 1) return decisionHTML(tr.days[0]);
  const hutName = t && t.hutName ? t.hutName : "the hut";
  return `<div class="verdict"><span class="badge ${cls(tr.overall)}">${tr.overall}</span><div class="advice">${tr.overall === "Go" ? "Both days are a Go." : tr.overall === "No-go" ? "At least one day is a No-go. Pick other days or another tour." : "At least one day cannot be verified."}</div></div>` +
    tr.days.map((r, i) => `<div class="daybox"><div class="dayhead">Day ${i + 1} · ${shortDay(r.date)} · ${i === 0 ? "up to " + esc(hutName) : "from " + esc(hutName)}</div>${decisionHTML(r, { toHut: i === 0 })}</div>`).join("");
}
function conditionsHTML(r) {
  const out = [];
  if (r.bulletin) { const b = r.bulletin; out.push(`<div class="tiles">
    <div class="tile"><small>Above ${fmt(b.altitudeLimit)} m</small><b><i class="dot" style="background:${LEVELS[b.levelAbove][1]}"></i>Level ${b.levelAbove}</b><br><span class="note">${LEVELS[b.levelAbove][0]}</span></div>
    <div class="tile"><small>Below ${fmt(b.altitudeLimit)} m</small><b><i class="dot" style="background:${LEVELS[b.levelBelow][1]}"></i>Level ${b.levelBelow}</b><br><span class="note">${LEVELS[b.levelBelow][0]}</span></div>
    <div class="tile"><small>During the day</small><b>${b.increaseFrom != null ? "+1 from " + hh(b.increaseFrom) : "no change"}</b></div>
    <div class="tile compass"><div>${compassSVG(b.aspects || [])}</div><div><small>Critical aspects</small><b style="white-space:normal;font-size:16px">${(b.aspects || []).length === 8 ? "all aspects" : (b.aspects || []).join(", ")}</b></div></div></div>
    ${problemHTML(b)}`); }
  else out.push(`<p class="note">No avalanche bulletin for this area and date.</p>`);
  if (r.weather) { const w = r.weather; out.push(`<div class="tiles" style="margin-top:8px">
    <div class="tile"><small>Sky</small><b>${esc(w.sky)}</b></div><div class="tile"><small>Temperature</small><b>${w.temp} °C</b></div>
    <div class="tile ${weatherAt(w, 12).wind >= 60 ? "bad" : ""}"><small>Gusts at noon</small><b>${weatherAt(w, 12).wind} km/h</b></div>
    <div class="tile ${w.newSnow >= 30 ? "bad" : ""}"><small>New snow 24 h</small><b>${w.newSnow} cm</b></div>
    <div class="tile ${w.newSnow3d >= 50 ? "bad" : ""}"><small>New snow 3 days</small><b>${w.newSnow3d} cm</b></div>
    <div class="tile"><small>Strongest gusts 3 days</small><b>${w.wind3d} km/h</b>${w.wind3d >= 60 ? `<br><span class="note">fresh wind drifts likely</span>` : ""}</div>
    <div class="tile ${w.visibility < 200 ? "bad" : ""}"><small>Visibility</small><b>${w.visibility >= 1000 ? (w.visibility / 1000).toFixed(0) + " km" : w.visibility + " m"}</b></div>
    <div class="tile ${w.thunderFrom != null ? "bad" : ""}"><small>Thunderstorms</small><b>${w.thunderFrom != null ? "from " + hh(w.thunderFrom) : "none"}</b></div>
    ${r.uv ? `<div class="tile"><small>UV index (top)</small><b>${r.uv.value} · ${r.uv.cat}</b></div>` : ""}</div>`); }
  else out.push(`<p class="note">No weather forecast for this area and date.</p>`);
  return out.join("");
}
/* 7-day comparison strip with week navigation; fn(date) returns an evaluateDay / evaluateTour result.
   start = first day shown (defaults to the selected date); the arrows move it by 7 days. */
function weekLabel(a, b) {
  const f = d => new Date(d + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return f(a) + " – " + f(b);
}
function weekHTML(fn, date, start) {
  start = start || date;
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const nav = `<div class="weeknav"><button class="wnav" data-wshift="-7" aria-label="Previous week">‹ Week before</button>
    <span>${weekLabel(days[0], days[6])}${start !== date ? ` · <button class="wnav link" data-wshift="0">back to ${new Date(date + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</button>` : ""}</span>
    <button class="wnav" data-wshift="7" aria-label="Next week">Week after ›</button></div>`;
  return nav + `<div class="week" role="group" aria-label="Compare 7 days">${days.map(d => {
    const r = fn(d), w = r.window || (r.days && r.days[0].window);
    return `<button class="wk ${cls(r.overall)}${d === date ? " sel" : ""}" data-wd="${d}" title="${r.overall}">
      <small>${new Date(d + "T12:00").toLocaleDateString("en-GB", { weekday: "short" })}</small><b>${+d.slice(8)}</b>
      <i>${r.overall === "Go" ? (w ? String(w.from).padStart(2, "0") + "h" : "Go") : r.overall === "No-go" ? "No-go" : "?"}</i></button>`; }).join("")}</div>`;
}
/* new start date after an arrow click: 0 = back to the selected date */
function shiftWeek(start, date, shift) { return shift === 0 ? date : addDays(start || date, shift); }

/* ---------- alternatives: other example tours in the same area that are a Go ---------- */
async function alternativesHTML(region, date, sport, exclude) {
  const cand = COMMUNITY.filter(t => t.region === region && t.sport === sport && t.id !== exclude);
  const ok = [];
  for (const t of cand) {
    const r = await ensureRoute(t);
    const tr = evaluateTour({ region, date, sport, days: dayInputs(t) });
    if (tr.overall === "Go") ok.push([t, tr, r]);
  }
  if (!ok.length) return `<details class="more alt"><summary>Alternatives <span class="note">· none on ${shortDay(date)}</span></summary><div class="morebody"><p class="note">No other example tour in ${esc(region)} is a Go on ${shortDay(date)}. Try another day in the strip above.</p></div></details>`;
  ok.sort((a, b) => a[2].slope - b[2].slope);
  return `<details class="more alt"><summary>Alternatives that are a Go <span class="note">· ${Math.min(ok.length, 3)} tour${ok.length > 1 ? "s" : ""} on ${shortDay(date)}</span></summary><div class="morebody">${ok.slice(0, 3).map(([t, tr, r]) => { const w = tr.days[0].window;
    return `<button class="tcard" data-alt="${t.id}" data-date="${date}"><span class="bar" style="background:var(--go)"></span><span><div class="t">${esc(t.name)}</div>
     <div class="m"><span>${km(r.dist)}</span><span>↑ ${fmt(r.up)} m</span><span>▲ ${fmt(r.high || 0)} m</span><span>max ${r.slope}°</span></div>
     <div class="note" style="margin-top:3px;color:var(--go)">Go · start ${w.from === w.to ? hh(w.from) : hh(w.from) + "–" + hh(w.to)}</div></span></button>`; }).join("")}</div></details>`;
}
document.addEventListener("click", e => {
  const b = e.target.closest("[data-alt]"); if (!b) return;
  const t = COMMUNITY.find(x => x.id === b.dataset.alt); t.date = b.dataset.date;
  state.region = t.region; $("t-region").value = t.region;
  if (location.hash !== "#tours") location.hash = "tours";
  setTimeout(() => { initMap(); openDetail(t, true); }, 80);
});

/* ---------- HOME ---------- */
let homeSport = "ski";
$("h-region").innerHTML = REGIONS.map(r => `<option>${r.name}</option>`).concat(`<option>Zillertal (no data)</option>`).join("");
const DAYS = [["12 Dec 2026", "2026-12-12"], ["13 Dec 2026", "2026-12-13"], ["14 Dec 2026", "2026-12-14"], ["Spring · 2 Apr 2027", "2027-04-02"], ["Summer · 17 Jul 2027", "2027-07-17"]];
$("h-days").innerHTML = DAYS.map(([l, d]) => `<button class="chip" data-d="${d}">${l}</button>`).join("");
$("h-days").addEventListener("click", e => { const b = e.target.closest("[data-d]"); if (b) $("h-date").value = b.dataset.d; });
document.querySelectorAll("[data-sport]").forEach(b => b.addEventListener("click", () => { homeSport = b.dataset.sport; document.querySelectorAll("[data-sport]").forEach(x => x.setAttribute("aria-pressed", x === b)); }));
function homeReset() { $("h-region").value = "Allgäu"; $("h-date").value = "2026-12-12"; $("h-slope").value = 35; $("h-high").value = 2400; $("h-dur").value = 4; $("h-down").value = 1; $("h-aspect").value = "";
  $("h-out").innerHTML = `<div class="verdict"><span class="badge none">Not checked yet</span><div class="advice note">Enter your route and click “Check tour”.</div></div>`; $("h-cond").textContent = "Nothing loaded yet."; $("h-week").innerHTML = ""; $("h-alt").innerHTML = ""; }
$("h-reset").addEventListener("click", homeReset);
function homeInputs(date) {
  const d = Number($("h-dur").value), down = $("h-down").value === "" ? null : Math.min(d, Number($("h-down").value));
  return { region: $("h-region").value.replace(" (no data)", ""), date, slope: Number($("h-slope").value), highest: Number($("h-high").value), durationH: d,
    downH: down, upH: down == null ? null : d - down, aspect: $("h-aspect").value || null, sport: homeSport };
}
/* clear, specific input errors: which field, what was entered, what is allowed */
function inputProblems(slope, high, slopeRaw, highRaw) {
  const p = [], deg = v => String(v).replace("-", "−") + "°", m = v => Number(v).toLocaleString("en-GB") + " m";
  if (slopeRaw === "" ) p.push({ f: "slope", msg: "Steepest slope is missing – enter a value from 0° to 90°." });
  else if (slope < 0) p.push({ f: "slope", msg: `Steepest slope ${deg(slope)} is not possible – a slope cannot be below 0°.` });
  else if (slope > 90) p.push({ f: "slope", msg: `Steepest slope ${deg(slope)} is not possible – 90° is a vertical wall.` });
  if (highRaw === "") p.push({ f: "high", msg: "Highest point is missing – enter a value from 1 to 4,810 m." });
  else if (high < 1) p.push({ f: "high", msg: `Highest point ${m(high)} is not possible – it must be at least 1 m.` });
  else if (high > 4810) p.push({ f: "high", msg: `Highest point ${m(high)} is too high – Mont Blanc (4,810 m) is the highest summit in the Alps.` });
  return p;
}
function inputErrorHTML(list) {
  return `<div class="inerr" role="alert"><div class="verdict"><span class="badge warn">Check input</span><div class="advice"><b>Please correct ${list.length > 1 ? "these values" : "this value"}:</b></div></div><ul class="errlist">${list.map(x => `<li>${esc(x.msg)}</li>`).join("")}</ul></div>`;
}
async function homeCheck() {
  const slope = Number($("h-slope").value), high = Number($("h-high").value), d = Number($("h-dur").value);
  const probs = inputProblems(slope, high, $("h-slope").value, $("h-high").value);
  if (!(d > 0)) probs.push({ f: "dur", msg: "Total time is missing – enter how many hours the tour takes." });
  if (!$("h-date").value) probs.push({ f: "date", msg: "Date is missing – choose a date." });
  ["slope", "high", "dur", "date"].forEach(f => { const el = $("h-" + f); if (el) { const bad = probs.some(x => x.f === f); el.classList.toggle("bad", bad); bad ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid"); } });
  if (probs.length) {
    $("h-alt").innerHTML = ""; $("h-week").innerHTML = ""; $("h-cond").innerHTML = "Nothing loaded yet.";
    $("h-out").innerHTML = inputErrorHTML(probs); return; }
  const date = $("h-date").value, r = evaluateDay(homeInputs(date));
  homeWeekStart = date; drawHomeWeek();
  $("h-out").innerHTML = decisionHTML(r, { cond: conditionsHTML(r) });
  $("h-alt").innerHTML = "";
  if (r.overall !== "Go" && regionByName(homeInputs(date).region)) {
    $("h-alt").innerHTML = `<p class="note alt">Looking for alternatives…</p>`;
    const html = await alternativesHTML(homeInputs(date).region, date, homeSport, null);
    if ($("h-date").value === date) $("h-alt").innerHTML = html;
  }
}
$("h-check").addEventListener("click", homeCheck);
let homeWeekStart = null;
function drawHomeWeek() {
  const date = $("h-date").value;
  $("h-week").innerHTML = `<p class="note" style="margin:0 0 6px">Compare 7 days – tap a day, or use the arrows for the week before or after:</p>` + weekHTML(x => evaluateDay(homeInputs(x)), date, homeWeekStart);
}
$("h-week").addEventListener("click", e => {
  const n = e.target.closest("[data-wshift]");
  if (n) { homeWeekStart = shiftWeek(homeWeekStart, $("h-date").value, Number(n.dataset.wshift)); drawHomeWeek(); return; }
  const b = e.target.closest("[data-wd]");
  if (b) { const keep = homeWeekStart; $("h-date").value = b.dataset.wd; homeCheck().then(() => { homeWeekStart = keep; drawHomeWeek(); }); }
});
homeReset();

/* ---------- routing, elevation, slope (online with offline fallback) ---------- */
const routeCache = {};
async function routeVia(pts) {
  const key = pts.map(p => p[0].toFixed(5) + "," + p[1].toFixed(5)).join("|");
  if (routeCache[key]) return routeCache[key];
  try {
    const url = "https://brouter.de/brouter?lonlats=" + pts.map(p => p[1].toFixed(6) + "," + p[0].toFixed(6)).join("|") + "&profile=hiking-mountain&alternativeidx=0&format=geojson";
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const res = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
    if (!res.ok) throw new Error("routing " + res.status);
    const gj = await res.json();
    const coords = gj.features[0].geometry.coordinates.map(c => [c[1], c[0], c[2]]);
    return (routeCache[key] = { coords, snapped: true });
  } catch (e) {
    // fallback: straight lines between the points, elevation interpolated where known
    const coords = [];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.max(2, Math.ceil(haversine(a, b) / 80));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) { const f = k / n; coords.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] != null && b[2] != null ? a[2] + (b[2] - a[2]) * f : null]); }
    }
    if (coords.some(c => c[2] == null)) await fillElevation(coords);
    return (routeCache[key] = { coords, snapped: false });
  }
}
async function elevations(points) { // Open-Meteo elevation API (90 m DEM), 100 points per request
  const out = [];
  for (let i = 0; i < points.length; i += 100) {
    const part = points.slice(i, i + 100);
    const url = `https://api.open-meteo.com/v1/elevation?latitude=${part.map(p => p[0].toFixed(5)).join(",")}&longitude=${part.map(p => p[1].toFixed(5)).join(",")}`;
    const res = await fetch(url); if (!res.ok) throw new Error("elevation " + res.status);
    out.push(...(await res.json()).elevation);
  }
  return out;
}
async function fillElevation(coords) { try { const e = await elevations(coords.map(c => [c[0], c[1]])); coords.forEach((c, i) => c[2] = e[i]); } catch (err) { /* stays unknown */ } }
/* terrain slope and aspect along the route, from the elevation model (4 points around each sample) */
async function terrainSamples(coords) {
  const step = Math.max(1, Math.floor(coords.length / 45)), idx = coords.map((c, i) => i).filter(i => i % step === 0);
  const d = 60, q = [];
  for (const i of idx) { const [lat, lon] = coords[i]; const dLat = d / 111320, dLon = d / (111320 * Math.cos(lat * Math.PI / 180)); q.push([lat, lon + dLon], [lat, lon - dLon], [lat + dLat, lon], [lat - dLat, lon]); }
  const e = await elevations(q);
  return idx.map((i, k) => { const [E, W, N, S] = e.slice(k * 4, k * 4 + 4), gE = (E - W) / (2 * d), gN = (N - S) / (2 * d);
    return { i, lat: coords[i][0], lon: coords[i][1], ele: coords[i][2], slope: Math.round(Math.atan(Math.hypot(gE, gN)) * 180 / Math.PI), aspect: aspectName(Math.atan2(-gE, -gN) * 180 / Math.PI) }; });
}
function pathSamples(coords) { // fallback: slope of ~100 m stretches of the path itself, aspect unknown
  const out = [];
  for (let i = 0; i < coords.length; i += 2) { let j = i, dist = 0; while (j < coords.length - 1 && dist < 100) { dist += haversine(coords[j], coords[j + 1]); j++; }
    if (dist >= 60 && coords[i][2] != null && coords[j][2] != null) out.push({ i, lat: coords[i][0], lon: coords[i][1], ele: coords[i][2], slope: Math.round(Math.atan(Math.abs(coords[j][2] - coords[i][2]) / dist) * 180 / Math.PI), aspect: null }); }
  return out;
}
function nearestRegion(lat, lon) { let best = null, bd = 30000; for (const r of REGIONS) { const d = haversine([lat, lon], r.center); if (d < bd) { bd = d; best = r; } } return best; }
function nearestIndex(coords, p) { let bi = 0, bd = Infinity; coords.forEach((c, i) => { const d = haversine(c, p); if (d < bd) { bd = d; bi = i; } }); return bi; }

/* ---------- TOURS / map ---------- */
let map = null, tileErrors = 0, layers = {}, tourLines = [], editMarkers = [], hutLayer = null;
const state = { region: "Allgäu", sport: "all", detail: null, editing: false };
let saved = store.get("saved", []);
$("t-region").innerHTML = REGIONS.map(r => `<option>${r.name}</option>`).join("");
const hutById = id => HUTS.find(h => h.id === id);

function initMap() {
  if (map) { map.invalidateSize(); return; }
  if (typeof L === "undefined") { $("t-note").hidden = false; $("t-note").textContent = "The map library could not start."; return; }
  map = L.map("map", { zoomControl: false, attributionControl: true }).setView(REGIONS[0].center, REGIONS[0].zoom);
  L.control.zoom({ position: "bottomleft" }).addTo(map);
  layers.topo = L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { maxZoom: 17, subdomains: "abc", attribution: 'Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM · Map style © <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)' });
  /* standard map from Esri (no API key, works when the app is opened as a local file) */
  layers.osm = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", { maxZoom: 19, attribution: 'Map © Esri, HERE, Garmin, © OpenStreetMap contributors' });
  layers.sat = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18, attribution: 'Imagery © Esri, Maxar, Earthstar Geographics' });
  for (const l of Object.values(layers)) { l.on("tileerror", () => { if (++tileErrors === 4) { $("t-note").hidden = false; $("t-note").textContent = "Map tiles could not load. Open this file in a normal browser with internet (Chrome, Safari, Firefox). Routes and checks still work."; } }); l.on("tileload", () => { tileErrors = 0; $("t-note").hidden = true; }); }
  layers.topo.addTo(map);
  map.on("click", e => { if (state.editing) addPoint([e.latlng.lat, e.latlng.lng]); });
  drawHuts();
  showRegion(true);
}
/* huts: overnight stops for 2-day tours */
function drawHuts() {
  if (hutLayer) map.removeLayer(hutLayer);
  hutLayer = L.layerGroup();
  HUTS.forEach(h => {
    const m = L.marker([h.lat, h.lon], { icon: L.divIcon({ className: "", html: `<div class="hut" title="${esc(h.name)}"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M3 12 12 4l9 8v8h-6v-5H9v5H3z" fill="#fff"/></svg></div>`, iconSize: [28, 28], iconAnchor: [14, 14] }) });
    m.bindTooltip(`${h.name} · ${fmt(h.ele)} m`, { className: "tourlabel", direction: "top", offset: [0, -12] });
    m.bindPopup(() => hutPopup(h), { className: "hutpop", maxWidth: 260 });
    hutLayer.addLayer(m);
  });
  if ($("t-huts").checked) hutLayer.addTo(map);
}
function hutPopup(h) {
  const tours = COMMUNITY.filter(t => t.hut === h.id);
  const div = document.createElement("div");
  div.innerHTML = `<b style="font-size:16px">${esc(h.name)}</b><br>${fmt(h.ele)} m · ${h.beds} beds<br><span class="note">Staffed: ${esc(h.season)}</span><br><span class="note">Overnight stay possible (example data, book ahead).</span>
    ${state.editing ? `<button class="btn lime small" data-hutadd="${h.id}">Add as overnight stop</button>` : ""}
    ${tours.map(t => `<button class="btn small" data-hutopen="${t.id}">${esc(t.name)}</button>`).join("")}`;
  div.addEventListener("click", e => {
    const a = e.target.closest("[data-hutadd]"), o = e.target.closest("[data-hutopen]");
    if (a) { map.closePopup(); addOvernight(h); }
    if (o) { map.closePopup(); openDetail(COMMUNITY.find(t => t.id === o.dataset.hutopen)); }
  });
  return div;
}
$("t-huts").addEventListener("change", e => { if (!hutLayer) return; e.target.checked ? hutLayer.addTo(map) : map.removeLayer(hutLayer); });
$("t-layer").addEventListener("change", e => { if (!map) return; for (const l of Object.values(layers)) map.removeLayer(l); layers[e.target.value].addTo(map); });
$("t-region").addEventListener("change", e => { state.region = e.target.value; state.detail = null; stopEditing(); showRegion(true); });
$("t-sport").addEventListener("change", e => { state.sport = e.target.value; showRegion(false); });

const regionTours = () => COMMUNITY.filter(t => t.region === state.region && (state.sport === "all" || (state.sport === "multi" ? t.overnight != null : t.sport === state.sport)));
function clearLines() { tourLines.forEach(l => map.removeLayer(l)); tourLines = []; }
async function showRegion(fly) {
  if (!map) return;
  const reg = REGIONS.find(r => r.name === state.region);
  if (fly) map.flyTo(reg.center, reg.zoom, { duration: .8 });
  clearLines(); renderList();
  const list = regionTours();
  list.forEach(async (t, i) => {
    t.color = TOUR_COLORS[i % TOUR_COLORS.length];
    const r = await ensureRoute(t);
    if (state.detail || state.region !== t.region || !regionTours().includes(t)) return;
    const halo = L.polyline(r.coords.map(c => [c[0], c[1]]), { color: "#fff", weight: 8, opacity: .85 }).addTo(map);
    const line = L.polyline(r.coords.map(c => [c[0], c[1]]), { color: t.color, weight: 5, dashArray: t.overnight != null ? "1 0" : null }).addTo(map);
    line.bindTooltip(t.name, { className: "tourlabel", sticky: true });
    line.on("click", () => openDetail(t)); halo.on("click", () => openDetail(t));
    tourLines.push(halo, line); renderList();
  });
}
/* Builds the route, splits it into days at the hut and analyses steep spots.
   Tours go back down the same way unless they are a loop or a traverse (oneWay). */
async function ensureRoute(t) {
  if (t.route && !t.dirty) return t.route;
  const r = await routeVia(t.pts), coords = r.coords;
  const loop = coords.length > 1 && haversine(coords[0], coords[coords.length - 1]) < 300;
  const back = !loop && !t.oneWay && coords.length > 1;
  let samples, slopeSource;
  try { samples = await terrainSamples(coords); slopeSource = "terrain model"; } catch (e) { samples = pathSamples(coords); slopeSource = "estimate from the path – adjust if you know it"; }
  const rev = coords.slice().reverse(), last = coords.length - 1;
  const split = t.overnight != null && t.pts[t.overnight] && coords.length > 2 ? Math.min(last - 1, Math.max(1, nearestIndex(coords, t.pts[t.overnight]))) : null;
  const defs = split == null ? [{ seq: back ? coords.concat(rev.slice(1)) : coords, ranges: [[0, last]] }]
    : [{ seq: coords.slice(0, split + 1), ranges: [[0, split]], toHut: true },
       { seq: back ? coords.slice(split).concat(rev.slice(1)) : coords.slice(split), ranges: back ? [[0, last]] : [[split, last]] }];
  const days = defs.map(d => {
    const s = routeStats(d.seq, t.sport);
    const steep = samples.filter(x => d.ranges.some(([a, b]) => x.i >= a && x.i <= b)).reduce((m, x) => !m || x.slope > m.slope ? x : m, null);
    if (s.high == null) s.high = Math.max(...d.seq.map(c => c[2] || 0)) || null;
    delete s.profile;
    return { ...s, slope: steep ? steep.slope : null, aspect: steep ? steep.aspect : null, toHut: !!d.toHut };
  });
  const prof = []; let off = 0;
  defs.forEach(d => { const s = routeStats(d.seq, t.sport); s.profile.forEach(p => prof.push([p[0] + off, p[1]])); off += s.dist; });
  // critical spots: clusters of samples with 30° or more; otherwise the steepest sample
  const spots = [];
  samples.filter(x => x.slope >= 30).forEach(x => { const lastS = spots[spots.length - 1]; if (lastS && x.i - lastS.iEnd <= Math.max(3, coords.length / 40)) { lastS.iEnd = x.i; if (x.slope > lastS.slope) Object.assign(lastS, x, { iEnd: x.i }); } else spots.push({ ...x, iEnd: x.i }); });
  if (!spots.length && samples.length) { const s = samples.reduce((m, x) => x.slope > m.slope ? x : m); spots.push({ ...s, iEnd: s.i, steepestOnly: true }); }
  const steepest = days.reduce((m, d) => d.slope != null && (m == null || d.slope > m.slope) ? d : m, null);
  t.route = { coords, snapped: r.snapped, back, days, splitDist: split != null ? days[0].dist : null,
    dist: days.reduce((a, d) => a + d.dist, 0), up: days.reduce((a, d) => a + d.up, 0), down: days.reduce((a, d) => a + d.down, 0), hours: days.reduce((a, d) => a + d.hours, 0),
    high: Math.max(...days.map(d => d.high || 0)) || null, slope: steepest ? steepest.slope : null, aspect: steepest ? steepest.aspect : null, slopeSource, profile: prof, spots: spots.slice(0, 8) };
  t.dirty = false;
  if (t.hut) t.hutName = (hutById(t.hut) || {}).name;
  return t.route;
}
/* per-day inputs for the check: computed values, overridden by what the user typed */
function dayInputs(t) {
  return t.route.days.map((d, i) => { const o = (t.overrides || {})[i] || {};
    return { slope: o.slope ?? d.slope ?? 0, highest: o.high ?? d.high ?? 0, aspect: o.aspect !== undefined ? o.aspect : d.aspect, upH: d.upH, downH: d.downH, hours: d.hours }; });
}
function renderList() {
  if (state.detail) return;
  const list = regionTours();
  $("sheet").classList.add("small");
  $("sheet-body").innerHTML = `<h3>${list.length} tours in ${esc(state.region)}</h3>` + list.map(t => {
    const r = t.route;
    return `<button class="tcard" data-id="${t.id}"><span class="bar" style="background:${t.color || "#888"}"></span><span>
      <span class="pill" style="font-size:13px">${r ? difficulty(r) : "…"}</span> <span class="note">${t.sport === "ski" ? "Ski tour" : "Hike"}</span>${t.overnight != null ? ` <span class="pill multi">2 days · hut</span>` : ""}
      <div class="t">${esc(t.name)}</div>
      <div class="m">${r ? `<span>${km(r.dist)}</span><span>${dur(r.hours)}</span><span>↑ ${fmt(r.up)} m</span>` : "<span>loading route…</span>"}<span>★ ${t.rating} · ${fmt(t.done)} done</span></div>
      <div class="note" style="margin-top:3px">by ${esc(t.author)} (example)</div></span></button>`;
  }).join("") + (list.length ? "" : `<p class="note">No tours for this filter.</p>`);
}
$("sheet-body").addEventListener("click", e => { const c = e.target.closest(".tcard[data-id]"); if (c) openDetail(COMMUNITY.find(t => t.id === c.dataset.id) || saved.find(t => t.id === c.dataset.id)); });

/* detail sheet */
function elevSVG(r, W = 380, H = 120) {
  if (!r || !r.profile || r.profile.length < 2) return `<text x="10" y="60" fill="#a7a39a" font-size="13">No elevation data</text>`;
  const hs = r.profile.map(p => p[1]), lo = Math.min(...hs), hi = Math.max(...hs), L0 = 44, B = 18, pad = Math.max(20, (hi - lo) * .1), D = r.profile[r.profile.length - 1][0] || 1;
  const X = d => L0 + (W - L0 - 4) * d / D, Y = h => 4 + (H - B - 4) * (1 - (h - lo + pad) / (hi - lo + 2 * pad));
  const pts = r.profile.map(p => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ");
  const hut = r.splitDist != null ? `<line x1="${X(r.splitDist)}" x2="${X(r.splitDist)}" y1="4" y2="${H - B}" stroke="#fff" stroke-dasharray="3 3"/><text x="${X(r.splitDist) + 4}" y="14" fill="#fff" font-size="11">hut · night</text>` : "";
  return `<polygon points="${X(0)},${H - B} ${pts} ${X(D)},${H - B}" fill="#c6c45a" fill-opacity=".28"/><polyline points="${pts}" fill="none" stroke="#c6c45a" stroke-width="2.5"/>${hut}
   <text x="0" y="${Y(hi) + 4}" fill="#a7a39a" font-size="11">${fmt(hi)} m</text><text x="0" y="${Y(lo)}" fill="#a7a39a" font-size="11">${fmt(lo)} m</text>
   <text x="${W - 2}" y="${H - 3}" text-anchor="end" fill="#a7a39a" font-size="11">${km(D)}</text>`;
}
async function openDetail(t, autoCheck = false) {
  if (!t) return;
  stopEditing(false);
  state.detail = t; $("sheet").classList.remove("small");
  clearLines();
  $("sheet-body").innerHTML = `<p class="note" style="margin-top:10px">Loading route…</p>`;
  const r = await ensureRoute(t);
  if (state.detail !== t) return;
  drawDetailLine(t);
  if (!state.editing && r.coords.length > 1) map.fitBounds(L.latLngBounds(r.coords.map(c => [c[0], c[1]])), { paddingTopLeft: [20, 90], paddingBottomRight: [window.innerWidth > 900 ? 460 : 20, window.innerWidth > 900 ? 40 : window.innerHeight * .5] });
  renderDetail();
  if (autoCheck) runCheck();
}
function spotState(t, s) { // is this steep spot in a critical aspect today?
  const reg = t.region || "", b = conditions(reg, t.date || "2026-12-12").bulletin;
  if (s.steepestOnly && s.slope < 30) return { cls: "low", text: "steepest section" };
  if (t.sport === "hike") return { cls: s.slope >= 30 ? "warn" : "low", text: "steep section – sure footing needed" };
  if (!b) return { cls: "warn", text: "no bulletin" };
  const aboveOk = s.ele == null || s.ele > b.altitudeLimit || b.levelBelow >= 3;
  if (!s.aspect) return { cls: "crit", text: "aspect unknown – treat as critical" };
  return b.aspects.includes(s.aspect) && aboveOk ? { cls: "crit", text: "critical aspect today" } : { cls: "warn", text: "steep, aspect not listed today" };
}
function drawDetailLine(t) {
  clearLines();
  const c = t.route.coords.map(x => [x[0], x[1]]);
  if (!c.length) return;
  tourLines.push(L.polyline(c, { color: "#fff", weight: 9, opacity: .9 }).addTo(map), L.polyline(c, { color: t.color || "#4c8bf5", weight: 5.5 }).addTo(map));
  const end = c[c.length - 1], start = c[0];
  tourLines.push(L.marker(start, { icon: L.divIcon({ className: "", html: '<div class="wp start"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), interactive: false }).addTo(map));
  if (c.length > 1) tourLines.push(L.marker(end, { icon: L.divIcon({ className: "", html: '<div class="wp end"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), interactive: false }).addTo(map));
  (t.route.spots || []).forEach(s => {
    const st = spotState(t, s);
    const m = L.marker([s.lat, s.lon], { icon: L.divIcon({ className: "", html: `<div class="spot ${st.cls}">${s.slope}°</div>`, iconSize: [40, 22], iconAnchor: [20, 11] }) }).addTo(map);
    m.bindTooltip(`${s.slope}° · ${s.aspect || "aspect ?"} · ${s.ele != null ? fmt(s.ele) + " m" : ""} – ${st.text}`, { className: "tourlabel", direction: "top", offset: [0, -10] });
    tourLines.push(m);
  });
}
const CHECKLIST = {
  ski: [["lvs", "Avalanche transceiver: battery and group check"], ["probe", "Probe and shovel"], ["skins", "Skins, ski crampons"], ["first", "First-aid kit and rescue blanket"],
        ["phone", "Phone charged · emergency 112 (Austria mountain rescue 140)"], ["morning", "Check bulletin and weather again in the morning"], ["tell", "Tell someone your route and return time"],
        ["sun", "Sunscreen SPF 50, sunglasses, lip balm"], ["lamp", "Head torch"], ["warm", "Warm layer, spare gloves, drink and food"]],
  hike: [["shoes", "Good mountain boots"], ["rain", "Rain jacket and warm layer"], ["water", "Enough water and food"], ["first", "First-aid kit"],
         ["phone", "Phone charged · emergency 112 (Austria mountain rescue 140)"], ["map", "Route saved offline"], ["morning", "Check weather and thunderstorm risk in the morning"],
         ["tell", "Tell someone your route and return time"], ["sun", "Sunscreen, sunglasses, hat"], ["lamp", "Head torch"]]
};
function checklistItems(t) {
  const items = CHECKLIST[t.sport === "hike" ? "hike" : "ski"].slice();
  if (t.overnight != null) items.unshift(["hut", "Hut booked" + (t.hutName ? ": " + t.hutName : "")], ["liner", "Sleeping bag liner, cash for the hut"]);
  return items;
}
function shareLink(t) {
  const data = { n: t.name, r: t.region, s: t.sport, d: t.date, o: t.overnight ?? null, h: t.hut || null, w: t.oneWay ? 1 : 0, g: t.group || [],
    p: t.pts.map(p => [+p[0].toFixed(5), +p[1].toFixed(5), p[2] != null ? Math.round(p[2]) : null]) };
  return location.href.split("#")[0] + "#share=" + btoa(unescape(encodeURIComponent(JSON.stringify(data))));
}
function shareText(t) {
  const r = t.lastRes;
  const res = r ? (r.overall === "Go" ? `Go – start ${r.days[0].window.from === r.days[0].window.to ? hh(r.days[0].window.from) : hh(r.days[0].window.from) + "–" + hh(r.days[0].window.to)}` : r.overall) : "not checked yet";
  return `TourCheck: ${t.name} (${t.region || ""}) on ${dateLabel(t.date || "2026-12-12")}${t.overnight != null ? ", 2 days" : ""}. Result: ${res}. ${km(t.route.dist)}, ↑ ${fmt(t.route.up)} m.`;
}
function persistIfSaved(t) { const i = saved.findIndex(x => x.id === t.id); if (i >= 0) { saved[i] = plainTour(t); store.set("saved", saved); } }

function renderDetail() {
  const t = state.detail, r = t.route, own = !COMMUNITY.includes(t);
  if (!t.date) t.date = "2026-12-12";
  const multi = r.days && r.days.length > 1, ins = r.days ? dayInputs(t) : [];
  const aspOpts = sel => `<option value=""${!sel ? " selected" : ""}>unknown</option>` + ASPECTS.map(a => `<option${a === sel ? " selected" : ""}>${a}</option>`).join("");
  const done = Object.values(t.checklist || {}).filter(Boolean).length, items = checklistItems(t);
  $("sheet-body").innerHTML = `
   <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
    <button class="back" id="d-back" aria-label="Back to tour list"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M15 5l-7 7 7 7"/></svg></button>
    <span class="note">${t.shared ? "Shared with you" : own ? "Your tour" : "Example tour by " + esc(t.author)} · ${esc(t.region || "no region")}</span></div>
   <div style="margin-top:12px"><span class="pill">${r.coords.length > 1 ? difficulty(r) : "–"}</span> <span class="note">${t.sport === "ski" ? "Ski tour" : "Hike"}</span>${multi ? ` <span class="pill multi">2 days · ${esc(t.hutName || "hut")}</span>` : ""}</div>
   ${own ? `<input id="d-name" value="${esc(t.name)}" aria-label="Tour name" style="margin-top:10px;font-size:20px;font-weight:700">` : `<div class="dtitle">${esc(t.name)}</div>`}
   <div class="dstats" style="margin-top:12px">
    <div><small>Duration</small><b>${dur(r.hours || 0)}</b></div><div><small>Distance</small><b>${km(r.dist || 0)}</b></div>
    <div><small>Uphill</small><b>${fmt(r.up || 0)} m</b></div><div><small>Downhill</small><b>${fmt(r.down || 0)} m</b></div></div>
   ${r.days ? `<div class="daytable">${r.days.map((d, i) => `<div><b>${multi ? "Day " + (i + 1) : "Time"}</b><span>↑ ${dur(d.upH)} up</span><span>${d.downH > .05 ? "↓ " + dur(d.downH) + (t.sport === "ski" ? " skiing down" : " down") : multi && i === 0 ? "night in the hut" : "–"}</span></div>`).join("")}</div>` : ""}
   <div class="elev"><svg viewBox="0 0 380 120" preserveAspectRatio="none">${elevSVG(r)}</svg></div>
   <p class="note">${r.snapped ? "Route follows paths on the map." : "Offline: straight lines between the points. Online, the route follows real paths."} ${r.back ? "Includes the way back down the same way." : t.oneWay ? "One way (traverse) – the way down is part of the route." : ""}</p>
   ${r.spots && r.spots.length ? `<details class="box"><summary><b>Steep spots on the route</b> <span class="note">· ${r.spots.length} · tap to open</span></summary><div class="spots">${r.spots.map((s, k) => { const st = spotState(t, s); return `<button class="spotrow" data-spot="${k}"><i class="spot ${st.cls}">${s.slope}°</i><span>${s.aspect || "aspect ?"} · ${s.ele != null ? fmt(s.ele) + " m" : "–"}<br><span class="note">${st.text}</span></span></button>`; }).join("")}</div>
   <p class="note">Red = 30° or steeper in an aspect the bulletin lists as critical for the chosen date.</p></details>` : ""}
   <details class="box"><summary><b>Height, slope and aspect</b> <span class="note">· ${ins.map(d => (d.slope ?? "?") + "°").join(" / ")} · tap to change</span></summary>
${ins.map((d, i) => `<div class="dayin">${multi ? `<div class="note" style="margin-top:10px"><b style="color:var(--ink)">Day ${i + 1}</b> ${i === 0 ? "· up to the hut" : "· summit and way down"}</div>` : ""}
    <div class="three">
     <div><label for="d-high-${i}">Highest (m)</label><input id="d-high-${i}" type="number" value="${d.highest || ""}"></div>
     <div><label for="d-slope-${i}">Steepest (°)</label><input id="d-slope-${i}" type="number" min="0" max="90" value="${d.slope ?? ""}"></div>
     <div><label for="d-asp-${i}">Aspect</label><select id="d-asp-${i}">${aspOpts(d.aspect)}</select></div></div></div>`).join("")}
   <p class="note" style="margin-top:6px">Slope and aspect from the ${esc(r.slopeSource || "–")}.</p></details>
   <div class="two">
    <div><label for="d-date">${multi ? "Start date" : "Date"}</label><input id="d-date" type="date" value="${t.date}"></div>
    <div><label for="d-sport">Sport</label><select id="d-sport"><option value="ski"${t.sport === "ski" ? " selected" : ""}>Ski tour</option><option value="hike"${t.sport === "hike" ? " selected" : ""}>Hike</option></select></div></div>
   <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">
    <button class="btn lime" id="d-check" style="flex:1" ${r.coords.length > 1 ? "" : "disabled"}>Check tour</button>
    <button class="btn" id="d-edit">${state.editing ? "Done editing" : own ? "Edit route" : "Customize"}</button></div>
   ${state.editing ? `<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn" id="d-undo">Undo point</button><button class="btn" id="d-clear">Clear</button>${t.overnight != null ? `<button class="btn" id="d-nohut">Remove overnight stop</button>` : ""}</div>
     <p class="note">Click the map to add a point, drag the white points to move them. For a 2-day tour, click a hut <span class="hut inline"></span> and choose “Add as overnight stop”.</p>` : ""}
   <div id="d-week" style="margin-top:16px"></div>
   <div id="d-out" style="margin-top:12px" aria-live="polite"></div>
   <div id="d-alt"></div>
   <details class="box" id="d-cl"${t.clOpen ? " open" : ""}><summary><b>Before you go</b> <span class="note">· ${done}/${items.length} ready</span></summary>
    <div class="checklist">${items.map(([k, l]) => `<label><input type="checkbox" data-ck="${k}"${(t.checklist || {})[k] ? " checked" : ""}> ${esc(l)}</label>`).join("")}</div></details>
   <details class="box"><summary><b>Tour group & sharing</b> <span class="note">· ${(t.group || []).length} friends</span></summary>
    <div class="chips" style="margin-top:8px">${(t.group || []).map((g, k) => `<span class="chip">${esc(g)} <button class="x" data-ungroup="${k}" aria-label="Remove ${esc(g)}">×</button></span>`).join("") || `<span class="note">No one added yet.</span>`}</div>
    <div style="display:flex;gap:8px;margin-top:8px"><input id="d-friend" placeholder="Add a friend, e.g. Viktoriia" aria-label="Friend's name"><button class="btn" id="d-addfriend">Add</button></div>
    <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn" id="d-copy">Copy share link</button><a class="btn" id="d-wa" target="_blank" rel="noopener">Send via WhatsApp</a></div>
    <input id="d-link" readonly aria-label="Share link" style="margin-top:8px;font-size:12px">
    <p class="note">Everyone with the link opens the same tour and sees the same check result.</p></details>
   <label class="remind"><input type="checkbox" id="d-remind"${t.remind ? " checked" : ""}> 🔔 Remind me the evening before and in the morning, and tell me if the result changes</label>
   <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="d-save" ${r.coords.length > 1 ? "" : "disabled"}>Save (also offline)</button><button class="btn" id="d-done" ${r.coords.length > 1 ? "" : "disabled"}>Mark as done</button></div>
   <p class="note" id="d-msg"></p>`;
  $("d-back").onclick = () => { stopEditing(false); state.detail = null; showRegion(false); };
  $("d-check").onclick = async () => { await runCheck(); const o = $("d-out"); if (o) o.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth", block: "nearest" }); };
  $("d-edit").onclick = () => state.editing ? stopEditing(true) : startEditing();
  if ($("d-undo")) { $("d-undo").onclick = () => { t.pts.pop(); if (t.overnight != null && t.overnight >= t.pts.length) { t.overnight = null; t.hut = null; t.hutName = null; } rerouteEdited(); };
    $("d-clear").onclick = () => { t.pts = []; t.overnight = null; t.hut = null; t.hutName = null; rerouteEdited(); }; }
  if ($("d-nohut")) $("d-nohut").onclick = () => { t.overnight = null; t.hut = null; t.hutName = null; rerouteEdited(); };
  $("d-date").onchange = e => { t.date = e.target.value; t._weekStart = null; drawDetailLine(t); clearResult(t); };
  $("d-sport").onchange = e => { t.sport = e.target.value; t.dirty = true; ensureRoute(t).then(() => { if (state.detail === t) renderDetail(); }); };
  if ($("d-name")) $("d-name").oninput = e => { t.name = e.target.value; };
  ins.forEach((d, i) => ["high", "slope", "asp"].forEach(k => $(`d-${k}-${i}`).onchange = e => {
    clearResult(t); t.overrides = t.overrides || {}; t.overrides[i] = t.overrides[i] || {};
    t.overrides[i][k === "high" ? "high" : k === "slope" ? "slope" : "aspect"] = k === "asp" ? (e.target.value || null) : e.target.value === "" ? undefined : Number(e.target.value); }));
  document.querySelectorAll("[data-spot]").forEach(b => b.onclick = () => { const s = r.spots[+b.dataset.spot]; map.flyTo([s.lat, s.lon], 15, { duration: .6 }); });
  $("d-cl").addEventListener("toggle", e => { t.clOpen = e.target.open; });
  document.querySelectorAll("[data-ck]").forEach(c => c.onchange = () => { t.checklist = t.checklist || {}; t.checklist[c.dataset.ck] = c.checked; persistIfSaved(t);
    $("d-cl").querySelector("summary .note").textContent = `· ${Object.values(t.checklist).filter(Boolean).length}/${items.length} ready`; });
  const updShare = () => { const link = shareLink(t); $("d-link").value = link; $("d-wa").href = "https://wa.me/?text=" + encodeURIComponent(shareText(t) + "\n" + link); };
  updShare();
  $("d-addfriend").onclick = () => { const v = $("d-friend").value.trim(); if (!v) return; t.group = (t.group || []).concat(v); persistIfSaved(t); renderDetail(); };
  document.querySelectorAll("[data-ungroup]").forEach(b => b.onclick = () => { t.group.splice(+b.dataset.ungroup, 1); persistIfSaved(t); renderDetail(); });
  $("d-copy").onclick = async () => { updShare(); try { await navigator.clipboard.writeText($("d-link").value); $("d-msg").textContent = "Link copied."; } catch (e) { $("d-link").select(); $("d-msg").textContent = "Select the link below and copy it."; } };
  $("d-remind").onchange = e => { t.remind = e.target.checked; if (t.remind) { if (!t.lastRes) runCheck(); saveTour(false, "Reminder set. The tour is saved to your profile."); } else persistIfSaved(t); };
  $("d-save").onclick = () => saveTour(false); $("d-done").onclick = () => saveTour(true);
  if (t.lastCheck) { $("d-out").innerHTML = t.lastCheck; renderWeek(); }
  else $("d-out").innerHTML = `<div class="verdict"><span class="badge none">Not checked yet</span><div class="advice note">Pick a date and click “Check tour”.</div></div>`;
}
function renderWeek() {
  const t = state.detail;
  const drawDWeek = () => {
    $("d-week").innerHTML = `<p class="note" style="margin:0 0 6px">${t.route.days.length > 1 ? "Compare start days" : "Compare 7 days"} – tap a day, or use the arrows for the week before or after:</p>` + weekHTML(d => evaluateTour({ region: regionOf(t), date: d, sport: t.sport, days: dayInputs(t) }), t.date, t._weekStart);
    $("d-week").querySelectorAll("[data-wshift]").forEach(b => b.onclick = () => { t._weekStart = shiftWeek(t._weekStart, t.date, Number(b.dataset.wshift)); drawDWeek(); });
    $("d-week").querySelectorAll("[data-wd]").forEach(b => b.onclick = () => { const keep = t._weekStart; t.date = b.dataset.wd; $("d-date").value = t.date; drawDetailLine(t); runCheck(); t._weekStart = keep; drawDWeek(); });
  };
  drawDWeek();
}
const regionOf = t => t.region || (nearestRegion(t.route.coords[0][0], t.route.coords[0][1]) || {}).name || "outside";
/* inputs changed: hide the old result until the user clicks "Check tour" again */
function clearResult(t) {
  if (!t.lastCheck && !t.lastRes) return;
  t.lastCheck = null; t.lastRes = null; t.result = null;
  if ($("d-week")) $("d-week").innerHTML = "";
  if ($("d-alt")) $("d-alt").innerHTML = "";
  if ($("d-out")) $("d-out").innerHTML = `<div class="verdict"><span class="badge none">Not checked yet</span><div class="advice note">Click “Check tour” to see the result.</div></div>`;
}
async function runCheck() {
  const t = state.detail; if (!t || !t.route.coords.length) return;
  if ($("d-date")) t.date = $("d-date").value;
  const days = dayInputs(t), probs = [];
  days.forEach((d, i) => {
    const p = inputProblems(d.slope, d.highest, d.slope == null ? "" : String(d.slope), d.highest == null ? "" : String(d.highest));
    p.forEach(x => probs.push({ ...x, msg: (days.length > 1 ? `Day ${i + 1}: ` : "") + x.msg }));
    [["slope", "slope"], ["high", "high"]].forEach(([k, f]) => { const el = $(`d-${k}-${i}`); if (el) { const b = p.some(x => x.f === f); el.classList.toggle("bad", b); b ? el.setAttribute("aria-invalid", "true") : el.removeAttribute("aria-invalid"); } });
  });
  if (probs.length) {
    $("d-out").innerHTML = inputErrorHTML(probs);
    const box = $("d-slope-0") && $("d-slope-0").closest("details"); if (box) box.open = true;
    return; }
  const tr = evaluateTour({ region: regionOf(t), date: t.date, sport: t.sport, days: dayInputs(t) });
  t.result = tr.overall; t.lastRes = tr;
  t.lastCheck = tourResultHTML(tr, t) + `<details style="margin-top:10px"><summary class="note">Conditions used (simulated)</summary><div style="margin-top:8px">${tr.days.map((r, i) => (tr.days.length > 1 ? `<p class="note">Day ${i + 1} · ${shortDay(r.date)}</p>` : "") + conditionsHTML(r)).join("")}</div></details>`;
  $("d-out").innerHTML = t.lastCheck; renderWeek(); drawDetailLine(t);
  $("d-alt").innerHTML = "";
  persistIfSaved(t);
  if (tr.overall !== "Go" && regionByName(regionOf(t))) {
    const date = t.date;
    $("d-alt").innerHTML = `<p class="note alt">Looking for alternatives…</p>`;
    const html = await alternativesHTML(regionOf(t), date, t.sport, t.from || t.id);
    if (state.detail === t && t.date === date && $("d-alt")) $("d-alt").innerHTML = html;
  }
}

/* customize / plan */
function startEditing() {
  let t = state.detail;
  if (COMMUNITY.includes(t)) { // customizing a community tour creates your own copy
    t = { id: "my" + Date.now(), from: t.id, done: false, name: t.name + " (my version)", region: t.region, sport: t.sport, pts: t.pts.map(p => p.slice()), color: "#4c8bf5", date: t.date,
      overnight: t.overnight ?? null, hut: t.hut || null, hutName: t.hutName || null, oneWay: t.oneWay, route: t.route };
    state.detail = t;
  }
  state.editing = true; drawEditMarkers(); renderDetail();
  $("t-hint").hidden = false; $("t-hint").textContent = "Click the map to add points · drag to move · click a hut for an overnight stop";
}
function stopEditing(rerender = true) {
  state.editing = false; editMarkers.forEach(m => map && map.removeLayer(m)); editMarkers = []; $("t-hint").hidden = true;
  if (rerender && state.detail) renderDetail();
}
function drawEditMarkers() {
  editMarkers.forEach(m => map.removeLayer(m)); editMarkers = [];
  const t = state.detail;
  t.pts.forEach((p, i) => {
    const k = i === t.overnight ? " hutpt" : i === 0 ? " start" : i === t.pts.length - 1 ? " end" : "";
    const m = L.marker([p[0], p[1]], { draggable: true, icon: L.divIcon({ className: "", html: `<div class="wp${k}"></div>`, iconSize: [20, 20], iconAnchor: [10, 10] }) }).addTo(map);
    m.on("dragend", e => { const ll = e.target.getLatLng(); t.pts[i] = [ll.lat, ll.lng, null]; rerouteEdited(); });
    editMarkers.push(m);
  });
}
function addPoint(p) { const t = state.detail; t.pts.push([p[0], p[1], null]); if (!t.region) { const r = nearestRegion(p[0], p[1]); t.region = r ? r.name : null; } rerouteEdited(); }
function addOvernight(h) {
  const t = state.detail; if (!t || !state.editing) return;
  if (t.pts.length === 0) { $("d-msg").textContent = "Set a start point first, then add the hut."; return; }
  t.pts.push([h.lat, h.lon, h.ele]); t.overnight = t.pts.length - 1; t.hut = h.id; t.hutName = h.name;
  if (!t.region) t.region = h.region;
  rerouteEdited();
}
let rerouteTimer = null;
function rerouteEdited() {
  const t = state.detail; t.dirty = true; t.lastCheck = null; t.lastRes = null; drawEditMarkers();
  clearTimeout(rerouteTimer);
  rerouteTimer = setTimeout(async () => {
    if (t.pts.length < 2) { t.route = { coords: t.pts.map(p => p.slice()), dist: 0, up: 0, down: 0, hours: 0, high: null, slope: null, profile: [], days: null, spots: [] }; clearLines(); renderDetail(); return; }
    await ensureRoute(t); if (state.detail === t) { drawDetailLine(t); renderDetail(); }
  }, 350);
}
$("t-plan").addEventListener("click", () => {
  const reg = REGIONS.find(r => r.name === state.region);
  state.detail = { id: "my" + Date.now(), name: "My tour", region: reg.name, sport: state.sport === "hike" ? "hike" : "ski", pts: [], color: "#4c8bf5", date: "2026-12-12", overnight: null,
    route: { coords: [], dist: 0, up: 0, down: 0, hours: 0, high: null, slope: null, profile: [], days: null, spots: [] } };
  clearLines(); $("sheet").classList.remove("small"); startEditing();
});
function plainTour(t) {
  return { id: t.id, from: t.from, name: t.name, region: t.region, sport: t.sport, pts: t.pts, date: t.date, done: t.done === true, doneDate: t.doneDate, result: t.result || null,
    overnight: t.overnight ?? null, hut: t.hut || null, hutName: t.hutName || null, oneWay: !!t.oneWay, overrides: t.overrides || null, checklist: t.checklist || {}, group: t.group || [],
    remind: !!t.remind, lastCheck: t.lastCheck || null, shared: !!t.shared, savedAt: t.savedAt || new Date().toISOString(),
    route: { coords: t.route.coords, back: t.route.back, days: t.route.days, splitDist: t.route.splitDist, dist: t.route.dist, up: t.route.up, down: t.route.down, hours: t.route.hours,
      high: t.route.high, slope: t.route.slope, aspect: t.route.aspect, profile: t.route.profile, snapped: t.route.snapped, slopeSource: t.route.slopeSource, spots: t.route.spots } };
}
function saveTour(done, msg) {
  let t = state.detail; if ($("d-date")) t.date = $("d-date").value;
  if (COMMUNITY.includes(t)) { // saving an example tour stores your own copy
    const copy = { ...t, id: "my" + Date.now(), from: t.id, color: "#4c8bf5", done: false };
    t.lastCheck = null; t.lastRes = null; t.remind = false; t.checklist = null; t.group = null;
    state.detail = t = copy;
  }
  t.done = done || t.done === true; if (done) t.doneDate = todayISO();
  saved = saved.filter(x => x.id !== t.id); saved.unshift(plainTour(t)); store.set("saved", saved);
  if ($("d-msg")) $("d-msg").textContent = msg || (done ? "Saved to your profile as completed." : "Saved to your profile. Route, result and checklist also work offline.");
  renderReminders();
}

/* ---------- reminders (shown when you open the app; a real app would send a push message) ---------- */
function reminderInfo(t) {
  const now = evaluateTour({ region: t.region, date: t.date, sport: t.sport, days: t.route.days.map((d, i) => { const o = (t.overrides || {})[i] || {}; return { slope: o.slope ?? d.slope ?? 0, highest: o.high ?? d.high ?? 0, aspect: o.aspect !== undefined ? o.aspect : d.aspect, upH: d.upH, downH: d.downH, hours: d.hours }; }) });
  const w = now.days[0].window;
  return { now, changed: t.result && t.result !== now.overall, text: now.overall === "Go" ? `Go · start ${w.from === w.to ? hh(w.from) : hh(w.from) + "–" + hh(w.to)}, turn around by ${hm(now.days[now.days.length - 1].turnaround.at)}` : now.overall };
}
function renderReminders() {
  const today = todayISO(), soon = saved.filter(t => t.remind && t.date && t.route.days && (t.date === today || t.date === addDays(today, 1)));
  $("h-remind").innerHTML = soon.map(t => { const i = reminderInfo(t);
    return `<div class="banner ${cls(i.now.overall)}">🔔 <b>${esc(t.name)}</b> ${t.date === today ? "today" : "tomorrow"}: ${esc(i.text)}${i.changed ? ` <b>(changed – was ${esc(t.result)})</b>` : ""}</div>`; }).join("");
}

/* ---------- PROFILE ---------- */
let pTab = "done";
$("p-name").value = store.get("name", "Ronja");
function renderProfile() {
  const name = $("p-name").value.trim() || "?"; $("p-avatar").textContent = name[0].toUpperCase(); $("p-name-show").textContent = name;
  const done = saved.filter(t => t.done === true);
  $("p-saved").textContent = saved.length; $("p-done").textContent = done.length;
  $("p-km").textContent = (done.reduce((a, t) => a + (t.route.dist || 0), 0) / 1000).toFixed(1); $("p-up").textContent = fmt(done.reduce((a, t) => a + (t.route.up || 0), 0));
  for (const k of ["done", "saved", "remind"]) $("p-tab-" + k).setAttribute("aria-pressed", pTab === k);
  const list = pTab === "done" ? done : pTab === "remind" ? saved.filter(t => t.remind) : saved;
  $("p-list").innerHTML = list.length ? list.map(t => { const ri = pTab === "remind" && t.route.days ? reminderInfo(t) : null;
    return `<div class="pcard">
     <div class="note">${t.done === true ? "You completed a " + (t.sport === "ski" ? "ski tour" : "hike") + (t.doneDate ? " · " + dateLabel(t.doneDate) : "") : "Planned for " + dateLabel(t.date)} · ${esc(t.region || "")}</div>
     <div style="font-weight:700;font-size:19px">${esc(t.name)}</div>
     <div class="note" style="display:flex;gap:12px;flex-wrap:wrap;color:var(--ink)"><span>${km(t.route.dist || 0)}</span><span>${dur(t.route.hours || 0)}</span><span>↑ ${fmt(t.route.up || 0)} m</span><span>▲ ${t.route.high != null ? fmt(t.route.high) + " m" : "–"}</span></div>
     <div class="chips">${t.result ? `<span class="pill ${cls(t.result)}" style="font-size:13px">${t.result}</span>` : ""}${t.overnight != null ? `<span class="pill multi" style="font-size:13px">2 days</span>` : ""}<span class="pill" style="font-size:13px">offline ✓</span>${t.remind ? `<span class="pill" style="font-size:13px">🔔</span>` : ""}${(t.group || []).length ? `<span class="pill" style="font-size:13px">with ${esc(t.group.join(", "))}</span>` : ""}</div>
     ${ri ? `<div class="banner ${cls(ri.now.overall)}" style="margin:4px 0 0">Preview of the reminder: ${esc(ri.text)}${ri.changed ? ` (changed – was ${esc(t.result)})` : ""}</div>` : ""}
     <div class="row"><button class="btn" data-open="${t.id}">Open on map</button>${t.done === true ? "" : `<button class="btn" data-done="${t.id}">Mark as done</button>`}<button class="btn" data-del="${t.id}">Delete</button></div></div>`; }).join("")
    : `<p class="note">${pTab === "done" ? "No completed tours yet. Open a tour, check it and mark it as done." : pTab === "remind" ? "No reminders yet. Open a tour and tick “Remind me”." : "No saved tours yet."}</p>`;
}
$("p-list").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.del) { saved = saved.filter(t => t.id !== b.dataset.del); store.set("saved", saved); renderProfile(); renderReminders(); }
  if (b.dataset.done) { const t = saved.find(x => x.id === b.dataset.done); t.done = true; t.doneDate = todayISO(); store.set("saved", saved); renderProfile(); }
  if (b.dataset.open) { const t = saved.find(x => x.id === b.dataset.open); state.region = t.region || state.region; $("t-region").value = state.region; location.hash = "tours"; setTimeout(() => { initMap(); t.color = "#4c8bf5"; openDetail(t); }, 60); }
});
$("p-name").addEventListener("input", () => { store.set("name", $("p-name").value); renderProfile(); });
$("p-tab-done").onclick = () => { pTab = "done"; renderProfile(); }; $("p-tab-saved").onclick = () => { pTab = "saved"; renderProfile(); }; $("p-tab-remind").onclick = () => { pTab = "remind"; renderProfile(); };

/* ---------- shared links ---------- */
function openShared(code) {
  try {
    const d = JSON.parse(decodeURIComponent(escape(atob(code))));
    const t = { id: "sh" + Date.now(), shared: true, name: d.n, region: d.r, sport: d.s, date: d.d, overnight: d.o, hut: d.h, oneWay: !!d.w, group: d.g || [], pts: d.p, color: "#4c8bf5" };
    if (t.region) { state.region = t.region; $("t-region").value = t.region; }
    history.replaceState(null, "", "#tours"); show();
    setTimeout(() => { initMap(); openDetail(t, true); }, 80);
  } catch (e) { history.replaceState(null, "", "#home"); show(); }
}

/* ---------- bottom sheet / side panel ----------
   The whole panel slides down to the edge (folded) or up again; only a fixed title stays visible.
   It moves only while the mouse button / finger is pressed; a click on the handle or title folds / opens it. */
(function sheetDrag() {
  const sh = $("sheet"), grab = sh.querySelector(".grab");
  const bar = document.createElement("button");
  bar.className = "sheet-bar"; bar.type = "button"; sh.insertBefore(bar, grab.nextSibling);
  const mobile = () => matchMedia("(max-width:900px)").matches;
  let off = 0;
  const setOff = v => { off = Math.max(0, v); sh.style.transform = off ? `translateY(${off}px)` : ""; };
  const title = () => {
    if (state.detail) return state.detail.name || "Your tour";
    const h = $("sheet-body").querySelector("h3");
    return h ? h.textContent.replace(/^(\d+) tours? in (.+)$/, "Tours in $2 ($1)") : "Tours in the region";
  };
  const setTitle = () => { bar.innerHTML = `<b>${esc(title())}</b><span class="note">tap to open</span>`; };
  // how far the panel must move so that only the handle and the title are visible at the bottom edge
  const maxOff = () => {
    const top = sh.getBoundingClientRect().top - off, visible = 26 + (bar.offsetHeight || 48);
    return Math.max(0, innerHeight - (mobile() ? 96 : 14) - visible - top);
  };
  const fold = () => { setTitle(); sh.classList.add("folded"); setOff(maxOff()); };
  const unfold = () => { sh.classList.remove("folded"); setOff(0); };
  bar.onclick = unfold;
  addEventListener("resize", () => { if (sh.classList.contains("folded")) setOff(maxOff()); });
  // when the app itself switches the panel (open a tour, back to the list), show it open again
  new MutationObserver(ms => { for (const m of ms) if (/\bsmall\b/.test(m.oldValue || "") !== sh.classList.contains("small")) unfold(); })
    .observe(sh, { attributes: true, attributeFilter: ["class"], attributeOldValue: true });
  new MutationObserver(() => { if (sh.classList.contains("folded")) setTitle(); }).observe($("sheet-body"), { childList: true });
  let drag = null;
  const stop = () => {
    if (!drag) return;
    sh.classList.remove("dragging");
    if (!drag.moved) sh.classList.contains("folded") ? unfold() : fold();      // a click: fold or open
    else if (off > drag.off + 20) fold();                         // pulled down: slide to the edge
    else if (off < drag.off - 20) unfold();                       // pulled up: open
    else off > drag.max * .5 ? fold() : unfold();
    drag = null;
  };
  grab.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    e.preventDefault(); grab.setPointerCapture(e.pointerId);
    setTitle(); drag = { y: e.clientY, off, max: maxOff(), moved: false };
  });
  grab.addEventListener("pointermove", e => {
    if (!drag) return;
    if (e.buttons === 0) { stop(); return; }                  // button already released: never follow the mouse
    const dy = e.clientY - drag.y;
    if (!drag.moved && Math.abs(dy) < 6) return;
    if (!drag.moved) { drag.moved = true; sh.classList.add("dragging"); }
    setOff(Math.min(drag.max, drag.off + dy));
    sh.classList.toggle("folded", off > drag.max * .6);
  });
  grab.addEventListener("pointerup", stop);
  grab.addEventListener("pointercancel", () => { if (drag) { drag.moved = true; stop(); } });
  grab.addEventListener("lostpointercapture", () => { if (drag) { drag.moved = true; stop(); } });
  grab.setAttribute("role", "button"); grab.setAttribute("tabindex", "0"); grab.setAttribute("aria-label", "Fold or open the tour panel (drag to move)");
  grab.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sh.classList.contains("folded") ? unfold() : fold(); } });
})();

/* ---------- tab bar: the highlight pill slides to the selected tab ---------- */
const tabPill = document.createElement("span"); tabPill.className = "tabpill"; document.querySelector(".tabbar").prepend(tabPill);
function moveTabPill(animate) {
  const a = document.querySelector(".tabbar a[aria-current=page]"); if (!a) return;
  if (!animate) tabPill.style.transition = "none";
  tabPill.style.width = a.offsetWidth + "px"; tabPill.style.transform = `translateX(${a.offsetLeft}px)`;
  if (!animate) { void tabPill.offsetWidth; tabPill.style.transition = ""; }
}
addEventListener("resize", () => moveTabPill(false));

/* ---------- routing between views ---------- */
function show() {
  if (location.hash.startsWith("#share=")) return openShared(location.hash.slice(7));
  const v = ["home", "tours", "profile"].includes(location.hash.slice(1)) ? location.hash.slice(1) : "home";
  const order = ["home", "tours", "profile"], prev = show.last;
  for (const id of order) $("v-" + id).hidden = id !== v;
  if (prev && prev !== v) {
    const el = $("v-" + v);
    el.classList.remove("enter-left", "enter-right"); void el.offsetWidth;
    el.classList.add(order.indexOf(v) > order.indexOf(prev) ? "enter-right" : "enter-left");
    el.addEventListener("animationend", () => { el.classList.remove("enter-left", "enter-right"); if (v === "tours" && map) map.invalidateSize(); }, { once: true });
  }
  show.last = v;
  document.querySelectorAll(".tabbar a").forEach(a => a.dataset.v === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  moveTabPill(!!prev);
  if (v === "tours") setTimeout(initMap, 0);
  if (v === "profile") renderProfile();
}
window.addEventListener("hashchange", show);
renderReminders();
show();
}
