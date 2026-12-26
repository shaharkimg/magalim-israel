// Runs the real recommendation engine out of app.js against stub data.
// Stubs are attached to globalThis so reassignment from the test is visible
// to the engine (the previous harness used eval-scoped `let`, which was not).
const fs = require('fs');
const src = fs.readFileSync(require('path').join(__dirname,'..','app.js'), 'utf8');
const engine = src.slice(src.indexOf('const MIN_SIGNALS_FOR_PCT'), src.indexOf('function getRecommendedDestination'));

globalThis.LANDMARKS = [
  {id:'near_water', name:'עין קרוב',  category:'water',      difficulty:'easy',   region:'north', lat:32.70, lon:35.10, hasWater:true,  familyFriendly:true,  baseVisits:9000},
  {id:'far_trek',   name:'מסלול ארוך', category:'mountains', difficulty:'extreme',region:'south', lat:31.00, lon:35.00, hasWater:false, familyFriendly:false, baseVisits:500},
  {id:'viewpoint',  name:'תצפית',      category:'viewpoints',difficulty:'easy',   region:'north', lat:32.72, lon:35.05, hasWater:false, familyFriendly:true,  baseVisits:17000},
  {id:'mid_hike',   name:'מסלול בינוני',category:'nature',   difficulty:'medium', region:'north', lat:32.75, lon:35.20, hasWater:false, familyFriendly:false, baseVisits:2000},
];
globalThis.lmById = Object.fromEntries(globalThis.LANDMARKS.map(l => [l.id, l]));
globalThis.REGIONS = { north:'צפון', south:'דרום' };
globalThis.myVisits = [];
globalThis.session = null;
globalThis.userLoc = null;
globalThis.myProfile = null;
globalThis.DURATION_BUCKETS = { short:h=>h<=1, medium:h=>h>1&&h<=3, half:h=>h>3&&h<=6, full:h=>h>6 };
globalThis.estimateHours = l => l.distanceKm ? l.distanceKm/3.2 : 1.5;
globalThis.haversine = (a,b,c,d) => Math.abs(a-c)*111 + Math.abs(b-d)*90;
globalThis.estimateDriveMinutes = km => Math.round(km*1.4);
globalThis.regionDiscoveryPct = r => {
  const all = globalThis.LANDMARKS.filter(l=>l.region===r);
  const done = all.filter(l=>globalThis.myVisits.some(v=>v.landmark_id===l.id)).length;
  return all.length ? done/all.length : 0;
};
globalThis.tierForDb = () => ({label:'קל'});

(0, eval)(engine + '; globalThis.recommendDestination = recommendDestination;');
const rec = globalThis.recommendDestination;

let failures = 0;
const check = (name, cond, detail) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) failures++;
};

console.log('\n1. guest, no visits, no location (previously returned null)');
let r = rec();
check('returns a recommendation', !!r, r && r.landmark.name);
check('gives reasons', r && r.reasons.length > 0, r && r.reasons.join(' · '));

console.log('\n2. guest with location');
globalThis.userLoc = {lat:32.70, lon:35.10};
r = rec();
check('still gives a reason', r.reasons.length > 0, r.reasons.join(' · '));
check('no "matches your style" % before any visit', r.matchPct === null, String(r.matchPct));
globalThis.myVisits = [{landmark_id:'viewpoint'}];
r = rec();
check('has a match % once there is history', r.matchPct !== null && r.matchPct > 60, r.matchPct + '%');
globalThis.myVisits = [];

console.log('\n3. match % actually varies between places');
const pcts = globalThis.LANDMARKS.map(l => {
  globalThis.myVisits = globalThis.LANDMARKS.filter(x => x.id !== l.id).map(x => ({landmark_id:x.id}));
  const one = rec();
  return one ? `${one.landmark.name}:${one.matchPct}` : null;
}).filter(Boolean);
globalThis.myVisits = [];
const distinct = new Set(pcts.map(p => p.split(':')[1]));
check('different places score differently', distinct.size > 1, pcts.join('  '));

console.log('\n4. stability — same user+day gives the same pick');
const picks = new Set();
for (let i=0;i<20;i++) picks.add(rec().landmark.id);
check('stable across re-renders', picks.size === 1, `${picks.size} distinct pick(s) over 20 calls`);

console.log('\n5. daily discovery is a different place from the next goal');
const goal = rec();
const daily = rec({salt:'daily', excludeId: goal.landmark.id});
check('daily differs from next goal', daily && daily.landmark.id !== goal.landmark.id,
      `goal=${goal.landmark.name} daily=${daily && daily.landmark.name}`);

console.log('\n6. history-aware — a water lover gets water reasons');
globalThis.myVisits = [{landmark_id:'near_water'}];
globalThis.session = {user:{id:'user1234'}};
r = rec();
check('adapts to history', r.reasons.some(x => x.includes('קושי') || x.includes('מים') || x.includes('אזור')),
      r.landmark.name + ' | ' + r.reasons.join(' · '));

console.log('\n6b. places with a photo come first, but only when they fit about as well');
globalThis.myVisits = []; globalThis.session = null; globalThis.userLoc = null;
const plain = rec().landmark;
const other = globalThis.LANDMARKS.find(l => l.id === (plain.id === 'viewpoint' ? 'near_water' : 'viewpoint'));
other.stockPhotoUrl = 'https://x/p.jpg';
check('similar match with a photo wins', rec().landmark.id === other.id, rec().landmark.name);
delete other.stockPhotoUrl;
globalThis.lmById.far_trek.stockPhotoUrl = 'https://x/p.jpg';
check('a poor match does not win because of its photo', rec().landmark.id === plain.id, rec().landmark.name);
delete globalThis.lmById.far_trek.stockPhotoUrl;

console.log('\n6c. travel style chosen in the profile drives the recommendation');
globalThis.myVisits = []; globalThis.userLoc = null;
const withPrefs = p => { globalThis.myProfile = { travel_preferences: p }; const x = rec(); globalThis.myProfile = null; return x; };
r = withPrefs({ interests:['viewpoints'] });
check('chosen interest wins and is the first reason', r.landmark.id === 'viewpoint' && r.reasons[0].includes('תצפית'), r.landmark.name + ' | ' + r.reasons.join(' · '));
r = withPrefs({ interests:['water'] });
check('a different interest changes the pick', r.landmark.id === 'near_water', r.landmark.name);
r = withPrefs({ difficulty:'extreme' });
check('chosen difficulty changes the pick', r.landmark.id === 'far_trek', r.landmark.name);
globalThis.lmById.mid_hike.accessible = true;
r = withPrefs({ interests:['water'], amenities:['accessible'] });
check('accessibility is a requirement, not a bonus', r.landmark.id === 'mid_hike', r.landmark.name);
delete globalThis.lmById.mid_hike.accessible;
check('an impossible requirement still gives a recommendation', !!withPrefs({ amenities:['dogs'] }));
globalThis.userLoc = {lat:31.00, lon:35.00};
r = withPrefs({ interests:['water'], distance:'30' });
check('driving distance is respected', r.landmark.id === 'far_trek', r.landmark.name);
globalThis.userLoc = null;
check('empty or broken preferences are harmless', !!withPrefs({}) && !!withPrefs({ interests:'x', duration:'zz', distance:'q' }));

console.log('\n7. everything visited — no fabricated recommendation');
globalThis.myVisits = globalThis.LANDMARKS.map(l => ({landmark_id:l.id}));
check('returns null', rec() === null);

console.log(failures ? `\n${failures} FAILURE(S)\n` : '\nall checks passed\n');
process.exit(failures ? 1 : 0);
