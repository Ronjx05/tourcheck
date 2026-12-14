/* ===== TourCheck logic (pure functions, testable without a browser) ===== */
const LEVELS = { 1: ["low", "#5cb85c"], 2: ["moderate", "#f2d22e"], 3: ["considerable", "#f39c12"], 4: ["high", "#e0302b"], 5: ["very high", "#7a0f12"] };
const HOURS = Array.from({ length: 15 }, (_, i) => i + 6); // 06:00 … 20:00
const ASPECTS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const REGIONS = [
  { name: "Allgäu",      center: [47.395, 10.33], zoom: 12, altitudeLimit: 2000 },
  { name: "Silvretta",   center: [46.875, 10.11], zoom: 12, altitudeLimit: 2200 },
  { name: "Karwendel",   center: [47.36, 11.27],  zoom: 12, altitudeLimit: 1800 },
  { name: "Wetterstein", center: [47.415, 11.02], zoom: 12, altitudeLimit: 2000 },
  { name: "Ötztal",      center: [46.875, 10.89], zoom: 12, altitudeLimit: 2600 }
];
/* Typical avalanche problems (EAWS) with a short explanation for the app. */
const PROBLEMS = {
  "new snow": "Fresh snow has not bonded with the old snow yet. Most dangerous during and 1–3 days after snowfall. Avoid steep slopes until it settles.",
  "wind slab": "Wind has blown snow into compact slabs, typically behind ridges, in gullies and bowls. Watch out for fresh drifts and avoid steep, freshly loaded slopes.",
  "persistent weak layer": "A weak layer deep in the snowpack. It is hard to spot and can stay dangerous for weeks. Keep a wide margin and avoid big steep slopes.",
  "wet snow": "The sun and warm air soak the snow during the day. Danger rises quickly from late morning on. Start early and be down before the snow gets soft.",
  "gliding snow": "The whole snowpack slides on smooth ground (grass, rock slabs). Glide cracks are a warning sign. Don't stop below them."
};
// Fixed data for 12–14 Dec 2026 (used by the acceptance criteria F-01, W-01, AC-02).
// [region, date, level above, level below, problem, critical aspects, new snow in the last 3 days (cm)]
const FIXED_BULLETINS = [
  ["Allgäu", "2026-12-12", 3, 2, "wind slab", "NW N NE E", 15], ["Allgäu", "2026-12-13", 2, 2, "new snow", "N NE E SE S SW W NW", 50], ["Allgäu", "2026-12-14", 4, 3, "new snow", "N NE E SE S SW W NW", 70],
  ["Silvretta", "2026-12-12", 4, 3, "wind slab", "N NE E", 10], ["Silvretta", "2026-12-13", 3, 2, "persistent weak layer", "NW N NE", 15],
  ["Karwendel", "2026-12-12", 3, 3, "wind slab", "NW N NE E", 5], ["Karwendel", "2026-12-13", 2, 1, "wind slab", "NE E", 5],
  ["Wetterstein", "2026-12-12", 2, 1, "wind slab", "N NE", 40], ["Wetterstein", "2026-12-14", 3, 2, "wind slab", "NW N NE E", 30],
  ["Ötztal", "2026-12-12", 3, 2, "persistent weak layer", "NW N NE E", 5], ["Ötztal", "2026-12-13", 3, 3, "wind slab", "N NE E SE", 15], ["Ötztal", "2026-12-14", 4, 3, "new snow", "N NE E SE S SW W NW", 55]
];
const FIXED_WEATHER = [
  ["Allgäu", "2026-12-12", "Sunny", -4, 20, 5, 20000], ["Allgäu", "2026-12-13", "Snowfall", -7, 35, 35, 400], ["Allgäu", "2026-12-14", "Cloudy", -2, 25, 10, 5000],
  ["Silvretta", "2026-12-12", "Sunny", -9, 30, 0, 30000], ["Silvretta", "2026-12-13", "Partly cloudy", -8, 40, 5, 10000],
  ["Karwendel", "2026-12-12", "Fog", -3, 10, 0, 150],
  ["Wetterstein", "2026-12-12", "Snow storm", -11, 85, 25, 100], ["Wetterstein", "2026-12-14", "Sunny", -5, 15, 0, 25000],
  ["Ötztal", "2026-12-12", "Sunny", -12, 25, 0, 30000], ["Ötztal", "2026-12-13", "Partly cloudy", -10, 45, 10, 8000], ["Ötztal", "2026-12-14", "Snowfall", -9, 55, 40, 300]
];
const FIXED_DATES = ["2026-12-12", "2026-12-13", "2026-12-14"];
const WEATHER_LIMITS = { wind: 60, newSnow: 30, visibility: 200, newSnow3d: 50 };
// Approximate daylight in the Alps per month (Jan … Dec): first and last usable hour.
const SUNRISE = [8, 7, 7, 7, 6, 6, 6, 6, 7, 7, 7, 8], SUNSET = [17, 17, 18, 20, 20, 21, 21, 20, 19, 18, 16, 16];
// Clear-sky UV index at about 1,000 m per month (Jan … Dec), rough Alpine values.
const UV_BASE = [1.5, 2, 3.5, 5, 6.5, 7.5, 8, 7, 5.5, 3.5, 2, 1.3];

/* deterministic pseudo-random numbers, so a region + date always gives the same simulated data */
function seedOf(str) { let h = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
const regionByName = n => REGIONS.find(r => r.name.toLowerCase() === String(n || "").trim().toLowerCase()) || null;
function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function aspectName(deg) { return ASPECTS[Math.round(((deg % 360) + 360) % 360 / 45) % 8]; }

/* Simulated avalanche bulletin and hourly weather for a region and date. */
function conditions(regionName, date) {
  const region = regionByName(regionName);
  if (!region || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { bulletin: null, weather: null };
  const month = +date.slice(5, 7), fixedDay = FIXED_DATES.includes(date);
  const rnd = seedOf(region.name + date);
  let bulletin = null, weather = null;
  if (fixedDay) {
    const b = FIXED_BULLETINS.find(x => x[0] === region.name && x[1] === date);
    if (b) bulletin = { altitudeLimit: region.altitudeLimit, levelAbove: b[2], levelBelow: b[3], increaseFrom: null, problem: b[4], aspects: b[5].split(" ") };
    const w = FIXED_WEATHER.find(x => x[0] === region.name && x[1] === date);
    if (w) weather = { sky: w[2], temp: w[3], wind: w[4], newSnow: w[5], visibility: w[6], thunderFrom: null, constant: true,
      newSnow3d: b ? b[6] : w[5], wind3d: Math.max(w[4], b && b[4] === "wind slab" ? 70 : 40) };
  } else {
    const snowSeason = month >= 11 || month <= 5;
    const spring = month >= 3 && month <= 5;
    if (snowSeason) {
      const below = 1 + Math.floor(rnd() * 3), above = Math.min(5, below + (rnd() < .6 ? 1 : 0));
      const problem = spring ? "wet snow" : ["wind slab", "wind slab", "new snow", "persistent weak layer"][Math.floor(rnd() * 4)];
      const start = Math.floor(rnd() * 8), width = problem === "new snow" || problem === "wet snow" ? 8 : 3 + Math.floor(rnd() * 3);
      bulletin = { altitudeLimit: region.altitudeLimit, levelAbove: above, levelBelow: below,
        increaseFrom: spring && rnd() < .7 ? 11 + Math.floor(rnd() * 3) : null, problem,
        aspects: Array.from({ length: width }, (_, i) => ASPECTS[(start + i) % 8]) };
    }
    const summer = month >= 6 && month <= 9;
    const skies = summer ? ["Sunny", "Sunny", "Partly cloudy", "Cloudy"] : ["Sunny", "Partly cloudy", "Cloudy", "Snowfall", "Fog"];
    const sky = skies[Math.floor(rnd() * skies.length)];
    const newSnow = !summer && sky === "Snowfall" ? 10 + Math.round(rnd() * 35) : 0;
    const wind = 10 + Math.round(rnd() * 55);
    weather = { sky, temp: summer ? 8 + Math.round(rnd() * 14) : -12 + Math.round(rnd() * 14), wind, newSnow,
      visibility: sky === "Fog" ? 150 + Math.round(rnd() * 300) : sky === "Snowfall" ? 300 + Math.round(rnd() * 900) : 8000 + Math.round(rnd() * 22000),
      thunderFrom: summer && rnd() < .45 ? 13 + Math.floor(rnd() * 4) : month === 5 && rnd() < .2 ? 15 : null,
      newSnow3d: summer ? 0 : newSnow + Math.round(rnd() * (snowSeason ? 30 : 5)), wind3d: Math.max(wind, 20 + Math.round(rnd() * 60)) };
  }
  return { bulletin, weather };
}

/* Weather for one hour (wind rises a little during the day; constant for the fixed test days). */
function weatherAt(w, h) {
  const k = w.constant ? 1 : .75 + .035 * (h - 6);
  const thunder = w.thunderFrom != null && h >= w.thunderFrom;
  return { sky: thunder ? "Thunderstorm" : w.sky, wind: Math.round(w.wind * k) + (thunder ? 25 : 0), newSnow: w.newSnow, newSnow3d: w.newSnow3d || 0, visibility: thunder ? Math.min(w.visibility, 3000) : w.visibility, thunder };
}

/* UV index at the highest point: more UV higher up and much more on snow (reflection). */
function uvIndex(w, date, highest, snow) {
  if (!w) return null;
  const m = +date.slice(5, 7) - 1;
  const sky = { "Sunny": 1, "Partly cloudy": .8, "Cloudy": .5, "Fog": .3, "Snowfall": .3, "Snow storm": .2 }[w.sky] ?? .7;
  const alt = 1 + .1 * Math.max(0, ((highest || 1000) - 1000) / 1000);
  const value = Math.round(UV_BASE[m] * sky * alt * (snow ? 1.3 : 1));
  const cat = value <= 2 ? "low" : value <= 5 ? "moderate" : value <= 7 ? "high" : value <= 10 ? "very high" : "extreme";
  return { value, cat, snow };
}

/* R-01 for one hour: the highest level of any altitude band the tour reaches.
   R-01b: at level 2, slopes of 40° or more in a critical aspect (or unknown aspect) are No-go. */
function avalancheCheck(b, slope, highest, h, aspect) {
  const inc = b.increaseFrom != null && h >= b.increaseFrom ? 1 : 0;
  const above = Math.min(5, b.levelAbove + inc), below = Math.min(5, b.levelBelow + inc);
  const reachesUpper = highest > b.altitudeLimit;
  const level = reachesUpper ? Math.max(above, below) : below;
  const band = (reachesUpper && above >= below ? "above " : "below ") + Math.round(b.altitudeLimit).toLocaleString("en-US") + " m";
  const critical = !aspect || (b.aspects || []).includes(aspect);
  let ok, text = `slope ${slope}°`;
  if (level === 1) ok = true;
  else if (level === 2) { ok = !(slope >= 40 && critical); if (!ok) text += ` ≥ 40° in ${aspect ? "critical aspect " + aspect : "unknown aspect"}`; }
  else if (level === 3) { ok = slope < 30; text += slope < 30 ? " < 30°" : " ≥ 30°"; }
  else ok = false;
  return { ok, level, reason: `level ${level} ${band}, ${text}`, warming: inc === 1, critical };
}
/* W-01 for one hour plus thunderstorms; W-02: 50 cm or more new snow in the last 3 days (ski). */
function weatherCheck(wh, sport) {
  const p = [];
  if (wh.thunder) p.push("thunderstorm");
  if (wh.wind >= WEATHER_LIMITS.wind) p.push(`gusts ${wh.wind} km/h ≥ ${WEATHER_LIMITS.wind}`);
  if (sport === "ski" && wh.newSnow >= WEATHER_LIMITS.newSnow) p.push(`new snow ${wh.newSnow} cm ≥ ${WEATHER_LIMITS.newSnow}`);
  else if (sport === "ski" && wh.newSnow3d >= WEATHER_LIMITS.newSnow3d) p.push(`new snow ${wh.newSnow3d} cm in 3 days ≥ ${WEATHER_LIMITS.newSnow3d}`);
  if (wh.visibility < WEATHER_LIMITS.visibility) p.push(`visibility ${wh.visibility} m < ${WEATHER_LIMITS.visibility}`);
  return { ok: p.length === 0, reason: p.length ? p.join(", ") : `${wh.sky.toLowerCase()}, gusts ${wh.wind} km/h` };
}

/* Full decision for one day, hour by hour, with the best start window and the turnaround time.
   upH / downH: time for the way up and the way down (skiing down is much faster than walking up). */
function evaluateDay({ region, date, slope, highest, durationH, upH, downH, aspect = null, sport = "ski" }) {
  const { bulletin, weather } = conditions(region, date);
  if (!weather || (sport === "ski" && !bulletin)) {
    const miss = !regionByName(region) ? "no bulletin or forecast for this area" : sport === "ski" && !bulletin && !weather ? "no bulletin and no forecast" : sport === "ski" && !bulletin ? "no avalanche bulletin" : "no weather forecast";
    return { overall: "Cannot be verified", note: `${miss[0].toUpperCase() + miss.slice(1)} for this date, so TourCheck never shows Go.`, bulletin, weather, hours: [], date };
  }
  const m = +date.slice(5, 7) - 1;
  const total = durationH || ((upH || 0) + (downH || 0)) || 1;
  if (downH == null) downH = total * (sport === "ski" ? .25 : .4);
  if (upH == null) upH = total - downH;
  const hours = HOURS.map(h => {
    const wh = weatherAt(weather, h), wx = weatherCheck(wh, sport);
    if (h < SUNRISE[m] || h >= SUNSET[m]) { wx.ok = false; wx.reason = h < SUNRISE[m] ? "still dark" : "dark after sunset"; wx.dark = true; }
    const av = sport === "ski" ? avalancheCheck(bulletin, slope, highest, h, aspect) : { ok: true, reason: "no avalanche check for hiking", level: null };
    return { h, ok: av.ok && wx.ok, av, wx, wh };
  });
  const need = Math.max(1, Math.ceil(total));
  const starts = [];
  for (const s of HOURS) { if (s + need > 21) break; if (hours.filter(x => x.h >= s && x.h < s + need).every(x => x.ok)) starts.push(s); }
  const first = hours[0];
  let window = null, limit = null, turnaround = null;
  if (starts.length) {
    const s0 = starts[0], s1 = starts[starts.length - 1];
    const firstBad = hours.find(x => x.h >= s0 && !x.ok);
    window = { from: s0, to: s1, backBy: firstBad ? firstBad.h : Math.min(21, s1 + need) };
    if (firstBad) limit = { h: firstBad.h, reason: [!firstBad.av.ok && firstBad.av.reason + (firstBad.av.warming ? " (afternoon warming)" : ""), !firstBad.wx.ok && firstBad.wx.reason].filter(Boolean).join("; ") };
    // latest time to leave the top so that the way down is finished before backBy, rounded down to 15 min
    turnaround = { at: Math.floor((window.backBy - downH) * 4) / 4, topAt: Math.round((s0 + upH) * 4) / 4 };
  }
  const snow = sport === "ski" || (bulletin && (highest || 0) > 1500);
  return { overall: starts.length ? "Go" : "No-go", bulletin, weather, hours, window, limit, turnaround, need, upH, downH, date,
    uv: uvIndex(weather, date, highest, snow), av: first.av, wx: first.wx };
}

/* A tour with one or more days (day 2 starts at the hut). Go only if every day is Go. */
function evaluateTour({ region, date, sport = "ski", days }) {
  const res = days.map((d, i) => evaluateDay({ region, date: addDays(date, i), sport, slope: d.slope, highest: d.highest, aspect: d.aspect, upH: d.upH, downH: d.downH, durationH: d.hours }));
  const overall = res.some(r => r.overall === "Cannot be verified") ? "Cannot be verified" : res.some(r => r.overall === "No-go") ? "No-go" : "Go";
  return { overall, days: res, date };
}

/* Geometry helpers */
function haversine(a, b) { const R = 6371000, t = Math.PI / 180, dLat = (b[0] - a[0]) * t, dLon = (b[1] - a[1]) * t; const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * t) * Math.cos(b[0] * t) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
/* Time per stretch: uphill ~300 m/h (DIN 33466 style), downhill on foot ~500 m/h,
   downhill on skis ~1,200 m/h plus 15 min for taking off the skins. */
function routeStats(coords, sport = "ski") { // coords: [lat, lon, ele?]
  let dist = 0, up = 0, down = 0, high = -Infinity, prof = [], last = null;
  coords.forEach((c, i) => {
    if (i) dist += haversine(coords[i - 1], c);
    if (c[2] != null && isFinite(c[2])) {
      high = Math.max(high, c[2]);
      if (last != null) { const d = c[2] - last; if (Math.abs(d) >= 3) { if (d > 0) up += d; else down -= d; last = c[2]; } } else last = c[2];
      prof.push([dist, c[2]]);
    }
  });
  // time per ~150 m chunk, split at the highest point into way up and way down
  let upH = 0, downH = 0, acc = 0, i0 = 0, reachedTop = false, skiDown = false;
  const hiIdx = coords.reduce((b, c, i) => (c[2] ?? -1) > (coords[b][2] ?? -1) ? i : b, 0);
  for (let i = 1; i < coords.length; i++) {
    acc += haversine(coords[i - 1], coords[i]);
    if (acc < 150 && i < coords.length - 1 && i !== hiIdx) continue;
    const a = coords[i0], b = coords[i], dz = (b[2] ?? a[2] ?? 0) - (a[2] ?? b[2] ?? 0);
    let t;
    if (dz > 0) { const th = acc / 4000, tv = dz / 300; t = Math.max(th, tv) + Math.min(th, tv) / 2; }
    else if (sport === "ski") { t = Math.max(acc / 15000, -dz / 1200); if (dz < -20) skiDown = true; }
    else { const th = acc / 4000, tv = -dz / 500; t = Math.max(th, tv) + Math.min(th, tv) / 2; }
    if (reachedTop) downH += t; else upH += t;
    if (i >= hiIdx) reachedTop = true;
    acc = 0; i0 = i;
  }
  if (sport === "ski" && skiDown) downH += .25;
  return { dist, up: Math.round(up), down: Math.round(down), high: isFinite(high) ? Math.round(high) : null, hours: upH + downH, upH, downH, profile: prof };
}
function difficulty(s) { if (s.up >= 1100 || (s.slope || 0) >= 35) return "Difficult"; if (s.up >= 550 || (s.slope || 0) >= 28) return "Moderate"; return "Easy"; }
const hh = h => String(h).padStart(2, "0") + ":00";
const hm = h => { const t = Math.round(h * 60); return String(Math.floor(t / 60)).padStart(2, "0") + ":" + String(t % 60).padStart(2, "0"); };
if (typeof module !== "undefined") module.exports = { conditions, evaluateDay, evaluateTour, routeStats, haversine, difficulty, uvIndex, addDays, aspectName, REGIONS, PROBLEMS, hh, hm };
