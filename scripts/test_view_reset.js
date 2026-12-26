#!/usr/bin/env node
// Switching screens must land on each screen's initial state: no sub-tab left where
// the last visit left it, no stale map preview, no inherited scroll position.
// The real app cannot boot here (its CDN dependencies are blocked), so this runs the
// actual switchView() out of app.js against a DOM stub and watches what it dispatches.
const fs = require('fs');
const path = require('path');

const src = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const slice = src.slice(src.indexOf('let currentView = null;'), src.indexOf('function switchBoardTab'));

const calls = [];
const scrolled = [];
globalThis.boardTab = 'leaders';
globalThis.profileListTab = 'visited';
globalThis.lbPeriod = 'week';
globalThis.keepMapFraming = false;
globalThis.leafletMap = { invalidateSize() {} };
globalThis.fitIsrael = () => calls.push('fitIsrael');
globalThis.stopLocationWatch = () => calls.push('stopLocationWatch');
globalThis.clearMysteryArea = () => calls.push('clearMysteryArea');
globalThis.resumeLocationTracking = () => calls.push('resumeLocationTracking');
globalThis.maybeShowLocateHint = () => {};
// the map framing is deferred so it runs after invalidateSize; run timers inline here
globalThis.setTimeout = fn => fn();
globalThis.closePreview = () => calls.push('closePreview');
globalThis.switchBoardTab = t => calls.push('board:' + t);
globalThis.renderProfile = () => calls.push('renderProfile');
globalThis.renderHome = () => calls.push('renderHome');
globalThis.renderMap = () => {};
globalThis.track = () => {};
// a blind user is told the screen changed by focus moving and by the live region
globalThis.focusView = v => calls.push('focus:' + v);
globalThis.announce = m => calls.push('announce:' + m);
globalThis.document = { querySelectorAll: () => [] };
globalThis.$ = id => ({
  id,
  classList: { add() {}, remove() {}, toggle() {} },
  querySelectorAll: () => [{ dataset: {}, classList: { toggle() {} }, set scrollTop(v) { scrolled.push(id); } }],
  set scrollTop(v) { scrolled.push(id); },
});

// pulled from the source rather than restated here, so the screen names cannot drift
const titles = src.match(/const VIEW_TITLES = \{[^}]*\};/)[0];

(0, eval)(titles + ';globalThis.VIEW_TITLES = VIEW_TITLES;' + slice + '; globalThis.switchView = switchView; globalThis.expandedLists = expandedLists; globalThis.shownCount = shownCount;');

let failures = 0;
const check = (name, cond, detail) => {
  console.log(`  ${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
  if (!cond) failures++;
};

console.log('\n1. leaving the map closes a stale preview');
calls.length = 0; switchView('map'); calls.length = 0; switchView('home');
check('closePreview on map -> home', calls.includes('closePreview'));
check('the weekly mystery circle is cleared when leaving the map', calls.includes('clearMysteryArea'));
calls.length = 0; switchView('home');
check('no reset when the view did not change', !calls.includes('closePreview'), 'switchView(home) twice');

console.log('\n2. sub-tabs return to their default');
switchView('board'); globalThis.boardTab = 'group'; calls.length = 0;
switchView('home'); switchView('board');
check('board resets to leaders', calls.includes('board:leaders'), calls.filter(c => c.startsWith('board')).join(','));
globalThis.profileListTab = 'history';
switchView('home'); switchView('profile');
check('profile list resets to visited', globalThis.profileListTab === 'visited', globalThis.profileListTab);
globalThis.lbPeriod = 'all';
switchView('home'); switchView('board');
check('leaderboard period resets to the week', globalThis.lbPeriod === 'week', globalThis.lbPeriod);

console.log('\n3. an explicit tab request still wins');
switchView('home'); calls.length = 0; switchView('feed');
check('#/feed still lands on the feed tab', calls.includes('board:feed'), calls.filter(c => c.startsWith('board')).join(','));

console.log('\n4. scroll returns to the top of the new view');
switchView('home'); scrolled.length = 0; switchView('board');
check('scrolled the target view to top', scrolled.includes('view-board'), scrolled.join(','));
scrolled.length = 0; switchView('board');
check('no scroll reset when re-entering the same view', scrolled.length === 0);

console.log('\n5. the map reopens framed on the whole country');
switchView('home'); calls.length = 0; switchView('map');
check('entering the map resets the zoom', calls.includes('fitIsrael'), calls.join(','));
calls.length = 0; switchView('map');
check('no refit when already on the map', !calls.includes('fitIsrael'));
switchView('home'); globalThis.keepMapFraming = true; calls.length = 0; switchView('map');
check('a caller bringing its own framing (a challenge) wins', !calls.includes('fitIsrael'));
check('the flag is consumed after one use', globalThis.keepMapFraming === false);
switchView('home'); calls.length = 0; switchView('map');
check('the next entry resets as usual', calls.includes('fitIsrael'));

console.log('\n6. the GPS follows the map screen');
switchView('home'); calls.length = 0; switchView('map');
check('entering the map resumes tracking', calls.includes('resumeLocationTracking'));
calls.length = 0; switchView('home');
check('leaving the map releases the GPS', calls.includes('stopLocationWatch'));
switchView('map'); calls.length = 0; switchView('home', { keepState: true });
check('keepState does not keep the GPS running', calls.includes('stopLocationWatch'));

console.log('\n7. keepState opts out');
switchView('board'); globalThis.boardTab = 'group'; calls.length = 0;
switchView('home'); switchView('board', { keepState: true });
check('keepState preserves the sub-tab', calls.includes('board:group'), calls.filter(c => c.startsWith('board')).join(','));

console.log('\n8. a screen reader is told the screen changed');
switchView('home'); calls.length = 0; switchView('board');
check('focus moves to the new screen', calls.includes('focus:board'));
check('and the screen names itself', calls.includes('announce:חברים'));
calls.length = 0; switchView('board');
check('switching to the screen already shown stays quiet',
  !calls.some(c => c.startsWith('announce:')));

console.log('\nlong lists start short, and a new visit to the screen shortens them again');
check('a long list is cut to its limit', shownCount('places', 16, 5) === 5);
check('a short list is shown whole', shownCount('places', 3, 5) === 3);
switchView('home'); expandedLists.add('badges');
check('an opened list is shown whole', shownCount('badges', 39, 8) === 39);
switchView('profile');
check('opening the screen again shortens it', shownCount('badges', 39, 8) === 8);

console.log('\nprogress points at the next step, not at the whole region');
const steps = src.slice(src.indexOf('const PROGRESS_STEPS'), src.indexOf('function renderRegionProgress'));
const nextStepText = (0, eval)('(()=>{' + steps + ';return nextStepText;})()');
for (const [done, total, want] of [
  [8, 454, 'עוד 2 יעדים ותגיעו ל-10'], [9, 454, 'עוד יעד אחד ותגיעו ל-10'], [10, 454, 'עוד 15 יעדים ותגיעו ל-25'],
  [0, 454, 'היעד הראשון מחכה לכם'], [6, 8, 'עוד 2 יעדים להשלמת צפון'], [1200, 1300, 'עוד 100 יעדים להשלמת צפון'], [8, 8, ''],
]) check(`${done} of ${total}`, nextStepText(done, total, 'צפון') === want, nextStepText(done, total, 'צפון'));

console.log('\nremoving a friend always asks first');
const menu = src.slice(src.indexOf('function openFriendMenu'), src.indexOf('/* ============ TRIP PARTNERS ('));
check('confirmAction comes before removeFriend', menu.lastIndexOf('confirmAction(') > 0 && menu.lastIndexOf('confirmAction(') < menu.indexOf('removeFriend('));
check('removeFriend is called from nowhere else', (src.match(/await removeFriend\(/g) || []).length === 1);

console.log(failures ? `\n${failures} FAILURE(S)\n` : '\nall checks passed\n');
process.exit(failures ? 1 : 0);
