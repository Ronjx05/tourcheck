/* Example community tours (made up for the prototype; approximate coordinates [lat, lon, elevation]).
   Online, the route between the points is snapped to real paths. */
const COMMUNITY = [
  { id: "a1", region: "Allgäu", sport: "ski", name: "Nebelhorn from Oberstdorf", author: "Lena K.", rating: 4.7, done: 812,
    pts: [[47.4097, 10.2797, 815], [47.4128, 10.2990, 1010], [47.4140, 10.3165, 1280], [47.4165, 10.3260, 1560], [47.4180, 10.3320, 1930], [47.4227, 10.3416, 2224]] },
  { id: "a2", region: "Allgäu", sport: "ski", name: "Söllereck ridge", author: "Tobias M.", rating: 4.4, done: 356,
    pts: [[47.3960, 10.2640, 860], [47.3900, 10.2620, 1000], [47.3850, 10.2660, 1250], [47.3830, 10.2700, 1360], [47.3790, 10.2750, 1450]] },
  { id: "a3", region: "Allgäu", sport: "hike", name: "Fellhorn panorama trail", author: "Mia S.", rating: 4.8, done: 1240,
    pts: [[47.3700, 10.2580, 920], [47.3660, 10.2480, 1180], [47.3620, 10.2370, 1600], [47.3580, 10.2280, 2038], [47.3510, 10.2180, 1960]] },
  { id: "a4", region: "Allgäu", sport: "ski", name: "Hoher Ifen via Ifenhütte", author: "Jonas R.", rating: 4.6, done: 590,
    pts: [[47.3350, 10.1300, 1270], [47.3400, 10.1200, 1580], [47.3460, 10.1110, 1800], [47.3500, 10.1040, 2050], [47.3533, 10.0983, 2230]] },
  { id: "s1", region: "Silvretta", sport: "ski", name: "Piz Buin via Wiesbadener Hütte", author: "Anna B.", rating: 4.9, done: 402,
    pts: [[46.9184, 10.0937, 2030], [46.9050, 10.1020, 2060], [46.8900, 10.1120, 2200], [46.8786, 10.1200, 2443], [46.8620, 10.1210, 2750], [46.8440, 10.1190, 3312]] },
  { id: "s2", region: "Silvretta", sport: "ski", name: "Dreiländerspitze", author: "Felix H.", rating: 4.7, done: 288,
    pts: [[46.8786, 10.1200, 2443], [46.8700, 10.1320, 2650], [46.8600, 10.1400, 2900], [46.8500, 10.1460, 3197]] },
  { id: "s3", region: "Silvretta", sport: "ski", name: "Hohes Rad round", author: "Sophie W.", rating: 4.5, done: 177,
    pts: [[46.9184, 10.0937, 2030], [46.9000, 10.0880, 2250], [46.8820, 10.0850, 2650], [46.8705, 10.0870, 2934], [46.8800, 10.0990, 2500], [46.9050, 10.1020, 2060]] },
  { id: "s4", region: "Silvretta", sport: "hike", name: "Silvretta lake loop", author: "Paul E.", rating: 4.6, done: 950,
    pts: [[46.9184, 10.0937, 2030], [46.9120, 10.0840, 2035], [46.9030, 10.0880, 2040], [46.9060, 10.1000, 2040], [46.9184, 10.0937, 2030]] },
  { id: "k1", region: "Karwendel", sport: "ski", name: "Seefelder Joch", author: "Clara N.", rating: 4.3, done: 640,
    pts: [[47.3292, 11.1878, 1180], [47.3290, 11.2050, 1750], [47.3330, 11.2110, 1900], [47.3363, 11.2173, 2064]] },
  { id: "k2", region: "Karwendel", sport: "ski", name: "Pleisenspitze from Scharnitz", author: "David L.", rating: 4.5, done: 233,
    pts: [[47.3890, 11.2650, 964], [47.3920, 11.2850, 1250], [47.3960, 11.3130, 1757], [47.3990, 11.3240, 2200], [47.4010, 11.3300, 2569]] },
  { id: "k3", region: "Karwendel", sport: "hike", name: "Gleirschklamm & Möslalm", author: "Eva T.", rating: 4.4, done: 712,
    pts: [[47.3890, 11.2650, 964], [47.3820, 11.2850, 1050], [47.3760, 11.3050, 1180], [47.3700, 11.3250, 1262]] },
  { id: "w1", region: "Wetterstein", sport: "ski", name: "Osterfelderkopf descent route", author: "Lukas F.", rating: 4.2, done: 301,
    pts: [[47.4730, 11.0620, 750], [47.4600, 11.0640, 1000], [47.4450, 11.0600, 1400], [47.4380, 11.0560, 1650], [47.4296, 11.0472, 2050]] },
  { id: "w2", region: "Wetterstein", sport: "hike", name: "Alpspitze via ferrata approach", author: "Nina G.", rating: 4.8, done: 1104,
    pts: [[47.4296, 11.0472, 2050], [47.4260, 11.0440, 2200], [47.4230, 11.0410, 2400], [47.4198, 11.0386, 2628]] },
  { id: "w3", region: "Wetterstein", sport: "hike", name: "Partnachklamm & Hochalm", author: "Max K.", rating: 4.6, done: 2210,
    pts: [[47.4900, 11.1150, 760], [47.4800, 11.1180, 820], [47.4650, 11.1100, 1050], [47.4500, 11.0900, 1420], [47.4380, 11.0710, 1650]] },
  { id: "o1", region: "Ötztal", sport: "ski", name: "Wildspitze via Breslauer Hütte", author: "Julia P.", rating: 4.9, done: 520,
    pts: [[46.8570, 10.9120, 1895], [46.8620, 10.9020, 2400], [46.8680, 10.8930, 2844], [46.8750, 10.8800, 3200], [46.8800, 10.8700, 3470], [46.8853, 10.8672, 3768]] },
  { id: "o2", region: "Ötztal", sport: "ski", name: "Wildes Mannle", author: "Simon V.", rating: 4.4, done: 340,
    pts: [[46.8570, 10.9120, 1895], [46.8600, 10.9000, 2300], [46.8640, 10.8900, 2700], [46.8660, 10.8820, 3023]] },
  { id: "o3", region: "Ötztal", sport: "hike", name: "Vent – Rofenhöfe", author: "Laura H.", rating: 4.5, done: 880,
    pts: [[46.8570, 10.9120, 1895], [46.8520, 10.9000, 1950], [46.8470, 10.8900, 2014]] }
];
/* Two-day tours with a night in a hut: "overnight" is the index of the hut point in pts. */
COMMUNITY.push(
  { id: "s5", region: "Silvretta", sport: "ski", name: "Piz Buin in 2 days · Wiesbadener Hütte", author: "Marie D.", rating: 4.9, done: 214, overnight: 3, hut: "h-wiesbadener",
    pts: [[46.9184, 10.0937, 2030], [46.9050, 10.1020, 2060], [46.8900, 10.1120, 2200], [46.8786, 10.1200, 2443], [46.8620, 10.1210, 2750], [46.8440, 10.1190, 3312]] },
  { id: "o4", region: "Ötztal", sport: "ski", name: "Wildspitze in 2 days · Breslauer Hütte", author: "Hannes O.", rating: 4.8, done: 167, overnight: 2, hut: "h-breslauer",
    pts: [[46.8570, 10.9120, 1895], [46.8620, 10.9020, 2400], [46.8680, 10.8930, 2844], [46.8750, 10.8800, 3200], [46.8800, 10.8700, 3470], [46.8853, 10.8672, 3768]] },
  { id: "a5", region: "Allgäu", sport: "hike", name: "Heilbronner Weg in 2 days · Rappenseehütte", author: "Kathi B.", rating: 4.9, done: 930, overnight: 2, hut: "h-rappensee", oneWay: true,
    pts: [[47.3633, 10.2706, 960], [47.3380, 10.2640, 1350], [47.3082, 10.2560, 2091], [47.3200, 10.2780, 2450], [47.3340, 10.2900, 2300], [47.3417, 10.2950, 2085], [47.3540, 10.2830, 1100]] },
  { id: "w4", region: "Wetterstein", sport: "hike", name: "Zugspitze via Reintal in 2 days · Knorrhütte", author: "Ben S.", rating: 4.7, done: 1480, overnight: 3, hut: "h-knorr", oneWay: true,
    pts: [[47.4900, 11.1150, 760], [47.4650, 11.0900, 1000], [47.4030, 11.0530, 1369], [47.4086, 10.9997, 2051], [47.4211, 10.9853, 2962]] }
);
/* Huts where you can stay overnight (approximate positions, example data for the prototype). */
const HUTS = [
  { id: "h-ebrobst", name: "Edmund-Probst-Haus", region: "Allgäu", lat: 47.4180, lon: 10.3320, ele: 1930, beds: 110, season: "Dec–Apr, Jun–Oct" },
  { id: "h-rappensee", name: "Rappenseehütte", region: "Allgäu", lat: 47.3082, lon: 10.2560, ele: 2091, beds: 300, season: "Jun–Oct" },
  { id: "h-waltenberger", name: "Waltenbergerhaus", region: "Allgäu", lat: 47.3417, lon: 10.2950, ele: 2085, beds: 70, season: "Jun–Oct" },
  { id: "h-wiesbadener", name: "Wiesbadener Hütte", region: "Silvretta", lat: 46.8786, lon: 10.1200, ele: 2443, beds: 160, season: "Feb–May, Jul–Sep" },
  { id: "h-jamtal", name: "Jamtalhütte", region: "Silvretta", lat: 46.8865, lon: 10.1680, ele: 2165, beds: 180, season: "Dec–May, Jun–Sep" },
  { id: "h-noerdlinger", name: "Nördlinger Hütte", region: "Karwendel", lat: 47.3330, lon: 11.2110, ele: 2238, beds: 40, season: "Jun–Oct, winter room" },
  { id: "h-karwendelhaus", name: "Karwendelhaus", region: "Karwendel", lat: 47.4114, lon: 11.3653, ele: 1771, beds: 190, season: "Jun–Oct" },
  { id: "h-knorr", name: "Knorrhütte", region: "Wetterstein", lat: 47.4086, lon: 10.9997, ele: 2051, beds: 110, season: "Jun–Oct, winter room" },
  { id: "h-reintal", name: "Reintalangerhütte", region: "Wetterstein", lat: 47.4030, lon: 11.0530, ele: 1369, beds: 90, season: "Jun–Oct" },
  { id: "h-breslauer", name: "Breslauer Hütte", region: "Ötztal", lat: 46.8680, lon: 10.8930, ele: 2844, beds: 150, season: "Mar–May, Jun–Sep" },
  { id: "h-vernagt", name: "Vernagthütte", region: "Ötztal", lat: 46.8580, lon: 10.8290, ele: 2755, beds: 120, season: "Mar–May, Jun–Sep" }
];
const TOUR_COLORS = ["#e8554e", "#4c8bf5", "#a66cf0", "#f2a33a", "#2bb39a", "#d64fa0"];
