import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
// גרסת האפליקציה - יש לעדכן יחד עם ה-?v= בתג ה-script ב-index.html בכל דיפלוי, לצורך זיהוי גרסה ישנה בדפדפן
const APP_VERSION = "20261227a1";
// הדומיין הרשמי. מוטבע על תמונת-השיתוף שהאפליקציה מייצרת, ולכן הוא לא רק קונפיגורציה -
// הוא מה שכל מי שרואה צילום כיבוש משותף יקליד. האתר עצמו מוגש מ-www (הכתובת
// הקצרה מפנה אליו), וזה ה-host שב-twa-manifest.json. scripts/check_twa.js מוודא ששניהם אותו דומיין.
const SITE_HOST = "megalim-israel.co.il";
// רישום Service Worker - app-shell בלבד, network-first (ראו sw.js). Fire-and-forget,
// לא חוסם את טעינת הנתונים ב-bootPublic(). CACHE_VERSION בתוך sw.js חייב להתעדכן יחד
// עם APP_VERSION הזה בכל דיפלוי.
if("serviceWorker" in navigator){
  navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
/* ============ INSTALL UX (App Essentials Phase 0D, Round 3) ============ */
// לא מבקשים התקנה מיד - רק אחרי שימוש אמיתי (סעיף 18 בבקשה), ולא שוב אחרי דחייה/התקנה.
let deferredInstallPrompt = null;
function isStandaloneDisplay(){
  try{ return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone===true; }catch(e){ return false; }
}
function isIOSSafariNotStandalone(){
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
  return isIOS && !isStandaloneDisplay();
}
function bumpVisitCount(){
  try{
    const n = Number(localStorage.getItem("magalim-visit-count")||"0")+1;
    localStorage.setItem("magalim-visit-count", String(n));
    return n;
  }catch(e){ return 0; }
}
function shouldOfferInstall(){
  try{
    if(isStandaloneDisplay()) return false;
    if(localStorage.getItem("magalim-install-dismissed")) return false;
    return Number(localStorage.getItem("magalim-visit-count")||"0") >= 2;
  }catch(e){ return false; }
}
function maybeShowInstallBanner(){
  const el = $("installBanner");
  if(!el || el.dataset.shown) return;
  if(!shouldOfferInstall()) return;
  if(!deferredInstallPrompt && !isIOSSafariNotStandalone()) return;
  el.dataset.shown = "1";
  $("installBannerText").textContent = deferredInstallPrompt
    ? "אוהבים לטייל עם מגלים? הוסיפו אותה למסך הבית לגישה מהירה."
    : 'אוהבים לטייל עם מגלים? הקישו על כפתור השיתוף ואז "הוסף למסך הבית".';
  $("installBannerActionBtn").classList.toggle("hidden", !deferredInstallPrompt);
  el.classList.remove("hidden");
}
// כפתור התקנה קבוע בהגדרות (בנוסף לבאנר החד-פעמי למעלה) - כדי שמי שדחה את הבאנר פעם
// אחת (magalim-install-dismissed נשמר לצמיתות) עדיין יוכל להתקין ביוזמתו מתי שירצה.
function updateSettingsInstallRow(){
  const row = $("installAppRow");
  if(!row) return;
  row.classList.toggle("hidden", isStandaloneDisplay() || (!deferredInstallPrompt && !isIOSSafariNotStandalone()));
}
window.addEventListener("beforeinstallprompt", (e)=>{
  e.preventDefault();
  deferredInstallPrompt = e;
  maybeShowInstallBanner();
  updateSettingsInstallRow();
});
window.addEventListener("appinstalled", ()=>{
  deferredInstallPrompt = null;
  try{ localStorage.setItem("magalim-install-dismissed","1"); }catch(e){}
  $("installBanner")?.classList.add("hidden");
  updateSettingsInstallRow();
  track("install_prompt_accepted");
});
// העדפת ערכת-נושא ידנית (הגדרות) - ה-CSS כבר תומך ב-:root[data-theme] מהשדרוג הוויזואלי,
// כאן רק קוראים/כותבים אותה. "system" = בלי override, עוקב אחרי prefers-color-scheme כרגיל.
const THEME_KEY = "magalim-theme";
let themePref = "system";
try{ themePref = localStorage.getItem(THEME_KEY) || "system"; }catch(e){}
function applyTheme(theme){
  if(theme==="system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme);
}
function setTheme(theme){
  themePref = theme;
  applyTheme(theme);
  try{ localStorage.setItem(THEME_KEY, theme); }catch(e){}
  document.querySelectorAll("#themeSeg button").forEach(b=> b.classList.toggle("active", b.dataset.theme===theme));
}
applyTheme(themePref);
// App Essentials Phase 0F, Round 3 - כפיית הפחתת-אנימציות ידנית, בנוסף ל-prefers-reduced-motion
// של המכשיר (שתמיד מכובד ממילא דרך ה-media query הקיים ב-CSS/JS). ברירת מחדל: כבוי (עוקב אחרי
// המכשיר בלבד), בדיוק כמו "system" ב-theme.
const REDUCE_MOTION_KEY = "magalim-reduce-motion";
let reduceMotionPref = false;
try{ reduceMotionPref = localStorage.getItem(REDUCE_MOTION_KEY)==="1"; }catch(e){}
function applyReduceMotion(on){
  if(on) document.documentElement.setAttribute("data-motion","reduce");
  else document.documentElement.removeAttribute("data-motion");
}
function setReduceMotion(on){
  reduceMotionPref = on;
  applyReduceMotion(on);
  try{ localStorage.setItem(REDUCE_MOTION_KEY, on?"1":"0"); }catch(e){}
  const t = $("reduceMotionToggle"); if(t) t.checked = on;
}
function prefersReducedMotion(){
  if(reduceMotionPref) return true;
  return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}
applyReduceMotion(reduceMotionPref);

/* ============ STATIC APP DATA ============ */
const CATEGORIES = {
  nature:{label:"טבע ונופים",color:"var(--cat-nature)",icon:"nature"},
  mountains:{label:"מסלולי הרים",color:"var(--cat-mountains)",icon:"mountains"},
  water:{label:"מים",color:"var(--cat-water)",icon:"water"},
  heritage:{label:"מורשת והיסטוריה",color:"var(--cat-heritage)",icon:"heritage"},
  archaeology:{label:"ארכיאולוגיה",color:"var(--cat-archaeology)",icon:"archaeology"},
  viewpoints:{label:"תצפיות",color:"var(--cat-viewpoints)",icon:"viewpoints"},
  religious:{label:"אתרים דתיים",color:"var(--cat-religious)",icon:"religious"},
  parks:{label:"פארקים לאומיים",color:"var(--cat-parks)",icon:"parks"},
  reserves:{label:"שמורות טבע",color:"var(--cat-reserves)",icon:"reserves"},
  urban:{label:"אתרים אורבניים",color:"var(--cat-urban)",icon:"urban"},
};
const REGIONS = { north:"צפון", center:"מרכז", jerusalem:"ירושלים", south:"דרום", deadsea:"ים המלח", eilat:"אילת" };
// Gamification Overhaul - מיפוי-קושי חדש (easy/medium/challenging/hard, 10/20/35/50 נקודות,
// אימוג'י-צבע) בלי לגעת ב-landmarks.difficulty בפועל (עדיין easy/medium/hard/extreme - טקסט
// חופשי בלי check-constraint, ראו schema.sql). אותו סדר-אורדינלי בדיוק כמו הסולם הישן שהוחלף
// (easy<medium<hard<extreme): hard הישן (3-שי) -> "מאתגר" החדש, extreme הישן (4-שי, הכי הרבה
// נקודות) -> "קשה" החדש. קונפיג-JS טהור, אפס מיגרציית-DB.
const DIFF_TIERS = [
  // צבעי-הקושי מופרדים מהירוק: ירוק שמור לפעולה, ליעד שנכבש ולהישג - כך "קל" לא נראה כמו "נכבש"
  { key:"easy", dbValue:"easy", label:"קל", xp:10, color:"var(--tier-easy)" },
  { key:"medium", dbValue:"medium", label:"בינוני", xp:20, color:"var(--tier-medium)" },
  { key:"challenging", dbValue:"hard", label:"מאתגר", xp:35, color:"var(--tier-challenging)" },
  { key:"hard", dbValue:"extreme", label:"קשה", xp:50, color:"var(--tier-hard)" },
];
const DIFF_TIER_BY_DB = Object.fromEntries(DIFF_TIERS.map(t=>[t.dbValue,t]));

/* ============ ניקוד: מאמץ × קושי ============ */
// עד כה הניקוד נגזר מדרגת-הקושי בלבד, כך שתצפית של רבע שעה ומסלול של חמש שעות באותה
// דרגת-קושי היו שווים בדיוק. עכשיו הבסיס הוא סוג-המאמץ (כמה באמת הולכים), והקושי רק
// מכפיל אותו. כך "מקום שבאים לבקר בו" שווה פחות ממסלול, ומסלול קצר שווה פחות מארוך.
const EFFORT_TIERS = {
  visit: { key:"visit", label:"ביקור",       hint:"מגיעים, מסתכלים, מצטלמים", xp:10 },
  walk:  { key:"walk",  label:"טיול קצר",    hint:"עד כשעתיים הליכה",         xp:22 },
  hike:  { key:"hike",  label:"מסלול",       hint:"כשעתיים וחצי עד ארבע וחצי", xp:38 },
  trek:  { key:"trek",  label:"מסלול ארוך",  hint:"חמש שעות ומעלה",           xp:58 },
};
const DIFF_XP_MULTIPLIER = { easy:1, medium:1.1, hard:1.25, extreme:1.4 };
// קטגוריות שבהן המקום עצמו הוא היעד ולא ההליכה אליו (תצפית, אתר מורשת, מעיין בצד הדרך)
const VISIT_FIRST_CATEGORIES = new Set(["viewpoints","religious","urban","heritage","archaeology"]);
function effortClassFor(l){
  const hours = l.durationHours != null ? l.durationHours : estimateHours(l);
  const km = l.distanceKm != null ? l.distanceKm : 0;
  // מעט מאוד הליכה = ביקור, גם אם שוהים במקום זמן מה (חוף, תצפית, אתר עתיקות)
  if(km <= 1.5 && (hours <= 1.5 || VISIT_FIRST_CATEGORIES.has(l.category))) return EFFORT_TIERS.visit;
  if(hours < 2.5) return EFFORT_TIERS.walk;
  if(hours < 4.5) return EFFORT_TIERS.hike;
  return EFFORT_TIERS.trek;
}
// הניקוד שיוענק על כיבוש ראשון של היעד. מעוגל ל-5 הקרוב כדי שהמספרים יישארו "עגולים"
// בממשק (10/20/40/60/80) ולא 41.8.
// עמודת landmarks.points הוסרה מהסכמה (migrations_drop_landmarks_points.sql): היא החזיקה
// 10/25/50/100 שנגזרו מדרגת-הקושי בלבד - בדיוק העיוות שהחישוב הזה בא לתקן.
function pointsForLandmark(l){
  const base = effortClassFor(l).xp;
  const mult = DIFF_XP_MULTIPLIER[l.difficulty] != null ? DIFF_XP_MULTIPLIER[l.difficulty] : 1;
  return Math.max(5, Math.round(base*mult/5)*5);
}
// טווח הניקוד של רמת-מאמץ, מהיעד הקל ביותר עד הקשה ביותר - אותו חישוב ועיגול כמו
// pointsForLandmark, כדי שהמקרא יראה מספרים שבאמת מופיעים על היעדים.
function effortPtsRange(tier){
  const mults = Object.values(DIFF_XP_MULTIPLIER);
  const pts = m => Math.max(5, Math.round(tier.xp*m/5)*5);
  return pts(Math.min(...mults))+"–"+pts(Math.max(...mults));
}
function tierForDb(rawDifficulty){ return DIFF_TIER_BY_DB[rawDifficulty] || DIFF_TIERS[0]; }
// dict בצורת {dbValue:{label}} - לשימוש ב-buildChips/צ'יפים ידניים שממפתחים data-id=dbValue
// (מסנן/wizard/העדפות) בלי לשבור את ה-id הגולמי שנשלח ל-filters/DB - רק התווית משתנה.
// buildChips כבר יודע לצייר נקודת-צבע אמיתית (v.color -> .sw) בדיוק בשביל המקרה הזה -
// היה מיותר לגמרי להטביע אימוג'י-עיגול צבעוני בתוך הטקסט במקום להשתמש במנגנון הקיים.
const DIFF_CHIPS_DICT = Object.fromEntries(DIFF_TIERS.map(t=>[t.dbValue,{label:t.label, color:t.color}]));
// אותה נקודת-צבע לשימוש מחוץ ל-chip (טקסט מוטבע בכרטיסים/רשימות) - בלי אימוג'י.
function tierDotHtml(tier){ return '<span class="tier-dot" style="background:'+tier.color+'"></span>'; }
// שם-אזור בצורת "עם ה' הידיעה" לתגי חוקר/מומחה (חלק מהאזורים שמות פרטיים - ירושלים/אילת/ים
// המלח - לא לוקחים ה' הידיעה בעברית, אז אי אפשר פשוט לשרשר "ה"+שם לכל האזורים).
const REGION_THE = { north:"הצפון", center:"המרכז", jerusalem:"ירושלים", south:"הדרום", deadsea:"ים המלח", eilat:"אילת" };
// מרחיבים את מערכת ה-BADGES הקיימת (לא בונים מנגנון נפרד) - 3 דרגות × 6 אזורים, לפי אחוז
// מגילוי האזור (לא מספר קבוע) כי גודל האזורים שונה מאוד זה מזה.
function regionTierBadges(){
  const tiers = [
    { suffix:"bronze", pct:0.25, label:r=>"מתחיל ב"+REGIONS[r] },
    { suffix:"silver", pct:0.6, label:r=>"חוקר "+REGION_THE[r] },
    { suffix:"gold", pct:1, label:r=>"מומחה "+REGION_THE[r] },
  ];
  const out = [];
  Object.keys(REGIONS).forEach(r=>{
    tiers.forEach(t=>{
      out.push({
        id:"region_"+r+"_"+t.suffix, label:t.label(r),
        target:()=> Math.max(1, Math.ceil(regionCount(r)*t.pct)),
        current:v=> Math.min(regionVisited(v,r), Math.max(1, Math.ceil(regionCount(r)*t.pct))),
      });
    });
  });
  return out;
}
/* ============ חותמות עונתיות ============ */
// אפשר להשיג רק בעונה של התופעה: כיבוש של אחד המקומות כשתאריך הביקור בתוך החלון. החלון
// חוזר כל שנה ויכול לחצות את סוף השנה (נוב'-פבר'). from/to הם [חודש, יום]. ids - רשימה
// מפורשת למקומות שהתופעה קשורה אליהם בשמם; match - כלל, כשהתופעה היא סוג מקום (מפלים, מעיינות).
// מקום שנמחק מהמסד פשוט לא נמצא ב-lmById; חותמת שלא נשאר לה אף מקום מוסתרת (visibleBadges).
const SEASONAL_STAMPS = [
  { id:"season_cranes", label:"עגורים בחולה", glyph:"crane", from:[11,1], to:[2,28],
    hint:"אלפי עגורים חורפים בעמק החולה", ids:["agmon-hula","hula","tiuli-39"] },
  { id:"season_winter_bloom", label:"פריחת החורף", glyph:"flower", from:[12,1], to:[2,28],
    hint:"נרקיסים ושקדיות בפריחה", ids:["tiuli-70","tiuli-73","tiuli-129"] },
  { id:"season_red_south", label:"דרום אדום", glyph:"flower", from:[1,15], to:[3,15],
    hint:"מרבדי כלניות בצפון הנגב", ids:["tiuli-18","xlsx-335","xlsx-336","tiuli-23","xlsx-285","bitronot-beeri"] },
  { id:"season_spring_bloom", label:"פריחת האביב", glyph:"flower", from:[2,15], to:[4,15],
    hint:"אירוסים ותורמוסים", ids:["netanya-iris-reserve","xlsx-099","tiuli-109","xlsx-051","tiuli-73","tiuli-163"] },
  { id:"season_waterfalls", label:"מפלים בחורף", glyph:"waterfall", from:[12,1], to:[3,31],
    hint:"המפלים במלוא עוצמתם אחרי הגשמים", match:l=> (l.category==="water"||l.hasWater) && /מפל/.test(l.name) },
  { id:"season_summer_springs", label:"מעיינות בקיץ", glyph:"drop", from:[6,15], to:[9,15],
    hint:"לטבול במים קרירים בשיא החום", match:l=> /מעיין|(^|\s)עין\s/.test(l.name) },
];
const SEASONAL_BY_ID = Object.fromEntries(SEASONAL_STAMPS.map(st=>[st.id, st]));
function monthDayKey(d){ return (d.getMonth()+1)*100 + d.getDate(); }
function inSeasonWindow(st, date){
  const k = monthDayKey(date), a = st.from[0]*100+st.from[1], b = st.to[0]*100+st.to[1];
  return a<=b ? (k>=a && k<=b) : (k>=a || k<=b);
}
function seasonDayMonth(md){ return md[1]+"."+md[0]; }
let seasonalPlacesCache = { ref:null, n:-1, map:{} };
function seasonalPlaces(st){
  if(seasonalPlacesCache.ref!==LANDMARKS || seasonalPlacesCache.n!==LANDMARKS.length) seasonalPlacesCache = { ref:LANDMARKS, n:LANDMARKS.length, map:{} };
  return seasonalPlacesCache.map[st.id] ||
    (seasonalPlacesCache.map[st.id] = st.ids ? st.ids.map(id=>lmById[id]).filter(Boolean) : LANDMARKS.filter(st.match));
}
function seasonalBadge(st){
  return { id:st.id, label:st.label, seasonal:st, target:()=>1,
    current:v=>{
      const ids = new Set(seasonalPlaces(st).map(l=>l.id));
      return v.some(x=> ids.has(x.landmark_id) && x.visited_at && inSeasonWindow(st, new Date(x.visited_at))) ? 1 : 0;
    } };
}
const BADGES = [
  {id:"first",label:"צעד ראשון",target:()=>1,current:v=>Math.min(v.length,1)},
  {id:"milestone3",label:"3 יעדים",target:()=>3,current:v=>Math.min(v.length,3)},
  {id:"seven",label:"צועד השבעה",target:()=>7,current:v=>Math.min(v.length,7)},
  {id:"milestone10",label:"10 יעדים",target:()=>10,current:v=>Math.min(v.length,10)},
  {id:"milestone25",label:"25 יעדים",target:()=>25,current:v=>Math.min(v.length,25)},
  {id:"milestone50",label:"50 יעדים",target:()=>50,current:v=>Math.min(v.length,50)},
  {id:"region1",label:"כובש אזור ראשון",target:v=>bestRegionProgress(v).total,current:v=>bestRegionProgress(v).done},
  {id:"water5",label:"כובש נחלים",target:()=>5,current:v=>Math.min(countCat(v,"water"),5)},
  {id:"hist5",label:"היסטוריון",target:()=>5,current:v=>Math.min(countCat(v,"archaeology")+countCat(v,"heritage"),5)},
  {id:"north",label:"אלוף הצפון",target:()=>Math.min(15,regionCount("north")),current:v=>Math.min(regionVisited(v,"north"),15)},
  {id:"desert",label:"רץ המדבר",target:()=>Math.min(10,regionCount("south")+regionCount("eilat")),current:v=>Math.min(regionVisited(v,"south")+regionVisited(v,"eilat"),10)},
  {id:"extreme",label:"מטפס ותיק",target:()=>2,current:v=>Math.min(countDiff(v,"extreme"),2)},
  {id:"all",label:"כל הארץ",target:()=>LANDMARKS.length||259,current:v=>v.length},
  ...regionTierBadges(),
  ...SEASONAL_STAMPS.map(seasonalBadge),
  // חידה שבועית: סופרות חידות שפתרתי (myMysterySolves מהשרת), לא ביקורים - לכן mystery:true,
  // ומסך הקבוצה (שמחשב לכל חבר מהביקורים שלו) מדלג עליהן
  {id:"detective1",label:"בלש",mystery:true,target:()=>1,current:()=>Math.min(myMysterySolves,1)},
  {id:"detective5",label:"בלש ותיק",mystery:true,target:()=>5,current:()=>Math.min(myMysterySolves,5)},
];
// חותמת עונתית שאין לה אף מקום במפה (נמחקו/לא נטענו) לא מוצגת ולא נספרת
function visibleBadges(){ return BADGES.filter(b=> !b.seasonal || seasonalPlaces(b.seasonal).length); }
// אוספים קיוריטד - כמו BADGES, כל אחד הוא פילטר על LANDMARKS הקיימים (לא רשימת-ID ידנית).
// icon כאן הוא שם-גליף (STAMP_GLYPHS) או "ui:<name>" (UI_ICON_PATHS) - לא אימוג'י.
// שני המילונים מציירים באותה שפה (viewBox 24, קו 1.8), אז ערבוב ביניהם עקבי חזותית.
const COLLECTIONS = [
  { id:"water", label:"צייד המים", icon:"drop", description:"נחלים, מעיינות ובריכות טבעיות בכל רחבי הארץ.", filter:l=> l.category==="water"||l.hasWater },
  { id:"heritage", label:"עתיקות ומורשת", icon:"amphora", description:"אתרי ארכיאולוגיה ומורשת שמספרים את סיפור הארץ.", filter:l=> l.category==="archaeology"||l.category==="heritage" },
  { id:"mountains", label:"מסלולי הרים", icon:"peaks", description:"מסלולי הרים וטיפוס לעבר הפסגות הכי מרשימות בישראל.", filter:l=> l.category==="mountains" },
  { id:"nature", label:"טבע ונופים", icon:"leaf", description:"נופים פתוחים וטבע ירוק לאורך ולרוחב הארץ.", filter:l=> l.category==="nature" },
  { id:"desertsea", label:"מדבר וים המלח", icon:"dunes", description:"מדבר יהודה, הנגב, הערבה וים המלח.", filter:l=> l.region==="south"||l.region==="deadsea"||l.region==="eilat" },
  { id:"reserves", label:"שמורות ופארקים לאומיים", icon:"pine", description:"שמורות טבע ופארקים לאומיים מוגנים.", filter:l=> l.category==="reserves"||l.category==="parks" },
  { id:"family", label:"מושלם למשפחות", icon:"ui:family", description:"יעדים שמתאימים לטיול עם ילדים.", filter:l=> !!l.familyFriendly },
  { id:"accessible", label:"פתוח לכולם", icon:"ui:wheelchair", description:"יעדים נגישים לכיסא גלגלים ולעגלות.", filter:l=> !!l.accessible },
];
function collectionIconHtml(c, size){
  return c.icon.startsWith("ui:") ? uiIcon(c.icon.slice(3), size) : stampGlyph(c.icon, size);
}
function collectionLandmarks(c){ return LANDMARKS.filter(c.filter); }
function collectionProgress(c, visits){
  visits = visits || myVisits;
  const total = collectionLandmarks(c);
  const visitedIds = new Set(visits.map(v=>v.landmark_id));
  return { done: total.filter(l=>visitedIds.has(l.id)).length, total: total.length };
}
function countCat(visited,cat){return visited.filter(v=>lmById[v.landmark_id]&&lmById[v.landmark_id].category===cat).length;}
function countDiff(visited,d){return visited.filter(v=>lmById[v.landmark_id]&&lmById[v.landmark_id].difficulty===d).length;}
function regionCount(r){ return LANDMARKS.filter(l=>l.region===r).length; }
function regionVisited(visited,r){ return visited.filter(v=>lmById[v.landmark_id]&&lmById[v.landmark_id].region===r).length; }
function bestRegionProgress(visits){
  visits = visits || myVisits;
  let best = null;
  Object.keys(REGIONS).forEach(r=>{
    const total = regionCount(r);
    if(!total) return;
    const done = regionVisited(visits, r);
    const ratio = done/total, bestRatio = best ? best.done/best.total : -1;
    if(!best || ratio>bestRatio || (ratio===bestRatio && total<best.total)) best = { done, total };
  });
  return best || { done:0, total:1 };
}

/* ============ FOG OF WAR — גיאומטריית אזורים + גילוי ============ */
// אין קובץ גבולות רשמי לאזורים האלה (חלוקה פנימית של האפליקציה, לא מנהלית) - הפתרון
// הוא לגזור צורה מתוך קואורדינטות היעדים עצמם (convex hull + buffer קל), לא לצייר ידנית.
function regionDiscoveryPct(r, visits){
  visits = visits || myVisits;
  const total = regionCount(r);
  return total ? regionVisited(visits, r) / total : 0;
}
function convexHull(points){
  const pts = points.slice().sort((a,b)=> a[0]-b[0] || a[1]-b[1]);
  const cross = (o,a,b)=> (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0]);
  const lower = [];
  for(const p of pts){
    while(lower.length>=2 && cross(lower[lower.length-2],lower[lower.length-1],p)<=0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for(let i=pts.length-1;i>=0;i--){
    const p = pts[i];
    while(upper.length>=2 && cross(upper[upper.length-2],upper[upper.length-1],p)<=0) upper.pop();
    upper.push(p);
  }
  upper.pop(); lower.pop();
  return lower.concat(upper);
}
function bufferHull(hull, deg){
  if(!hull.length) return hull;
  const cLat = hull.reduce((s,p)=>s+p[0],0)/hull.length;
  const cLon = hull.reduce((s,p)=>s+p[1],0)/hull.length;
  return hull.map(([lat,lon])=>{
    const dLat=lat-cLat, dLon=lon-cLon;
    const len = Math.hypot(dLat,dLon) || 1;
    return [lat + dLat/len*deg, lon + dLon/len*deg];
  });
}
let regionHullsCache = null;
function computeRegionHulls(){
  if(regionHullsCache) return regionHullsCache;
  const hulls = {};
  Object.keys(REGIONS).forEach(r=>{
    const pts = LANDMARKS.filter(l=>l.region===r).map(l=>[l.lat,l.lon]);
    hulls[r] = pts.length>=3 ? bufferHull(convexHull(pts), 0.06) : null;
  });
  regionHullsCache = hulls;
  return hulls;
}
let fogLayers = {};
// הנקודה הקודמת הייתה עיגול ירוק-כהה קטן (‎#146F67, אותה משפחת-צבעים של המפה ושל
// סיכות-היעדים) בלי שום סימן-היכר - קל מאוד לפספס אותה, ובוודאי מעל צמחייה. עכשיו:
// כחול, הקונבנציה שמוכרת מכל אפליקציית-מפות ולא מתנגשת עם צבעי-הקושי של הסיכות,
// טבעת לבנה, והילה בגודל שגיאת-המדידה שהמכשיר עצמו דיווח עליה - כלומר היא מציגה
// כמה המיקום מדויק במקום להעמיד פנים שהוא נקודתי. ב-pane ייעודי מעל הסיכות והערפל,
// אחרת היא נקברת מתחתיהם בדיוק כמו שקרה לכפתורי-המפה.
function renderUserLocation(){
  syncDetailPrimary();
  if(!leafletMap) return;
  [userLocMarker, userLocHalo].forEach(layer=>{ if(layer) leafletMap.removeLayer(layer); });
  userLocMarker = userLocHalo = null;
  if(!userLoc) return;
  if(userLoc.manual || userLoc.approx){
    // מיקום שלא נמדד על-ידי המכשיר נראה אחרת מכוונה: ענבר ולא כחול, כדי שלא ייראה
    // כאילו אותר בפועל. למקורב-לפי-רשת יש גם הילה רחבה, כי הוא באמת עשוי להיות
    // רחוק כמה עשרות קילומטרים - הצגתו כנקודה חדה הייתה שקר ויזואלי.
    if(userLoc.approx){
      userLocHalo = L.circle([userLoc.lat,userLoc.lon], {
        radius: userLoc.accuracy || APPROX_RADIUS_M, stroke:false, fillColor:"#9E6F2E",
        fillOpacity:0.12, interactive:false, pane:USER_LOC_PANE,
      }).addTo(leafletMap);
    }
    userLocMarker = L.circleMarker([userLoc.lat,userLoc.lon], {
      radius:8, color:"#fff", weight:3, fillColor:"#9E6F2E", fillOpacity:1,
      interactive:false, pane:USER_LOC_PANE,
    }).addTo(leafletMap);
    return;
  }
  if(userLoc.accuracy > 0 && isFreshFix(userLoc)){
    // רק למדידה טרייה. הילת-דיוק סביב מיקום ישן מציגה ודאות שאין לה כיסוי
    userLocHalo = L.circle([userLoc.lat,userLoc.lon], {
      radius: Math.min(userLoc.accuracy, 2000), stroke:false, fillColor:"#1A73E8",
      fillOpacity:0.15, interactive:false, pane:USER_LOC_PANE,
    }).addTo(leafletMap);
  }
  const fresh = isFreshFix(userLoc);
  userLocMarker = L.circleMarker([userLoc.lat,userLoc.lon], {
    radius:8, color:"#fff", weight:3,
    fillColor: fresh ? "#1A73E8" : "#8A9187", fillOpacity: fresh ? 1 : .75,
    dashArray: fresh ? null : "3 3",
    interactive:false, className: fresh ? "user-loc-dot" : "user-loc-dot stale", pane:USER_LOC_PANE,
  }).addTo(leafletMap);
}
function renderFogOfWar(){
  if(!leafletMap) return;
  const hulls = computeRegionHulls();
  Object.keys(REGIONS).forEach(r=>{
    const hull = hulls[r];
    if(!hull || hull.length<3) return;
    const opacity = session ? Math.max(0, 0.14*(1-regionDiscoveryPct(r))) : 0;
    if(!fogLayers[r]){
      fogLayers[r] = L.polygon(hull, {
        stroke:false, fillColor:"#8a9187", fillOpacity:opacity,
        interactive:false, className:"fog-region",
      }).addTo(leafletMap);
    } else {
      fogLayers[r].setStyle({ fillOpacity: opacity });
    }
  });
}

/* ============ CHALLENGES ============ */
const CHALLENGES = [
  {id:"icons25", title:"25 היעדים הראשונים שלי", groupTitle:"25 היעדים הראשונים שלנו", icon:"trophy", color:"var(--cat-heritage)", target:25, match:()=>true},
  {id:"water10", title:"אתגר המים — 10 יעדי מים", icon:"drop", color:"var(--cat-water)", target:10, match:l=>l.category==="water"||l.hasWater},
  {id:"jlm8", title:"שבילי ירושלים", icon:"landmark", color:"var(--cat-religious)", target:8, match:l=>l.region==="jerusalem"},
  {id:"desert6", title:"חודש במדבר", icon:"dunes", color:"var(--cat-mountains)", target:6, match:l=>["south","eilat","deadsea"].includes(l.region)},
  {id:"peaks10", title:"כובשי הפסגות — 10 מסלולי הרים", icon:"peaks", color:"var(--cat-mountains)", target:10, match:l=>l.category==="mountains"},
  {id:"reserves8", title:"שומרי הטבע — 8 שמורות", icon:"pine", color:"var(--cat-reserves)", target:8, match:l=>l.category==="reserves"},
  {id:"center12", title:"גלו את המרכז — 12 יעדים", icon:"cityscape", color:"var(--cat-urban)", target:12, match:l=>l.region==="center"},
];
function challengeProgress(ch){
  const matched = myVisits.filter(v=> lmById[v.landmark_id] && ch.match(lmById[v.landmark_id]));
  return { current: Math.min(matched.length, ch.target), remaining: LANDMARKS.filter(l=>ch.match(l) && !myVisits.some(v=>v.landmark_id===l.id)) };
}
// Gamification Overhaul - עקומת 20-הרמות + 4 פונקציות-utility בשם מדויק לפי המפרט. מקור-אמת
// יחיד לכל מערכת-הרמות באפליקציה (מחליף את עקומת-6-הרמות הישנה ואת totalPoints(), שהוסרו).
const LEVELS_V2 = [
  { min:0, name:"יוצאים לדרך" },
  { min:50, name:"מתחילים לטייל" },
  { min:120, name:"צועדים קדימה" },
  { min:220, name:"מגלי שבילים" },
  { min:350, name:"מטיילים מנוסים" },
  { min:520, name:"חוקרי טבע" },
  { min:730, name:"מגלי הארץ" },
  { min:980, name:"כובשי שבילים" },
  { min:1270, name:"חוקרי מרחבים" },
  { min:1600, name:"מטיילי ישראל" },
  { min:1980, name:"מומחי שבילים" },
  { min:2410, name:"רודפי נופים" },
  { min:2890, name:"חוקרי ישראל" },
  { min:3420, name:"ותיקי השבילים" },
  { min:4000, name:"אדוני השטח" },
  { min:4640, name:"מגלי אופקים" },
  { min:5340, name:"מומחי הארץ" },
  { min:6100, name:"אלופי השבילים" },
  { min:6920, name:"אגדות מטיילות" },
  { min:7800, name:"אגדת ישראל" },
];
// מוצא את אינדקס-הרמה הנכון גם כשה-XP מדלג על כמה ספים בבת-אחת (הלולאה יורדת מלמעלה,
// לא +1 נאיבי מלמטה) - עונה במפורש על דרישת "עדכון-XP שחוצה כמה ספים בבת-אחת".
function getLevelFromXP(totalXPValue){
  let i = LEVELS_V2.length-1;
  while(i>0 && totalXPValue<LEVELS_V2[i].min) i--;
  return i;
}
function getCurrentLevelProgress(totalXPValue){
  const index = getLevelFromXP(totalXPValue);
  const level = LEVELS_V2[index], next = LEVELS_V2[index+1] || null;
  return {
    index, level, next,
    xpIntoLevel: totalXPValue-level.min,
    xpForLevel: next ? next.min-level.min : 0,
    isMax: !next,
  };
}
function getXPToNextLevel(totalXPValue){
  const p = getCurrentLevelProgress(totalXPValue);
  return p.next ? p.next.min-totalXPValue : 0;
}
function getLevelProgressPercentage(totalXPValue){
  const p = getCurrentLevelProgress(totalXPValue);
  return p.isMax ? 100 : Math.round((p.xpIntoLevel/p.xpForLevel)*100);
}

function catIconSvg(cat,size){
  size=size||24;
  const paths={
    nature:'<path d="M12 3 4 15h5l-3 6h12l-3-6h5L12 3Z"/>',
    mountains:'<path d="M2 19 9 6l4 7 2-3 7 9H2Z"/>',
    water:'<path d="M12 2c3 4.5 6 8 6 12a6 6 0 1 1-12 0c0-4 3-7.5 6-12Z"/>',
    heritage:'<path d="M4 21h16M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>',
    archaeology:'<path d="M4 8h16l-2 3H6L4 8Zm3 3v10h10V11M10 15v3M14 15v3"/>',
    viewpoints:'<circle cx="12" cy="12" r="5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    religious:'<path d="M12 2v20M6 8h12M4 14h16"/>',
    parks:'<path d="M12 2 5 13h4l-4 8h14l-4-8h4L12 2Z"/>',
    reserves:'<path d="M12 3c-3 3-6 6-6 10a6 6 0 0 0 12 0c0-4-3-7-6-10Z"/>',
    urban:'<path d="M4 21V7l5-4 5 4v14M14 21v-9l5-3v12M8 10h2M8 14h2"/>',
  };
  const stroke = ["heritage","archaeology","viewpoints","religious","urban"].includes(cat);
  return '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(stroke?"none":"currentColor")+'" stroke="'+(stroke?"currentColor":"none")+'" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">'+paths[cat]+"</svg>";
}

/* ============ UI ICON SET ============ */
// משפחת-אייקונים אחת לכל הממשק (stroke, viewBox 24, stroke-width 1.8) - אותה שפה ויזואלית
// כמו האייקונים שכבר מוטמעים ב-index.html (ניווט תחתון/הגדרות/חיפוש). מחליף emoji ששימשו
// כאייקוני-ממשק; emoji נשארים רק היכן שהם חלק מהתוכן/gamification (תגים, חגיגות).
const UI_ICON_PATHS = {
  difficulty:'<path d="M7 4h6l1 7 4 3.5V20H6v-4l1-3V4Z"/><path d="M6 17h12"/>',
  duration:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  water:'<path d="M12 3.5c2.6 3.9 5 6.9 5 10a5 5 0 0 1-10 0c0-3.1 2.4-6.1 5-10Z"/>',
  points:'<path d="M12 3.5 14 9l5.5 2-5.5 2-2 5.5L10 13l-5.5-2L10 9l2-5.5Z"/>',
  region:'<path d="M12 21s6.5-5.6 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.6" r="2.3"/>',
  family:'<circle cx="8.5" cy="8" r="2.6"/><circle cx="16" cy="9.5" r="2"/><path d="M4 19c.6-3 2.4-4.6 4.5-4.6S12.4 16 13 19M14 19c.4-2.2 1.6-3.4 3-3.4S19.6 16.8 20 19"/>',
  dog:'<path d="M5 10V6l3 2h8l3-2v4a4 4 0 0 1-1.5 3.1V19h-11v-5.9A4 4 0 0 1 5 10Z"/><path d="M10 15h4"/>',
  heart:'<path d="M12 19.5S4.5 14.8 4.5 9.9A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7.5 1.9c0 4.9-7.5 9.6-7.5 9.6Z"/>',
  check:'<path d="M5 12.5 10 17.5 19 7"/>',
  trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5v1.5A3 3 0 0 0 7 10M17 6h2.5v1.5A3 3 0 0 1 17 10M10 14v3h4v-3M8 20h8"/>',
  compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15 9-1.6 4.4L9 15l1.6-4.4L15 9Z"/>',
  flame:'<path d="M12 3.5c3.5 3.5 5.5 6 5.5 9.2a5.5 5.5 0 0 1-11 0c0-1.6.6-2.9 1.8-4.2.4 1.2 1 1.9 1.9 2.1-.3-2.5.3-4.7 1.8-7.1Z"/>',
  wheelchair:'<circle cx="15.5" cy="5.3" r="1.6"/><path d="M14.3 8 15 12h4.3M9.7 12H15"/><circle cx="10.3" cy="16.3" r="4"/><path d="M10.3 12.3v4l3.5 2.3"/>',
  block:'<circle cx="12" cy="12" r="8.5"/><path d="M6.5 6.5 17.5 17.5"/>',
  gift:'<rect x="4.5" y="10" width="15" height="10" rx="1.5"/><path d="M4.5 10h15M12 10v10"/><path d="M12 10c-1.5-4-6-4.5-6-2s2.5 2 6 2ZM12 10c1.5-4 6-4.5 6-2s-2.5 2-6 2Z"/>',
  car:'<path d="M5 16v-3l1.8-3.8h10.4L19 13v3"/><path d="M5 16h14M7 16v1.8M17 16v1.8"/><circle cx="8" cy="16" r="1.3"/><circle cx="16" cy="16" r="1.3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/>',
  moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10Z"/>',
  device:'<rect x="7" y="3.5" width="10" height="17" rx="2"/><path d="M10.5 17.5h3"/>',
  camera:'<path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2L9 4.5h6L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9A1.5 1.5 0 0 1 18.5 19h-13A1.5 1.5 0 0 1 4 17.5v-9Z"/><circle cx="12" cy="13" r="3.5"/>',
  refresh:'<path d="M4.5 12a7.5 7.5 0 0 1 12.6-5.5M19.5 12a7.5 7.5 0 0 1-12.6 5.5"/><path d="M17 3.5v3.5h-3.5M7 20.5V17h3.5"/>',
  eye:'<path d="M3 12s3.3-6.5 9-6.5S21 12 21 12s-3.3 6.5-9 6.5S3 12 3 12Z"/><circle cx="12" cy="12" r="2.6"/>',
  warning:'<path d="M12 3.5 21 19.5H3L12 3.5Z"/><path d="M12 9.5v4.5"/><circle cx="12" cy="16.8" r=".1" stroke-width="2.4"/>',
  leaf:'<path d="M5 19c0-8.5 5-13.5 14-14.5-1 9-6 14-14 14.5Z"/><path d="M6.3 17.7 13 11"/>',
};
/* ============ STAMPS ============ */
// חותמות המסע. משפחת-איור אחת בדיוק כמו UI_ICON_PATHS (viewBox 24, קו 1.8, פינות
// עגולות) - במקום אימוג'ים, שלא מתיישרים זה עם זה, משתנים בין מערכות הפעלה, ולא
// יכולים לקבל צבע לפי מצב החותמת.
const STAMP_GLYPHS = {
  footprint:'<path d="M9 4.5c1.6 0 2.5 1.6 2.5 3.8 0 2-.6 3-.6 4.4 0 1.2.6 1.8.6 3 0 1.4-.9 2.3-2.5 2.3S6.5 17.1 6.5 15.7c0-1.2.6-1.8.6-3 0-1.4-.6-2.4-.6-4.4C6.5 6.1 7.4 4.5 9 4.5Z"/><path d="M16.5 8.5c1.1 0 1.8 1.1 1.8 2.6 0 1.4-.4 2-.4 3 0 .8.4 1.2.4 2 0 1-.7 1.6-1.8 1.6s-1.8-.6-1.8-1.6c0-.8.4-1.2.4-2 0-1-.4-1.6-.4-3 0-1.5.7-2.6 1.8-2.6Z"/>',
  trail:'<path d="M5 19c3.5 0 3.5-4 7-4s3.5-4 7-4"/><circle cx="5" cy="19" r="1.4"/><circle cx="12" cy="15" r="1.4"/><circle cx="19" cy="11" r="1.4"/>',
  boot:'<path d="M7 4h3.5v7.5c0 1 .6 1.6 1.6 2l4.4 1.7c1.3.5 2 1.4 2 2.6V20H7V4Z"/><path d="M7 16.5h11.5"/>',
  medal:'<circle cx="12" cy="14.5" r="5"/><path d="M9 9.6 7 3.5h10l-2 6.1"/><path d="m12 12.4.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3.9-1.9Z"/>',
  peaks:'<path d="M3 18.5 9 8l3.5 5.5L15 9.5l6 9H3Z"/><path d="m9 8 1.8 3.1"/>',
  gem:'<path d="M7 4h10l4 5.5L12 20 3 9.5 7 4Z"/><path d="M3 9.5h18M9 4l-2 5.5L12 20l5-10.5L15 4"/>',
  flag:'<path d="M6.5 21V3.5"/><path d="M6.5 5h10l-2 3.4 2 3.4h-10"/>',
  drop:'<path d="M12 3.5c2.6 3.9 5 6.9 5 10a5 5 0 0 1-10 0c0-3.1 2.4-6.1 5-10Z"/><path d="M9.8 13.4c0 1.4.9 2.4 2.2 2.6"/>',
  amphora:'<path d="M9 4h6M10 4c0 2-2.5 2.5-2.5 5.5S9 14 9 16.5V20h6v-3.5c0-2.5 1.5-4 1.5-7S14 6 14 4"/><path d="M8.5 11h7"/>',
  compassRose:'<circle cx="12" cy="12" r="8.5"/><path d="m15 9-1.6 4.4L9 15l1.6-4.4L15 9Z"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2"/>',
  dunes:'<path d="M3 17c2.5-3.5 4.3-5 6-5s2.6 1.2 4 1.2S15.6 11 17 11s2.6 1.5 4 4"/><path d="M3 20h18"/><circle cx="8" cy="6.5" r="2.5"/>',
  summit:'<path d="M12 3.5 21 19H3l9-15.5Z"/><path d="m8.4 12.8 2.1 1.7 1.5-1.2 1.5 1.2 2.1-1.7"/>',
  wreath:'<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5v1.5A3 3 0 0 0 7 10M17 6h2.5v1.5A3 3 0 0 1 17 10M10 14v3h4v-3M8 20h8"/>',
  seal:'<path d="M12 3.5 14 8l4.8.5-3.6 3.3 1 4.7-4.2-2.4-4.2 2.4 1-4.7L5.2 8.5 10 8l2-4.5Z"/><path d="M8.5 20h7"/>',
  lock:'<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  // דרגות (LEVELS_V2) משתמשות באותה משפחת-גליפים - לא סט אייקונים נפרד.
  seedling:'<path d="M12 20v-7"/><path d="M12 13c0-3-2-5-5-5 0 3 2 5 5 5Z"/><path d="M12 13c0-3 2-5 5-5 0 3-2 5-5 5Z"/><path d="M7.5 20h9"/>',
  tent:'<path d="M4 19 12 5l8 14Z"/><path d="M9.2 19 12 11.5l2.8 7.5"/><path d="M4 19h16"/>',
  leaf:'<path d="M5 19c0-8.5 5-13.5 14-14.5-1 9-6 14-14 14.5Z"/><path d="M6.3 17.7 13 11"/>',
  mapOutline:'<path d="M4 6.3 9 5l6 2 5-1.7v13.4L15 20l-6-2-5 1.7V6.3Z"/><path d="M9 5v13M15 7v13"/>',
  eagle:'<path d="M12 6.5c-2.3 1.4-5.5 2.7-8 2.3 1.7 2 4.2 2.9 6.3 2.3-1 2-2.7 3.8-2.9 5.9 2-1 3.8-3 4.6-5 .8 2 2.6 4 4.6 5-.2-2.1-1.9-3.9-2.9-5.9 2.1.6 4.6-.3 6.3-2.3-2.5.4-5.7-.9-8-2.3Z"/>',
  star6:'<path d="M12 3 20 17H4Z"/><path d="M12 21 4 7h16Z"/>',
  sunrise:'<path d="M3.5 17.5h17"/><path d="M6 17.5a6 6 0 0 1 12 0"/><path d="M12 5.5v3M6.8 10.3l1.7 1.7M17.2 10.3l-1.7 1.7"/>',
  crown:'<path d="m4 17-1-9 5 4 4-6 4 6 5-4-1 9Z"/><path d="M4 17h16"/>',
  star5:'<path d="m12 3 2.6 5.9 6.4.6-4.8 4.3 1.4 6.3L12 16.9 6.4 20.1l1.4-6.3L3 9.5l6.4-.6Z"/>',
  trophy:'<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4.5v1.5A3 3 0 0 0 7 10M17 6h2.5v1.5A3 3 0 0 1 17 10M10 14v3h4v-3M8 20h8"/>',
  pine:'<path d="M12 3 17.5 11H6.5Z"/><path d="M12 7.5 18.5 16H5.5Z"/><path d="M11 16h2v4h-2Z"/>',
  landmark:'<path d="M8 11a4 4 0 0 1 8 0v1H8Z"/><path d="M5.5 20v-9h13v9"/><path d="M10 20v-5h4v5"/>',
  cityscape:'<path d="M4 20V10h4v10M10 20V6h4v14M16 20v-8h4v8"/><path d="M3 20h18"/>',
  // חותמות עונתיות
  flower:'<circle cx="12" cy="9" r="1.7"/><circle cx="12" cy="5.6" r="2"/><circle cx="15.3" cy="8" r="2"/><circle cx="14" cy="11.8" r="2"/><circle cx="10" cy="11.8" r="2"/><circle cx="8.7" cy="8" r="2"/><path d="M12 13.8V21"/><path d="M12 18.5c-1.4-1.6-3.2-1.9-4.3-1.5.9 1.7 2.6 2.2 4.3 1.5Z"/>',
  crane:'<path d="M15.5 4.5c1 0 1.7.6 1.7 1.4l2.3.6-2.4.5-1.2 5.8c1.6 1.8 1.2 4.4-.9 5.4-2.7 1.3-6.8-.2-9.5-3.6 2.4.6 4.5.4 6.1-.6.9-.6 1.6-1.4 2-2.4L15.5 4.5Z"/><path d="M11 17.6 10.2 21.5M13.6 17.8l.4 3.7"/>',
  magnifier:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m14.6 14.6 5.4 5.4"/><path d="M8 9.6a2.8 2.8 0 0 1 2.4-1.9"/>',
  waterfall:'<path d="M4 5h16"/><path d="M8 5v8.5M12 5v11M16 5v8.5"/><path d="M4.5 19c1.6-1.6 3.1-1.6 4.7 0s3.1 1.6 4.7 0 3.1-1.6 4.7 0"/>',
};
// אינדקס ברמה -> שם גליף. עוקב אחרי הדפוס שכבר קיים באימוג'ים המקוריים (8 גליפים-בסיס
// חוזרים בשתי מחזוריות + 3 גליפי-שיא ייחודיים) - לא ממציא רצף חדש, רק מתרגם אותו לקו.
const LEVEL_GLYPH_SEQUENCE = [
  "seedling","tent","footprint","compassRose","boot","leaf","mapOutline","peaks","eagle","star6",
  "compassRose","sunrise","mapOutline","boot","peaks","eagle","star6","trophy","crown","star5",
];
function levelGlyphName(index){ return LEVEL_GLYPH_SEQUENCE[index] || "seal"; }
function stampGlyph(name, size){
  const d = STAMP_GLYPHS[name] || STAMP_GLYPHS.seal;
  size = size || 26;
  return '<svg class="stamp-ic" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+d+'</svg>';
}
// כל חותמת והגליף שלה. חותמות-האזור (region_<r>_<tier>) חולקות גליף אחד, והדרגה
// מסומנת בצבע הטבעת (ארד/כסף/זהב) - לא בגליף נפרד לכל אחת מ-18 האפשרויות.
const BADGE_GLYPHS = {
  first:"footprint", milestone3:"trail", seven:"boot", milestone10:"medal",
  milestone25:"peaks", milestone50:"gem", region1:"flag", water5:"drop",
  hist5:"amphora", north:"compassRose", desert:"dunes", extreme:"summit", all:"wreath",
  detective1:"magnifier", detective5:"magnifier",
};
function badgeGlyphName(id){
  if(BADGE_GLYPHS[id]) return BADGE_GLYPHS[id];
  if(SEASONAL_BY_ID[id]) return SEASONAL_BY_ID[id].glyph;
  if(id.startsWith("region_")) return "seal";
  return "seal";
}
function badgeMetal(id){
  const m = id.match(/^region_.+_(bronze|silver|gold)$/);
  return m ? m[1] : null;
}
function uiIcon(name, size){
  const d = UI_ICON_PATHS[name];
  if(!d) return "";
  size = size || 16;
  return '<svg class="ui-ic" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+d+'</svg>';
}

/* ============ SHARED EMPTY STATE ============ */
// מצב-ריק אחד לכל האפליקציה (§12): אייקון עדין, כותרת קצרה, משפט מעודד ו-CTA אחד -
// במקום שורות טקסט מופרדות ב-<br> שהיו משוכפלות בכל מסך.
function emptyStateHtml(o){
  return '<div class="empty-state">'
    + (o.icon ? '<div class="empty-icon">'+o.icon+'</div>' : "")
    + '<div class="empty-title">'+o.title+'</div>'
    + (o.sub ? '<div class="empty-sub">'+o.sub+'</div>' : "")
    + (o.ctaLabel ? '<button class="btn btn-primary empty-cta" id="'+o.ctaId+'" type="button">'+o.ctaLabel+'</button>' : "")
    + '</div>';
}

/* ============ SHARED PLACE CARD ============ */
// רכיב-כרטיס אחד לכל המקומות שבהם מוצג יעד ברשימה (חיפוש / רשימת-משאלות / כבשתי /
// היסטוריה / פאנל-צד בדסקטופ) - במקום 5 העתקים כמעט-זהים של אותו markup.
// התמונה היא האלמנט המרכזי, והמידע המשני מוצג כאייקונים קטנים ולא כטקסט ארוך.
function placeMetaHtml(l, opts){
  opts = opts || {};
  const tier = tierForDb(l.difficulty);
  const bits = [];
  if(opts.region !== false) bits.push('<span class="place-meta-item">'+uiIcon("region",13)+REGIONS[l.region]+'</span>');
  bits.push('<span class="place-meta-item">'+uiIcon("difficulty",13)+tier.label+'</span>');
  if(l.duration) bits.push('<span class="place-meta-item">'+uiIcon("duration",13)+l.duration+'</span>');
  if(l.hasWater) bits.push('<span class="place-meta-item">'+uiIcon("water",13)+'מים</span>');
  return '<div class="place-meta">'+bits.join("")+'</div>';
}
/* ============ HAPTICS ============ */
// משוב מישושי רק ברגעים שבהם באמת קרה משהו: צ'ק-אין מוצלח, תג חדש, עליית רמה. לא על
// כל לחיצה - רטט שמגיע כל הזמן מפסיק לסמן משהו והופך למטרד. שני דפוסים קצרים בלבד:
// success לאישור, milestone למשהו שנפתח. אם המכשיר לא תומך (iOS Safari לא תומך
// ב-Vibration API כלל) הכל ממשיך כרגיל - הרטט לעולם לא נושא מידע שאין גם על המסך.
const HAPTICS_KEY = "magalim-haptics-v1";
const HAPTIC_PATTERNS = { success: 18, milestone: [14, 55, 26] };
function hapticsEnabled(){
  try{ return localStorage.getItem(HAPTICS_KEY) !== "off"; }catch(e){ return true; }
}
function setHapticsEnabled(on){
  try{ localStorage.setItem(HAPTICS_KEY, on ? "on" : "off"); }catch(e){}
}
function haptic(kind){
  if(!hapticsEnabled()) return;
  const pattern = HAPTIC_PATTERNS[kind];
  if(!pattern || !navigator.vibrate) return;
  try{ navigator.vibrate(pattern); }catch(e){}
}
// גלילה אופקית מעל המפה (שורת-הסינון) ומעל תוכן רגיל (קרוסלת-הגילוי) יושבת פיזית
// מעל אלמנט אחר (המפה) בלי אף רמז חזותי שיש עוד תוכן לגלול אליו - הצ'יפ האחרון
// פשוט נעצר בשפת המסך. .scroll-fade מדהה את הקצוות; זו הפונקציה שמחליטה איזה קצה
// באמת דוהה, לפי כמה עוד יש לגלול - לא דהייה קבועה שנשארת גם כשאין בכלל לאן לגלול.
function syncScrollFade(el){
  if(!el) return;
  const max = el.scrollWidth - el.clientWidth;
  if(max <= 1){ el.classList.add("no-fade-left","no-fade-right"); return; }
  // scrollLeft=0 הוא תמיד "תחילת" הגלילה (הפריט הראשון קריאה, ימני ב-RTL) בכל
  // הדפדפנים המודרניים, וגדל בשלילה לכיוון הפריט האחרון - זה נכון גם ב-RTL,
  // אין צורך לבדוק כיווניות בנפרד.
  el.classList.toggle("no-fade-right", el.scrollLeft >= -1);
  el.classList.toggle("no-fade-left", el.scrollLeft <= -(max-1));
}
// מאזין פעם אחת בלבד לכל אלמנט (לא בכל רינדור-מחדש של תוכן, כמו discoveryCarousel
// שמתעדכן בכל תזוזה במפה - זה היה עורם מאזין כפול על כל תזוזה).
function wireScrollFade(el){
  if(!el) return;
  el.addEventListener("scroll", ()=>syncScrollFade(el), { passive:true });
  window.addEventListener("resize", ()=>syncScrollFade(el));
  syncScrollFade(el);
}
function greetingForNow(){
  const h = new Date().getHours();
  if(h < 5) return "לילה טוב";
  if(h < 12) return "בוקר טוב";
  if(h < 16) return "צהריים טובים";
  if(h < 19) return "אחר צהריים טובים";
  return "ערב טוב";
}
// Placeholder אחיד לכל כרטיס בלי תמונה (ראו .photo-fallback ב-index.html): גרדיאנט בצבע
// הקטגוריה + קווי-גובה + אייקון, במקום ריבוע צבע שטוח שהיה נראה כמו נתון חסר.
// "לוח אטלס": אייקון-הקטגוריה בתוך טבעת דקה (כמו חותמת), ובגדלים גדולים גם קואורדינטות
// בשולי הלוח - 92% מהיעדים בלי צילום, אז זה חלק מהשפה ולא מצב-חסר.
function coordLabel(l){
  if(!isFinite(l.lat) || !isFinite(l.lon)) return "";
  return Math.abs(l.lat).toFixed(2)+"°N  "+Math.abs(l.lon).toFixed(2)+"°E";
}
function photoFallbackHtml(l, size){
  const cat = CATEGORIES[l.category] || CATEGORIES.nature;
  size = size || 28;
  const coord = size >= 40 ? '<span class="pf-coord" aria-hidden="true">'+coordLabel(l)+'</span>' : "";
  return '<div class="photo-fallback" style="--ph-color:'+cat.color+';--pf-size:'+size+'px">'+coord
    + '<span class="pf-mark">'+catIconSvg(cat.icon, size)+'</span></div>';
}
// צילום של יעד כ-<img> אמיתי (לא background-image) כדי שתמונה שנכשלה בטעינה תתחלף ללוח-האטלס
// במקום להשאיר מלבן ריק עם טקסט-alt. המאזין הגלובלי למטה מבצע את ההחלפה.
function photoImgHtml(l, url, opts){
  opts = opts || {};
  return '<img src="'+safeUrl(url)+'" alt="'+escapeHtml(opts.alt != null ? opts.alt : l.name)+'"'
    + (opts.eager ? ' fetchpriority="high"' : ' loading="lazy"')+' decoding="async" data-pf-lm="'+escapeHtml(l.id)+'" data-pf-size="'+(opts.size||30)+'">';
}
document.addEventListener("error", (e)=>{
  const img = e.target;
  if(!img || img.tagName !== "IMG" || !img.dataset || !img.dataset.pfLm) return;
  const l = lmById[img.dataset.pfLm];
  if(!l) return;
  // A failed hero image must not leave a visible credit for a photo that is not displayed.
  const hero = img.closest(".lm-hero");
  if(hero){
    hero.classList.remove("has-photo");
    const credit = hero.querySelector(".lm-photo-credit");
    if(credit) credit.remove();
  }
  const tmp = document.createElement("div");
  tmp.innerHTML = photoFallbackHtml(l, Number(img.dataset.pfSize)||30);
  img.replaceWith(tmp.firstChild);
}, true);
// points: מספר להצגה כ"+40", או null כדי להסתיר. done:true מציג "נכבש" במקום ניקוד עתידי.
function placeCardHtml(l, opts){
  opts = opts || {};
  const thumb = opts.thumb || (opts.photo ? photoImgHtml(l, opts.photo, { size:26 }) : photoFallbackHtml(l, 26));
  const meta = opts.metaHtml != null ? opts.metaHtml : placeMetaHtml(l, opts);
  const pts = opts.points == null ? pointsForLandmark(l) : opts.points;
  const ptsHtml = opts.hidePoints ? "" : (opts.done
    ? '<div class="place-pts done">'+uiIcon("check",13)+pts.toLocaleString()+'</div>'
    : '<div class="place-pts">+'+pts.toLocaleString()+'</div>');
  const wished = myWishlist.includes(l.id);
  const wishBtn = opts.hideWish ? "" :
    '<button type="button" class="card-wish'+(wished?" active":"")+'" data-lm="'+l.id+'"'
    + ' aria-pressed="'+(wished?"true":"false")+'" aria-label="'+(wished?"הסר מרשימת המשאלות":"הוסף לרשימת המשאלות")+'">'
    + uiIcon("heart",17)+'</button>';
  return '<div class="mini-card place-card" data-id="'+l.id+'" role="button" tabindex="0" aria-label="'+l.name+'">'
    + '<div class="mini-thumb">'+thumb+'</div>'
    + '<div class="mini-info"><div class="name">'+l.name+'</div>'
    + meta
    + (opts.extra||"")
    + '</div>'
    + '<div class="card-side">'+ptsHtml+wishBtn+'</div>'
    + '</div>';
}
// מאזין-על אחד לכל כפתורי ה-favorite שבכרטיסים (§5). capture:true כדי שהלחיצה על הלב
// לא תיפול גם על onclick של הכרטיס עצמו (שמנווט ליעד) - בלי לגעת בשום wiring קיים.
document.addEventListener("click", (e)=>{
  const btn = e.target.closest(".card-wish");
  if(!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const id = btn.dataset.lm;
  const run = async ()=>{
    btn.disabled = true;
    const justAdded = await toggleWishlist(id);
    btn.disabled = false;
    btn.classList.toggle("active", justAdded);
    btn.setAttribute("aria-pressed", justAdded ? "true" : "false");
    btn.setAttribute("aria-label", justAdded ? "הסר מרשימת המשאלות" : "הוסף לרשימת המשאלות");
    if(justAdded){
      btn.classList.remove("wish-pop"); void btn.offsetWidth; btn.classList.add("wish-pop");
    }
  };
  if(!requireAuth("רוצים לשמור את המקום?", run)) return;
  run();
}, true);

/* ============ RUNTIME STATE ============ */
let session = null, myProfile = null;
let LANDMARKS = [], lmById = {};
let visitCounts = {};
let myVisits = [];       // {id?, landmark_id, visited_at, photo_url, points_awarded, pending?}
let myWishlist = [];     // [landmark_id,...]
let followingSet = new Set();
let myTravelStatus = null;
let myGroups = [], activeGroupId = null, pendingGroupSwitch = false;
let boardTab = "leaders";
// userLoc היה בזיכרון בלבד: כל רענון מחק אותו, והנקודה נעלמה מהמפה עד שהמשתמש לחץ
// שוב על כפתור המיקום. שומרים את האחרון עם חותמת-זמן ומשחזרים אותו אם הוא עדיין טרי,
// כדי שהנקודה תהיה שם מיד עם פתיחת המפה. אימות-הקרבה של צ'ק-אין לא נוגע בזה - הוא
// לוקח מדידה טרייה משלו (preciseOnly) ולא מסתמך על הערך השמור.
const LAST_LOC_KEY = "magalim-last-loc";
const LAST_LOC_MAX_AGE = 24*3600*1000;
function restoreLastLoc(){
  try{
    const saved = JSON.parse(localStorage.getItem(LAST_LOC_KEY) || "null");
    if(!saved || typeof saved.lat!=="number" || typeof saved.lon!=="number") return null;
    if(Date.now() - (saved.at||0) > LAST_LOC_MAX_AGE) return null;
    return { lat:saved.lat, lon:saved.lon, accuracy:saved.accuracy, at:saved.at,
             manual:!!saved.manual, approx:!!saved.approx };
  }catch(e){ return null; }
}
function saveLastLoc(){
  if(!userLoc) return;
  if(!userLoc.at) userLoc.at = Date.now();
  try{ localStorage.setItem(LAST_LOC_KEY, JSON.stringify(userLoc)); }catch(e){}
}
// מיקום שנשמר מהפעם הקודמת הוא נקודת-פתיחה סבירה, אבל הוא לא "המיקום שלך עכשיו".
// אחרי חמש דקות הוא כבר עלול להיות במרחק נסיעה שלם, ולכן הוא מצויר אחרת - אפור
// ומקווקו במקום כחול מלא - עד שמגיעה מדידה טרייה שמחליפה אותו.
const LOCATION_FRESH_MS = 5*60*1000;
function isFreshFix(loc){ return !!(loc && loc.at && Date.now()-loc.at < LOCATION_FRESH_MS); }
let userLoc = restoreLastLoc();
function defaultFilters(){ return { cats:[], diffs:[], regions:[], maxDist:400, duration:null, season:null, family:false, dog:false, water:false, accessible:false, free:false, customIds:null, customLabel:null }; }
let filters = defaultFilters();
let prevBadgeSet = new Set();
let myMysterySolves = 0;        // כמה חידות שבועיות פתרתי (get_weekly_mystery) - לחותמות "בלש"
let mysterySolvesKnown = false; // נטען כבר לסשן הזה? (ראו setMysterySolves)
// badge_id -> unlocked_at. נטען ב-loadMyConquestsAndBonuses, ריק כשאין חיבור/טבלה.
let myBadgeDates = {};
// חותמות שנפתחו בסשן הזה - מקבלות הדגשה + אנימציית הטבעה בפעם הראשונה שהן מוצגות.
let freshStamps = new Set();
let lbPeriod="week";
let profileListTab="visited";
const PENDING_KEY = "magalim-pending-checkins-v1";

// App Essentials Phase 0F, Round 5 - לוגינג שגיאות-קליינט אמיתי: window.onerror/
// unhandledrejection נכתבים ל-client_errors (fire-and-forget, לא חוסם כלום). דה-דופ לפי
// חתימת-שגיאה בתוך sessionStorage כדי לא להציף בלולאת-שגיאות חוזרת, מוגבל ל-20 דיווחים
// לסשן. אם הטבלה עוד לא קיימת (migration טרם רצה) - נכשל בשקט כרגיל כל טבלה חדשה בשיחה הזו.
// כתובות עם קוד הזמנה (#/invite/<code>) או מזהה משתמש/קבוצה (?ref=, ?group=) לא נכנסות ללוגים:
// משאירים רק הנתיב ושם המסך.
function sanitizeUrlForLog(u){
  try{
    const x = new URL(u || location.href, location.href);
    const route = (x.hash||"").replace(/^#\/?/, "").split("/")[0] || "";
    return (x.origin + x.pathname + (route ? "#/"+route : "")).slice(0,300);
  }catch(e){ return ""; }
}
let clientErrorCount = 0;
function reportClientError(message, stack, url){
  if(clientErrorCount>=20) return;
  const sig = String(message||"").slice(0,200);
  if(!sig) return;
  let seen = [];
  try{ seen = JSON.parse(sessionStorage.getItem("magalim-reported-errors")||"[]"); }catch(e){}
  if(seen.includes(sig)) return;
  seen.push(sig);
  try{ sessionStorage.setItem("magalim-reported-errors", JSON.stringify(seen.slice(-30))); }catch(e){}
  clientErrorCount++;
  supabase.from("client_errors").insert({
    user_id: session ? session.user.id : null,
    message: sig,
    stack: stack ? String(stack).slice(0,4000) : null,
    url: sanitizeUrlForLog(url),
  }).then(()=>{}, ()=>{});
}
window.addEventListener("error", e=>{
  reportClientError(e.message, e.error && e.error.stack, location.href);
});
window.addEventListener("unhandledrejection", e=>{
  const reason = e.reason;
  reportClientError(reason && reason.message ? reason.message : String(reason), reason && reason.stack, location.href);
});

// App Essentials Phase 0F, Round 6 - תשתית אנליטיקס אמיתית: track() כותב ל-analytics_events
// (fire-and-forget, graceful אם migration טרם רצה). session_id נוצר פעם אחת ונשמר ל-sessionStorage
// (לא מזהה-משתמש - רק לקבץ אירועים מאותה טעינת-דף). מוחל רק על סט מצומצם ואמיתי של אירועים
// שכבר קורים בפועל באפליקציה, לא רשימה תיאורטית.
function getAnalyticsSessionId(){
  let sid = null;
  try{ sid = sessionStorage.getItem("magalim-session-id"); }catch(e){}
  if(!sid){
    sid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random().toString(36).slice(2));
    try{ sessionStorage.setItem("magalim-session-id", sid); }catch(e){}
  }
  return sid;
}
// מזהה אנונימי אקראי למכשיר (לא קשור למשתמש) - כדי לספור מבקרים ייחודיים גם בלי הרשמה.
function getVisitorId(){
  let vid = null;
  try{ vid = localStorage.getItem("magalim-visitor-id"); }catch(e){}
  if(!vid){
    vid = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())+Math.random().toString(36).slice(2));
    try{ localStorage.setItem("magalim-visitor-id", vid); }catch(e){}
  }
  return vid;
}
// סוג המכשיר והאם זו האפליקציה המותקנת - רק קטגוריה כללית (לא user-agent, לא מזהה), כדי
// שלוח הניהול ידע אם משתמשים בטלפון או במחשב, ובאפליקציה המותקנת או בדפדפן.
function devicePlatform(){
  const ua = navigator.userAgent || "";
  if(/android/i.test(ua)) return "android";
  if(/iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return "desktop";
}
function isStandaloneApp(){
  try{
    return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
      || document.referrer.startsWith("android-app://");
  }catch(e){ return false; }
}
function track(eventName, payload){
  supabase.from("analytics_events").insert({
    user_id: session ? session.user.id : null,
    session_id: getAnalyticsSessionId(),
    event_name: eventName,
    payload: payload || {},
  }).then(()=>{}, ()=>{});
}

/* ============ HELPERS ============ */
function $(id){ return document.getElementById(id); }

/* ============ נגישות לקורא מסך ============ */
// זו אפליקציית עמוד-אחד: החלפת מסך או הודעת שגיאה מחליפות DOM בלי טעינת עמוד,
// וקורא מסך לא מבחין בזה בכלל. הזרקת טקסט לאזור aria-live היא הדרך היחידה
// לספר למשתמש עיוור שמשהו קרה.
const VIEW_TITLES = { home:"בית", map:"מפה", board:"חברים", profile:"המסע שלי" };
let announceTimer = null;
function announce(message, urgent){
  const el = $(urgent ? "srAlert" : "srAnnouncer");
  if(!el || !message) return;
  // ריקון לפני הכתיבה: אותה הודעה פעמיים ברצף לא תוכרז שוב אם הטקסט לא השתנה
  el.textContent = "";
  clearTimeout(announceTimer);
  announceTimer = setTimeout(()=>{ el.textContent = message; }, 60);
}
// בלי העברת פוקוס הקורא נשאר על הכפתור שנלחץ וממשיך להקריא את המסך הקודם,
// שכבר אינו מוצג. preventScroll כי resetViewScroll כבר מטפל בגלילה.
function focusView(view){
  const el = $("view-" + view);
  if(el) el.focus({ preventScroll:true });
}
function toast(msg, action){
  const el = $("toast");
  el.innerHTML = `<span style="flex:1;">${msg}</span>`;
  if(action){
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = action.label;
    btn.style.cssText = "background:none;border:none;color:inherit;font-weight:800;text-decoration:underline;cursor:pointer;flex:none;padding:0;font-size:inherit;font-family:inherit;";
    btn.onclick = ()=>{ el.classList.remove("show"); clearTimeout(toast._t); action.onClick(); };
    el.appendChild(btn);
  }
  el.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(()=>el.classList.remove("show"), action ? 4500 : 3400);
  // ה-toast הוא ערוץ המשוב המרכזי, והוא ויזואלי בלבד. מוכרז דרך announce ולא
  // דרך aria-live על האלמנט עצמו, שאחרת שתי הכתיבות (הטקסט ואז כפתור הפעולה)
  // מוכרזות פעמיים. el.textContent מפשיט את ה-HTML שיכול להגיע ב-msg.
  announce(el.textContent + (action ? ". " + action.label : ""));
}
async function submitFeedback(type, textareaEl){
  const message = textareaEl.value.trim();
  if(!message){ toast("נא לכתוב כמה מילים לפני השליחה"); return; }
  try{
    const { error } = await supabase.from("feedback_submissions").insert({
      user_id: session ? session.user.id : null, type, message,
    });
    if(error) throw error;
    textareaEl.value = "";
    textareaEl.closest("div").classList.add("hidden");
    toast(type==="bug" ? "✓ תודה, הדיווח נשלח" : "✓ תודה על הרעיון!");
  }catch(err){
    console.error(err);
    toast("לא הצלחנו לשלוח כרגע. נסה שוב.");
  }
}
async function renderLocationPermStatus(){
  const el = $("locationPermStatus"); if(!el) return;
  // תמיד, לא רק במסלול שבו navigator.permissions קיים - אחרת הכפתור נשאר מוסתר
  // בדיוק בדפדפנים שבהם המיקום הידני הכי נחוץ
  const clearBtn = $("locationClearManualBtn");
  if(clearBtn) clearBtn.classList.toggle("hidden", !(userLoc && (userLoc.manual || userLoc.approx)));
  const liveToggle = $("liveTrackingToggle");
  if(liveToggle) liveToggle.checked = wantsLiveLocation();
  if(!navigator.permissions || !navigator.permissions.query){
    el.textContent = "לא ניתן לבדוק את מצב ההרשאה בדפדפן הזה.";
    el.style.color = "var(--text-muted)";
    return;
  }
  try{
    const status = await navigator.permissions.query({ name:"geolocation" });
    const labels = {
      granted: "✓ הרשאה פעילה",
      prompt: "עדיין לא התבקשה — תתבקשו כשתשתמשו בתכונה שדורשת מיקום",
      denied: "✕ חסומה — כדי לאפשר, יש לשנות את הרשאת המיקום עבור האתר בהגדרות הדפדפן/מכשיר",
    };
    el.textContent = labels[status.state] || status.state;
    el.style.color = status.state==="denied" ? "var(--danger)" : status.state==="granted" ? "var(--success)" : "var(--text-muted)";
    const help = $("locationDeniedHelp");
    if(help){
      // code 1 בזמן ש"ההרשאה עוד לא נשאלה" = החסימה היא מתחת לדפדפן, לא באתר
      const osBlocked = status.state==="prompt" && lastGeoError && lastGeoError.code===1;
      help.classList.toggle("hidden", !(status.state==="denied" || osBlocked));
      if(status.state==="denied") help.innerHTML = deniedHelpHtml();
      else if(osBlocked){
        help.innerHTML = osBlockHelpHtml();
        const openBtn = $("openInBrowserBtn");
        if(openBtn) openBtn.onclick = openInPlainBrowser;
      }
    }
  }catch(e){
    el.textContent = "לא ניתן לבדוק את מצב ההרשאה בדפדפן הזה.";
    el.style.color = "var(--text-muted)";
  }
}
// ‏getCurrentPosition עם enableHighAccuracy נופל בקלות ל-timeout על אנדרואיד בתוך מבנים:
// ה-GPS מנסה לנעול לוויינים ונכשל, גם כשהרשת/Wi-Fi היו נותנות מיקום טוב בהרבה ממספיק
// כדי לסמן נקודה על מפה. 8 שניות היו קצרות מדי, וכל שלושת מסלולי-האיתור הציגו את אותה
// הודעה ("יש לאשר גישה למיקום") לכל סוגי הכישלון - כלומר שלחו את המשתמש להגדרות
// הדפדפן גם כשההרשאה הייתה תקינה לגמרי והבעיה הייתה קליטה. עכשיו: ניסיון מדויק, ואם
// נגמר הזמן ניסיון שני גס ומהיר לפני שמוותרים, והודעה לפי סוג הכישלון בפועל.
const GEO_MESSAGES = {
  1: 'הגישה למיקום חסומה — יש לאפשר "מיקום" עבור האתר בהגדרות הדפדפן ולנסות שוב',
  2: "לא הצלחנו לקבל מיקום מהמכשיר — בדקו ששירותי המיקום (GPS) פעילים",
  3: "לוקח יותר מדי זמן לאתר מיקום — נסו שוב בחוץ או ליד חלון",
};
function geoErrorMessage(err){
  return (err && GEO_MESSAGES[err.code]) || "לא הצלחנו לאתר מיקום כרגע";
}
// נשמר כדי שמסך-האבחון יוכל להראות מה באמת קרה בפעם האחרונה. בלי זה כל מה שיש הוא
// "לא עובד", ואין דרך לדעת אם הדפדפן סירב, ה-GPS לא נעל, או שבכלל לא נשאלה שאלה.
let lastGeoError = null, lastGeoFix = null;
function noteGeoError(err){ lastGeoError = { code: err && err.code, message: err && err.message, at: Date.now() }; }
function noteGeoFix(pos){ lastGeoFix = { accuracy: pos.coords.accuracy, at: Date.now() }; }
// onOk מקבל את ה-position המקורי; userLoc מתעדכן כאן, כדי ששלושת המסלולים לא יעשו
// את זה כל אחד בדרכו. opts.preciseOnly מוותר על ניסיון-הגיבוי הגס ועל מיקום מהקאש -
// לאימות-קרבה של צ'ק-אין (1500 מ') מיקום גס או ישן הוא לא ראיה טובה מספיק.
function locateUser(onOk, onFail, opts){
  opts = opts || {};
  if(!navigator.geolocation){ onFail({ code:2 }); return; }
  const accept = pos=>{
    noteGeoFix(pos);
    userLoc = { lat:pos.coords.latitude, lon:pos.coords.longitude, accuracy:pos.coords.accuracy, at:Date.now() };
    saveLastLoc();
    onOk(pos);
  };
  const reject = err=>{ noteGeoError(err); onFail(err); };
  navigator.geolocation.getCurrentPosition(accept, err=>{
    if(opts.preciseOnly || err.code!==3){ reject(err); return; }
    navigator.geolocation.getCurrentPosition(accept, reject,
      { enableHighAccuracy:false, timeout:10000, maximumAge:300000 });
  }, { enableHighAccuracy:true, timeout:opts.preciseOnly?15000:12000, maximumAge:opts.preciseOnly?0:60000 });
}

// מעקב-מיקום חי. עד עכשיו היה כאן רק getCurrentPosition חד-פעמי: המשתמש היה צריך
// לדעת שקיים כפתור-כוונת בפינת המפה, ללחוץ עליו, ולחזור וללחוץ אחרי כל תזוזה - אחרת
// הנקודה נשארה קפואה במקום שבו הוא היה כשלחץ. עכשיו watchPosition מעדכן אותה ברציפות
// כל עוד המפה פתוחה.
//
// המעקב נעצר ביציאה מהמפה וכשהלשונית מוסתרת (watchPosition עם enableHighAccuracy מדליק
// את ה-GPS ומרוקן סוללה), וחוזר מעצמו בכניסה הבאה. ההעדפה נשמרת, וכשההרשאה כבר ניתנה
// המעקב מתחיל לבד - בלי לבקש הרשאה מחדש ובלי לחכות ללחיצה.
const LOC_WATCH_KEY = "magalim-loc-live";
let locWatchId = null;
let locTrackingOn = false;
function wantsLiveLocation(){
  try{ return localStorage.getItem(LOC_WATCH_KEY) === "1"; }catch(e){ return false; }
}
function setWantsLiveLocation(on){
  try{ localStorage.setItem(LOC_WATCH_KEY, on ? "1" : "0"); }catch(e){}
}
// כפתור-הכוונת הוא אייקון בלי תווית בפינה; title/aria-label לא נראים במגע, ומשתמש
// שחיפש "איפה מציגים את המיקום שלי" פשוט לא מצא אותו. בועה חד-פעמית מצביעה עליו
// כשההרשאה עוד לא ניתנה. לא מבקשים הרשאה מעצמנו בטעינה - זה חייב לבוא מלחיצה.
const LOC_HINT_KEY = "magalim-loc-hint";
function dismissLocateHint(){
  const el = $("locateHint"); if(el) el.classList.add("hidden");
  try{ localStorage.setItem(LOC_HINT_KEY, "1"); }catch(e){}
}
async function maybeShowLocateHint(){
  const el = $("locateHint"); if(!el || !navigator.geolocation) return;
  let seen = false;
  try{ seen = localStorage.getItem(LOC_HINT_KEY) === "1"; }catch(e){}
  if(seen || locTrackingOn || userLoc) return;
  if(navigator.permissions && navigator.permissions.query){
    try{
      const status = await navigator.permissions.query({ name:"geolocation" });
      if(status.state !== "prompt") return;
    }catch(e){}
  }
  el.classList.remove("hidden");
}
function setLocateBtnState(state){
  const btn = $("locateBtn"); if(!btn) return;
  btn.classList.toggle("busy", state==="locating");
  btn.classList.toggle("live", state==="live");
  const label = state==="live" ? "המיקום שלי — מעקב פעיל, לחצו למרכוז ורענון"
    : state==="locating" ? "מאתר מיקום..." : "הצג את המיקום שלי";
  btn.setAttribute("aria-label", label);
  btn.setAttribute("aria-pressed", String(state==="live"));
  btn.title = label;
}
function startLocationWatch(opts){
  opts = opts || {};
  if(!navigator.geolocation) return;
  locTrackingOn = true;
  if(locWatchId!=null) return;
  let firstFix = true;
  setLocateBtnState(userLoc ? "live" : "locating");
  locWatchId = navigator.geolocation.watchPosition(pos=>{
    noteGeoFix(pos);
    userLoc = { lat:pos.coords.latitude, lon:pos.coords.longitude, accuracy:pos.coords.accuracy, at:Date.now() };
    saveLastLoc();
    renderUserLocation();
    setLocateBtnState("live");
    if(firstFix){
      firstFix = false;
      if(opts.recenter && leafletMap) leafletMap.setView([userLoc.lat, userLoc.lon], Math.max(leafletMap.getZoom(), 12));
      if(opts.announce) toast("המיקום שלך מוצג על המפה");
      $("distHint").textContent = "המיקום שלך אותר — ניתן לסנן לפי מרחק נסיעה";
      syncFilterUI();
    }
  }, err=>{
    noteGeoError(err);
    // timeout/unavailable הם רעש רגיל תוך כדי מעקב - ה-watch ממשיך לנסות. רק סירוב
    // הרשאה הוא סופי, ורק אז מכבים ומודיעים.
    if(err.code===1){
      stopLocationWatch();
      setWantsLiveLocation(false);
      locTrackingOn = false;
      setLocateBtnState("off");
      explainGeoFailure(err).then(msg=> toast(msg, { label:"מה לעשות?", onClick:()=> openSettingsAtLocation() }));
    } else if(opts.announce && firstFix){
      firstFix = false;
      setLocateBtnState(userLoc ? "live" : "off");
      toast(geoErrorMessage(err));
    }
  }, { enableHighAccuracy:true, timeout:20000, maximumAge:5000 });
}
function stopLocationWatch(){
  if(locWatchId!=null){ navigator.geolocation.clearWatch(locWatchId); locWatchId = null; }
}
// נקרא בכל כניסה למפה: ממשיך מעקב שהמשתמש כבר ביקש, או מתחיל לבד אם ההרשאה כבר
// ניתנה בעבר (אין טעם להמתין ללחיצה על משהו שכבר אושר).
async function resumeLocationTracking(){
  if(!navigator.geolocation || locWatchId!=null) return;
  if(wantsLiveLocation()){ startLocationWatch(); return; }
  if(!navigator.permissions || !navigator.permissions.query) return;
  try{
    const status = await navigator.permissions.query({ name:"geolocation" });
    if(status.state === "granted"){ setWantsLiveLocation(true); startLocationWatch(); }
  }catch(e){}
}
// באג שדווח: הכפתור היה מתג, והמעקב מתחיל מעצמו בכניסה למפה - כך שהלחיצה הראשונה
// על "המיקום שלי" דווקא כיבתה אותו ("מעקב המיקום כובה"). גרוע מזה, הכיבוי גם ביטל
// את ההעדפה, כך שהמעקב לא חזר יותר, והנקודה נתקעה על המדידה הישנה שהוצגה בפתיחה.
// שני הסימפטומים היו תקלה אחת. עכשיו הכפתור עושה מה שכפתור-מיקום עושה בכל אפליקציית
// מפות: מאתר ומרכז. כיבוי המעקב עבר למתג ייעודי בהגדרות, שם הוא פעולה מכוונת.
function recenterOnUser(){
  if(!userLoc || !leafletMap) return;
  leafletMap.setView([userLoc.lat, userLoc.lon], Math.max(leafletMap.getZoom(), 12));
}
function handleLocateTap(){
  setWantsLiveLocation(true);
  if(!locTrackingOn || locWatchId==null){
    startLocationWatch({ recenter:true, announce:true });
    return;
  }
  // המעקב כבר רץ: מרכזים מיד על מה שיש, ובמקביל מבקשים מדידה טרייה - כי מה שמוצג
  // עשוי להיות המדידה ששוחזרה מהפעם הקודמת ולא המיקום הנוכחי
  recenterOnUser();
  setLocateBtnState("locating");
  locateUser(()=>{
    renderUserLocation();
    recenterOnUser();
    setLocateBtnState("live");
  }, err=>{
    setLocateBtnState(userLoc ? "live" : "off");
    explainGeoFailure(err).then(msg=> toast(msg, { label:"מה לעשות?", onClick:()=> openSettingsAtLocation() }));
  });
}
function setLiveTracking(on){
  setWantsLiveLocation(on);
  if(on){ startLocationWatch({ announce:true }); return; }
  stopLocationWatch();
  locTrackingOn = false;
  setLocateBtnState(userLoc ? "off" : "off");
  toast("מעקב המיקום כובה — הנקודה לא תתעדכן עד שתדליקו שוב");
}
document.addEventListener("visibilitychange", ()=>{
  if(document.hidden) stopLocationWatch();
  else if(locTrackingOn && currentView==="map") startLocationWatch();
});

// ---- אבחון מיקום + מיקום ידני ----
//
// אין דרך לאפליקציית-web לעקוף את הרשאת-המיקום של הדפדפן ולאשר מיקום "מבפנים" -
// ההרשאה נאכפת על-ידי הדפדפן ומערכת-ההפעלה, וכל כפתור באפליקציה יכול לכל היותר
// לפתוח את אותה בקשה עצמה. מה שכן אפשר, וזה מה שיש כאן:
//   1. להראות בדיוק מה מצב ההרשאה ומה הייתה השגיאה האחרונה, במקום לנחש
//   2. לתת הוראות-שחזור מדויקות כשההרשאה חסומה (אז הדפדפן כבר לא ישאל שוב לבד)
//   3. לאפשר לסמן מיקום ידנית על המפה, כדי שמי שה-GPS שלו לא עובד עדיין יוכל
//      להשתמש בסינון לפי מרחק וב"מה עושים היום". מיקום ידני מסומן ככזה ולעולם אינו
//      מתקבל כאימות-קרבה לצ'ק-אין - שם נדרשת מדידה טרייה מהמכשיר.
function inIframe(){ try{ return window.self !== window.top; }catch(e){ return true; } }
async function geoPermissionState(){
  if(!navigator.permissions || !navigator.permissions.query) return "unknown";
  try{ return (await navigator.permissions.query({ name:"geolocation" })).state; }
  catch(e){ return "unknown"; }
}
function ago(ts){
  if(!ts) return "—";
  const sec = Math.round((Date.now()-ts)/1000);
  return sec < 60 ? `לפני ${sec} שנ׳` : `לפני ${Math.round(sec/60)} דק׳`;
}
async function geoDiagnostics(){
  const lines = [
    "APP_VERSION: " + APP_VERSION,
    "secureContext: " + (window.isSecureContext ? "yes" : "NO (geolocation is blocked)"),
    "protocol: " + location.protocol,
    "geolocation API: " + (navigator.geolocation ? "present" : "MISSING"),
    "permission: " + await geoPermissionState(),
    "in iframe: " + (inIframe() ? "YES (needs allow=\"geolocation\")" : "no"),
    "display-mode: " + (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches ? "standalone (installed)" : "browser"),
    "online: " + (navigator.onLine ? "yes" : "no"),
    "live watch: " + (locWatchId!=null ? "running" : locTrackingOn ? "wanted, not running" : "off"),
    "userLoc: " + (userLoc ? `${userLoc.lat.toFixed(4)}, ${userLoc.lon.toFixed(4)} ${userLoc.manual ? "(manual)" : userLoc.approx ? "(network, approx)" : `±${Math.round(userLoc.accuracy||0)}m (gps)`}` : "none"),
    "last fix: " + (lastGeoFix ? `${ago(lastGeoFix.at)} ±${Math.round(lastGeoFix.accuracy||0)}m` : "never"),
    "last error: " + (lastGeoError ? `code ${lastGeoError.code} (${lastGeoError.message||""}) ${ago(lastGeoError.at)}` : "none"),
    "userAgent: " + navigator.userAgent,
  ];
  return lines.join("\n");
}
async function showLocationDiagnostics(){
  const box = $("locationDiag");
  box.textContent = await geoDiagnostics();
  box.classList.remove("hidden");
  $("locationCopyBtn").classList.remove("hidden");
}
function runLocationTest(){
  const box = $("locationDiag");
  box.classList.remove("hidden");
  $("locationCopyBtn").classList.remove("hidden");
  box.textContent = "בודק... (עד 15 שניות)";
  const started = Date.now();
  locateUser(pos=>{
    box.textContent = `OK after ${Date.now()-started}ms\n`
      + `lat ${pos.coords.latitude.toFixed(5)}, lon ${pos.coords.longitude.toFixed(5)}\n`
      + `accuracy ±${Math.round(pos.coords.accuracy)}m`;
    renderUserLocation();
    renderLocationPermStatus();
    toast("המיקום אותר — הנקודה מוצגת על המפה");
  }, async err=>{
    box.textContent = `FAILED after ${Date.now()-started}ms\ncode ${err && err.code} — ${await explainGeoFailure(err)}\n\n`
      + await geoDiagnostics();
    renderLocationPermStatus();
  });
}
// חתימה שראינו בפועל: getCurrentPosition נכשל תוך 5 מילישניות עם code 1
// ("User denied Geolocation") בזמן שה-Permissions API מדווח שההרשאה לאתר עדיין
// "prompt". כלומר אף אחד לא שאל את המשתמש - הדפדפן לא הספיק להציג בקשה, כי הבקשה
// נחסמה מתחתיו: הרשאת-המיקום של מערכת-ההפעלה לאפליקציה (או שירותי-המיקום של המכשיר
// עצמו) כבויה. זה נפוץ במיוחד באפליקציה מותקנת (WebAPK), שמקבלת חבילת-אנדרואיד
// משלה ועם זה הרשאות-ריצה משלה - נפרדות מאלה של הדפדפן.
//
// זה משנה את התשובה לגמרי: ההודעה "אפשרו מיקום לאתר בהגדרות הדפדפן" שולחת את
// המשתמש למקום שבו אין מה לתקן.
async function geoBlockScope(){
  const state = await geoPermissionState();
  if(state === "denied") return "site";
  if(state === "prompt") return "os";
  return "unknown";
}
async function explainGeoFailure(err){
  if(!err || err.code !== 1) return geoErrorMessage(err);
  return (await geoBlockScope()) === "os"
    ? "המכשיר חוסם מיקום עבור האפליקציה — צריך לאשר בהגדרות המכשיר, לא בדפדפן"
    : geoErrorMessage(err);
}
function osBlockHelpHtml(){
  const installed = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
  const appName = installed ? "מגלים" : "הדפדפן (Chrome)";
  return '<strong>הבקשה נחסמה מתחת לדפדפן, לא באתר.</strong> הדפדפן דיווח שההרשאה לאתר '
    + 'עדיין לא נשאלה, ובכל זאת הבקשה נדחתה מיד — כלומר שירותי-המיקום של המכשיר כבויים, '
    + 'או שהרשאת המיקום של האפליקציה עצמה לא ניתנה. כך מתקנים:'
    + "<ol>"
    + "<li>הגדרות המכשיר ← מיקום — לוודא שהוא דולק</li>"
    + `<li>הגדרות המכשיר ← אפליקציות ← <b>${appName}</b> ← הרשאות ← מיקום ← "אפשר"</li>`
    + (installed ? "<li>האפליקציה המותקנת מקבלת הרשאות-אנדרואיד משלה, נפרדות מאלה של Chrome — לכן צריך לאשר אותה בנפרד</li>"
                 : "")
    + "<li>לחזור לכאן וללחוץ שוב על \u0022בדיקת מיקום\u0022</li>"
    + "</ol>"
    + (installed ? '<b>בדיקה מהירה:</b> פתחו את האתר ב-Chrome רגיל (לא מהאייקון המותקן). '
                 + 'אם שם המיקום עובד — הבעיה היא בהרשאת-האנדרואיד של האפליקציה המותקנת.'
                 + '<div class="loc-actions"><button type="button" class="btn btn-outline btn-sm" id="openInBrowserBtn">פתיחה בדפדפן</button></div>' : "")
    + 'ובינתיים, אפשר לאתר לפי הרשת או לסמן ידנית על המפה, בכפתורים שלמעלה.';
}
function deniedHelpHtml(){
  const android = /Android/i.test(navigator.userAgent);
  const steps = android
    ? ["בשורת הכתובת של הדפדפן, לחצו על האייקון שמשמאל לכתובת (מנעול או סמל הגדרות)",
       'בחרו "הרשאות" או "Permissions", ואז "מיקום"',
       'שנו ל"אפשר" / "Allow"',
       "ודאו ששירותי המיקום של המכשיר דולקים (הגדרות ← מיקום)",
       "חזרו לכאן ולחצו על \u0022בדיקת מיקום\u0022"]
    : ["לחצו על אייקון המנעול/ההגדרות בשורת הכתובת",
       'שנו את הרשאת "מיקום" ל"אפשר"',
       "רעננו את הדף ולחצו על \u0022בדיקת מיקום\u0022"];
  return '<strong>הרשאת המיקום חסומה, ולכן הדפדפן כבר לא ישאל שוב מעצמו.</strong>'
    + ' אפליקציית-web לא יכולה לעקוף את זה מבפנים - ההרשאה נאכפת על-ידי הדפדפן. כך מחזירים אותה:'
    + "<ol>" + steps.map(x=>`<li>${x}</li>`).join("") + "</ol>"
    + 'אם אתם מעדיפים לא לאשר, אפשר לסמן מיקום ידנית על המפה בכפתור שלמעלה.';
}
// מהאפליקציה המותקנת, window.open עם _blank מוציא את הכתובת לדפדפן החיצוני. זו גם
// הבדיקה המפלה וגם מעקף מיידי: אם החסימה היא בהרשאת-האנדרואיד של האפליקציה המותקנת
// (חבילה נפרדת עם הרשאות-ריצה משלה), ב-Chrome עצמו המיקום עשוי לעבוד בלי שום שינוי
// בהגדרות. את ההרשאה עצמה שום קוד בדף לא יכול להעניק - היא נאכפת מחוץ לדפדפן.
function openInPlainBrowser(){
  window.open(location.origin + location.pathname + "#/map", "_blank", "noopener");
}
// קיצור מההודעה אל ההסבר המלא - בלעדיו המשתמש מקבל שורה אחת בלי מה לעשות איתה
function openSettingsAtLocation(){
  openSheet("settingsSheet","settingsScrim");
  renderLocationPermStatus();
  setTimeout(()=>{ const el = $("locationPermStatus"); if(el && el.scrollIntoView) el.scrollIntoView({ block:"start", behavior:"smooth" }); }, 80);
}
// --- מיקום מקורב לפי הרשת ---
//
// למה זה קיים בכלל: הדפדפן חושף בדיוק ממשק-מיקום אחד, navigator.geolocation, והוא
// זה שחסום. שילוש לפי Wi-Fi/אנטנות סלולריות אינו נגיש בנפרד - הוא מסופק דרך אותו
// ממשק עצמו. כלומר כשההרשאה חסומה, לא נשאר בדפדפן שום מקור-מיקום. מה שכן אפשר הוא
// לשאול שירות חיצוני "מאיפה הבקשה הזו הגיעה" לפי כתובת ה-IP.
//
// זה מקורב: ברמת עיר, ועל רשת סלולרית הוא עלול להצביע על שער-היציאה של המפעיל ולא
// על המשתמש - לפעמים עשרות קילומטרים משם. מספיק לסינון "יעדים עד 50 ק\"מ" ולהערכת
// זמן-נסיעה, לא מספיק ליותר מזה.
//
// יזום על-ידי המשתמש בלבד, לעולם לא אוטומטי: הבקשה חושפת את כתובת ה-IP לשירות
// החיצוני, וזו לא החלטה שנכון לקבל בשבילו בשקט. לשני הספקים יש CORS ואין צורך
// במפתח; אם הראשון נופל מנסים את השני, ואם שניהם נופלים נשארים עם הסימון הידני.
const IP_LOCATION_PROVIDERS = [
  { url:"https://ipwho.is/", parse: d => (d && d.success!==false && d.latitude!=null) ? { lat:d.latitude, lon:d.longitude, city:d.city } : null },
  { url:"https://ipapi.co/json/", parse: d => (d && !d.error && d.latitude!=null) ? { lat:d.latitude, lon:d.longitude, city:d.city } : null },
];
const APPROX_RADIUS_M = 15000;  // רדיוס-אי-ודאות מוצג. לא מדידה - הערכה שמרנית לרמת-עיר
async function fetchApproxLocation(){
  for(const provider of IP_LOCATION_PROVIDERS){
    try{
      const ctrl = new AbortController();
      const t = setTimeout(()=> ctrl.abort(), 6000);
      const res = await fetch(provider.url, { signal: ctrl.signal, cache:"no-store" });
      clearTimeout(t);
      if(!res.ok) continue;
      const parsed = provider.parse(await res.json());
      if(parsed) return parsed;
    }catch(e){ /* ספק נפל - ננסה את הבא */ }
  }
  return null;
}
async function useApproxLocation(){
  const btn = $("locationApproxBtn");
  setBtnLoading(btn, true, "מאתר...");
  const found = await fetchApproxLocation();
  setBtnLoading(btn, false);
  if(!found){
    toast("לא הצלחנו לאתר גם לפי הרשת — אפשר לסמן ידנית על המפה");
    return;
  }
  userLoc = { lat:found.lat, lon:found.lon, approx:true, accuracy:APPROX_RADIUS_M, at:Date.now() };
  saveLastLoc();
  renderUserLocation();
  syncFilterUI();
  $("distHint").textContent = "מיקום מקורב לפי הרשת — ניתן לסנן לפי מרחק נסיעה";
  renderLocationPermStatus();
  toast(found.city ? `מיקום מקורב נקבע (${found.city}). לצ׳ק-אין עדיין נדרש GPS אמיתי.`
                   : "מיקום מקורב נקבע. לצ׳ק-אין עדיין נדרש GPS אמיתי.");
}
// --- מיקום ידני ---
let pickingLocation = false;
function startManualLocationPick(){
  pickingLocation = true;
  $("mapWrap").classList.add("picking-location");
  $("manualLocBar").classList.remove("hidden");
  closeSheet("settingsSheet","settingsScrim");
  navigate("#/map");
}
function cancelManualLocationPick(){
  pickingLocation = false;
  const wrap = $("mapWrap"); if(wrap) wrap.classList.remove("picking-location");
  const bar = $("manualLocBar"); if(bar) bar.classList.add("hidden");
}
function setManualLocation(lat, lon){
  cancelManualLocationPick();
  userLoc = { lat, lon, manual:true, at:Date.now() };
  saveLastLoc();
  renderUserLocation();
  syncFilterUI();
  $("distHint").textContent = "מיקום ידני נקבע — ניתן לסנן לפי מרחק נסיעה";
  renderLocationPermStatus();
  toast("המיקום הידני נקבע. לצ׳ק-אין עדיין נדרש GPS אמיתי.");
}
function clearManualLocation(){
  if(!userLoc || !(userLoc.manual || userLoc.approx)) return;
  userLoc = null;
  try{ localStorage.removeItem(LAST_LOC_KEY); }catch(e){}
  renderUserLocation();
  renderLocationPermStatus();
  toast("המיקום הידני נמחק");
}

let retryHandlers = {}, retryHandlerSeq = 0;
function errorStateHtml(message, retryFn){
  const id = "r"+(retryHandlerSeq++);
  retryHandlers[id] = retryFn;
  // שגיאה אינה "כותרת": אייקון אזהרה בעיגול חם, הודעה בגופן הממשק ופעולה אחת - שפה אחת עם המצבים הריקים
  return `<div class="empty-state error-state" role="alert"><div class="empty-icon">${uiIcon("warning",24)}</div><div class="error-msg">${message}</div><div class="empty-sub">ייתכן שהחיבור לרשת חלש. הנתונים שלכם שמורים.</div><button class="btn btn-outline empty-cta" data-retry="${id}" type="button">נסו שוב</button></div>`;
}
document.addEventListener("click", e=>{
  const btn = e.target.closest("[data-retry]");
  if(btn && retryHandlers[btn.dataset.retry]) retryHandlers[btn.dataset.retry]();
});
let reportSheetState = { reason:null, onSubmit:null };
function openReportSheet(title, reasons, onSubmit){
  reportSheetState = { reason:null, onSubmit };
  $("reportSheetTitle").textContent = title;
  $("reportMessageText").value = "";
  $("reportReasonChips").innerHTML = reasons.map(r=>`<button type="button" class="chip" data-reason="${r.id}">${r.label}</button>`).join("");
  $("reportReasonChips").querySelectorAll(".chip").forEach(chip=>{
    chip.onclick = ()=>{
      reportSheetState.reason = chip.dataset.reason;
      $("reportReasonChips").querySelectorAll(".chip").forEach(c=> c.classList.toggle("active", c===chip));
    };
  });
  openSheet("reportSheet","reportScrim");
}
const USER_REPORT_REASONS = [
  { id:"behavior", label:"התנהגות לא הולמת" },
  { id:"content", label:"תוכן פוגעני" },
  { id:"spam", label:"ספאם" },
  { id:"impersonation", label:"התחזות" },
  { id:"other", label:"אחר" },
];
const PLACE_REPORT_REASONS = [
  { id:"closed", label:"המקום סגור" },
  { id:"location", label:"המיקום במפה לא מדויק" },
  { id:"hours", label:"שעות פתיחה שגויות" },
  { id:"price", label:"מחיר לא נכון" },
  { id:"access", label:"המסלול/הגישה השתנו" },
  { id:"photo", label:"התמונה אינה נכונה" },
  { id:"other", label:"מידע אחר" },
];
// דיווח על תמונה של משתמש אחר: נשמר ב-place_corrections, ולכן מופיע בלוח הניהול ליד דיווחי הטעות
const PHOTO_REPORT_REASONS = [
  { id:"photo_offensive", label:"תמונה פוגעת או לא הולמת" },
  { id:"photo_privacy", label:"מופיעים בה אנשים בלי הסכמה" },
  { id:"photo_rights", label:"הפרת זכויות יוצרים" },
  { id:"photo_wrong", label:"זו לא תמונה של המקום" },
  { id:"photo_other", label:"אחר" },
];
let confirmResolve = null;
function confirmAction({ title, message, confirmLabel="אישור", cancelLabel="ביטול", destructive=false }){
  return new Promise(resolve=>{
    confirmResolve = resolve;
    $("confirmTitle").textContent = title;
    $("confirmMessage").textContent = message;
    $("confirmOkBtn").textContent = confirmLabel;
    $("confirmOkBtn").className = "btn btn-block "+(destructive ? "btn-danger" : "btn-primary");
    $("confirmCancelBtn").textContent = cancelLabel;
    openSheet("confirmSheet","confirmScrim", ()=>{
      closeSheet("confirmSheet","confirmScrim");
      const r = confirmResolve; confirmResolve = null; r && r(false);
    });
  });
}
function animateXpCount(el, target){
  if(!el) return;
  const start = performance.now();
  const dur = 650;
  function tick(now){
    const t = Math.min(1, (now-start)/dur);
    const val = Math.round(target*(1-Math.pow(1-t,3)));
    el.textContent = "+"+val.toLocaleString()+" נקודות";
    if(t<1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
// steps: [{photoUrl, icon, title, xp, sub, region, confetti}] - מוצגים ברצף אחד, קליק מקדם/סוגר.
// זה מחליף את הרצף הקודם של celebrate()+toast()ים מדורגים נפרדים לכל תג/רמה - עכשיו הכל
// באותו overlay אחד, קצר ואפשר לדלג עליו בהקשה בכל שלב.
function celebrate(steps){
  if(!steps || !steps.length) return;
  const overlay = $("celebrateOverlay");
  const card = $("celebrateCard");
  const reducedMotion = prefersReducedMotion();
  let i = 0;
  const dismiss = ()=>{
    overlay.classList.remove("show");
    setTimeout(()=> overlay.classList.add("hidden"), 220);
    overlay.onclick = null;
  };
  const renderStep = ()=>{
    const s = steps[i];
    // stampId מרנדר את החותמת עצמה נחתמת - אותו רכיב בדיוק שמופיע באוסף החותמות,
    // כדי שהרגע שבו זוכים בה נראה כמו הפריט שנוסף לאוסף ולא כמו אייקון אחר לגמרי.
    const hero = s.photoUrl
      ? `<div class="celebrate-hero"><img src="${safeUrl(s.photoUrl)}" alt=""></div>`
      : s.stampId
        ? `<div class="celebrate-stamp${s.metal?" metal-"+s.metal:""}"><div class="stamp-face">${stampGlyph(badgeGlyphName(s.stampId), 44)}</div></div>`
        : s.levelIndex!=null
          ? `<div class="celebrate-level"><div class="stamp-face">${stampGlyph(levelGlyphName(s.levelIndex), 44)}</div></div>`
          : s.icon ? `<div class="celebrate-icon"><div class="stamp-face">${uiIcon(s.icon,44)}</div></div>` : "";
    // a.link = כפתור-טקסט קטן מתחת לשורה (למשל "דלג"), לא עוד כפתור באותה שורה צפופה
    const actionBtn = (a,ai)=> `<button type="button" class="${a.link ? "celebrate-link" : "btn "+(a.primary?"btn-primary":"btn-outline")}" data-action-i="${ai}">${a.label}</button>`;
    const actionsHtml = s.actions
      ? `<div class="celebrate-actions${s.stackActions?" stacked":""}">${s.actions.map((a,ai)=> a.link ? "" : actionBtn(a,ai)).join("")}</div>`
        + s.actions.map((a,ai)=> a.link ? actionBtn(a,ai) : "").join("")
      : "";
    // Gamification Overhaul, Phase 3 - שדות חדשים ואופציונליים (subtitle/tag/totalLine/
    // progress) על אותו celebrate() הקיים - לא מודל חדש. subtitle/tag משמשים גם לשם-היעד+
    // תג-קושי בכרטיס-הכיבוש הראשי וגם לרמה+שם-רמה בכרטיס עליית-הרמה (אותם primitives, שני
    // הקשרים). progress מרנדר פס-התקדמות-לרמה-הבאה בדיוק כמו בפרופיל (reuse .bar/.bar>i).
    const progressHtml = s.progress ? `
      <div class="celebrate-progress">
        <div class="celebrate-progress-top"><span class="lvl">${s.progress.levelLabel}</span><span class="num">${s.progress.isMax ? "רמה מקסימלית" : s.progress.current.toLocaleString()+" / "+s.progress.total.toLocaleString()}</span></div>
        <div class="bar"><i style="width:${s.progress.pct}%"></i></div>
        <div class="celebrate-progress-hint">${s.progress.hint}</div>
      </div>` : "";
    const nextBtn = s.actions ? "" : `<div class="celebrate-actions"><button type="button" class="btn btn-primary" data-celebrate-next>${i===steps.length-1 ? "סיום" : "המשך"}</button></div>`;
    // חותמת-דואר עם התאריך בראש הכרטיס: רגע ההצלחה נרשם כמו עמוד בדרכון
    const postmark = (s.xp!=null || s.stampId || s.levelIndex!=null)
      ? `<div class="celebrate-postmark" aria-hidden="true">${new Date().toLocaleDateString("he-IL",{day:"2-digit",month:"2-digit",year:"numeric"})} · מגלים</div>` : "";
    card.innerHTML = hero
      + (s.photoUrl ? "" : postmark)
      + `<h2>${s.title}</h2>`
      + (s.subtitle ? `<div class="celebrate-subtitle">${s.subtitle}</div>` : "")
      + (s.tag ? `<div class="celebrate-tag">${s.tag}</div>` : "")
      + (s.xp!=null ? `<div class="celebrate-xp" id="celebrateXpNum">+0 נקודות</div>` : "")
      + (s.sub ? `<div class="celebrate-bonus">${s.sub}</div>` : "")
      + (s.totalLine ? `<div class="celebrate-total">${s.totalLine}</div>` : "")
      + (s.region ? `<div class="celebrate-region">${s.region}</div>` : "")
      + progressHtml
      + actionsHtml
      + nextBtn;
    if(s.xp!=null) animateXpCount($("celebrateXpNum"), s.xp);
    if(s.haptic) haptic(s.haptic);
    if(s.confetti && !reducedMotion && window.confetti){
      window.confetti({ particleCount:60, spread:65, origin:{y:0.35}, scalar:0.9, ticks:150 });
    }
    if(s.actions){
      // a.continueAfter: הפעולה לא סוגרת את כל החגיגה אלא ממשיכה לכרטיס הבא (חותמת/רמה/היעד הבא)
      card.querySelectorAll("[data-action-i]").forEach(btn=>{
        btn.onclick = (e)=>{
          e.stopPropagation();
          const a = s.actions[Number(btn.dataset.actionI)];
          a.onClick();
          if(a.continueAfter) advance(); else dismiss();
        };
      });
      // מיקוד בכפתור הראשון - כדי ש-VoiceOver/מקלדת יגיעו לשאלה ולא יישארו מאחורי השכבה
    }
    const next = card.querySelector("[data-celebrate-next]");
    if(next) next.onclick = e=>{ e.stopPropagation(); advance(); };
    const first = card.querySelector("[data-action-i]") || next;
    if(first) setTimeout(()=> first.focus({ preventScroll:true }), 60);
    // אין מעבר אוטומטי: כרטיס שנעלם אחרי שתי שניות לא נותן זמן לקרוא את הניקוד ולענות.
  };
  const advance = ()=>{
    i++;
    if(i>=steps.length){ dismiss(); return; }
    renderStep();
  };
  overlay.classList.remove("hidden");
  overlay.offsetHeight; // force reflow so the class below actually transitions
  overlay.classList.add("show");
  overlay.onclick = advance;
  renderStep();
}
async function shareLink(url, title, text){
  if(navigator.share){
    try{ await navigator.share({ title, text, url }); track("share_used"); return; }catch(e){ if(e.name==="AbortError") return; }
  }
  try{ await navigator.clipboard.writeText(url); toast("הקישור הועתק — אפשר להדביק ולשלוח!"); track("share_used"); }
  catch(e){ toast("הקישור: "+url); }
}
function haversine(lat1,lon1,lat2,lon2){
  const R=6371, toRad=d=>d*Math.PI/180;
  const dLat=toRad(lat2-lat1), dLon=toRad(lon2-lon1);
  const a=Math.sin(dLat/2)**2 + Math.cos(toRad(lat1))*Math.cos(toRad(lat2))*Math.sin(dLon/2)**2;
  return R*2*Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
}
// הערכת זמן נסיעה גסה ממרחק אווירי - קבוע מהירות ממוצע מוצהר כמשוער, לא נתון אמיתי מ-API ניווט
const EST_DRIVE_KMH = 55;
function estimateDriveMinutes(km){ return Math.max(1, Math.round(km/EST_DRIVE_KMH*60)); }
function kmForDriveMinutes(min){ return Math.round(min/60*EST_DRIVE_KMH); }

/* ============ WAZE NAVIGATION (shared) ============ */
// אותו מקור קואורדינטות בדיוק כמו ה-marker במפה (L.marker([l.lat,l.lon]) ב-renderMap) -
// כל קורא כאן מקבל landmark מ-lmById, כך שאין אפשרות לסטייה בין הסמן לניווט.
// אייקון ה-Waze הרשמי (simple-icons, monochrome via currentColor - לא הכחול של Waze עצמו,
// כדי שהכפתור יישאר בשפה הגרפית של האפליקציה ולא "ישתלט" ויזואלית).
const WAZE_ICON_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M13.218 0C9.915 0 6.835 1.49 4.723 4.148c-1.515 1.913-2.31 4.272-2.31 6.706v1.739c0 .894-.62 1.738-1.862 1.813-.298.025-.547.224-.547.522-.05.82.82 2.31 2.012 3.502.82.844 1.788 1.515 2.832 2.036a3 3 0 0 0 2.955 3.528 2.966 2.966 0 0 0 2.931-2.385h2.509c.323 1.689 2.086 2.856 3.974 2.21 1.64-.546 2.36-2.409 1.763-3.924a12.84 12.84 0 0 0 1.838-1.465 10.73 10.73 0 0 0 3.18-7.65c0-2.882-1.118-5.589-3.155-7.625A10.899 10.899 0 0 0 13.218 0zm0 1.217c2.558 0 4.967.994 6.78 2.807a9.525 9.525 0 0 1 2.807 6.78A9.526 9.526 0 0 1 20 17.585a9.647 9.647 0 0 1-6.78 2.807h-2.46a3.008 3.008 0 0 0-2.93-2.41 3.03 3.03 0 0 0-2.534 1.367v.024a8.945 8.945 0 0 1-2.41-1.788c-.844-.844-1.316-1.614-1.515-2.11a2.858 2.858 0 0 0 1.441-.846 2.959 2.959 0 0 0 .795-2.036v-1.789c0-2.11.696-4.197 2.012-5.861 1.863-2.385 4.62-3.726 7.6-3.726zm-2.41 5.986a1.192 1.192 0 0 0-1.191 1.192 1.192 1.192 0 0 0 1.192 1.193A1.192 1.192 0 0 0 12 8.395a1.192 1.192 0 0 0-1.192-1.192zm7.204 0a1.192 1.192 0 0 0-1.192 1.192 1.192 1.192 0 0 0 1.192 1.193 1.192 1.192 0 0 0 1.192-1.193 1.192 1.192 0 0 0-1.192-1.192zm-7.377 4.769a.596.596 0 0 0-.546.845 4.813 4.813 0 0 0 4.346 2.757 4.77 4.77 0 0 0 4.347-2.757.596.596 0 0 0-.547-.845h-.025a.561.561 0 0 0-.521.348 3.59 3.59 0 0 1-3.254 2.061 3.591 3.591 0 0 1-3.254-2.061.64.64 0 0 0-.546-.348z"/></svg>';
function openWazeNavigation(latitude, longitude, destinationName){
  // חיפוש לפי שם היעד (q) - כך Waze מנווט לנקודה הרשמית שלו עבור המקום ולא לקואורדינטה גולמית.
  // ll משמש רק להטיית החיפוש לאזור הנכון (שמות כמו "יער ..." חוזרים בהרבה מקומות), וגם כגיבוי אם אין שם.
  const q = destinationName ? `q=${encodeURIComponent(destinationName)}&` : "";
  window.open(`https://waze.com/ul?${q}ll=${latitude},${longitude}&navigate=yes`, "_blank", "noopener");
}
function wireWazeButton(btn, l){
  if(!btn || !l) return;
  const label = "נווט ל"+l.name+" באמצעות Waze";
  btn.innerHTML = WAZE_ICON_SVG;
  btn.setAttribute("aria-label", label);
  btn.title = label;
  btn.onclick = (e)=>{ e.stopPropagation(); track("navigation_started", { landmark_id: l.id }); openWazeNavigation(l.lat, l.lon, l.name); };
}
function friendlyAuthError(msg){
  if(!msg) return "משהו השתבש. נסו שוב.";
  if(/Invalid login credentials/i.test(msg)) return "אימייל או סיסמה שגויים.";
  if(/User already registered/i.test(msg)) return "כבר יש חשבון עם האימייל הזה — נסו להתחבר.";
  if(/Password should be at least/i.test(msg)) return "הסיסמה חייבת להכיל לפחות 6 תווים.";
  if(/Unable to validate email/i.test(msg)) return "כתובת האימייל לא תקינה.";
  if(/registration_disabled/i.test(msg)) return "ההרשמה סגורה כרגע.";
  if(/registration_full/i.test(msg)) return "הגענו כרגע למכסת המשתמשים של גרסת הבטא. נסו שוב מאוחר יותר.";
  if(/invite_required/i.test(msg)) return "כרגע אפשר להירשם רק עם קישור הזמנה תקף.";
  if(/provider is not enabled/i.test(msg)) return "ההתחברות עם השירות הזה עוד לא זמינה. נסו עם אימייל וסיסמה.";
  return msg;
}

/* ============ AUTH ============ */
let authMode = "login";
$("tabLogin").onclick = ()=>{ setAuthMode("login"); showAuthTabs(); };
$("tabSignup").onclick = async ()=>{
  setAuthMode("signup");
  showAuthTabs();
  if(sessionStorage.getItem("pendingInviteCode")) return; // יש קישור הזמנה בהמתנה — מדלגים על הבדיקה, ה-trigger באמת יאמת את זה
  const gate = await checkRegistrationGate();
  if(!gate.open) showWaitlistView(gate.reason);
};

/* ============ WAITLIST (Phase 8) ============ */
async function checkRegistrationGate(){
  try{
    const { data, error } = await supabase.rpc("get_registration_status");
    if(error || !data) return { open:true };
    if(!data.registration_enabled) return { open:false, reason:"disabled" };
    if(data.is_full) return { open:false, reason:"full" };
    if(data.invite_only) return { open:false, reason:"invite_only" };
    return { open:true };
  }catch(err){ return { open:true }; }
}
const WAITLIST_COPY = {
  full: { title:"הגענו כרגע למכסת המשתמשים של גרסת הבטא", sub:"אנחנו פותחים מקומות חדשים בהדרגה כדי לוודא שהחוויה נשארת מהירה ואיכותית.\nרוצים שנעדכן אתכם כשייפתח מקום?" },
  disabled: { title:"ההרשמה סגורה כרגע", sub:"אנחנו עדיין לא פתוחים לציבור הרחב.\nרוצים שנעדכן אתכם כשההרשמה תיפתח?" },
  invite_only: { title:"ההרשמה כרגע פתוחה רק בהזמנה", sub:"בשלב הזה אפשר להצטרף רק עם קישור הזמנה מחבר.\nרוצים שנעדכן אתכם כשההרשמה תיפתח לכולם?" },
};
function showWaitlistView(reason){
  const copy = WAITLIST_COPY[reason] || WAITLIST_COPY.full;
  $("waitlistTitle").textContent = copy.title;
  $("waitlistSub").textContent = copy.sub;
  $("waitlistError").classList.remove("show");
  $("waitlistNote").classList.remove("show");
  showAuthView("waitlist");
}
function showAuthTabs(){
  $("oauthRow").classList.remove("hidden");
  $("oauthDivider").classList.remove("hidden");
  $("authForm").classList.remove("hidden");
  showAuthView("form");
}
/* ============ AUTH VIEWS (§1-§5) ============ */
// שכבת-תצוגה בלבד מעל מנגנון ה-auth הקיים: אותו authMode, אותו authForm, אותם handlers
// של Google/Facebook/שחזור-סיסמה/רשימת-המתנה. רק הניווט בין המסכים הוא חדש.
const AUTH_VIEWS = { welcome:"authViewWelcome", form:"authViewForm", reset:"resetPasswordForm", waitlist:"waitlistView" };
let authView = "form";
function showAuthView(name){
  authView = name;
  Object.entries(AUTH_VIEWS).forEach(([k,id])=> $(id).classList.toggle("hidden", k!==name));
  // "חזרה" רלוונטי רק כשהגענו לטופס ממסך ה-Welcome
  $("authBackBtn").classList.toggle("hidden", name!=="form" || !authCameFromWelcome);
}
let authCameFromWelcome = false;
function setAuthMode(mode){
  authMode = mode;
  const signup = mode==="signup";
  // אורח שנעצר בפעולה רואה למה הגיע לכאן (authGateTitle), ולא "טוב לראות אתכם שוב":
  // לא ידוע אם יש לו חשבון. שורת ההסבר תואמת למצב הטופס, גם אחרי מעבר התחברות/הרשמה.
  $("authTitle").textContent = authGateTitle || (signup ? "יוצאים לדרך" : "טוב לראות אתכם שוב");
  $("authIntroText").textContent = authGateMessage
    || (authGateTitle && (signup ? "צרו חשבון בחינם כדי להמשיך" : "התחברו כדי להמשיך, או הירשמו בחינם"))
    || (signup ? "צרו חשבון והתחילו לגלות את ישראל" : "התחברו כדי להמשיך במסע");
  $("authSubmit").textContent = signup ? "יצירת חשבון" : "התחברות";
  $("nameField").classList.toggle("hidden", !signup);
  $("forgotPasswordLink").classList.toggle("hidden", signup);
  $("oauthDividerText").textContent = signup ? "או המשיכו עם" : "או התחברו עם";
  $("authSwitchText").textContent = signup ? "כבר יש לכם חשבון?" : "עדיין אין לכם חשבון?";
  $("authSwitchBtn").textContent = signup ? "התחברו" : "הירשמו";
  $("authPassword").setAttribute("autocomplete", signup ? "new-password" : "current-password");
  $("tabLogin").classList.toggle("active", !signup);
  $("tabSignup").classList.toggle("active", signup);
  clearAuthErrors();
}
function clearAuthErrors(){
  $("authError").classList.remove("show");
  $("authNote").classList.remove("show");
  ["authName","authEmail","authPassword"].forEach(id=>{
    $(id).classList.remove("invalid");
    const err = $(id+"Err"); if(err) err.classList.remove("show");
  });
}
function setFieldError(id, message){
  const field = $(id), err = $(id+"Err");
  field.classList.add("invalid");
  field.setAttribute("aria-invalid","true");
  if(err){ err.innerHTML = uiIcon("flame",13)+"<span>"+message+"</span>"; err.classList.add("show"); }
}
// ולידציה בצד הלקוח רק למה שאפשר לבדוק בוודאות. דרישת הסיסמה נלקחת מה-minlength שכבר
// מוגדר בשדה (6) - לא ממציאים כללים שהשרת לא אוכף.
function validateAuthForm(){
  clearAuthErrors();
  let ok = true;
  const name = $("authName").value.trim();
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  if(authMode==="signup" && !name){ setFieldError("authName","צריך שם כדי שנדע איך לפנות אליכם"); ok = false; }
  if(!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ setFieldError("authEmail","כתובת האימייל לא נראית תקינה"); ok = false; }
  const minLen = Number($("authPassword").getAttribute("minlength")) || 6;
  if(!password || password.length < minLen){ setFieldError("authPassword","הסיסמה צריכה להכיל לפחות "+minLen+" תווים"); ok = false; }
  if(!ok){ const first = document.querySelector(".text-input.invalid"); if(first) first.focus(); }
  return ok;
}
function setBtnLoading(btn, loading, label){
  if(!btn) return;
  if(loading){ btn.dataset.label = btn.textContent; btn.textContent = label || btn.textContent; btn.classList.add("is-loading"); btn.disabled = true; }
  else { if(btn.dataset.label) btn.textContent = btn.dataset.label; btn.classList.remove("is-loading"); btn.disabled = false; }
}
const EYE_OPEN = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3.2"/></svg>';
const EYE_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l16 16"/><path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.4 4.1M6.4 7.9A16.6 16.6 0 0 0 2.5 12S6 18.5 12 18.5c1 0 1.9-.2 2.7-.5"/></svg>';
function wireAuthViews(){
  $("authPasswordEye").innerHTML = EYE_OPEN;
  $("authPasswordEye").onclick = ()=>{
    const input = $("authPassword");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    $("authPasswordEye").innerHTML = show ? EYE_OFF : EYE_OPEN;
    $("authPasswordEye").setAttribute("aria-pressed", show ? "true" : "false");
    $("authPasswordEye").setAttribute("aria-label", show ? "הסתרת הסיסמה" : "הצגת הסיסמה");
  };
  $("welcomeStartBtn").onclick = ()=>{ authCameFromWelcome = true; $("tabSignup").click(); };
  $("welcomeLoginBtn").onclick = ()=>{ authCameFromWelcome = true; setAuthMode("login"); showAuthTabs(); };
  // מצב אורח נשמר בכוונה: כל האפליקציה בנויה סביב requireAuth, והמפה/הבית ניתנים לגלישה
  // בלי חשבון. הבחירה נזכרת כדי שלא נחסום את אותו משתמש שוב בכל פתיחה.
  $("welcomeGuestBtn").onclick = ()=>{
    try{ localStorage.setItem(GUEST_CHOICE_KEY, "1"); }catch(e){}
    closeAuthSheet();
  };
  $("authBackBtn").onclick = ()=>{ authCameFromWelcome = false; showAuthView("welcome"); };
  $("authSwitchBtn").onclick = ()=>{
    if(authMode==="signup"){ setAuthMode("login"); showAuthTabs(); }
    else $("tabSignup").click();
  };
  ["authName","authEmail","authPassword"].forEach(id=>{
    $(id).addEventListener("input", ()=>{
      $(id).classList.remove("invalid");
      $(id).removeAttribute("aria-invalid");
      const err = $(id+"Err"); if(err) err.classList.remove("show");
    });
  });
}
const GUEST_CHOICE_KEY = "magalim-guest-choice-v1";
const DEFAULT_PROFILE_NAME = "מטייל/ת חדש/ה";
// §7 - אם אחרי הרשמה (בעיקר דרך Google/Facebook) לא קיבלנו שם אמיתי, מבקשים אותו פעם אחת
// דרך מסך עריכת-הפרופיל הקיים, במקום להשאיר "מטייל/ת חדש/ה" כשם התצוגה לנצח.
let namePromptShown = false;
function maybePromptForName(){
  if(namePromptShown || !session || !myProfile) return;
  if(myProfile.name && myProfile.name !== DEFAULT_PROFILE_NAME) return;
  namePromptShown = true;
  openEditProfile();
  toast("איך לקרוא לכם? הוסיפו שם כדי שחברים יזהו אתכם");
}
// מבקשים מיקום והתראות פעם אחת, בהתחברות הראשונה למכשיר הזה - כדי שמי שלא מגיע
// לבד להגדרות עדיין ייהנה מהתכונות. דגל ב-localStorage (לא namePromptShown-style,
// כי זה צריך לשרוד רענון עמוד) מבטיח שזה קורה פעם אחת בלבד לנצח, בין אם המשתמש
// אישר, דחה, או פשוט התעלם מהדיאלוג - ההפעלה הידנית מההגדרות תמיד נשארת זמינה.
const PERMISSIONS_PROMPT_KEY = "magalim-permissions-prompted-v1";
async function maybePromptForPermissionsOnLogin(){
  if(!session) return;
  try{ if(localStorage.getItem(PERMISSIONS_PROMPT_KEY)) return; }catch(e){}
  try{ localStorage.setItem(PERMISSIONS_PROMPT_KEY, "1"); }catch(e){}
  if(navigator.geolocation){
    await new Promise(resolve=> locateUser(resolve, resolve));
  }
  if(pushSupported() && Notification.permission==="default"){
    await enablePush();
  }
}
// מסך הפתיחה מוצג רק אחרי שידוע שאין session (§8), ורק למי שלא בחר כבר להמשיך כאורח.
function maybeShowWelcome(){
  if(session) return;
  try{ if(localStorage.getItem(GUEST_CHOICE_KEY)) return; }catch(e){}
  if(sessionStorage.getItem("pendingInviteCode")) return;  // הזמנה מטפלת בעצמה (§9)
  authGateMessage = null; authGateTitle = null;
  authCameFromWelcome = false;
  setAuthMode("signup");
  $("authCloseBtn").classList.add("hidden");
  $("authScreen").classList.remove("hidden");
  showAuthView("welcome");
}
async function signInWithOAuth(provider){
  $("authError").classList.remove("show");
  // בלי try/catch דחייה של signInWithOAuth נבלעת והכפתור נראה כאילו הוא לא מגיב
  try{
    const { error } = await supabase.auth.signInWithOAuth({ provider, options:{ redirectTo: location.origin + location.pathname } });
    if(error) throw error;
  }catch(err){
    $("authError").textContent = friendlyAuthError(err && err.message);
    $("authError").classList.add("show");
  }
}
$("googleAuthBtn").onclick = ()=> signInWithOAuth("google");
$("facebookAuthBtn").onclick = ()=> signInWithOAuth("facebook");
$("waitlistBackBtn").onclick = ()=> $("tabLogin").click();
$("waitlistView").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const email = $("waitlistEmail").value.trim();
  $("waitlistError").classList.remove("show");
  if(!email){ $("waitlistError").textContent = "הזינו כתובת אימייל."; $("waitlistError").classList.add("show"); return; }
  $("waitlistSubmitBtn").disabled = true;
  try{
    const { error } = await supabase.from("waitlist").insert({ email });
    if(error){
      if(error.code==="23505"){ $("waitlistNote").textContent = "כבר נרשמתם לרשימת ההמתנה עם המייל הזה!"; $("waitlistNote").classList.add("show"); }
      else throw error;
    } else {
      $("waitlistNote").textContent = "נרשמתם לרשימת ההמתנה! נעדכן אתכם כשייפתח מקום.";
      $("waitlistNote").classList.add("show");
      $("waitlistEmail").value = "";
    }
  }catch(err){
    $("waitlistError").textContent = "משהו השתבש. נסו שוב.";
    $("waitlistError").classList.add("show");
  }finally{
    $("waitlistSubmitBtn").disabled = false;
  }
});

$("authForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const email = $("authEmail").value.trim();
  const password = $("authPassword").value;
  const name = $("authName").value.trim();
  if(!validateAuthForm()) return;
  setBtnLoading($("authSubmit"), true, authMode==="signup" ? "יוצרים חשבון..." : "מתחברים...");
  try{
    if(authMode==="signup"){
      const pendingCode = sessionStorage.getItem("pendingInviteCode");
      const meta = { name: name || DEFAULT_PROFILE_NAME };
      if(pendingCode) meta.invite_code = pendingCode;
      const { data, error } = await supabase.auth.signUp({ email, password, options:{ data: meta } });
      if(error) throw error;
      track("signup_completed");
      if(!data.session){
        $("authNote").textContent = "נרשמת בהצלחה! בדקו את תיבת המייל ואשרו את ההרשמה כדי להתחבר.";
        $("authNote").classList.add("show");
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if(error) throw error;
    }
  }catch(err){
    const msg = err.message||"";
    if(/registration_disabled/i.test(msg)){ showWaitlistView("disabled"); }
    else if(/registration_full/i.test(msg)){ showWaitlistView("full"); }
    else if(/invite_required/i.test(msg)){ showWaitlistView("invite_only"); }
    else{
      $("authError").textContent = friendlyAuthError(msg);
      $("authError").classList.add("show");
    }
  }finally{
    setBtnLoading($("authSubmit"), false);
  }
});

// מנתקים את המכשיר מהמשתמש בשרת לפני היציאה, אחרת הוא ימשיך לקבל את ההתראות שלו גם אחרי
// שהתנתק (מכשיר משותף). המנוי בדפדפן נשמר, ו-syncPushSubscription יקשר אותו מחדש בכניסה הבאה.
async function detachPushFromAccount(){
  // best effort ומוגבל בזמן: navigator.serviceWorker.ready לא מסתיים כשאין service worker, ורשת
  // חלשה יכולה לתקוע את הבקשה - התנתקות לעולם לא מחכה להם יותר משתי שניות
  const work = (async ()=>{
    const sub = await getExistingPushSubscription();
    if(sub) await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  })().catch(()=>{});
  await Promise.race([work, new Promise(r=>setTimeout(r, 2000))]);
}
$("signOutBtn").onclick = async ()=>{
  try{ localStorage.removeItem(GUEST_CHOICE_KEY); }catch(e){}
  namePromptShown = false;
  await detachPushFromAccount();
  await supabase.auth.signOut();
  maybeShowWelcome();
};
$("authCloseBtn").onclick = ()=> closeAuthSheet();

$("forgotPasswordLink").onclick = async ()=>{
  const email = $("authEmail").value.trim();
  if(!email){ $("authError").textContent = "הזינו קודם את כתובת האימייל שלכם למעלה."; $("authError").classList.add("show"); return; }
  $("forgotPasswordLink").disabled = true;
  try{
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if(error) throw error;
    $("authError").classList.remove("show");
    $("authNote").textContent = "שלחנו לכם מייל עם קישור לאיפוס הסיסמה.";
    $("authNote").classList.add("show");
  }catch(err){
    $("authError").textContent = friendlyAuthError(err.message);
    $("authError").classList.add("show");
  }finally{
    $("forgotPasswordLink").disabled = false;
  }
};

$("resetPasswordForm").addEventListener("submit", async (e)=>{
  e.preventDefault();
  const password = $("resetPassword").value;
  $("resetError").classList.remove("show");
  $("resetSubmit").disabled = true;
  try{
    const { error } = await supabase.auth.updateUser({ password });
    if(error) throw error;
    toast("הסיסמה עודכנה בהצלחה!");
    $("resetPasswordForm").classList.add("hidden");
    $("authForm").classList.remove("hidden");
    $("authCloseBtn").classList.remove("hidden");
    closeAuthSheet();
    bootUserData();
  }catch(err){
    $("resetError").textContent = friendlyAuthError(err.message);
    $("resetError").classList.add("show");
  }finally{
    $("resetSubmit").disabled = false;
  }
});

let authGateMessage = null;
let authGateTitle = null;
let pendingAuthAction = null;
// דגל שמאפשר לכפתור "אחורה" הפיזי/דפדפן לסגור את מסך ה-auth במקום לנווט/לצאת מהאפליקציה
// (פער שנמצא ב-audit של Phase 0D - openAuthSheet לא היה מוסיף history entry בכלל).
let authSheetHistoryPushed = false;
function openAuthSheet(message, onSuccess, title){
  authGateMessage = message || null;
  authGateTitle = title || null;
  pendingAuthAction = onSuccess || null;
  $("authCloseBtn").classList.remove("hidden");
  $("authScreen").classList.remove("hidden");
  authCameFromWelcome = false;
  setAuthMode(authMode==="signup" ? "signup" : "login");
  showAuthTabs();
  if(!authSheetHistoryPushed){
    authSheetHistoryPushed = true;
    history.pushState({magalimAuthSheet:true}, "", location.hash || "#/home");
  }
}
function closeAuthSheet(){
  $("authScreen").classList.add("hidden");
  authGateMessage = null; authGateTitle = null;
  if(authSheetHistoryPushed){
    authSheetHistoryPushed = false;
    history.back();
  }
}
function requireAuth(title, onSuccess){
  if(session) return true;
  openAuthSheet(null, onSuccess, title);
  return false;
}

supabase.auth.onAuthStateChange((event, newSession)=>{
  const hadNoSession = !session;
  const hadSession = !hadNoSession;
  const prevUid = session && session.user ? session.user.id : null;
  session = newSession;
  // משתמש אחר (כניסה/יציאה, לא רענון טוקן): מצב החידה - נפתרה? כמה ניחושים נשארו? - אישי
  if((newSession && newSession.user ? newSession.user.id : null) !== prevUid) resetMysteryForUser();
  if(event==="PASSWORD_RECOVERY"){
    $("authScreen").classList.remove("hidden");
    $("authCloseBtn").classList.add("hidden");
    showAuthView("reset");
    return;
  }
  if(session) closeAuthSheet();
  // באג-אמת שדווח: לחיצה על "התנתקות" (בתוך settingsSheet) כן מבצעת סיין-אאוט בפועל, אבל
  // ה-sheet עצמו נשאר פתוח מעל התוכן (עכשיו כ-guest) כי שום קוד לא סגר sheets בזמן
  // sign-out - נראה למשתמש כאילו "הכפתור לא עובד". סוגרים כל sheet פתוח בכל מעבר
  // session->guest, לא רק settingsSheet ספציפית (אותו דפוס בדיוק כמו openSheet עצמו).
  if(hadSession && !session){
    [...openSheetStack].forEach(s=>{ if(s.onEscape) s.onEscape(); else closeSheet(s.sheetId, s.scrimId); });
  }
  bootUserData().then(()=>{
    if(session && hadNoSession && pendingAuthAction){
      const action = pendingAuthAction;
      pendingAuthAction = null;
      action();
    }
    const pendingCode = sessionStorage.getItem("pendingInviteCode");
    if(session && pendingCode) handleInviteCode(pendingCode);
    if(session){ maybePromptForName(); maybePromptForPermissionsOnLogin(); }
    else if(booted) maybeShowWelcome();
  });
});

/* ============ ROUTER (lightweight hash-based) ============ */
let navStack = [];
function navigate(hash, push){
  if(push===undefined) push = true;
  if(push){ navStack.push(location.hash || "#/home"); history.pushState({magalim:true}, "", hash); }
  else history.replaceState({magalim:true}, "", hash);
  applyRoute();
}
function goBack(){ navigate(navStack.pop() || "#/home", false); }
function goToDestination(id){ navigate("#/destination/"+encodeURIComponent(id)); }
// מקלדת מובייל: כשמקלידים לתוך שדה בתוך sheet, מוודאים שהוא (וה-CTA שמתחתיו) נשארים
// בתצוגה כשהמקלדת נפתחת ומצמצמת את הגובה הזמין - 100dvh כבר עוזר חלקית, זו תוספת קלה.
document.addEventListener("focusin", (e)=>{
  const el = e.target;
  if(!el.matches || !el.matches("input, textarea")) return;
  if(!el.closest(".sheet")) return;
  setTimeout(()=> el.scrollIntoView({block:"center", behavior:"smooth"}), 250);
});
window.addEventListener("popstate", ()=>{
  if(authSheetHistoryPushed && !$("authScreen").classList.contains("hidden")){
    authSheetHistoryPushed = false;
    $("authScreen").classList.add("hidden");
    authGateMessage = null; authGateTitle = null;
    return;
  }
  // "אחורה" של הדפדפן/הטלפון מעריכת פרופיל עם שינויים: נשארים במסך ושואלים, כמו ב-✕
  if(!$("editProfileScreen").classList.contains("hidden") && location.hash!=="#/settings/profile" && editProfileDirty()){
    history.pushState({magalim:true}, "", "#/settings/profile");
    if($("confirmSheet").classList.contains("open")) $("confirmCancelBtn").click();
    else leaveEditProfile();
    return;
  }
  applyRoute();
});

let currentView = null;
// רשימות ארוכות נפתחות מקוצרות, עם "הצג הכול". כניסה מחדש למסך מחזירה אותן למצב המקוצר.
const expandedLists = new Set();
function shownCount(key, total, limit){ return expandedLists.has(key) ? total : Math.min(total, limit); }
function moreBtnHtml(key, total, limit, what){
  if(total<=limit) return "";
  const open = expandedLists.has(key);
  return `<button type="button" class="btn btn-outline btn-block show-more" data-more="${key}" aria-expanded="${open}">${open ? "הצג פחות" : `הצג את כל ${what} (${total})`}</button>`;
}
function wireMoreBtn(container, key, rerender){
  const btn = container.querySelector(`[data-more="${key}"]`);
  if(btn) btn.onclick = ()=>{
    if(expandedLists.has(key)) expandedLists.delete(key); else expandedLists.add(key);
    rerender();
    const next = container.querySelector(`[data-more="${key}"]`);   // הכפתור צויר מחדש - שומרים עליו פוקוס
    if(next){ next.focus({ preventScroll:true }); if(!expandedLists.has(key)) next.scrollIntoView({ block:"nearest" }); }
  };
}
// מעבר בין מסכים מחזיר את מסך-היעד למצב ההתחלתי שלו: גלילה לראש, טאב-משנה ברירת-מחדל,
// ובלי שאריות מהמסך הקודם (כרטיס-תצוגה שנשאר פתוח על המפה). בלי זה חזרה לטאב מציגה
// את אמצע המסך מהפעם הקודמת, או טאב-משנה שהמשתמש כבר לא זוכר שבחר.
function setProfileListTab(tab){
  profileListTab = tab;
  expandedLists.delete("places");
  document.querySelectorAll(".tab-row [data-list]").forEach(b=>
    b.classList.toggle("active", b.dataset.list===tab));
}
function setBoardPeriod(period){
  lbPeriod = period;
  $("periodSeg").querySelectorAll("button").forEach(b=>
    b.classList.toggle("active", b.dataset.period===period));
}
function resetViewScroll(view){
  const root = $("view-"+view);
  if(!root) return;
  root.scrollTop = 0;
  root.querySelectorAll(".scroll-area").forEach(a=>{ a.scrollTop = 0; });
}
function switchView(view, opts){
  opts = opts || {};
  // "feed" הוא בקשה מפורשת לטאב מסוים - היא גוברת על האיפוס
  let explicitBoardTab = null;
  if(view==="feed"){ view = "board"; explicitBoardTab = "feed"; }
  if(!["home","map","board","profile"].includes(view)) view = "home";
  const changed = view !== currentView;
  // ה-GPS נכבה ביציאה מהמפה בכל מקרה, גם ב-keepState: אין לו צרכן מחוץ למפה, והוא
  // מרוקן סוללה ברקע. ההעדפה נשמרת, כך שהוא חוזר מעצמו בכניסה הבאה.
  if(changed && currentView==="map"){ stopLocationWatch(); clearMysteryArea(); }
  if(changed && !opts.keepState){
    expandedLists.clear();
    if(currentView==="map") closePreview();
    if(view==="board" && !explicitBoardTab) boardTab = "leaders";
    if(view==="board") setBoardPeriod("week");
    if(view==="profile") setProfileListTab("visited");
    // סינוני-המפה לא מתאפסים כאן בכוונה: הם בחירה מכוונת של המשתמש, וכפתור
    // "הצג את היעדים שנותרו" באתגרים מגדיר filters.customIds ואז קורא ל-
    // navigate("#/map") - איפוס כאן היה מוחק לו את התוכן לפני שהמפה בכלל מצטיירת.
  }
  if(explicitBoardTab) boardTab = explicitBoardTab;
  if(changed && view==="map") track("map_opened");
  currentView = view;
  document.querySelectorAll(".nav-btn").forEach(b=>{
    const on = b.dataset.view===view;
    b.classList.toggle("active", on);
    // הצבע לבדו לא מספיק - aria-current הוא מה שמכריז "נבחר" לקורא מסך
    if(on) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  $("view-"+view).classList.add("active");
  if(view==="map") setTimeout(()=>{
    // אחרי invalidateSize, אחרת המפה עוד לא יודעת את הגודל האמיתי שלה ו-fitBounds
    // יחשב זום שגוי
    if(leafletMap) leafletMap.invalidateSize();
    if(changed && !opts.keepState){
      if(keepMapFraming) keepMapFraming = false;
      else fitIsrael();
    }
    renderMap();
    resumeLocationTracking();
    maybeShowLocateHint();
  },0);
  if(view==="board") switchBoardTab(boardTab);
  if(view==="profile") renderProfile();
  if(view==="home") renderHome();
  if(changed) resetViewScroll(view);
  if(changed){
    focusView(view);
    announce(VIEW_TITLES[view] || view);
  }
}
function switchBoardTab(tab){
  boardTab = tab;
  document.querySelectorAll("#boardTabs button").forEach(b=>b.classList.toggle("active", b.dataset.tab===tab));
  $("boardPanelLeaders").classList.toggle("hidden", tab!=="leaders");
  $("boardPanelGroup").classList.toggle("hidden", tab!=="group");
  $("boardPanelFeed").classList.toggle("hidden", tab!=="feed");
  if(tab==="leaders") renderBoard();
  else if(tab==="group") renderGroupPanel();
  else if(tab==="feed") renderFeed();
}
// תגים+אוספים אישיים - מקטע "הישגים" בלשונית "המסע שלי" (היו קודם טאב בתוך "חברים"),
// תלויים ב-myVisits/BADGES/COLLECTIONS הגלובליים.
const STAMP_RING_C = 163.4; // 2πr, r=26 - חייב להתאים ל-r ב-stampHtml למטה
function stampHtml(b, state){
  const cur = b.current(myVisits), tgt = b.target(myVisits);
  const pct = tgt ? Math.min(100, Math.round(cur/tgt*100)) : 0;
  const metal = badgeMetal(b.id);
  const earned = state === "earned";
  const date = myBadgeDates[b.id];
  const fresh = earned && freshStamps.has(b.id);
  // טבעת-התקדמות רק למי שבדרך: לחותמת נעולה-לגמרי (0%) היא רק רעש, ולחותמת שהושגה
  // היא כבר לא אומרת כלום.
  const ring = (!earned && pct > 0)
    ? `<svg class="stamp-ring" viewBox="0 0 60 60" aria-hidden="true"><circle class="stamp-ring-fill" cx="30" cy="30" r="26"
         style="stroke-dashoffset:${(STAMP_RING_C*(1-pct/100)).toFixed(1)}"/></svg>`
    : "";
  // חותמת עונתית: "0 / 1" לא אומר כלום - מה שחשוב הוא אם עכשיו העונה, ואם לא - מתי היא חוזרת
  const st = b.seasonal;
  const seasonNow = st && inSeasonWindow(st, new Date());
  const seasonText = st ? (seasonNow ? "בעונה עד "+seasonDayMonth(st.to) : "חוזרת ב-"+seasonDayMonth(st.from)) : "";
  const foot = earned
    ? `<div class="stamp-date">${date ? new Date(date).toLocaleDateString("he-IL",{month:"short",year:"2-digit"}) : "הושגה"}</div>`
    : st
      ? `<div class="stamp-progress${seasonNow?" is-season-now":""}">${seasonText}</div>`
      : `<div class="stamp-progress"><bdi dir="ltr">${cur} / ${tgt}</bdi></div>`;
  const aria = earned
    ? b.label + " — הושגה" + (date ? " ב-"+new Date(date).toLocaleDateString("he-IL") : "")
    : st ? b.label + " — חותמת עונתית, " + seasonText
    : b.label + " — " + cur + " מתוך " + tgt;
  return `<div class="stamp${earned?" is-earned":""}${fresh?" is-fresh":""}${metal?" metal-"+metal:""}" role="listitem" aria-label="${aria}">
    <div class="stamp-disc">${ring}<div class="stamp-face">${stampGlyph(badgeGlyphName(b.id), 26)}</div>
      ${earned ? "" : `<span class="stamp-lock" aria-hidden="true">${stampGlyph("lock",11)}</span>`}</div>
    <div class="stamp-label">${b.label}</div>
    ${foot}
  </div>`;
}
function renderAchievementsPanel(){
  if(!session) return;
  const unlockedIds = new Set(unlockedBadges().map(b=>b.id));
  const shown = visibleBadges();
  const earned = shown.filter(b=>unlockedIds.has(b.id));
  const rest = shown.filter(b=>!unlockedIds.has(b.id));
  // חותמות שהעונה שלהן עכשיו - מקטע משלהן למעלה, עם הדרך להגיע (ולא שוב ב"כל החותמות")
  const now = new Date();
  const seasonNow = shown.filter(b=> b.seasonal && inSeasonWindow(b.seasonal, now));
  const seasonNowIds = new Set(seasonNow.map(b=>b.id));
  // היררכיה במקום גריד אחיד: קודם מה שכמעט הושג (הכי מניע), אחר כך מה שנפתח לאחרונה,
  // ורק אז השאר. חותמת שטרם התחילה (0%) אף פעם לא "קרובה להשלמה".
  const close = rest
    .map(b=>{ const t=b.target(myVisits); return { b, pct: t ? b.current(myVisits)/t : 0 }; })
    .filter(x=> x.pct > 0 && x.pct < 1)
    .sort((a,b)=> b.pct - a.pct)
    .slice(0,3)
    .map(x=>x.b);
  const closeIds = new Set(close.map(b=>b.id));
  const recent = earned
    .filter(b=> myBadgeDates[b.id])
    .sort((a,b)=> new Date(myBadgeDates[b.id]) - new Date(myBadgeDates[a.id]))
    .slice(0,3);
  const recentIds = new Set(recent.map(b=>b.id));
  const others = shown.filter(b=> !closeIds.has(b.id) && !recentIds.has(b.id) && !seasonNowIds.has(b.id));
  // עד 8 חותמות במבט ראשון: מה שקרוב ומה שהושג לאחרונה, והשלמה מהשאר (מה שהושג קודם)
  others.sort((a,b)=> unlockedIds.has(b.id) - unlockedIds.has(a.id));
  const featured = close.length + recent.length;
  const othersLimit = featured>4 ? 0 : featured ? 4 : 8;
  const othersShown = others.slice(0, shownCount("badges", others.length, othersLimit));
  const section = (title, list, cls)=> list.length
    ? `<div class="stamp-section${cls?" "+cls:""}"><div class="stamp-section-head">${title}</div>
       <div class="stamp-grid" role="list">${list.map(b=>stampHtml(b, unlockedIds.has(b.id)?"earned":"locked")).join("")}</div></div>`
    : "";
  const seasonNowHtml = seasonNow.length ? `<div class="stamp-section season-now">
      <div class="stamp-section-head">בעונה עכשיו</div>
      ${seasonNow.map(b=>{
        const st = b.seasonal, got = unlockedIds.has(b.id), n = seasonalPlaces(st).length;
        return `<div class="season-card">
          <div class="stamp${got?" is-earned":""}" aria-hidden="true"><div class="stamp-disc"><div class="stamp-face">${stampGlyph(st.glyph, 26)}</div></div></div>
          <div class="season-card-body">
            <div class="season-card-title">${st.label}${got?' <span class="season-card-got">✓ הושגה</span>':""}</div>
            <div class="season-card-sub">${st.hint} · עד ${seasonDayMonth(st.to)}</div>
            <button type="button" class="btn btn-outline btn-sm" data-season-map="${st.id}">לאן הולכים? (${n} ${n===1?"מקום":"מקומות"})</button>
          </div>
        </div>`;
      }).join("")}
    </div>` : "";
  $("badgeGrid").innerHTML =
      seasonNowHtml
    + section("קרובות להשלמה", close, "is-close")
    + section("הושגו לאחרונה", recent)
    + section(earned.length||close.length ? (expandedLists.has("badges") ? "שאר החותמות" : "עוד חותמות") : "החותמות שלכם", othersShown)
    + (others.length>othersLimit ? moreBtnHtml("badges", shown.length, 0, "החותמות") : "");
  wireMoreBtn($("badgeGrid"), "badges", renderAchievementsPanel);
  $("badgeGrid").querySelectorAll("[data-season-map]").forEach(btn=> btn.onclick = ()=>{
    const st = SEASONAL_BY_ID[btn.dataset.seasonMap];
    track("seasonal_places_opened", { stamp_id: st.id });
    showPlacesOnMap(seasonalPlaces(st), st.label);
  });
  freshStamps.clear();
  renderCollections();
}
const SIMPLE_OVERLAY_ROUTES = { "#/about":"aboutScreen", "#/terms":"termsScreen", "#/privacy-policy":"privacyPolicyScreen", "#/help":"helpScreen", "#/notifications":"notificationsScreen" };
const SIMPLE_OVERLAY_IDS = Object.values(SIMPLE_OVERLAY_ROUTES);
function applyRoute(){
  if(!booted) return;
  const hash = location.hash || "#/home";
  const destMatch = hash.match(/^#\/destination\/(.+)$/);
  if(destMatch){
    const id = decodeURIComponent(destMatch[1]);
    // יעד שנפתח מתוך מסך מלא (למשל מרשימה בלוח הניהול) היה נפתח מאחוריו
    ["adminScreen","editProfileScreen",...SIMPLE_OVERLAY_IDS].forEach(x=> $(x).classList.add("hidden"));
    switchView("map");
    if(lmById[id]) openDetail(id); else closeSheet("detailSheet","detailScrim");
    return;
  }
  const inviteMatch = hash.match(/^#\/invite\/(.+)$/);
  if(inviteMatch){
    switchView("map");
    handleInviteCode(decodeURIComponent(inviteMatch[1]));
    return;
  }
  const collectionMatch = hash.match(/^#\/collection\/(.+)$/);
  if(collectionMatch){
    const cid = decodeURIComponent(collectionMatch[1]);
    switchView("profile");
    if(COLLECTIONS.some(c=>c.id===cid)) openCollectionSheet(cid); else navigate("#/profile", false);
    return;
  }
  if(hash==="#/admin"){
    // בלי switchView("map"): לוח הניהול הוא overlay מלא, ומעבר למפה מריץ עבודה מיותרת
    // ומציג אותה לרגע ברענון. הפתיחה כבר התחילה מוקדם ב-bootPublic() - openAdmin() לא כפול.
    openAdmin();
    return;
  }
  if(hash==="#/settings/profile"){
    switchView("profile");
    openEditProfile();
    return;
  }
  if(SIMPLE_OVERLAY_ROUTES[hash]){
    switchView("map");
    SIMPLE_OVERLAY_IDS.forEach(id=> $(id).classList.add("hidden"));
    $(SIMPLE_OVERLAY_ROUTES[hash]).classList.remove("hidden");
    if(SIMPLE_OVERLAY_ROUTES[hash]==="aboutScreen") $("aboutVersionText").textContent = APP_VERSION;
    if(SIMPLE_OVERLAY_ROUTES[hash]==="notificationsScreen") renderNotifications();
    return;
  }
  $("adminScreen").classList.add("hidden");
  $("editProfileScreen").classList.add("hidden");
  SIMPLE_OVERLAY_IDS.forEach(id=> $(id).classList.add("hidden"));
  closeSheet("detailSheet","detailScrim");
  closeSheet("inviteSheet","inviteScrim");
  closePreview();
  const view = hash.replace(/^#\//,"").split("/")[0] || "home";
  switchView(view);
}

/* ============ BOOT / DATA LOAD ============ */
// עותק מקומי של רשימת היעדים (שינוי איטי, ~1MB): מאפשר לאפליקציה לעלות ולהראות מפה גם
// בטיול בלי קליטה. נשמר בהצלחה אחרי כל טעינה מלאה; כל כשל אחסון (מכסה מלאה / מצב פרטי) מתעלמים.
const LANDMARKS_CACHE_KEY = "magalim-landmarks-cache-v1";
// שורת landmarks מה-DB -> האובייקט שהאפליקציה עובדת איתו (גם בטעינה וגם אחרי הוספת יעד בלוח הניהול)
function landmarkFromRow(l){
  return { id:l.id, name:l.name, desc:l.description, category:l.category, difficulty:l.difficulty, region:l.region, lat:l.lat, lon:l.lon, duration:l.duration, distanceKm:l.distance_km, baseVisits:l.base_visits,
    familyFriendly:!!l.family_friendly, dogFriendly:!!l.dog_friendly, accessible:!!l.accessible, hasWater:!!l.has_water, priceType:l.price_type||"free", season:l.season||null, durationHours:l.duration_hours!=null?Number(l.duration_hours):null,
    officialUrl:l.official_url||null, stockPhotoUrl:l.stock_photo_url||null, stockPhotoCredit:l.stock_photo_credit||null };
}
function cacheLandmarks(rows){
  // ~1MB: לא כותבים בכל עלייה (רק כשהמספר השתנה או עברו 12 שעות) ולא על הנתיב הקריטי של הטעינה
  const META = LANDMARKS_CACHE_KEY+"-meta";
  try{
    const meta = JSON.parse(localStorage.getItem(META)||"null");
    if(meta && meta.count===rows.length && Date.now()-meta.at < 12*3600*1000) return;
  }catch(e){}
  setTimeout(()=>{
    try{
      localStorage.setItem(LANDMARKS_CACHE_KEY, JSON.stringify({ at:Date.now(), rows }));
      localStorage.setItem(META, JSON.stringify({ at:Date.now(), count:rows.length }));
    }catch(e){}
  }, 3000);
}
function readCachedLandmarks(){
  try{
    const c = JSON.parse(localStorage.getItem(LANDMARKS_CACHE_KEY)||"null");
    return c && Array.isArray(c.rows) && c.rows.length ? c.rows : null;
  }catch(e){ return null; }
}
function trackMapLoadFailure(err){
  reportClientError("landmarks_load_failed: "+String((err && err.message) || err).slice(0,180), null, location.href);
}
// מסך כשל-טעינה עם ניסיון חוזר - במקום מסך ריק / טעינה אינסופית
function showBootError(err){
  const el = $("loadingScreen");
  el.classList.remove("hidden");
  el.setAttribute("aria-busy","false");
  const offline = navigator.onLine === false;
  el.innerHTML = `<div style="margin:auto;padding:32px 24px;text-align:center;max-width:340px;">
    <div style="font-size:44px;margin-bottom:8px;" aria-hidden="true">${offline?"📡":"🧭"}</div>
    <h2 style="margin:0 0 8px;font-size:20px;">${offline?"אין כרגע חיבור לאינטרנט":"לא הצלחנו לטעון את המקומות"}</h2>
    <p style="margin:0 0 20px;color:var(--text-muted);line-height:1.5;">${escapeHtml(friendlyError(err, "בדקו את החיבור ונסו שוב."))}</p>
    <button class="btn btn-primary btn-block" id="bootRetryBtn" type="button">נסו שוב</button>
  </div>`;
  $("bootRetryBtn").onclick = ()=> location.reload();
}
let booted = false, publicBootPromise = null;
async function bootPublic(){
  let returning = false;
  try{ returning = Number(localStorage.getItem("magalim-visit-count")||"0") > 0; }catch(e){}
  track("session_started", { returning, visitor_id: getVisitorId(), platform: devicePlatform(), standalone: isStandaloneApp() });
  // רענון על לוח הניהול: לא מחכים לטעינת כל היעדים - הלוח לא תלוי בהם, והוא מכסה את מסך
  // הטעינה. מי שאינו מנהל מועבר למפה (navigate לא מריץ applyRoute לפני booted).
  if(location.hash==="#/admin") openAdmin();
  try{
    // .select() לבד נחתך אוטומטית ב-1000 שורות ע"י PostgREST - יש לדפדף במפורש כדי לקבל
    // את כל היעדים גם אחרי שחצינו את ה-1000 (התגלה בפועל כשמספר היעדים עבר 1000).
    let lms = [];
    try{
      const PAGE = 1000;
      for(let from=0; ; from+=PAGE){
        const { data: page, error: lmErr } = await supabase.from("landmarks").select("*").order("name").range(from, from+PAGE-1);
        if(lmErr) throw lmErr;
        lms.push(...page);
        if(page.length < PAGE) break;
      }
      cacheLandmarks(lms);
    }catch(fetchErr){
      // אין רשת / השרת לא זמין: מציגים את רשימת המקומות שנשמרה בפעם האחרונה במקום מסך ריק
      const cached = readCachedLandmarks();
      if(!cached) throw fetchErr;
      lms = cached;
      trackMapLoadFailure(fetchErr);
      setTimeout(()=>toast("אין חיבור — מוצגים המקומות שנשמרו במכשיר"), 1200);
    }
    LANDMARKS = lms.map(landmarkFromRow);
    lmById = Object.fromEntries(LANDMARKS.map(l=>[l.id,l]));
    await loadVisitCounts();
    loadLandmarkPhotos().then(()=>{
      renderMap();
      // אם תמונות-הקהילה נטענות לפני שה-boot הסתיים (רשת מהירה) - לא פותחים כאן: applyRoute()
      // (רץ מיד אחרי booted=true, למטה) יפתח את ה-sheet פעם אחת, כשה-chrome כבר גלוי במלואו,
      // עם התמונה כבר זמינה. פתיחה כאן *לפני* ש-topbar/bottomNav/view-map גלויים היא בדיוק
      // הבאג-אמת שדווח ממחשב: ה-sheet מקבל מיקום absolute שגוי (יחסית ל-app-shell עוד לפני
      // שהיא הפכה גלויה/פעילה), ופתיחה חוזרת מ-applyRoute() לא מתקנת את זה כי ה-class "open"
      // כבר קיים (אין re-trigger לאנימציה/למיקום-מחדש).
      if(!booted) return;
      const m = location.hash.match(/^#\/destination\/(.+)$/);
      if(m && lmById[decodeURIComponent(m[1])]) openDetail(decodeURIComponent(m[1]));
    }).catch(()=>{});
    buildChips("catChips", CATEGORIES, "cats");
    buildChips("diffChips", DIFF_CHIPS_DICT, "diffs", "teal");
    buildChips("regionChips", REGIONS, "regions", "teal");
    $("loadingScreen").classList.add("hidden");
    $("topbar").classList.remove("hidden");
    $("bottomNav").classList.remove("hidden");
    document.querySelectorAll(".view").forEach(v=>v.classList.remove("hidden"));
    $("view-home").classList.add("active");   // applyRoute() מיד אחר כך יחליף לפי ה-hash אם צריך
    wireStaticUI();
    subscribeRealtime();
    booted = true;
    syncFilterUI();
    updateOnlineStatus();
    refreshHeader();
    // לפני applyRoute: הכתובת עוד מכילה את השגיאה, ו-applyRoute ינקה אותה לנתיב
    const redirectError = readAuthRedirectError();
    applyRoute();
    if(redirectError) showAuthRedirectError(redirectError);
    initOnboarding();
    if(!session) maybeShowWelcome();
    setTimeout(checkForNewVersion, 60000);
    bumpVisitCount();
    setTimeout(maybeShowInstallBanner, 8000);
  }catch(err){
    console.error(err);
    trackMapLoadFailure(err);
    showBootError(err);
  }
}
async function bootUserData(){
  await publicBootPromise;
  if(!session){
    myProfile = null; myVisits = []; myWishlist = []; followingSet = new Set(); myGroups = []; activeGroupId = null;
    myConquests = []; myBonusGrants = [];
    if(!activeTrip){ activeTrip = loadActiveTrip(); if(activeTrip) minimiseTrip(); }
    refreshHeader(); renderMap(); renderProfile(); renderHome(); renderBoard(); renderFeed(); renderGroupPanel(); renderFriendsTravelBanner();
    return;
  }
  try{
    await loadMyProfile();
    await Promise.all([ loadMyVisits(), loadMyWishlist(), loadFollowing(), loadMyGroups(), loadMyTravelStatus(), loadMyConquestsAndBonuses() ]);
    prevBadgeSet = new Set(unlockedBadges().map(b=>b.id));
    flushPendingQueue();
    syncPushSubscription();
    await handleInviteLinks();
    updateGroupBarVisibility();
    refreshHeader();
    renderMap(); renderProfile(); renderHome(); renderBoard(); renderFeed(); renderGroupPanel(); renderFriendsTravelBanner();
    // Gamification Overhaul, Phase 5 - אם המשתמש נכנס דרך deep-link ישיר ל-#/destination/<id>
    // (openDetail כבר רץ פעם אחת ב-bootPublic, לפני ש-myVisits/myConquests נטענו), מרעננים
    // אותו עכשיו כדי שמצב-נכבש/XP יוצג נכון - אותו דפוס-race בדיוק כמו ה-refresh הקיים
    // ל-landmarkPhotos, רק שכאן מכוסה גם visitedEntry/conquestEntry לא רק תמונה.
    const detailMatch = location.hash.match(/^#\/destination\/(.+)$/);
    if(detailMatch && lmById[decodeURIComponent(detailMatch[1])]) openDetail(decodeURIComponent(detailMatch[1]));
    if(pendingGroupSwitch){
      pendingGroupSwitch = false;
      boardTab = "group";
      navigate("#/board");
    }
  }catch(err){
    console.error(err);
    toast("לא הצלחנו לטעון את הנתונים האישיים. "+friendlyError(err, "נסו לרענן את העמוד."), { label:"נסו שוב", onClick:()=>bootUserData() });
  }
}

/* ============ ONBOARDING (פעם אחת, ניתן לדלג) ============ */
const ONBOARDING_KEY = "onboarding_done_v1";
let onboardingStep = 0;
function initOnboarding(){
  if(localStorage.getItem(ONBOARDING_KEY)) return;
  onboardingStep = 0;
  updateOnboardingStep();
  $("onboardingScreen").classList.remove("hidden");
}
function updateOnboardingStep(){
  document.querySelectorAll(".onboarding-slide").forEach(s=> s.classList.toggle("active", Number(s.dataset.step)===onboardingStep));
  document.querySelectorAll("#onboardingDots .dot").forEach((d,i)=> d.classList.toggle("active", i===onboardingStep));
  $("onboardingNext").textContent = onboardingStep>=2 ? "בואו נתחיל" : "הבא";
}
function closeOnboarding(){
  localStorage.setItem(ONBOARDING_KEY, "1");
  $("onboardingScreen").classList.add("hidden");
}

async function loadMyProfile(){
  const uid = session.user.id;
  let { data, error } = await supabase.from("profiles").select("*").eq("id", uid).maybeSingle();
  if(error) throw error;
  if(!data){
    const meta = session.user.user_metadata || {};
    const name = meta.name || meta.full_name || meta.preferred_username
      || (meta.email ? String(meta.email).split("@")[0] : "") || DEFAULT_PROFILE_NAME;
    const { data: created, error: upErr } = await supabase.from("profiles").insert({ id: uid, name }).select().single();
    if(upErr) throw upErr;
    data = created;
  }
  myProfile = data;
}
async function loadMyVisits(){
  const { data, error } = await supabase.from("visits").select("*").eq("user_id", session.user.id);
  if(error) throw error;
  myVisits = data;
}
async function loadMyWishlist(){
  const { data, error } = await supabase.from("wishlist").select("landmark_id").eq("user_id", session.user.id);
  if(error) throw error;
  myWishlist = data.map(r=>r.landmark_id);
}
async function loadFollowing(){
  const { data, error } = await supabase.from("follows").select("followee_id").eq("follower_id", session.user.id);
  if(error) throw error;
  followingSet = new Set(data.map(r=>r.followee_id));
}
async function loadMyTravelStatus(){
  try{
    const { data, error } = await supabase.from("travel_status").select("region,sharing_enabled,travel_until").eq("user_id", session.user.id).maybeSingle();
    if(error) throw error;
    myTravelStatus = data;
  }catch(err){ myTravelStatus = null; }
}
async function loadVisitCounts(){
  const { data, error } = await supabase.rpc("get_landmark_visit_counts");
  if(!error && data){
    visitCounts = {};
    data.forEach(r=> visitCounts[r.landmark_id] = Number(r.visit_count));
    return;
  }
  try{
    const { data: raw, error: rawErr } = await supabase.from("visits").select("landmark_id");
    if(rawErr) throw rawErr;
    visitCounts = {};
    raw.forEach(r=>{ visitCounts[r.landmark_id] = (visitCounts[r.landmark_id]||0)+1; });
  }catch(e){ visitCounts = {}; }
}
let landmarkPhotos = {};
async function loadLandmarkPhotos(){
  const { data: agg, error: aggErr } = await supabase.rpc("get_landmark_photos");
  if(!aggErr && agg){
    landmarkPhotos = {};
    agg.forEach(r=>{ landmarkPhotos[r.landmark_id] = r.photo_url; });
  } else {
    const { data, error } = await supabase.from("visits").select("landmark_id,photo_url,visited_at").not("photo_url","is",null).order("visited_at",{ascending:false}).limit(500);
    if(error) throw error;
    landmarkPhotos = {};
    data.forEach(r=>{ if(!landmarkPhotos[r.landmark_id]) landmarkPhotos[r.landmark_id] = r.photo_url; });
  }
  LANDMARKS.forEach(l=>{ if(!landmarkPhotos[l.id] && l.stockPhotoUrl) landmarkPhotos[l.id] = l.stockPhotoUrl; });
}
async function loadMyGroups(){
  const { data, error } = await supabase.from("group_members").select("group_id, groups(id,name,created_by)").eq("user_id", session.user.id);
  if(error){ console.warn("groups feature unavailable:", error.message); myGroups = []; return; }
  myGroups = data.filter(r=>r.groups).map(r=>({ id:r.groups.id, name:r.groups.name, createdBy:r.groups.created_by }));
  if(!activeGroupId || !myGroups.some(g=>g.id===activeGroupId)) activeGroupId = myGroups[0] ? myGroups[0].id : null;
  populateGroupSelect();
}
function populateGroupSelect(){
  const sel = $("groupSelect");
  sel.innerHTML = myGroups.map(g=>`<option value="${g.id}">${escapeHtml(g.name)}</option>`).join("");
  if(activeGroupId) sel.value = activeGroupId;
}
function updateGroupBarVisibility(){
  const hasGroups = myGroups.length>0;
  $("groupBar").classList.toggle("hidden", !hasGroups);
  $("groupEmpty").classList.toggle("hidden", hasGroups);
  $("groupContent").classList.toggle("hidden", !hasGroups || !activeGroupId);
  // מחיקת קבוצה מוצגת רק ליוצר שלה - זו פעולה שמוחקת את הקבוצה לכל החברים, ולכן
  // היא לא נפתחת לכל חבר. ה-RLS אוכף את אותו כלל בצד השרת (migrations_group_delete).
  const active = myGroups.find(g=>g.id===activeGroupId);
  const isOwner = Boolean(active && session && active.createdBy === session.user.id);
  $("groupDeleteBtn").classList.toggle("hidden", !isOwner);
}
async function deleteActiveGroup(){
  const g = myGroups.find(x=>x.id===activeGroupId);
  if(!g) return;
  const ok = await confirmAction({
    title: "למחוק את הקבוצה?",
    message: `"${g.name}" תימחק לכל החברים בה, יחד עם הפעילות הקבוצתית וההצבעות. לא ניתן לשחזר.`,
    confirmLabel: "מחק את הקבוצה",
    destructive: true,
  });
  if(!ok) return;
  const { error } = await supabase.from("groups").delete().eq("id", g.id);
  if(error){
    console.error(error);
    toast("לא הצלחנו למחוק את הקבוצה");
    return;
  }
  myGroups = myGroups.filter(x=>x.id!==g.id);
  activeGroupId = myGroups[0] ? myGroups[0].id : null;
  populateGroupSelect(); updateGroupBarVisibility(); renderGroupPanel();
  toast("הקבוצה נמחקה");
}
async function createGroup(){
  const name = prompt("איך לקרוא לקבוצה?");
  if(!name || !name.trim()) return;
  // היצירה וההצטרפות כבעלים קורות אטומית בשרת (RPC), ורק שם: לא ניתן עוד להוסיף את עצמך ישירות
  // ל-group_members (היה מאפשר להצטרף לכל קבוצה, וגם עם role=owner)
  try{
    const { data: res, error } = await supabase.rpc("create_group", { p_name: name.trim().slice(0,60) });
    if(error) throw error;
    if(!res || !res.ok){
      const msgs = { invalid_name:"שם הקבוצה חייב להכיל 1 עד 60 תווים", rate_limited:"יצרתם הרבה קבוצות בזמן קצר. נסו שוב מאוחר יותר.", too_many_groups:"הגעתם למספר הקבוצות המקסימלי", account_unavailable:"החשבון שלך אינו פעיל כרגע" };
      toast(msgs[res && res.error] || "לא הצלחנו ליצור את הקבוצה");
      return;
    }
    const g = res.group;
    myGroups.push({ id:g.id, name:g.name, createdBy:session.user.id });
    activeGroupId = g.id;
    populateGroupSelect(); updateGroupBarVisibility();
    toast('הקבוצה "'+escapeHtml(g.name)+'" נוצרה!');
    renderGroupPanel();
  }catch(err){
    console.error(err);
    toast("לא הצלחנו ליצור את הקבוצה. "+friendlyError(err, "נסו שוב."));
  }
}
// כשסבב OAuth נכשל, הספק ו-Supabase מחזירים את הסיבה בכתובת עצמה - לפעמים ב-query
// ולפעמים ב-hash - והאפליקציה פשוט התעלמה ממנה ועלתה כרגיל. מבחוץ זה נראה כמו
// "ההתחברות לא עובדת", בלי שום רמז, בזמן שהסיבה המדויקת הייתה כתובה בשורת הכתובת.
// גרוע מזה: hash של שגיאה (#error=...) נכנס לראוטר כאילו היה נתיב.
const OAUTH_ERROR_HINTS = {
  access_denied: "הביטול הגיע מהספק — אם לא ביטלתם בעצמכם, בדקו שהאפליקציה במצב Live אצלו",
  redirect_uri_mismatch: "כתובת ההחזרה אצל הספק לא תואמת. היא צריכה להצביע ל-Supabase, לא לאתר",
  invalid_request: "בקשה שגויה לספק — לרוב הגדרה חסרה במסך ההסכמה",
  unauthorized_client: "הספק לא מאשר את האפליקציה — בדקו שהיא Published/Live ולא במצב בדיקה",
  server_error: "הספק אישר, אבל השלב מול Supabase נכשל — לרוב Redirect URLs שלא כוללת את הכתובת הזו",
};
function readAuthRedirectError(){
  const fromQuery = new URLSearchParams(location.search);
  const fromHash = new URLSearchParams((location.hash || "").replace(/^#\/?/, ""));
  const code = fromQuery.get("error") || fromHash.get("error");
  if(!code) return null;
  const raw = fromQuery.get("error_description") || fromHash.get("error_description") || "";
  const desc = decodeURIComponent(raw.replace(/\+/g, " "));
  // מנקים את הכתובת, אחרת רענון מציג את השגיאה שוב וה-hash ממשיך להתפרש כנתיב
  history.replaceState({magalim:true}, "", location.pathname + "#/home");
  return { code, desc, hint: OAUTH_ERROR_HINTS[code] || null };
}
function showAuthRedirectError(err){
  if(!err) return;
  const parts = [err.hint || "ההתחברות לא הושלמה", err.desc, "(" + err.code + ")"].filter(Boolean);
  openAuthSheet(parts.join(" — "));
  console.error("OAuth redirect error:", err);
}
async function handleInviteLinks(){
  const params = new URLSearchParams(location.search);
  const refId = params.get("ref");
  const groupId = params.get("group");
  let changed = false;
  if(refId && refId!==session.user.id && !followingSet.has(refId)){
    const { error } = await supabase.from("follows").insert({ follower_id:session.user.id, followee_id:refId });
    if(!error){ followingSet.add(refId); toast("התחלת לעקוב אחרי החבר שהזמין אותך!"); changed = true; }
  }
  if(groupId){ await joinGroupFromLink(groupId); changed = true; pendingGroupSwitch = true; }
  if(changed || refId || groupId) history.replaceState({magalim:true}, "", location.pathname + location.hash);
}
async function joinGroupFromLink(groupId){
  const already = myGroups.some(g=>g.id===groupId);
  if(already) return;
  if(!/^[0-9a-f-]{36}$/i.test(String(groupId||""))) return;   // מזהה לא תקין - לא שולחים לשרת
  try{
    const { data: res, error } = await supabase.rpc("join_group", { p_group_id: groupId });
    if(error) throw error;
    if(!res || !res.ok){
      if(res && res.error==="group_full") toast("הקבוצה מלאה");
      else if(res && res.error==="rate_limited") toast("נסו שוב בעוד כמה דקות");
      else if(res && res.error==="account_unavailable") toast("החשבון שלך אינו פעיל כרגע");
      return;
    }
    const g = res.group;
    if(!myGroups.some(x=>x.id===g.id)) myGroups.push({ id:g.id, name:g.name });
    activeGroupId = g.id;
    populateGroupSelect();
    toast('הצטרפת לקבוצה "'+escapeHtml(g.name)+'"!');
  }catch(err){
    console.warn("join group failed", err);
    toast("לא הצלחנו להצטרף לקבוצה. "+friendlyError(err, "נסו שוב."));
  }
}

/* ============ INVITE CODES (Phase 5) ============ */
async function getInviteQuota(){
  const [{ data: settings }, { data: profile }, { count }] = await Promise.all([
    supabase.from("app_settings").select("default_invites_per_user").eq("id",1).maybeSingle(),
    supabase.from("profiles").select("bonus_invites").eq("id",session.user.id).maybeSingle(),
    supabase.from("invites").select("id",{count:"exact",head:true}).eq("created_by",session.user.id),
  ]);
  const limit = (settings?.default_invites_per_user ?? 3) + (profile?.bonus_invites ?? 0);
  const used = count || 0;
  return { limit, used, remaining: Math.max(0, limit-used) };
}
async function getOrCreateInvite(type, circleId){
  // הקוד, המכסה והבדיקה שהמשתמש חבר במעגל נאכפים בשרת (create_invite)
  const { data: res, error } = await supabase.rpc("create_invite", { p_type:type, p_circle_id: type==="circle" ? circleId : null });
  if(error) throw error;
  if(res && res.ok) return res.code;
  const e = new Error(res && res.error==="quota_exceeded" ? "נוצלו כל ההזמנות שלך לשלב הבטא."
    : res && res.error==="rate_limited" ? "יצרתם הרבה הזמנות בזמן קצר. נסו שוב מאוחר יותר."
    : res && res.error==="account_unavailable" ? "החשבון שלך אינו פעיל כרגע."
    : "לא ניתן ליצור קישור הזמנה כרגע");
  e.code = res && res.error;
  throw e;
}
function inviteErrorMessage(code){
  if(code==="invite_expired") return "קישור ההזמנה הזה כבר לא בתוקף.";
  if(code==="invite_maxed") return "קישור ההזמנה הזה כבר נוצל במלואו.";
  if(code==="own_invite") return "זו ההזמנה שלך :)";
  if(code==="rate_limited") return "ניסיתם יותר מדי פעמים. נסו שוב בעוד כמה דקות.";
  if(code==="group_full") return "הקבוצה מלאה.";
  if(code==="account_unavailable") return "החשבון שלך אינו פעיל כרגע.";
  return "קישור ההזמנה לא נמצא או שאינו תקין.";
}
async function handleInviteCode(code){
  if(!session){
    sessionStorage.setItem("pendingInviteCode", code);
    openAuthSheet(null, null, "הוזמנתם להצטרף!");
    $("tabSignup").click();
    return;
  }
  sessionStorage.removeItem("pendingInviteCode");
  const { data, error } = await supabase.rpc("get_invite_preview", { p_code: code });
  if(error || !data || !data.ok){ toast(inviteErrorMessage(data && data.error)); return; }
  openInvitePreview(code, data);
}
function openInvitePreview(code, data){
  const actionText = data.invite_type==="circle" ? `הצטרפות למעגל "${escapeHtml(data.circle_name||'')}"` : "הצטרפות כחברים";
  const inviterName = escapeHtml(data.inviter_name||'מטייל/ת');
  $("inviteBody").innerHTML = `
    <div class="invite-hero">
      <div class="invite-mark"><img src="./logo.png" alt=""></div>
      <h2 class="invite-title">${inviterName} הזמינ/ה אותך למסע</h2>
      <p class="invite-sub">תגלו מקומות, תצברו נקודות ותראו מי מכיר את ישראל טוב יותר.</p>
      <div class="invite-preview">
        <div class="invite-preview-item">${uiIcon("region",16)}<b>${LANDMARKS.length||''}</b> מקומות בישראל</div>
        <div class="invite-preview-item">${uiIcon("points",16)}נקודות על כל כיבוש</div>
        <div class="invite-preview-item">${uiIcon("trophy",16)}תגים והישגים</div>
      </div>
      <p class="invite-action-note">${actionText}</p>
    </div>
    <button class="btn btn-primary btn-block" id="inviteAcceptBtn">הצטרפו למסע</button>
    <button class="btn btn-ghost btn-block" id="inviteDismissBtn" style="margin-top:var(--space-2);">לא עכשיו</button>
  `;
  $("inviteAcceptBtn").onclick = async ()=>{
    $("inviteAcceptBtn").disabled = true;
    const { data: result, error } = await supabase.rpc("redeem_invite", { p_code: code });
    if(error || !result || !result.ok){
      toast(inviteErrorMessage(result && result.error));
      closeSheet("inviteSheet","inviteScrim");
      return;
    }
    closeSheet("inviteSheet","inviteScrim");
    toast(data.invite_type==="circle" ? "הצטרפת למעגל!" : "עכשיו אתם חברים!");
    await bootUserData();
    navigate("#/board");
    switchBoardTab(data.invite_type==="circle" ? "group" : "leaders");
  };
  $("inviteDismissBtn").onclick = ()=>{ closeSheet("inviteSheet","inviteScrim"); navigate("#/map"); };
  openSheet("inviteSheet","inviteScrim");
}

/* ============ ADMIN DASHBOARD (Phase 7) ============ */
let adminOpenPromise = null;
function openAdmin(){
  // ברענון ישיר של #/admin הפתיחה מתחילה כבר ב-bootPublic() (לפני שהיעדים נטענו) וגם
  // מ-applyRoute() בסופו - שתי הקריאות חולקות את אותה פתיחה במקום לרנדר פעמיים.
  if(adminOpenPromise) return adminOpenPromise;
  if(!$("adminScreen").classList.contains("hidden")) return Promise.resolve();   // כבר פתוח
  adminOpenPromise = openAdminImpl().finally(()=>{ adminOpenPromise = null; });
  return adminOpenPromise;
}
async function openAdminImpl(){
  // ברענון ישיר של #/admin, applyRoute() רץ מתוך bootPublic() לפני ש-session ו-myProfile נטענו -
  // בלי ההמתנה הזו מנהל אמיתי נזרק למפה עם "אין הרשאה". מחכים לשחזור ה-session ולפרופיל.
  if(!session || !myProfile){
    try{
      const { data } = await supabase.auth.getSession();
      if(data && data.session){
        if(!session) session = data.session;
        if(!myProfile) await loadMyProfile();
      }
    }catch(e){ console.error(e); }
    if(location.hash!=="#/admin") return;   // המשתמש ניווט הלאה בזמן ההמתנה
  }
  if(!session || !myProfile || !myProfile.is_admin){
    toast("אין לך הרשאה לצפות בעמוד הזה.");
    navigate("#/map", false);
    return;
  }
  $("adminScreen").classList.remove("hidden");
  // חזרה מיעד שנפתח מהרשימות: אותו מקום בדיוק, בלי לטעון הכול מחדש
  const back = admState.returnTo; admState.returnTo = null;
  if(back && Date.now()-back.at < 10*60*1000){ $("adminScreen").scrollTop = back.top; return; }
  await renderAdminDashboard();
}
function closeAdmin(){
  $("adminScreen").classList.add("hidden");
  while(navStack.length && navStack[navStack.length-1]==="#/admin") navStack.pop();   // נשאר כשחזרו לכאן ב"אחורה" של הדפדפן
  goBack();
}
/* ============ לוח ניהול: שימוש, משתמשים, תוכן ומערכת ============ */
// הכול נקרא מ-get_admin_insights / get_admin_users_activity (migrations_admin_insights.sql) -
// פונקציות שרת שבודקות is_admin בעצמן ולא סופרות את פעילות המנהלים במדדי המשתמשים.
// אם המיגרציה עוד לא רצה, המסך נשאר שמיש: הודעה ברורה + רשימת המשתמשים הבסיסית.
const VISITOR_STAT_LABELS = {
  visitors_today:"מבקרים היום", visitors_7d:"מבקרים (7 ימים)", visitors_30d:"מבקרים (30 יום)",
  visits_today:"כניסות היום", visits_7d:"כניסות (7 ימים)", visits_30d:"כניסות (30 יום)",
  guest_visits_7d:"כניסות אורחים (7 ימים)", member_visits_7d:"כניסות רשומים (7 ימים)",
};
// שמות האירועים ש-track() כותב בפועל, בעברית. אירוע שלא מופיע כאן מוצג בשמו הגולמי.
const EVENT_LABELS = {
  session_started:"כניסות לאפליקציה", recommendation_generated:"המלצות שהוצגו", weekend_planner_shown:"מתכנן סופ״ש הוצג",
  map_opened:"פתיחות מפה", destination_viewed:"צפיות ביעד", search_used:"חיפושים", discovery_started:"\"מה היום\" נפתח",
  next_destination_clicked:"לחיצות על היעד המומלץ", destination_saved:"שמירות יעד", share_used:"שיתופים",
  navigation_started:"התחלות ניווט", trip_started:"יציאה לטיול (מצב טיול)", trip_ended:"סיום טיול",
  checkin_completed:"צ׳ק-אינים", checkin_failed:"צ׳ק-אינים שנכשלו", badge_unlocked:"תגים שנפתחו",
  install_prompt_accepted:"התקנות לאפליקציה", signup_completed:"הרשמות", collection_progressed:"התקדמות באוסף",
  trip_post_created:"הצעות לשותפי טיול", water_report_submitted:"דיווחי מצב מים", rain_banner_map:"באנר גשם → מפה",
  rain_banner_place:"באנר גשם → יעד", seasonal_places_opened:"פתיחות של מקומות העונה", trip_join_requested:"בקשות הצטרפות לטיול",
  mystery_guess_opened:"פתיחות של החידה השבועית", mystery_guess:"ניחושים בחידה", mystery_area_opened:"פתיחות של אזור החידה במפה",
};
const ADM_PLATFORM_LABELS = { android:"אנדרואיד", ios:"אייפון / אייפד", desktop:"מחשב" };
const ADM_WEEKDAYS = ["א׳","ב׳","ג׳","ד׳","ה׳","ו׳","ש׳"];
const ADM_DAILY_METRICS = [
  { id:"sessions", label:"כניסות" }, { id:"visitors", label:"מבקרים" }, { id:"members", label:"משתמשים פעילים" },
  { id:"checkins", label:"צ׳ק-אינים" }, { id:"signups", label:"הרשמות" },
];
const ADM_USER_FILTERS = [
  { id:"all", label:"הכל" }, { id:"active7", label:"פעילים השבוע" }, { id:"dormant", label:"רדומים" },
  { id:"never", label:"לא חזרו" }, { id:"nocheckin", label:"בלי צ׳ק-אין" }, { id:"new", label:"חדשים (30 יום)" },
];
let admState = { insights:null, users:[], usersFull:true, filter:"all", sort:"active", query:"", dailyMetric:"sessions", tab:"Usage" };

const admNum = n => (Number(n)||0).toLocaleString("he-IL");
const admPct = (part, total) => total ? Math.round(100*part/total) : 0;
function admDayLabel(iso){
  const d = new Date(iso + "T12:00:00");
  return d.toLocaleDateString("he-IL", { day:"numeric", month:"numeric" });
}
// אריח-מספר: ערך גדול, שם, והקשר קצר. hint הוא הסבר מילולי (לא צבע) לפרשנות.
function admTile(value, label, hint){
  return `<div class="adm-tile"><div class="adm-tile-v">${value}</div><div class="adm-tile-l">${label}</div>${hint ? `<div class="adm-tile-h">${hint}</div>` : ""}</div>`;
}
// עמודות אנכיות: סדרה אחת, צבע אחד, בלי מקרא. ריחוף/הקשה מציגים תווית לעמודה, ו"טבלה"
// פותחת את אותם נתונים כטבלה (לקורא-מסך ולמי שרוצה מספרים מדויקים).
function admBars(values, labels, opts){
  opts = opts || {};
  const max = Math.max(1, ...values);
  const tip = opts.tip || ((v,l)=> l+": "+admNum(v));
  const bars = values.map((v,i)=>`<span class="adm-bar${opts.marked===i?" is-marked":""}" style="height:${v ? Math.max(3, v/max*100) : 0}%" data-tip="${escapeHtml(tip(v, labels[i]))}"></span>`).join("");
  const axis = opts.axis || [labels[0], labels[Math.floor(labels.length/2)], labels[labels.length-1]];
  return `<figure class="adm-chart" aria-label="${escapeHtml(opts.title||"")}">
    <div class="adm-chart-max" aria-hidden="true">${admNum(max)}</div>
    <div class="adm-bars${values.length > 20 ? " is-dense" : ""}" aria-hidden="true">${bars}<div class="adm-tipbox" hidden></div></div>
    <div class="adm-axis" aria-hidden="true">${axis.map(a=>`<span>${escapeHtml(a)}</span>`).join("")}</div>
    <details class="adm-table"><summary>טבלה</summary><table><tbody>${values.map((v,i)=>`<tr><th scope="row">${escapeHtml(labels[i])}</th><td>${admNum(v)}</td></tr>`).join("")}</tbody></table></details>
  </figure>`;
}
// עמודות אופקיות: שם, מסלול, מספר ואחוז - לרשימות קצרות (משפך, אחוזי שימוש, אזורים).
function admHBars(rows, total){
  const max = Math.max(1, ...rows.map(r=>r.n));
  return `<div class="adm-hbars">${rows.map(r=>`<div class="adm-hbar">
      <div class="adm-hbar-top"><span class="adm-hbar-label">${escapeHtml(r.label)}</span>
        <span class="adm-hbar-val">${admNum(r.n)}${total ? `<small>${admPct(r.n, total)}%</small>` : ""}</span></div>
      <div class="adm-hbar-track"><i style="width:${r.n ? Math.max(2, r.n/(total||max)*100) : 0}%"></i></div>
      ${r.note ? `<div class="adm-hbar-note">${escapeHtml(r.note)}</div>` : ""}
    </div>`).join("")}</div>`;
}
function wireAdmCharts(root){
  root.querySelectorAll(".adm-bars").forEach(el=>{
    const box = el.querySelector(".adm-tipbox");
    const bars = [...el.querySelectorAll(".adm-bar")];
    const show = (x)=>{
      const r = el.getBoundingClientRect();
      // RTL: העמודה הראשונה (הישנה ביותר) מימין
      const idx = Math.max(0, Math.min(bars.length-1, Math.floor((r.right - x) / (r.width / bars.length))));
      bars.forEach((b,i)=> b.classList.toggle("is-hover", i===idx));
      box.textContent = bars[idx].dataset.tip;
      box.hidden = false;
      const bx = bars[idx].getBoundingClientRect();
      box.style.left = Math.max(0, Math.min(r.width - box.offsetWidth, bx.left - r.left + bx.width/2 - box.offsetWidth/2)) + "px";
    };
    const hide = ()=>{ box.hidden = true; bars.forEach(b=> b.classList.remove("is-hover")); };
    el.onpointermove = e=> show(e.clientX);
    el.onpointerdown = e=> show(e.clientX);
    el.onpointerleave = hide;
  });
}

async function renderAdminDashboard(){
  $("admUpdatedAt").textContent = "טוען נתונים…";
  loadAdminSettingsForm();
  renderAdminMysteries();
  ["admPulse","admDaily","admRetention","admActivation","admFunnel","admWhen","admDevices","admFeatures"].forEach(id=> $(id).innerHTML = "");
  $("admPulse").innerHTML = `<div class="adm-tiles">${Array.from({length:8}).map(()=>'<div class="adm-tile"><div class="skel skel-line" style="width:60%;height:26px"></div><div class="skel skel-line" style="width:80%;margin-top:8px"></div></div>').join("")}</div>`;
  $("adminUsersList").innerHTML = skeletonRows(4);
  const [ins, vis, users, reports] = await Promise.all([
    supabase.rpc("get_admin_insights"),
    supabase.rpc("get_visitor_stats"),
    supabase.rpc("get_admin_users_activity", { p_limit: 1000 }),
    supabase.from("user_reports").select("id,reporter_id,reported_user_id,reason,message,created_at").order("created_at",{ ascending:false }).limit(20),
  ]);
  renderAdminVisitorStats(vis.error ? null : vis.data);
  if(ins.error || !ins.data){
    console.warn("admin insights unavailable:", ins.error && ins.error.message);
    admState.insights = null;
    $("admPulse").innerHTML = "";
    $("admInsightsBody").classList.add("hidden");
    $("admContent").innerHTML = '<p class="adm-foot">נתוני התוכן והמערכת יוצגו אחרי עדכון מסד הנתונים.</p>';
    $("admTotals").innerHTML = ""; $("admHealth").innerHTML = "";
    $("admNotice").innerHTML = `<div class="adm-notice">${uiIcon("warning",16)}<div><b>הנתונים המורחבים עוד לא זמינים.</b> צריך להריץ את <code dir="ltr">supabase/migrations_admin_insights.sql</code> על מסד הנתונים. עד אז מוצגים כאן רק נתוני הכניסות ורשימת המשתמשים.</div></div>`;
  } else {
    $("admNotice").innerHTML = "";
    $("admInsightsBody").classList.remove("hidden");
    admState.insights = ins.data;
    renderAdminInsights(ins.data);
  }
  if(users.error || !users.data){
    // גיבוי: הרשימה הבסיסית שהייתה קודם, בלי נתוני פעילות
    const { data: basic, error } = await supabase.rpc("get_admin_users_list", { p_limit: 300 });
    admState.users = error || !basic ? [] : basic;
    admState.usersFull = false;
    if(error){ $("adminUsersList").innerHTML = errorStateHtml("שגיאה בטעינת רשימת המשתמשים.", renderAdminDashboard); }
  } else {
    admState.users = users.data;
    admState.usersFull = true;
  }
  renderAdminUsers();
  renderAdminUserReports(reports.error ? null : reports.data);
  $("admUpdatedAt").textContent = "עודכן " + new Date().toLocaleTimeString("he-IL", { hour:"2-digit", minute:"2-digit" }) + " · לא כולל פעילות של מנהלים";
}
const admReasonLabel = (list, id)=> (list.find(r=> r.id===id) || {}).label || id || "";
function renderAdminUserReports(rows){
  const el = $("admUserReports");
  if(!rows){ el.innerHTML = '<div class="adm-sub">דיווחים על משתמשים</div><p class="adm-foot">הדיווחים לא נטענו. נסו "רענון".</p>'; return; }
  if(!rows.length){ el.innerHTML = ""; return; }
  const who = id=>{ const u = admState.users.find(x=> x.id===id); return escapeHtml((u && (u.name || u.email)) || "משתמש/ת"); };
  el.innerHTML = `<div class="adm-sub">דיווחים אחרונים על משתמשים</div><div class="adm-msgs">${rows.map(r=>`<div class="adm-msg">
      <div class="adm-msg-meta">${timeAgo(r.created_at)} · דיווח מאת ${who(r.reporter_id)}</div>
      <div><b>${who(r.reported_user_id)}</b> · ${escapeHtml(admReasonLabel(USER_REPORT_REASONS, r.reason))}</div>
      ${r.message ? `<div>${escapeHtml(r.message)}</div>` : ""}</div>`).join("")}</div>`;
}
function renderAdminVisitorStats(vstats){
  const el = $("adminVisitorStats");
  if(!vstats){ el.innerHTML = '<div class="empty-state" style="font-size:14px;">אין עדיין נתוני כניסות.</div>'; return; }
  el.innerHTML = Object.entries(VISITOR_STAT_LABELS).map(([key,label])=>
    `<div class="stat-box"><div class="v">${admNum(vstats[key])}</div><div class="l">${label}</div></div>`).join("");
}
function renderAdminInsights(d){
  const a = d.activity || {}, u = d.users || {}, f = d.funnel || {}, t = d.totals || {};
  // ---- הדופק: האם יש שימוש אמיתי
  const minutes = Number(a.avg_session_min)||0;
  $("admPulse").innerHTML = `<div class="adm-tiles">
    ${admTile(admNum(a.dau), "פעילים היום", "משתמשים רשומים")}
    ${admTile(admNum(a.wau), "פעילים השבוע", u.total ? admPct(a.wau, u.total)+"% מהרשומים" : "")}
    ${admTile(admNum(a.mau), "פעילים החודש", u.total ? admPct(a.mau, u.total)+"% מהרשומים" : "")}
    ${admTile((a.stickiness_pct||0)+"%", "חזרה יומית", "פעילים ביום ממוצע ÷ פעילי החודש")}
    ${admTile(admNum(a.sessions_30d), "כניסות ב-30 יום", admNum(a.member_sessions_30d)+" רשומים · "+admNum(a.guest_sessions_30d)+" אורחים")}
    ${admTile(admNum(a.visitors_30d), "מכשירים שונים", "ב-30 יום, כולל אורחים")}
    ${admTile(minutes ? minutes.toLocaleString("he-IL")+" דק׳" : "—", "משך כניסה ממוצע", "בכניסות עם יותר מפעולה אחת")}
    ${admTile((a.returning_pct||0)+"%", "כניסות חוזרות", "ממכשיר שכבר היה באפליקציה")}
  </div>`;
  // ---- 30 יום
  renderAdminDaily();
  // ---- שימור
  const ret = d.retention || {};
  const retTile = (k, label)=>{
    const r = ret[k] || {};
    return `<div class="adm-ret"><div class="adm-ret-v">${r.pct==null ? "—" : r.pct+"%"}</div><div class="adm-ret-l">${label}</div>
      <div class="adm-hbar-track"><i style="width:${r.pct||0}%"></i></div><div class="adm-ret-b">מתוך ${admNum(r.base)} שנרשמו לפני כן</div></div>`;
  };
  $("admRetention").innerHTML = `<div class="adm-rets">${retTile("d1","חזרו אחרי יום")}${retTile("d7","חזרו אחרי שבוע")}${retTile("d30","חזרו אחרי חודש")}</div>
    <p class="adm-foot">${admNum(u.never_returned)} משתמשים לא חזרו אחרי היום הראשון · ${admNum(u.dormant_30d)} היו פעילים בעבר ולא נכנסו 30 יום</p>`;
  // ---- הפעלה: אחוז מהרשומים שעשו כל דבר
  $("admActivation").innerHTML = admHBars([
    { label:"ביצעו צ׳ק-אין", n:u.with_checkin },
    { label:"שמרו יעד לרשימת המשאלות", n:u.with_save },
    { label:"הפעילו התראות למכשיר", n:u.with_push },
    { label:"פתחו תג", n:u.with_badges },
    { label:"יש להם חברים באפליקציה", n:u.with_friends },
    { label:"חברים בקבוצה", n:u.in_groups },
  ], u.total) + `<p class="adm-foot">מתוך ${admNum(u.total)} משתמשים רשומים · ${admNum(u.new_7d)} הצטרפו השבוע, ${admNum(u.new_30d)} בחודש</p>`;
  // ---- משפך כניסות
  $("admFunnel").innerHTML = admHBars([
    { label:"כניסות לאפליקציה", n:f.sessions },
    { label:"פתחו את המפה", n:f.map },
    { label:"צפו בעמוד יעד", n:f.destination },
    { label:"התחילו ניווט או טיול", n:f.go },
    { label:"ביצעו צ׳ק-אין", n:f.checkin },
  ], f.sessions) + `<p class="adm-foot">כל שלב נספר לפי כניסות: מתוך כל הכניסות, בכמה הגיעו לשלב הזה</p>`;
  // ---- מתי
  const hours = d.hours || [], wd = d.weekdays || [];
  const peakH = hours.indexOf(Math.max(...hours)), peakD = wd.indexOf(Math.max(...wd));
  $("admWhen").innerHTML = `<div class="adm-sub">לפי שעה ביום <small>${hours.some(Boolean) ? "שיא: "+peakH+":00" : ""}</small></div>`
    + admBars(hours, hours.map((_,h)=> h+":00"), { title:"כניסות לפי שעה", axis:["0:00","12:00","23:00"], tip:(v,l)=> l+" · "+admNum(v)+" כניסות" })
    + `<div class="adm-sub">לפי יום בשבוע <small>${wd.some(Boolean) ? "שיא: יום "+ADM_WEEKDAYS[peakD] : ""}</small></div>`
    + admBars(wd, ADM_WEEKDAYS, { title:"כניסות לפי יום בשבוע", axis:ADM_WEEKDAYS, tip:(v,l)=> "יום "+l+" · "+admNum(v)+" כניסות" });
  // ---- מכשירים
  const plats = a.platforms || {};
  const platRows = Object.entries(plats).sort((x,y)=>y[1]-x[1]).map(([k,n])=>({ label: ADM_PLATFORM_LABELS[k]||k, n }));
  const platTotal = platRows.reduce((s,r)=>s+r.n, 0);
  $("admDevices").innerHTML = `<div class="adm-tiles adm-tiles-3">
      ${admTile(a.installed_pct==null ? "—" : a.installed_pct+"%", "מהאפליקציה המותקנת", "ולא מהדפדפן")}
      ${admTile(String(a.sessions_per_member||0), "כניסות למשתמש פעיל", "ב-30 יום")}
      ${admTile(admNum(t.push_devices), "מכשירים עם התראות", "")}
    </div>`
    + (platRows.length ? admHBars(platRows, platTotal) : "")
    + `<p class="adm-foot">סוג המכשיר ואפליקציה-מותקנת נאספים מעדכון זה והלאה, ולכן יתמלאו בהדרגה</p>`;
  // ---- תכונות
  const ev = d.events_30d || {};
  const evRows = Object.entries(ev).filter(([k])=> k!=="session_started").sort((x,y)=> y[1].n-x[1].n);
  $("admFeatures").innerHTML = evRows.length
    ? `<div class="adm-list">${evRows.map(([k,v])=>`<div class="adm-row"><span>${escapeHtml(EVENT_LABELS[k]||k)}</span><b>${admNum(v.n)}</b><small>${v.users ? admNum(v.users)+" משתמשים" : "אורחים"}</small></div>`).join("")}</div>`
    : '<div class="empty-state" style="font-size:14px;">אין אירועים ב-30 הימים האחרונים</div>';
  renderAdminContent(d);
}
function renderAdminDaily(){
  const d = admState.insights;
  if(!d) return;
  const days = d.daily || [];
  const m = ADM_DAILY_METRICS.find(x=>x.id===admState.dailyMetric) || ADM_DAILY_METRICS[0];
  const vals = days.map(x=> Number(x[m.id])||0);
  const total = vals.reduce((s,v)=>s+v,0);
  $("admDaily").innerHTML = `<div class="chip-row adm-metric-chips" role="group" aria-label="מדד בגרף">${ADM_DAILY_METRICS.map(x=>
      `<button type="button" class="chip${x.id===m.id?" active":""}" aria-pressed="${x.id===m.id}" data-metric="${x.id}">${x.label}</button>`).join("")}</div>
    <div class="adm-sub">${m.label} ביום <small>סה״כ ${admNum(total)} ב-30 יום</small></div>`
    + admBars(vals, days.map(x=> admDayLabel(x.d)), { title:m.label+" ב-30 הימים האחרונים", marked: vals.length-1,
        tip:(v,l)=> l+" · "+admNum(v)+" "+m.label });
  $("admDaily").querySelectorAll("[data-metric]").forEach(b=> b.onclick = ()=>{ admState.dailyMetric = b.dataset.metric; renderAdminDaily(); });
  wireAdmCharts($("admDaily"));
  wireAdmCharts($("admWhen"));
}
function renderAdminContent(d){
  const c = d.content || {}, t = d.totals || {}, h = d.health || {};
  const list = (rows, unit)=> rows && rows.length
    ? `<ol class="adm-rank">${rows.map(r=>`<li><a href="#/destination/${encodeURIComponent(r.id)}" class="adm-rank-name">${escapeHtml(r.name||r.id)}</a><b>${admNum(r.n)}</b><small>${unit}${r.users ? " · "+admNum(r.users)+" אנשים" : ""}</small></li>`).join("")}</ol>`
    : '<p class="adm-foot">אין עדיין נתונים</p>';
  const regions = Object.entries(c.views_by_region || {}).sort((x,y)=>y[1]-x[1]).map(([r,n])=>({ label: REGIONS[r]||r, n }));
  const regTotal = regions.reduce((s,r)=>s+r.n,0);
  $("admContent").innerHTML = `
    <div class="section-head" style="margin-top:var(--space-4)"><h2>היעדים הנצפים ביותר (30 יום)</h2></div>${list(c.top_viewed, "צפיות")}
    <div class="section-head"><h2>צפיות לפי אזור</h2></div>${regions.length ? admHBars(regions, regTotal) : '<p class="adm-foot">אין עדיין נתונים</p>'}
    <div class="section-head"><h2>הכי נשמרים</h2></div>${list(c.top_saved, "שמירות")}
    <div class="section-head"><h2>הכי הרבה צ׳ק-אינים</h2></div>${list(c.top_checked, "צ׳ק-אינים")}
    <div class="section-head"><h2>תמונות ביעדים</h2></div>
    <div class="adm-tiles adm-tiles-3">
      ${admTile(admNum(c.landmarks), "יעדים במערכת", "")}
      ${admTile(admPct(c.with_stock_photo, c.landmarks)+"%", "עם צילום", admNum(c.with_stock_photo)+" יעדים")}
      ${admTile(admNum(c.with_user_photo), "עם תמונת מטיילים", "")}
    </div>`;
  $("admContent").querySelectorAll("a.adm-rank-name").forEach(link=> link.onclick = e=>{
    e.preventDefault();
    admState.returnTo = { top: $("adminScreen").scrollTop, at: Date.now() };
    navigate(link.getAttribute("href"));
  });
  const tot = [
    ["צ׳ק-אינים", t.checkins, admNum(t.checkins_30d)+" ב-30 יום"], ["עם תמונה", t.checkins_with_photo], ["עם ביקורת", t.checkins_with_review],
    ["יעדים שמורים", t.saves], ["נקודות שחולקו", t.points], ["תגים שנפתחו", t.badges],
    ["דיווחי שטח", t.field_reports], ["תמונות מטיילים", t.user_photos], ["לייקים", t.likes],
    ["ניחושי חידה", t.mystery_guesses], ["פתרונות חידה", t.mystery_solves], ["חידות מתוזמנות", t.mysteries_scheduled],
    ["הצעות לשותפי טיול", t.trip_posts], ["בקשות הצטרפות", t.trip_requests], ["חברויות", t.friendships, admNum(t.friend_requests_pending)+" ממתינות"],
    ["קבוצות", t.groups, admNum(t.group_members)+" חברים"], ["הזמנות שנוצרו", t.invites, admNum(t.invite_uses)+" מומשו"],
    ["התראות ב-30 יום", t.notifications_30d, t.notifications_read_pct==null ? "" : t.notifications_read_pct+"% נקראו"],
  ];
  $("admTotals").innerHTML = `<div class="adm-tiles adm-tiles-3">${tot.map(([l,v,hint])=> admTile(admNum(v), l, hint||"")).join("")}</div>`;
  const when = iso=> iso ? timeAgo(iso) : "";
  const msgs = (rows, render)=> rows && rows.length ? `<div class="adm-msgs">${rows.map(render).join("")}</div>` : "";
  $("admHealth").innerHTML = `<div id="admTesters"></div><div class="adm-tiles adm-tiles-3">
      ${admTile(admNum(h.errors_7d), "שגיאות באפליקציה", "ב-7 ימים")}
      ${admTile(admNum(h.feedback_total), "פניות ורעיונות", "")}
      ${admTile(admNum(h.place_corrections), "דיווחי טעות ביעד", "")}
      ${admTile(admNum(h.user_reports), "דיווחים על משתמשים", "")}
      ${admTile(admNum(h.waitlist), "ברשימת ההמתנה", "")}
      ${admTile(admNum(t.friend_requests_pending), "בקשות חברות ממתינות", "")}
    </div>`
    + (h.feedback_recent && h.feedback_recent.length ? `<div class="adm-sub">פניות אחרונות</div>` : "")
    + msgs(h.feedback_recent, r=>`<div class="adm-msg"><div class="adm-msg-meta">${r.type==="idea"?"רעיון":r.type==="bug"?"תקלה":escapeHtml(r.type||"פנייה")} · ${when(r.at)}</div><div>${escapeHtml(r.message||"")}</div></div>`)
    + (h.corrections_recent && h.corrections_recent.length ? `<div class="adm-sub">דיווחי טעות אחרונים</div>` : "")
    + msgs(h.corrections_recent, r=>`<div class="adm-msg"><div class="adm-msg-meta">${escapeHtml(r.name||"")} · ${escapeHtml(admReasonLabel(PLACE_REPORT_REASONS.concat(PHOTO_REPORT_REASONS), r.reason))} · ${when(r.at)}</div>${r.message?`<div>${escapeHtml(r.message)}</div>`:""}</div>`)
    + (h.errors_recent && h.errors_recent.length ? `<div class="adm-sub">שגיאות אחרונות</div>` : "")
    + msgs(h.errors_recent, r=>`<div class="adm-msg is-error"><div class="adm-msg-meta">${when(r.at)}</div><div dir="ltr">${escapeHtml(r.message||"")}</div></div>`);
  renderAdmTesters();
}

/* ---- משתמשים ---- */
function admUserStatus(u){
  if(!u.last_active_at) return { id:"never", label:"לא הופעל" };
  const days = (Date.now() - new Date(u.last_active_at).getTime()) / 86400000;
  const today = new Date(u.last_active_at).toDateString() === new Date().toDateString();
  if(today) return { id:"today", label:"פעיל היום" };
  if(days < 7) return { id:"week", label:"פעיל השבוע" };
  if(days < 30) return { id:"month", label:"פעיל החודש" };
  return { id:"dormant", label:"רדום" };
}
function admUserMatches(u, f){
  const st = admUserStatus(u);
  const ageDays = (Date.now() - new Date(u.created_at).getTime()) / 86400000;
  switch(f){
    case "active7": return st.id==="today" || st.id==="week";
    case "dormant": return st.id==="dormant";
    // נרשמו לפני יותר מיממה, ולא נראתה פעילות אחרי היום הראשון שלהם
    case "never": return ageDays > 1 && (!u.last_active_at || new Date(u.last_active_at) - new Date(u.created_at) < 86400000);
    case "nocheckin": return !u.checkins;
    case "new": return ageDays <= 30;
    default: return true;
  }
}
function renderAdminUsers(){
  const users = admState.users || [];
  const members = users.filter(u=> !u.is_admin);
  const filtersEl = $("admUserFilters");
  filtersEl.innerHTML = ADM_USER_FILTERS.map(f=>{
    const n = admState.usersFull || f.id==="all" || f.id==="new" ? members.filter(u=> admUserMatches(u, f.id)).length : null;
    return `<button type="button" class="chip${admState.filter===f.id?" active":""}" aria-pressed="${admState.filter===f.id}" data-f="${f.id}">${f.label}${n==null?"":` <span class="adm-chip-n">${n}</span>`}</button>`;
  }).join("");
  filtersEl.querySelectorAll("[data-f]").forEach(b=> b.onclick = ()=>{ admState.filter = b.dataset.f; renderAdminUsers(); });
  $("admUsersSummary").innerHTML = admState.usersFull ? `<div class="adm-tiles adm-tiles-3">
      ${admTile(admNum(members.length), "משתמשים רשומים", users.length-members.length ? "+ "+(users.length-members.length)+" מנהלים" : "")}
      ${admTile(admNum(members.filter(u=> admUserMatches(u,"active7")).length), "פעילים השבוע", "")}
      ${admTile(admNum(members.filter(u=> u.checkins>0).length), "ביצעו צ׳ק-אין", "")}
    </div>` : `<p class="adm-foot">נתוני פעילות לכל משתמש יופיעו אחרי הרצת המיגרציה. בינתיים: שם, אימייל ותאריך הצטרפות.</p>`;
  const q = admState.query.trim().toLowerCase();
  const sorters = {
    active: (a,b)=> (b.last_active_at ? new Date(b.last_active_at) : 0) - (a.last_active_at ? new Date(a.last_active_at) : 0),
    joined: (a,b)=> new Date(b.created_at) - new Date(a.created_at),
    sessions: (a,b)=> (b.sessions_30d||0) - (a.sessions_30d||0),
    checkins: (a,b)=> (b.checkins||0) - (a.checkins||0),
    points: (a,b)=> (b.points||0) - (a.points||0),
  };
  const rows = users.filter(u=> admUserMatches(u, admState.filter) && (!q || (u.name||"").toLowerCase().includes(q) || (u.email||"").toLowerCase().includes(q)))
    .sort(sorters[admState.sort] || sorters.active);
  $("admUsersCount").textContent = rows.length===users.length ? `${rows.length} משתמשים` : `${rows.length} מתוך ${users.length} משתמשים`;
  const listEl = $("adminUsersList");
  if(!rows.length){ listEl.innerHTML = '<div class="empty-state" style="font-size:14px;">אין משתמשים שמתאימים לסינון</div>'; return; }
  listEl.innerHTML = rows.map(u=>{
    const name = escapeHtml((u.name || "מטייל/ת").trim());
    const st = admUserStatus(u);
    const badges = (u.is_admin ? `<span class="admin-badge">מנהל</span>` : "")
      + (u.account_status && u.account_status!=="active" ? `<span class="admin-badge suspended">${u.account_status==="suspended" ? "מושעה" : escapeHtml(u.account_status)}</span>` : "");
    const full = admState.usersFull;
    const stats = full ? `<div class="adm-user-stats">
        <span><b>${admNum(u.sessions_30d)}</b> כניסות</span><span><b>${admNum(u.active_days_30d)}</b> ימים פעילים</span>
        <span><b>${admNum(u.checkins)}</b> צ׳ק-אין</span><span><b>${admNum(u.saves)}</b> שמורים</span><span><b>${admNum(u.points)}</b> נק׳</span>
      </div>` : "";
    const detail = full ? `<dl class="adm-user-detail">
        <div><dt>הצטרף</dt><dd>${new Date(u.created_at).toLocaleDateString("he-IL")}</dd></div>
        <div><dt>פעילות אחרונה</dt><dd>${u.last_active_at ? new Date(u.last_active_at).toLocaleString("he-IL",{dateStyle:"short",timeStyle:"short"}) : "—"}</dd></div>
        <div><dt>התחבר לאחרונה</dt><dd>${u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString("he-IL") : "—"}</dd></div>
        <div><dt>פעולות ב-30 יום</dt><dd>${admNum(u.events_30d)}</dd></div>
        <div><dt>תגים</dt><dd>${admNum(u.badges)}</dd></div>
        <div><dt>חברים</dt><dd>${admNum(u.friends)}</dd></div>
        <div><dt>התראות</dt><dd>${u.has_push ? "מופעלות" : "כבויות"}</dd></div>
        <div><dt>מכשיר</dt><dd>${u.platform ? (ADM_PLATFORM_LABELS[u.platform]||escapeHtml(u.platform)) : "—"}${u.installed ? " · מותקנת" : ""}</dd></div>
      </dl>` : "";
    return `<details class="adm-user">
      <summary class="admin-user-row">
        <div class="lb-avatar" style="background:${stringColor(name)}">${name.charAt(0)||"א"}</div>
        <div class="admin-user-info">
          <div class="admin-user-name">${name}${badges}</div>
          <div class="admin-user-sub">${escapeHtml(u.email||"")}</div>
          <div class="admin-user-sub adm-when">הצטרף ${timeAgo(u.created_at)}${full && u.last_active_at ? " · פעיל לאחרונה "+timeAgo(u.last_active_at) : ""}</div>
        </div>
        ${full ? `<span class="adm-status adm-status-${st.id}">${st.label}</span>` : ""}
      </summary>
      ${stats}${detail}
    </details>`;
  }).join("");
}
function exportAdminUsersCsv(){
  const cols = [["name","שם"],["email","אימייל"],["created_at","הצטרפות"],["last_active_at","פעילות אחרונה"],["last_sign_in_at","התחברות אחרונה"],
    ["sessions_30d","כניסות 30 יום"],["active_days_30d","ימים פעילים 30 יום"],["events_30d","פעולות 30 יום"],["checkins","צ׳ק-אינים"],["saves","שמורים"],
    ["points","נקודות"],["badges","תגים"],["friends","חברים"],["has_push","התראות"],["platform","מכשיר"],["installed","אפליקציה מותקנת"],
    ["account_status","סטטוס"],["is_admin","מנהל"]];
  const cell = v=>{
    if(v==null) return "";
    const s = String(v);
    // מונע הזרקת נוסחאות כשפותחים ב-Excel/Sheets
    const safe = /^[=+\-@]/.test(s) ? "'"+s : s;
    return /[",\n]/.test(safe) ? '"'+safe.replace(/"/g,'""')+'"' : safe;
  };
  const lines = [cols.map(c=>c[1]).join(",")].concat(admState.users.map(u=> cols.map(([k])=> cell(u[k])).join(",")));
  const blob = new Blob(["\uFEFF"+lines.join("\n")], { type:"text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "magalim-users-"+new Date().toISOString().slice(0,10)+".csv";
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(a.href), 2000);
}
function switchAdminTab(tab){
  admState.tab = tab;
  document.querySelectorAll("#admTabs [data-adm-tab]").forEach(b=>{
    const on = b.dataset.admTab===tab;
    b.classList.toggle("active", on); b.setAttribute("aria-selected", on ? "true" : "false");
    $("admPanel"+b.dataset.admTab).classList.toggle("hidden", !on);
    if(on) b.scrollIntoView({ block:"nearest", inline:"nearest" });
  });
}
function initAdminDashboardUI(){
  document.querySelectorAll("#admTabs [data-adm-tab]").forEach(b=> b.onclick = ()=> switchAdminTab(b.dataset.admTab));
  $("admRefreshBtn").onclick = ()=> renderAdminDashboard();
  $("admUsersCsvBtn").onclick = exportAdminUsersCsv;
  $("admUserSort").onchange = e=>{ admState.sort = e.target.value; renderAdminUsers(); };
  $("admUserSearch").oninput = e=>{ admState.query = e.target.value; renderAdminUsers(); };
}
async function loadAdminSettingsForm(){
  // בלי הערכים הקיימים אסור לשמור: מתג כבוי שלא נטען היה סוגר את ההרשמה לאתר
  const fields = ["admRegEnabled","admInviteOnly","admMaxUsers","admDefaultInvites","admSaveBtn"];
  const lock = on=> fields.forEach(id=>{ $(id).disabled = on; });
  lock(true);
  $("admSettingsError").innerHTML = "";
  let settings = null;
  try{ settings = (await supabase.from("app_settings").select("*").eq("id",1).maybeSingle()).data; }catch(e){ console.error(e); }
  $("admSettingsFields").classList.toggle("hidden", !settings);
  if(!settings) $("admSettingsError").innerHTML = errorStateHtml("ההגדרות לא נטענו, ולכן אי אפשר לשנות אותן כרגע.", loadAdminSettingsForm);
  if(settings){
    lock(false);
    $("admRegEnabled").checked = !!settings.registration_enabled;
    $("admInviteOnly").checked = !!settings.invite_only;
    $("admMaxUsers").value = settings.max_users ?? "";
    $("admDefaultInvites").value = settings.default_invites_per_user ?? 3;
  }
}
async function saveAdminSettings(){
  $("admSaveBtn").disabled = true;
  $("admSaveNote").classList.remove("show");
  const maxUsersVal = $("admMaxUsers").value.trim();
  const { error } = await supabase.from("app_settings").update({
    registration_enabled: $("admRegEnabled").checked,
    invite_only: $("admInviteOnly").checked,
    max_users: maxUsersVal==="" ? null : Number(maxUsersVal),
    default_invites_per_user: Number($("admDefaultInvites").value) || 0,
    updated_at: new Date().toISOString(),
  }).eq("id",1);
  $("admSaveBtn").disabled = false;
  $("admSaveNote").textContent = error ? "שגיאה בשמירת ההגדרות." : "ההגדרות נשמרו.";
  $("admSaveNote").classList.add("show");
}

/* ============ ADMIN: הוספת יעד ============ */
// הכתיבה עצמה רק דרך admin_add_landmark() בשרת (בודקת is_admin ומאמתת כל שדה) - כאן רק
// פענוח מיקום נוח, אזהרת-כפילות לפי מרחק, ועדכון המפה בלי טעינה מחדש.
const OLC_ALPHABET = "23456789CFGHJMPQRVWX";
// Open Location Code (Plus Code) - מלא ("8G4P9W85+V5C") או מקוצר ("9W85+V5C"), שמשלימים
// לפי נקודת ייחוס (המיקום האחרון של המשתמש, או מרכז הארץ). מחזיר null לקוד לא תקין.
function decodePlusCode(raw, refLat, refLon){
  let code = raw.toUpperCase().replace(/\s+/g,"");
  const plus = code.indexOf("+");
  if(plus<2 || plus>8 || plus%2) return null;
  const digits = code.replace("+","").replace(/0+$/,"");
  if(![...digits].every(c=>OLC_ALPHABET.includes(c))) return null;
  const decodeFull = c=>{
    const d = c.replace("+","");
    let lat = -90, lon = -180, res = 20;
    for(let i=0; i<Math.min(d.length,10); i+=2){
      lat += OLC_ALPHABET.indexOf(d[i])*res; lon += OLC_ALPHABET.indexOf(d[i+1])*res;
      if(i+2 < Math.min(d.length,10)) res /= 20;
    }
    // אחרי 10 ספרות התא הוא 1/8000 מעלה; כל ספרה נוספת מחלקת אותו לרשת 5x4
    let latSize = res, lonSize = res;
    for(let i=10; i<d.length; i++){
      const k = OLC_ALPHABET.indexOf(d[i]);
      latSize /= 5; lonSize /= 4;
      lat += Math.floor(k/4)*latSize; lon += (k%4)*lonSize;
    }
    return { lat: lat + latSize/2, lon: lon + lonSize/2 };
  };
  if(plus===8) return decodeFull(code);
  // קוד מקוצר: משלימים את הקידומת מנקודת הייחוס ומתקנים קפיצה מעבר לגבול התא
  const pad = 8 - plus, res = Math.pow(20, 2 - pad/2), half = res/2;
  const ref = encodePlusPrefix(refLat, refLon);
  const p = decodeFull(ref.slice(0,pad) + code);
  if(refLat + half < p.lat) p.lat -= res; else if(refLat - half > p.lat) p.lat += res;
  if(refLon + half < p.lon) p.lon -= res; else if(refLon - half > p.lon) p.lon += res;
  return p;
}
function encodePlusPrefix(lat, lon){
  let la = lat + 90, lo = lon + 180, res = 20, out = "";
  for(let i=0; i<4; i++){
    const a = Math.floor(la/res), b = Math.floor(lo/res);
    out += OLC_ALPHABET[a] + OLC_ALPHABET[b]; la -= a*res; lo -= b*res; res /= 20;
  }
  return out;
}
// "32.36, 34.90" / קישור Google Maps מלא (@lat,lon · !3dlat!4dlon · q=lat,lon) / Plus Code.
// קישורי maps.app.goo.gl מקוצרים אי אפשר לפתוח מהדפדפן (CORS) - מבקשים קואורדינטות במקום.
function parseLocationInput(text){
  const t = (text||"").trim();
  if(!t) return null;
  if(/goo\.gl\//i.test(t)) return { error:"קישור מקוצר לא נתמך — פתחו אותו ב-Google Maps והעתיקו את הקואורדינטות או את ה-Plus Code" };
  const num = "(-?\\d{1,2}\\.\\d+)";
  const pats = [ new RegExp("!3d"+num+"!4d"+num), new RegExp("@"+num+","+num), new RegExp("[?&](?:q|ll|query|destination)=" + num + "(?:,|%2C)\\s*" + num, "i"), new RegExp("^" + num + "\\s*[,\\s]\\s*" + num + "$") ];
  for(const re of pats){
    const m = t.match(re);
    if(m) return { lat:Number(m[1]), lon:Number(m[2]) };
  }
  const pc = t.match(/[23456789CFGHJMPQRVWX]{2,8}\+[23456789CFGHJMPQRVWX]*/i);
  if(pc){
    const round = p=>({ lat:+p.lat.toFixed(6), lon:+p.lon.toFixed(6) });
    if(userLoc){
      const p = decodePlusCode(pc[0], userLoc.lat, userLoc.lon);
      if(p) return round(p);
    } else {
      // בלי מיקום משתמש קוד מקוצר דו-משמעי (התא שלו מעלה אחת, ישראל משתרעת על כ-4.5) -
      // מחזירים את כל האפשרויות בתוך הגבולות, והמנהל בוחר לפי שם היעד הקרוב לכל אחת
      const seen = new Set(), choices = [];
      for(let dLat=-3; dLat<=3; dLat++) for(let dLon=-1; dLon<=1; dLon++){
        const p = decodePlusCode(pc[0], 31.5+dLat, 35+dLon);
        if(!p || !inIsraelBounds(p)) continue;
        const r = round(p), key = r.lat+","+r.lon;
        if(!seen.has(key)){ seen.add(key); choices.push(r); }
      }
      // אפשרויות בים/בירדן/בלבנון נופלות כי אין לידן אף יעד
      const onLand = choices.filter(c=> nearestLandmarks(c.lat, c.lon, 15).length);
      if(onLand.length===1) return onLand[0];
      if(onLand.length) return { choices:onLand };
    }
  }
  return { error:"לא זיהינו מיקום — הזינו קואורדינטות (למשל 32.3672, 34.9079) או Plus Code" };
}
function inIsraelBounds(p){ return p && p.lat>=29 && p.lat<=34 && p.lon>=34 && p.lon<=36; }
function nearestLandmarks(lat, lon, maxKm){
  return LANDMARKS.map(l=>({ l, km:haversine(lat,lon,l.lat,l.lon) }))
    .filter(x=>x.km<=maxKm).sort((a,b)=>a.km-b.km);
}
let admLmLoc = null;
function updateAdminLmLocation(){
  const info = $("admLmLocInfo");
  const p = parseLocationInput($("admLmLoc").value);
  admLmLoc = null;
  info.classList.remove("warn");
  if(!p){ info.textContent = ""; return; }
  if(p.error || !inIsraelBounds(p)){
    info.textContent = p.error || "המיקום מחוץ לגבולות ישראל";
    info.classList.add("warn");
    return;
  }
  if(p.choices){
    info.innerHTML = "קוד מקוצר — בחרו את המקום הנכון:<br>" + p.choices.map(c=>{
      const n = nearestLandmarks(c.lat, c.lon, 15)[0];
      return `<button type="button" class="chip" data-ll="${c.lat},${c.lon}" style="margin:4px 0 0 6px;">${n ? "ליד "+escapeHtml(n.l.name) : `${c.lat}, ${c.lon}`}</button>`;
    }).join("");
    info.querySelectorAll("[data-ll]").forEach(b=> b.onclick = ()=>{
      $("admLmLoc").value = b.dataset.ll.replace(",", ", ");
      updateAdminLmLocation();
    });
    return;
  }
  admLmLoc = p;
  const near = nearestLandmarks(p.lat, p.lon, 30);
  // אזור ברירת מחדל = האזור של היעד הקרוב ביותר (אפשר לשנות ידנית)
  if(near.length && !$("admLmRegion").dataset.touched) $("admLmRegion").value = near[0].l.region;
  const close = near.filter(x=>x.km<=1);
  info.innerHTML = `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)} · <a href="https://www.google.com/maps?q=${p.lat},${p.lon}" target="_blank" rel="noopener">בדיקה במפה</a>`
    + (close.length ? `<br>קרוב ליעד קיים: ${close.slice(0,3).map(x=>`${escapeHtml(x.l.name)} (${x.km<0.1?"פחות מ-100 מ'":x.km.toFixed(1)+" ק\"מ"})`).join(", ")}` : "");
  if(close.length) info.classList.add("warn");
}
function initAdminAddLandmarkForm(){
  const fill = (id, dict)=>{ $(id).innerHTML = Object.entries(dict).map(([k,v])=>`<option value="${k}">${escapeHtml(v)}</option>`).join(""); };
  fill("admLmCategory", Object.fromEntries(Object.entries(CATEGORIES).map(([k,c])=>[k,c.label])));
  fill("admLmRegion", REGIONS);
  fill("admLmDifficulty", Object.fromEntries(DIFF_TIERS.map(t=>[t.dbValue,t.label])));
  $("admLmCategory").value = "nature";
  $("admLmRegion").value = "center";
  $("admLmRegion").onchange = ()=>{ $("admLmRegion").dataset.touched = "1"; };
  $("admLmLoc").oninput = updateAdminLmLocation;
  $("admLmHereBtn").onclick = ()=>{
    const btn = $("admLmHereBtn");
    btn.disabled = true;
    locateUser(pos=>{
      btn.disabled = false;
      $("admLmLoc").value = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`;
      updateAdminLmLocation();
    }, err=>{ btn.disabled = false; toast(geoErrorMessage(err)); }, { preciseOnly:true });
  };
  $("admAddLmForm").onsubmit = e=>{ e.preventDefault(); submitAdminLandmark(); };
}
const ADMIN_LM_ERRORS = {
  not_authenticated:"צריך להתחבר מחדש.", not_authorized:"אין לך הרשאת מנהל.",
  invalid_name:"שם היעד חייב להכיל 2–80 תווים.", invalid_description:"חסר תיאור (עד 600 תווים).",
  invalid_category:"קטגוריה לא תקינה.", invalid_region:"אזור לא תקין.", invalid_difficulty:"רמת קושי לא תקינה.",
  invalid_price:"סוג מחיר לא תקין.", invalid_location:"המיקום חסר או מחוץ לגבולות ישראל.",
  invalid_number:"אורך או משך לא תקינים.", invalid_duration:"טקסט המשך ארוך מדי.", invalid_url:"כתובת האתר צריכה להתחיל ב-https://",
};
async function submitAdminLandmark(allowDuplicateName){
  const note = $("admLmNote"), btn = $("admLmSubmit");
  const show = msg=>{ note.textContent = msg; note.classList.add("show"); };
  note.classList.remove("show");
  updateAdminLmLocation();
  const name = $("admLmName").value.trim(), desc = $("admLmDesc").value.trim();
  if(name.length<2){ show(ADMIN_LM_ERRORS.invalid_name); $("admLmName").focus(); return; }
  if(!desc){ show(ADMIN_LM_ERRORS.invalid_description); $("admLmDesc").focus(); return; }
  if(!admLmLoc){ show(ADMIN_LM_ERRORS.invalid_location); $("admLmLoc").focus(); return; }
  if(!allowDuplicateName){
    const close = nearestLandmarks(admLmLoc.lat, admLmLoc.lon, 1);
    if(close.length){
      const ok = await confirmAction({ title:"יש יעד קרוב", message:`"${close[0].l.name}" נמצא במרחק ${close[0].km.toFixed(1)} ק"מ. להוסיף בכל זאת?`, confirmLabel:"להוסיף" });
      if(!ok) return;
    }
  }
  const payload = {
    name, description:desc, lat:admLmLoc.lat, lon:admLmLoc.lon,
    category:$("admLmCategory").value, region:$("admLmRegion").value, difficulty:$("admLmDifficulty").value,
    duration:$("admLmDuration").value.trim(), distance_km:$("admLmKm").value, duration_hours:$("admLmHours").value,
    family_friendly:$("admLmFamily").checked, dog_friendly:$("admLmDog").checked, accessible:$("admLmAccessible").checked,
    has_water:$("admLmWater").checked, price_type:$("admLmPaid").checked?"paid":"free",
    official_url:$("admLmUrl").value.trim(), allow_duplicate_name:!!allowDuplicateName,
  };
  btn.disabled = true;
  const { data, error } = await supabase.rpc("admin_add_landmark", { p: payload });
  btn.disabled = false;
  if(error || !data){ show("שגיאה בהוספת היעד (יתכן שהמיגרציה טרם רצה)."); return; }
  if(data.error==="name_exists"){
    const ok = await confirmAction({ title:"השם כבר קיים", message:`כבר יש יעד בשם "${name}". להוסיף יעד נוסף באותו שם?`, confirmLabel:"להוסיף" });
    if(ok) submitAdminLandmark(true);
    return;
  }
  if(data.error){ show(ADMIN_LM_ERRORS[data.error] || "שגיאה בהוספת היעד."); return; }
  const lm = landmarkFromRow(data.landmark);
  LANDMARKS.push(lm);
  lmById[lm.id] = lm;
  regionHullsCache = null;
  renderMap();
  $("admAddLmForm").reset();
  $("admLmRegion").value = lm.region;
  delete $("admLmRegion").dataset.touched;
  $("admLmLocInfo").textContent = "";
  admLmLoc = null;
  show(`"${lm.name}" נוסף למפה.`);
  toast(`"${escapeHtml(lm.name)}" נוסף`, { label:"הצג", onClick:()=> goToDestination(lm.id) });
}

function subscribeRealtime(){
  supabase.channel("public:visits-live")
    .on("postgres_changes", { event:"INSERT", schema:"public", table:"visits" }, ()=>{
      loadVisitCounts().then(renderMap);
      renderFeed(); renderBoard(); renderGroupPanel();
    })
    .subscribe();
  supabase.channel("public:likes-live")
    .on("postgres_changes", { event:"*", schema:"public", table:"likes" }, ()=> renderFeed())
    .subscribe();
}

/* ============ MAP (Leaflet + OpenStreetMap) ============ */
const ISRAEL_CENTER = [31.55, 34.95], DEFAULT_ZOOM = 8;
let leafletMap = null, clusterGroup = null, userLocMarker = null, userLocHalo = null;
const USER_LOC_PANE = "userLocPane";

const DURATION_BUCKETS = {
  short:h=>h<=1, medium:h=>h>1&&h<=3, half:h=>h>3&&h<=6, full:h=>h>6,
};
function filteredLandmarks(){
  return LANDMARKS.filter(l=>{
    if(filters.customIds && !filters.customIds.has(l.id)) return false;
    if(filters.cats.length && !filters.cats.includes(l.category)) return false;
    if(filters.diffs.length && !filters.diffs.includes(l.difficulty)) return false;
    if(filters.regions.length && !filters.regions.includes(l.region)) return false;
    if(userLoc && filters.maxDist<400){
      const d = haversine(userLoc.lat,userLoc.lon,l.lat,l.lon);
      if(d>filters.maxDist) return false;
    }
    if(filters.duration){
      const h = l.durationHours!=null ? l.durationHours : estimateHours(l);
      if(!DURATION_BUCKETS[filters.duration](h)) return false;
    }
    if(filters.season && l.season!==filters.season) return false;
    if(filters.family && !l.familyFriendly) return false;
    if(filters.dog && !l.dogFriendly) return false;
    if(filters.water && !l.hasWater) return false;
    if(filters.accessible && !l.accessible) return false;
    if(filters.free && l.priceType!=="free") return false;
    return true;
  });
}
function estimateHours(l){ return l.distanceKm ? l.distanceKm/3.2 : 1.5; }
function activeFilterCount(){
  return filters.cats.length + filters.diffs.length + filters.regions.length
    + (filters.maxDist<400?1:0) + (filters.duration?1:0) + (filters.season?1:0)
    + (filters.family?1:0) + (filters.dog?1:0) + (filters.water?1:0)
    + (filters.accessible?1:0) + (filters.free?1:0);
}
function updateFilterBadge(list){
  const badge = $("filterCountBadge");
  if(!badge) return;
  if(filters.customLabel){
    badge.textContent = filters.customLabel+" · "+list.length;
    badge.classList.remove("hidden");
    return;
  }
  const n = activeFilterCount();
  if(n>0){ badge.textContent = "· "+n; badge.classList.remove("hidden"); }
  else badge.classList.add("hidden");
}
function updateApplyCTA(){
  const n = filteredLandmarks().length;
  $("applyFilters").textContent = n===0 ? "הצג מקומות" : n===1 ? "הצג מקום אחד" : "הצג "+n+" מקומות";
}

/* ============ "מה עושים היום?" WIZARD ============ */
const DURATION_LABEL = { short:"עד שעה", medium:"1–3 שעות", half:"חצי יום", full:"יום מלא" };
let wizState = { duration:null, difficulty:null, company:null, maxDist:400, water:false, accessible:false, free:false, loc:null };
function wizardMatches(){
  let strictness = ["water","accessible","free","duration","difficulty"]; // relax in this order if too few results
  let dropped = [];
  let results = [];
  for(let attempt=0; attempt<=strictness.length; attempt++){
    results = LANDMARKS.filter(l=>{
      if(wizState.loc && wizState.maxDist<400){
        if(haversine(wizState.loc.lat,wizState.loc.lon,l.lat,l.lon) > wizState.maxDist) return false;
      }
      if(wizState.company==="family" && !l.familyFriendly) return false;
      if(!dropped.includes("difficulty") && wizState.difficulty && l.difficulty!==wizState.difficulty) return false;
      if(!dropped.includes("duration") && wizState.duration){
        const h = l.durationHours!=null ? l.durationHours : estimateHours(l);
        if(!DURATION_BUCKETS[wizState.duration](h)) return false;
      }
      if(!dropped.includes("water") && wizState.water && !(l.category==="water"||l.hasWater)) return false;
      if(!dropped.includes("accessible") && wizState.accessible && !l.accessible) return false;
      if(!dropped.includes("free") && wizState.free && l.priceType!=="free") return false;
      return true;
    });
    if(results.length>=3 || attempt===strictness.length) break;
    dropped.push(strictness[attempt]);
  }
  if(wizState.loc){
    results = results.map(l=>({ l, dist: haversine(wizState.loc.lat,wizState.loc.lon,l.lat,l.lon) })).sort((a,b)=>a.dist-b.dist).map(x=>x.l);
  } else {
    results = results.slice().sort((a,b)=>(b.baseVisits||0)-(a.baseVisits||0));
  }
  return { results: results.slice(0,3), relaxed: dropped };
}
function wizExplain(l){
  const parts = [];
  if(wizState.loc){
    const km = haversine(wizState.loc.lat,wizState.loc.lon,l.lat,l.lon);
    const mins = Math.round(km/55*60/5)*5;
    parts.push(km<1 ? "ממש לידך" : `כ-${mins<5?5:mins} דק' נסיעה ממך`);
  }
  const tier = tierForDb(l.difficulty);
  parts.push(tierDotHtml(tier)+tier.label);
  if(l.category==="water"||l.hasWater) parts.push("יש מים");
  if(l.accessible) parts.push("נגיש");
  if(l.priceType==="free") parts.push("חינם");
  parts.push("מתאים ל"+(l.duration||DURATION_LABEL[wizState.duration]||""));
  return parts.join(" · ");
}
// המלצה אישית: מחזירה {landmark, matchPct, reasons[]}.
// שלושה תיקונים מהותיים לגרסה הקודמת:
//   1. עבדה רק למשתמש מחובר עם היסטוריית ביקורים - כלומר בדיוק למי שכבר בפנים, ולא
//      למשתמש חדש או אורח, שהם הקהל שהכי צריך "היעד הבא שלך". עכשיו יש fallback
//      שמבוסס על קרבה, התאמה למשפחות, נגישות ופופולריות.
//   2. הניקוד כלל Math.random(), כך שההמלצה התחלפה בכל רינדור. עכשיו הזרע יציב
//      לפי משתמש+יום, כך ש"היעד הבא שלך" נשאר אותו יעד לאורך היום.
//   3. לא היה אחוז-התאמה. עכשיו יש, והוא מחושב מהאותות האמיתיים - ומוצג רק כשיש
//      מספיק אותות כדי שהמספר יהיה אמיתי (ראו MIN_SIGNALS_FOR_PCT).
const MIN_SIGNALS_FOR_PCT = 2;
// ליעד עם צילום יש קדימות, כל עוד הוא לא נופל בהרבה מההתאמה הטובה ביותר (קרבה, קושי...).
// רק תמונת-המקור נספרת: תמונות המטיילים נטענות אחרי הרינדור הראשון, וההמלצה הייתה מתחלפת.
const PHOTO_PICK_MIN_RATIO = 0.6;
function stableSeed(str){
  let h = 0;
  for(let i=0;i<str.length;i++) h = (h*31 + str.charCodeAt(i)) >>> 0;
  return (h % 1000) / 1000;
}
function recommendationCandidates(){
  const visitedIds = new Set(myVisits.map(v=>v.landmark_id));
  return LANDMARKS.filter(l=>!visitedIds.has(l.id));
}
// מחזירה earned/applicable בנפרד: אחוז-ההתאמה הוא "כמה מהקריטריונים הרלוונטיים למשתמש
// הזה המקום באמת עונה עליהם", ולא ציון גולמי חלקי מקסימום תיאורטי שאף מקום לא מגיע אליו
// (בגרסה הראשונה זה נתן 60% כמעט תמיד - כלומר מספר חסר-משמעות).
// "סגנון הטיולים שלי" מעריכת הפרופיל. שני סוגים: טעם (מעלה ציון) ודרישות (נגישות, כלבים, חינם,
// מרחק) שיעד שלא עומד בהן יורד מתחת לכל יעד שכן - אבל לא נעלם, כדי שלא תישאר המלצה ריקה.
const isGentlePlace = l=> l.familyFriendly && l.difficulty==="easy";
const PREF_INTERESTS = {
  nature:{ reason:"טבע, כמו שביקשתם", match:l=> ["nature","parks","reserves"].includes(l.category) },
  water:{ reason:"יש שם מים, כמו שביקשתם", match:l=> l.category==="water" || l.hasWater },
  viewpoints:{ reason:"תצפית, כמו שביקשתם", match:l=> l.category==="viewpoints" },
  hiking:{ reason:"מסלול הליכה, כמו שביקשתם", match:l=> l.category==="mountains" || Number(l.distanceKm)>=2 },
  picnic:{ reason:"מתאים לפיקניק, כמו שביקשתם", match:l=> l.category==="parks" || /פיקניק/.test(l.desc||"") },
  heritage:{ reason:"אתר מורשת, כמו שביקשתם", match:l=> ["heritage","archaeology","religious"].includes(l.category) },
  beaches:{ reason:"חוף, כמו שביקשתם", match:l=> /(^|\s)חוף\s/.test(l.name||"") },
  family_attractions:{ reason:"מתאים למשפחה, כמו שביקשתם", match:l=> l.familyFriendly },
};
const PREF_DRIVE_MINUTES = { near:20, "30":30, "60":60, "90":90 };
const PREF_UNMET_PENALTY = 200;   // גדול מכל ציון אפשרי
function travelPrefs(){
  const p = (myProfile && myProfile.travel_preferences) || {};
  const arr = v=> Array.isArray(v) ? v : [];
  const prefs = {
    company: arr(p.company), interests: arr(p.interests).filter(id=> PREF_INTERESTS[id]), amenities: arr(p.amenities),
    difficulty: p.difficulty || null, duration: DURATION_BUCKETS[p.duration] ? p.duration : null,
    maxMinutes: PREF_DRIVE_MINUTES[p.distance] || null,
  };
  prefs.any = !!(prefs.interests.length || prefs.amenities.length || prefs.difficulty || prefs.duration
    || prefs.maxMinutes || prefs.company.includes("family"));
  return prefs;
}
function unmetNeeds(l, prefs){
  const need = id=> prefs.amenities.includes(id);
  return (need("accessible") && !l.accessible ? 1 : 0) + (need("dogs") && !l.dogFriendly ? 1 : 0)
    + (need("free") && l.priceType!=="free" ? 1 : 0)
    + (prefs.maxMinutes && userLoc && estimateDriveMinutes(haversine(userLoc.lat,userLoc.lon,l.lat,l.lon)) > prefs.maxMinutes ? 1 : 0);
}
function scoreLandmarkFor(l, profile, seedSalt){
  let earned = 0, applicable = 0, signals = 0;
  const reasons = [];
  const add = (weight, matched, reason)=>{
    applicable += weight;
    if(matched){ earned += weight; signals++; if(reason) reasons.push(reason); }
  };
  // מה שנבחר במפורש בפרופיל קודם, כי הסיבה הראשונה היא זו שמוצגת בכרטיס
  const prefs = profile.prefs;
  if(prefs.interests.length){
    const hit = prefs.interests.find(id=> PREF_INTERESTS[id].match(l));
    add(26, !!hit, hit && PREF_INTERESTS[hit].reason);
  }
  if(prefs.company.includes("family")) add(14, l.familyFriendly, "מתאים לטיול עם ילדים");
  if(prefs.duration) add(14, DURATION_BUCKETS[prefs.duration](l.durationHours!=null ? l.durationHours : estimateHours(l)), "באורך שביקשתם");
  if(prefs.amenities.includes("water")) add(12, l.category==="water"||l.hasWater, "יש שם מים, כמו שביקשתם");
  if(prefs.amenities.includes("stroller")) add(12, isGentlePlace(l), "מסלול קל שמתאים למשפחות");
  if(userLoc){
    const km = haversine(userLoc.lat,userLoc.lon,l.lat,l.lon);
    const near = km < 40;
    applicable += 30;
    earned += Math.max(0, 30-km);
    if(near){ signals++; reasons.push(km<1 ? "ממש לידך" : "כ-"+estimateDriveMinutes(km)+" דק' נסיעה ממך"); }
  }
  if(profile.preferredDiff) add(18, l.difficulty===profile.preferredDiff, prefs.difficulty ? "ברמת הקושי שביקשתם" : "ברמת הקושי שאתם הכי אוהבים");
  else add(10, l.difficulty==="easy", "מסלול קל");
  if(profile.waterShare>0.4) add(14, l.category==="water"||l.hasWater, "יש שם מים, בדיוק כמו שאתם אוהבים");
  else if(!profile.hasHistory && !prefs.any) add(8, l.category==="water"||l.hasWater, "יש מים");
  if(profile.familyShare>0.5) add(12, l.familyFriendly, "מתאים למשפחה");
  else if(!profile.hasHistory && !prefs.any) add(7, l.familyFriendly, "מתאים למשפחות");
  if(profile.hasHistory) add(10, regionDiscoveryPct(l.region)<0.3, "אזור שכמעט לא גיליתם");
  else add(8, !!l.baseVisits && l.baseVisits>3000, "אחד האהובים על המטיילים");
  const tieBreak = stableSeed(l.id + "|" + seedSalt) * 4;   // שובר-שוויון יציב, לא אקראי
  const unmet = unmetNeeds(l, prefs);
  applicable += unmet*15;
  return { l, score: earned + tieBreak - unmet*PREF_UNMET_PENALTY, earned, applicable, reasons: [...new Set(reasons)], signals, unmet };
}
function travelProfile(){
  const visitedLandmarks = myVisits.map(v=>lmById[v.landmark_id]).filter(Boolean);
  const prefs = travelPrefs();
  if(!visitedLandmarks.length) return { hasHistory:false, prefs, preferredDiff:prefs.difficulty, waterShare:0, familyShare:0 };
  const diffCounts = {};
  visitedLandmarks.forEach(l=>{ diffCounts[l.difficulty] = (diffCounts[l.difficulty]||0)+1; });
  return {
    hasHistory: true, prefs,
    preferredDiff: prefs.difficulty || Object.keys(diffCounts).sort((a,b)=>diffCounts[b]-diffCounts[a])[0] || null,
    waterShare: visitedLandmarks.filter(l=>l.category==="water"||l.hasWater).length/visitedLandmarks.length,
    familyShare: visitedLandmarks.filter(l=>l.familyFriendly).length/visitedLandmarks.length,
  };
}
function recommendationSeed(extra){
  const day = new Date().toISOString().slice(0,10);
  return (session ? session.user.id.slice(0,8) : "guest") + "|" + day + (extra ? "|"+extra : "");
}
function recommendDestination(opts){
  opts = opts || {};
  const candidates = recommendationCandidates().filter(l=> !opts.excludeId || l.id!==opts.excludeId);
  if(!candidates.length) return null;
  const profile = travelProfile();
  const salt = recommendationSeed(opts.salt);
  let best = null, bestPhoto = null;
  candidates.forEach(l=>{
    const scored = scoreLandmarkFor(l, profile, salt);
    if(!best || scored.score > best.score) best = scored;
    if(l.stockPhotoUrl && (!bestPhoto || scored.score > bestPhoto.score)) bestPhoto = scored;
  });
  if(!best) return null;
  if(bestPhoto && bestPhoto.score >= best.score*PHOTO_PICK_MIN_RATIO) best = bestPhoto;
  const pct = best.applicable > 0 ? Math.round(best.earned/best.applicable*100) : 0;
  return {
    landmark: best.l,
    reasons: best.reasons.slice(0,4),
    // "התאמה לסגנון שלכם" מוצגת רק למי שכבר ביקר במקומות או בחר סגנון בפרופיל (אחרת אין סגנון להתאים אליו) ורק
    // כשיש מספיק אותות - אחרת null, ולא מספר שנשמע מדויק אבל אינו
    matchPct: ((profile.hasHistory || profile.prefs.any) && best.signals >= MIN_SIGNALS_FOR_PCT && pct >= 50) ? Math.min(99, pct) : null,
  };
}
function getRecommendedDestination(){
  const rec = recommendDestination();
  if(!rec) return null;
  return { landmark: rec.landmark, reason: rec.reasons.slice(0,2).join(" · ") || tierForDb(rec.landmark.difficulty).label };
}
/* ============ TRIP MODE (§14) ============ */
// מסך-טיול מינימלי לשימוש בחוץ: מעט טקסט, ארבע מטרות-מגע גדולות, בלי ניווט מסיח.
// המצב נשמר ב-localStorage כדי שסגירת הדפדפן/רענון באמצע טיול לא יאבד אותו.
const TRIP_KEY = "magalim-active-trip-v1";
let activeTrip = null, tripTimer = null;
function loadActiveTrip(){
  try{
    const raw = JSON.parse(localStorage.getItem(TRIP_KEY)||"null");
    // טיול נשכח (מעל 12 שעות) לא נשאר תקוע על המסך לנצח
    if(raw && Date.now()-raw.startedAt < 12*3600*1000 && lmById[raw.landmarkId]) return raw;
  }catch(e){}
  return null;
}
function saveActiveTrip(){
  try{
    if(activeTrip) localStorage.setItem(TRIP_KEY, JSON.stringify(activeTrip));
    else localStorage.removeItem(TRIP_KEY);
  }catch(e){}
}
function tripElapsedText(){
  if(!activeTrip) return "";
  const mins = Math.max(0, Math.round((Date.now()-activeTrip.startedAt)/60000));
  if(mins < 1) return "יצאתם ממש עכשיו";
  if(mins < 60) return "התחלתם לפני "+mins+" דק׳";
  const h = Math.floor(mins/60), m = mins%60;
  return "התחלתם לפני "+h+" שע׳"+(m?" ו-"+m+" דק׳":"");
}
function startTrip(landmarkId){
  if(!lmById[landmarkId]) return;
  activeTrip = { landmarkId, startedAt: Date.now() };
  saveActiveTrip();
  track("trip_started", { landmark_id: landmarkId });
  closeSheet("detailSheet","detailScrim");
  renderTripMode();
}
function endTrip(silent){
  if(!activeTrip) return;
  if(!silent) track("trip_ended", { landmark_id: activeTrip.landmarkId,
    minutes: Math.round((Date.now()-activeTrip.startedAt)/60000) });
  activeTrip = null;
  saveActiveTrip();
  renderTripMode();
}
function renderTripMode(){
  const el = $("tripMode"), resume = $("tripResume");
  if(!el) return;
  if(tripTimer){ clearInterval(tripTimer); tripTimer = null; }
  if(!activeTrip){ el.classList.add("hidden"); resume.classList.add("hidden"); return; }
  const l = lmById[activeTrip.landmarkId];
  if(!l){ endTrip(true); return; }
  $("tripName").textContent = l.name;
  $("tripElapsed").textContent = tripElapsedText();
  $("tripCheckinIc").innerHTML = uiIcon("trophy",26);
  $("tripNavIc").innerHTML = uiIcon("region",24);
  $("tripInfoIc").innerHTML = uiIcon("duration",24);
  const wasHidden = el.classList.contains("hidden");
  el.classList.remove("hidden");
  resume.classList.add("hidden");
  if(wasHidden) setTimeout(()=> $("tripName").focus(), 60);
  tripTimer = setInterval(()=>{
    if(!activeTrip || el.classList.contains("hidden")) return;
    $("tripElapsed").textContent = tripElapsedText();
  }, 30000);
}
function minimiseTrip(){
  if(!activeTrip) return;
  const l = lmById[activeTrip.landmarkId];
  $("tripMode").classList.add("hidden");
  $("tripResume").innerHTML = uiIcon("compass",17)+"<span>חזרה לטיול ב"+(l?l.name:"")+"</span>";
  $("tripResume").classList.remove("hidden");
}
function wireTripMode(){
  const l = ()=> activeTrip ? lmById[activeTrip.landmarkId] : null;
  $("tripEndBtn").onclick = ()=> endTrip();
  $("tripResume").onclick = ()=> renderTripMode();
  $("tripCheckinBtn").onclick = ()=>{
    const lm = l(); if(!lm) return;
    minimiseTrip();
    openDetail(lm.id);
    setTimeout(()=>{ const b = $("checkinBtn"); if(b && !b.disabled) b.click(); }, 350);
  };
  $("tripNavBtn").onclick = ()=>{ const lm = l(); if(lm) openWazeNavigation(lm.lat, lm.lon, lm.name); };
  $("tripInfoBtn").onclick = ()=>{ const lm = l(); if(!lm) return; minimiseTrip(); openDetail(lm.id); };
}

/* ============ TIME-BOXED CHALLENGE (§9) ============ */
// אתגר חודשי מחושב מהנתונים האמיתיים (myVisits.visited_at) - בלי טבלה חדשה ובלי נתונים
// מומצאים. היעד קבוע (5 מקומות חדשים בחודש) והדחיפות אמיתית: ימים שנותרו בחודש.
const MONTHLY_CHALLENGE_TARGET = 5;
const HE_MONTHS = ["ינואר","פברואר","מרץ","אפריל","מאי","יוני","יולי","אוגוסט","ספטמבר","אוקטובר","נובמבר","דצמבר"];
function monthlyChallenge(){
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth()+1, 0);
  const done = myVisits.filter(v=>{ const d=new Date(v.visited_at); return d>=monthStart && d<=now; }).length;
  const daysLeft = Math.max(0, Math.ceil((monthEnd-now)/86400000));
  return { target:MONTHLY_CHALLENGE_TARGET, done:Math.min(done,MONTHLY_CHALLENGE_TARGET), daysLeft,
           monthName:HE_MONTHS[now.getMonth()], pct:Math.min(100,Math.round(done/MONTHLY_CHALLENGE_TARGET*100)),
           complete: done>=MONTHLY_CHALLENGE_TARGET };
}
// שורת-התקדמות בתוך כרטיס האתגרים (renderWeeklyChallenge) - לא כרטיס נפרד
function monthlyChallengeHtml(){
  const c = monthlyChallenge();
  const days = c.daysLeft===0 ? "היום האחרון" : (c.daysLeft===1 ? "נשאר יום אחד" : "נשארו "+c.daysLeft+" ימים");
  return `<div class="ticket-month">
    <div class="ticket-month-head"><h3>אתגר ${c.monthName}</h3><span>${c.complete ? "הושלם!" : days}</span></div>
    <div class="bar" aria-hidden="true"><i style="width:${c.pct}%"></i></div>
    <p>${c.done} מתוך ${c.target} מקומות חדשים</p>
  </div>`;
}

/* ============ WEEKEND PLANNER (§12) ============ */
function isWeekendWindow(){ const d=new Date().getDay(); return d===4||d===5||d===6; }
const WEEKEND_PICKS = [
  { key:"water", label:"מקום מים", icon:"water",      match:l=> l.category==="water" || l.hasWater },
  { key:"trail", label:"מסלול",    icon:"difficulty", match:l=> ["nature","mountains","parks","reserves"].includes(l.category) },
  { key:"view",  label:"תצפית",    icon:"region",     match:l=> l.category==="viewpoints" },
];
function weekendIdeas(){
  const visitedIds = new Set(myVisits.map(v=>v.landmark_id));
  const profile = travelProfile();
  const salt = recommendationSeed("weekend");
  const used = new Set();
  return WEEKEND_PICKS.map(pick=>{
    const pool = LANDMARKS.filter(l=> !visitedIds.has(l.id) && !used.has(l.id) && pick.match(l));
    if(!pool.length) return null;
    let best = null;
    pool.forEach(l=>{ const sc = scoreLandmarkFor(l, profile, salt); if(!best || sc.score>best.score) best = sc; });
    if(!best) return null;
    used.add(best.l.id);
    return { pick, landmark: best.l };
  }).filter(Boolean);
}

/* ============ HOME (§1,§2,§9,§10,§12) ============ */
function nextGoalCardHtml(rec){
  const l = rec.landmark;
  const url = landmarkPhotos[l.id] || l.stockPhotoUrl;
  const tier = tierForDb(l.difficulty);
  const pts = pointsForLandmark(l);
  // שלושה נתונים בלבד - אזור, משך, קושי - כדי שההחלטה "לצאת" תהיה מהירה
  const facts = [
    ["אזור", REGIONS[l.region]],
    ["משך", l.duration || "גמיש"],
    ["קושי", tierDotHtml(tier)+tier.label],
  ];
  const why = rec.reasons && rec.reasons.length ? rec.reasons[0] : "";
  return `<article class="feature next-goal${url ? "" : " no-photo"}" data-id="${l.id}">
    <div class="feature-media" role="button" tabindex="0" aria-label="לעמוד היעד: ${escapeHtml(l.name)}">
      ${url ? photoImgHtml(l, url, { eager:true, alt:"", size:48 }) : photoFallbackHtml(l, 48)}
      <div class="feature-top">
        <div class="feature-kicker"><span class="kicker-num"></span><span>ההמלצה שלנו להיום</span></div>
        <div class="pts-seal" aria-label="${pts} נקודות"><b>+${pts}</b><small>נק׳</small></div>
      </div>
      <div class="feature-overlay">
        ${rec.matchPct ? `<div class="feature-match"><span class="feature-match-bar"><i style="width:${rec.matchPct}%"></i></span>${rec.matchPct}% התאמה לסגנון שלכם</div>` : ""}
        <h2 class="feature-name${l.name.length>16 ? " is-long" : ""}">${escapeHtml(l.name)}</h2>
      </div>
    </div>
    <div class="feature-panel">
      <dl class="feature-facts">${facts.map(([k,v])=>`<div class="feature-fact"><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>
      ${why ? `<p class="feature-why">${uiIcon("check",14)}<span>${why}</span></p>` : ""}
      <div class="feature-actions">
        <button class="btn btn-accent" data-go="${l.id}">לפרטי היעד <span class="btn-arrow" aria-hidden="true">←</span></button>
        <button class="feature-more" id="homeMoreOptions" type="button">עוד הצעות</button>
      </div>
    </div>
  </article>`;
}
// "עוד מקומות בשבילכם": אותו מנוע-המלצות, מדורג, עם עדיפות קלה ליעדים עם צילום - קרוסלה
// אחת של שערים קטנים במקום רצף כרטיסים זהים.
function moreRecommendations(n, excludeIds){
  const ex = new Set(excludeIds||[]);
  const profile = travelProfile();
  const salt = recommendationSeed("more");
  const scored = recommendationCandidates().filter(l=> !ex.has(l.id)).map(l=> scoreLandmarkFor(l, profile, salt))
    .sort((a,b)=> b.score-a.score).slice(0, n*3);
  const hasPhoto = l=> !!(landmarkPhotos[l.id] || l.stockPhotoUrl);
  const picked = [], regions = {};
  // גיוון: לא יותר משניים מאותו אזור, ויעדים מצולמים קודם
  scored.sort((a,b)=> a.unmet-b.unmet || (hasPhoto(b.l)?1:0) - (hasPhoto(a.l)?1:0)).forEach(s=>{
    if(picked.length>=n) return;
    if((regions[s.l.region]||0) >= 2) return;
    regions[s.l.region] = (regions[s.l.region]||0)+1;
    picked.push(s.l);
  });
  return picked;
}
function moreCardHtml(l, kicker){
  const url = landmarkPhotos[l.id] || l.stockPhotoUrl;
  const tier = tierForDb(l.difficulty);
  return `<button type="button" class="more-card" data-id="${l.id}" aria-label="${escapeHtml(l.name)}">
    <span class="more-card-media">${url ? photoImgHtml(l, url, { alt:"", size:30 }) : photoFallbackHtml(l, 30)}</span>
    <span class="more-card-body">
      ${kicker ? `<span class="more-card-kicker">${kicker}</span>` : ""}
      <span class="more-card-name">${escapeHtml(l.name)}</span>
      <span class="more-card-meta">${REGIONS[l.region]} · ${tier.label}${l.duration ? " · "+escapeHtml(l.duration) : ""}</span>
    </span>
    <span class="more-card-pts"><bdi dir="ltr">+${pointsForLandmark(l)}</bdi></span>
  </button>`;
}
/* ============ WEEKLY CHALLENGE ============ */
// אתגר אחד קצר לשבוע, זהה לכל המשתמשים ומתחלף לבד לפי מספר-השבוע - בלי טבלה חדשה
// ובלי תזמון בשרת. ההתקדמות נספרת מביקורים אמיתיים של השבוע הנוכחי, והפרס ניתן דרך
// מנגנון-הבונוסים הקיים (xp_bonus_grants, מפתח ייחודי user+type+source) כך שהוא באמת
// מתווסף ל-totalXP ולא יכול להינתן פעמיים. כשיהיה backend לאתגרים, רק CHALLENGES
// ו-currentChallenge() צריכים להתחלף - כל השאר כבר מדבר בממשק הזה.
const WEEKLY_CHALLENGE_XP = 50;
// ה"פרס" הוא רק מה שבאמת ניתן: בונוס XP דרך xp_bonus_grants. לא מבטיחים כאן חותמת או
// תג - אין ישות כזו שנוצרת בסוף האתגר, והבטחה שלא מתממשת גרועה מאין-פרס.
const WEEKLY_CHALLENGES = [
  { id:"water", task:"בקרו השבוע במקום חדש שיש בו מים", match:l=>l.hasWater,
    filter:f=>{ f.water = true; } },
  { id:"family", task:"צאו השבוע לטיול שמתאים לילדים", match:l=>l.familyFriendly,
    filter:f=>{ f.family = true; } },
  { id:"easy", task:"השלימו השבוע מסלול קל אחד", match:l=>l.difficulty==="easy",
    filter:f=>{ f.diffs = ["easy"]; } },
  { id:"north", task:"גלו השבוע מקום חדש בצפון", match:l=>l.region==="north",
    filter:f=>{ f.regions = ["north"]; } },
  { id:"south", task:"גלו השבוע מקום חדש בדרום", match:l=>l.region==="south",
    filter:f=>{ f.regions = ["south"]; } },
  { id:"accessible", task:"בקרו השבוע במקום נגיש לעגלות ולכיסא גלגלים", match:l=>l.accessible,
    filter:f=>{ f.accessible = true; } },
];
// שבוע ישראלי: ראשון עד שבת. מפתח יציב לשבוע ("2026-W38") שמשמש גם כ-source_id של הבונוס.
function weekStart(d){
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  s.setHours(0,0,0,0);
  return s;
}
function currentWeekKey(){
  const s = weekStart(new Date());
  const yearStart = new Date(s.getFullYear(), 0, 1);
  // Math.round ולא floor: שבוע שחוצה מעבר לשעון קיץ קצר בשעה, ו-floor היה מחזיר את מספר
  // השבוע הקודם (שני שבועות שונים עם אותו מפתח => בונוס השבועי לא ניתן בשבוע השני).
  const week = Math.round((s - weekStart(yearStart)) / 604800000) + 1;
  return s.getFullYear() + "-W" + String(week).padStart(2, "0");
}
function currentWeeklyChallenge(){
  const s = weekStart(new Date());
  const index = Math.floor(s.getTime() / 604800000) % WEEKLY_CHALLENGES.length;
  return WEEKLY_CHALLENGES[index];
}
function challengeVisitsThisWeek(ch){
  const from = weekStart(new Date()).getTime();
  return myVisits.filter(v=>{
    const l = lmById[v.landmark_id];
    return l && ch.match(l) && new Date(v.visited_at).getTime() >= from;
  }).length;
}
function challengeDaysLeft(){
  const end = weekStart(new Date()).getTime() + 604800000;
  return Math.max(1, Math.ceil((end - Date.now()) / 86400000));
}
function renderWeeklyChallenge(){
  const el = $("homeWeeklyChallenge");
  if(!el) return;
  const ch = currentWeeklyChallenge();
  const done = Math.min(1, challengeVisitsThisWeek(ch));
  const days = challengeDaysLeft();
  const flag = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h11l-2.5 4L17 12H6"/></svg>';
  el.innerHTML = `<div class="ticket${done?" is-done":""}">
    <div class="ticket-main">
      <div class="kicker"><span class="kicker-num"></span>אתגר השבוע</div>
      <h2 class="ticket-task">${ch.task}</h2>
      <div class="trail" role="img" aria-label="${done ? "האתגר הושלם" : "עוד לא הושלם"}">
        <span class="trail-pt is-done"></span><span class="trail-line"><i style="width:${done*100}%"></i></span>${done ? '<span class="trail-pt is-done"></span>' : '<span class="trail-flag">'+flag+'</span>'}
      </div>
      <div class="trail-meta"><span>${done ? "הושלם! הנקודות כבר אצלכם" : "צ׳ק-אין אחד מתאים מסיים"}</span><span>${days===1?"יום אחרון":"נותרו "+days+" ימים"}</span></div>
      ${done ? "" : `<button class="btn btn-outline btn-sm btn-block" id="challengeShowBtn">הצגת מקומות מתאימים</button>`}
      ${session ? monthlyChallengeHtml() : ""}
    </div>
    <div class="ticket-stub">
      <b>+${WEEKLY_CHALLENGE_XP}</b><small>נקודות</small>
      <span class="ticket-stub-note">${done ? "התקבל ✓" : "בונוס לצ׳ק-אין"}</span>
    </div>
  </div>`;
  const btn = $("challengeShowBtn");
  if(btn) btn.onclick = ()=>{
    Object.assign(filters, defaultFilters());
    ch.filter(filters);
    syncFilterUI(); syncQuickChips();
    navigate("#/map");
    renderMap();
  };
}
/* ============ החידה השבועית ============ */
// חידה על מקום שמתפרסמת כל שישי ב-08:00 (supabase/migrations_weekly_mystery.sql). התשובה לא מגיעה
// למכשיר עד שפותרים: get_weekly_mystery מחזיר רק רמזים, ו-guess_mystery בודק ניחוש בשרת.
// רמזים נוספים (ראשון 08:00) ואזור על המפה (שלישי 08:00) נפתחים לפי השעון של השרת.
const MYSTERY_TTL_MS = 10*60*1000;
const MYSTERY_MAX_GUESSES = 8;
const HE_WEEKDAYS = ["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"];
let mysteryState = null;        // { mystery, my_total_solves } או null (אין חידה / המיגרציה עוד לא רצה)
let mysteryLoadedAt = 0;
let mysteryInFlight = false;
let mysteryGuessPick = null;    // היעד שנבחר בחלון הניחוש
let mysteryAreaLayer = null;
// mysteryState עצמו נשאר: אורח שלחץ "יש לי תשובה" ונכנס לחשבון חוזר לחלון הניחוש עם אותה חידה.
// השדות האישיים בו (נפתרה? ניחושים?) מתרעננים בטעינה הבאה (mysteryLoadedAt=0), והשרת ממילא
// הוא שקובע בניחוש. בלי קריאה ל-supabase מכאן: זה רץ בתוך onAuthStateChange.
function resetMysteryForUser(){
  mysteryLoadedAt = 0; myMysterySolves = 0; mysterySolvesKnown = false;
}
// בטעינה הראשונה בסשן: חותמות "בלש" שכבר הושגו נכנסות ל-prevBadgeSet, כדי שהצ'ק-אין הבא לא
// יחגוג אותן שוב כאילו הן חדשות (prevBadgeSet נקבע לפני שמספר החידות נטען).
function setMysterySolves(n){
  myMysterySolves = Number(n) || 0;
  if(!mysterySolvesKnown){
    BADGES.filter(b=> b.mystery && b.current(myVisits)>=b.target(myVisits)).forEach(b=> prevBadgeSet.add(b.id));
    mysterySolvesKnown = true;
  }
}
async function loadWeeklyMystery(force){
  if(mysteryInFlight) return;
  if(!force && Date.now()-mysteryLoadedAt < MYSTERY_TTL_MS) return;
  mysteryInFlight = true;
  try{
    const { data, error } = await supabase.rpc("get_weekly_mystery");
    if(error) throw error;
    mysteryState = data || null;
    if(session && data) setMysterySolves(data.my_total_solves);
  }catch(err){
    // לרוב: המיגרציה עוד לא הורצה. בלי חידה פשוט אין כרטיס; מנסים שוב אחרי ה-TTL.
    console.warn("החידה השבועית לא נטענה:", err.message||err);
    mysteryState = null;
  }finally{
    mysteryLoadedAt = Date.now();
    mysteryInFlight = false;
    renderMysteryCard();
  }
}
function mysteryUnlockText(iso){
  const d = new Date(iso);
  return "ביום "+HE_WEEKDAYS[d.getDay()]+" ב-"+d.toLocaleTimeString("he-IL", { hour:"2-digit", minute:"2-digit" });
}
function renderMysteryCard(){
  const el = $("mysteryCard");
  if(!el) return;
  const m = mysteryState && mysteryState.mystery;
  if(!m){ el.classList.add("hidden"); el.innerHTML = ""; return; }
  const now = Date.now();
  const isNew = !m.solved && now - new Date(m.release_at).getTime() < 24*3600*1000;
  const answer = m.answer ? lmById[m.answer] : null;
  const conquered = answer && myVisits.some(v=> v.landmark_id===answer.id);
  const lockIc = stampGlyph("lock", 12);
  const shortWhen = iso=>{ const d = new Date(iso); return HE_WEEKDAYS[d.getDay()]+" "+d.toLocaleTimeString("he-IL", { hour:"2-digit", minute:"2-digit" }); };
  // ציר-הגילוי: שלושה שלבים שנפתחים לפי שעון השרת - החידה, רמז נוסף, אזור במפה.
  const steps = [{ open:true, label:"החידה", when:"שישי" }];
  if(m.has_hint || m.hint) steps.push({ open:!!m.hint, label:"רמז נוסף", when: m.hint ? "נפתח" : shortWhen(m.hint_at) });
  steps.push({ open:!!m.area, label:"אזור במפה", when: m.area ? "נפתח" : shortWhen(m.area_at) });
  const stepsHtml = m.solved ? "" : `<ol class="mystery-steps" aria-label="מה כבר נפתח">${steps.map(s=>
      `<li class="${s.open?"is-open":""}"><span class="step-dot">${s.open?"":lockIc}</span><span class="step-label">${s.label}</span><span class="step-when">${s.open && s.when==="נפתח" ? "נפתח" : (s.open ? s.when : `<span class="sr-only">ייפתח </span>`+s.when)}</span></li>`).join("")}</ol>`;
  const hintHtml = m.hint ? `<div class="mystery-clue"><b>רמז נוסף:</b> ${escapeHtml(m.hint)}</div>` : "";
  const areaHtml = m.area ? `<button type="button" class="btn btn-outline btn-sm" id="mysteryAreaBtn">${uiIcon("region",15)} הצג את האזור על המפה</button>` : "";
  const solvers = Number(m.solvers)||0;
  const solversText = solvers===0 ? "עוד אף אחד לא פתר. תהיו הראשונים!" : (solvers===1 ? "מטייל אחד כבר פתר" : `<b class="serif-num">${solvers}</b> מטיילים כבר פתרו`);
  let actionHtml;
  if(m.solved){
    actionHtml = `<div class="mystery-solved">${uiIcon("check",16)} פיצחת${answer ? ": זה "+escapeHtml(answer.name) : ""}${m.my_rank ? " · פתרת "+m.my_rank+" מכל הארץ" : ""}</div>`
      + (answer ? `<button type="button" class="btn btn-accent btn-block" id="mysteryGoBtn">${conquered ? "לעמוד היעד" : "עכשיו לכבוש את "+escapeHtml(answer.name)}</button>` : "");
  } else if(session && m.guesses_left===0){
    actionHtml = `<div class="mystery-out">נגמרו הניחושים לחידה הזו. חידה חדשה בשישי הקרוב!</div>`;
  } else {
    const left = session && m.guesses_left < MYSTERY_MAX_GUESSES ? `<span class="mystery-left">נשארו ${m.guesses_left} ניחושים</span>` : "";
    actionHtml = `<div class="mystery-action"><button type="button" class="btn btn-primary" id="mysteryGuessBtn">יש לי תשובה</button>${left}</div>`;
  }
  el.innerHTML = `<section class="mystery-card${m.solved?" is-solved":""}" aria-labelledby="mysteryTitle">
    <div class="mystery-seal" aria-hidden="true">?</div>
    <h2 class="kicker mystery-kicker" id="mysteryTitle"><span class="kicker-num"></span>החידה השבועית${isNew ? '<span class="mystery-new">חדשה</span>' : ""}</h2>
    <p class="mystery-riddle">${escapeHtml(m.riddle)}</p>
    ${stepsHtml}
    ${m.solved ? "" : hintHtml + areaHtml}
    <div class="mystery-solvers">${solversText}</div>
    ${actionHtml}
    <div class="mystery-foot">חידה חדשה בכל שישי ב-8:00</div>
  </section>`;
  el.classList.remove("hidden");
  const guessBtn = $("mysteryGuessBtn");
  if(guessBtn) guessBtn.onclick = ()=>{
    if(!requireAuth("רוצים לנחש?", openMysteryGuess)) return;
    openMysteryGuess();
  };
  const areaBtn = $("mysteryAreaBtn");
  if(areaBtn) areaBtn.onclick = ()=> showMysteryArea(m.area);
  const goBtn = $("mysteryGoBtn");
  if(goBtn) goBtn.onclick = ()=> goToDestination(answer.id);
}
function openMysteryGuess(){
  const m = mysteryState && mysteryState.mystery;
  if(!m) return;
  if(m.solved){ renderMysteryCard(); return; }
  mysteryGuessPick = null;
  $("mysteryGuessRiddle").textContent = m.riddle;
  $("mysteryGuessInput").value = "";
  $("mysteryGuessResults").innerHTML = "";
  $("mysteryGuessNote").textContent = m.guesses_left < MYSTERY_MAX_GUESSES ? "נשארו "+m.guesses_left+" ניחושים" : "";
  $("mysteryGuessSubmit").disabled = true;
  openSheet("mysteryGuessSheet", "mysteryGuessScrim");
  setTimeout(()=> $("mysteryGuessInput").focus(), 80);
  track("mystery_guess_opened");
}
function renderMysteryGuessResults(){
  const q = $("mysteryGuessInput").value;
  const box = $("mysteryGuessResults");
  if(!q.trim()){ box.innerHTML = ""; return; }
  const list = searchLandmarks(q).slice(0,8);
  box.innerHTML = list.length
    ? list.map(l=>`<button type="button" class="trip-result${mysteryGuessPick===l.id?" is-picked":""}" aria-pressed="${mysteryGuessPick===l.id}" data-id="${escapeHtml(l.id)}">${escapeHtml(l.name)}<small>${escapeHtml(REGIONS[l.region]||"")}</small></button>`).join("")
    : `<p class="t-caption" style="margin:6px 0 0;">לא נמצא מקום כזה. נסו שם אחר.</p>`;
  box.querySelectorAll(".trip-result").forEach(b=> b.onclick = ()=>{
    mysteryGuessPick = b.dataset.id;
    $("mysteryGuessSubmit").disabled = false;
    renderMysteryGuessResults();
  });
}
async function submitMysteryGuess(){
  const m = mysteryState && mysteryState.mystery;
  if(!m || !mysteryGuessPick) return;
  const btn = $("mysteryGuessSubmit"), note = $("mysteryGuessNote");
  btn.disabled = true;
  const pick = mysteryGuessPick;
  const { data, error } = await supabase.rpc("guess_mystery", { p_mystery_id: m.id, p_landmark_id: pick });
  if(error || !data){ btn.disabled = false; note.textContent = "לא הצלחנו לבדוק את הניחוש. נסו שוב."; return; }
  if(data.error==="not_active"){ closeSheet("mysteryGuessSheet","mysteryGuessScrim"); toast("החידה הזו כבר הסתיימה"); loadWeeklyMystery(true); return; }
  if(data.error==="no_guesses_left"){ m.guesses_left = 0; note.textContent = "נגמרו הניחושים לחידה הזו."; renderMysteryCard(); return; }
  if(data.error){ btn.disabled = false; note.textContent = data.error==="not_authenticated" ? "צריך להתחבר מחדש." : "שגיאה בבדיקת הניחוש."; return; }
  track("mystery_guess", { correct: !!data.correct });
  if(!data.correct){
    m.guesses_left = data.guesses_left;
    mysteryGuessPick = null;
    note.textContent = data.guesses_left>0 ? "לא זה... נשארו "+data.guesses_left+" ניחושים" : "לא זה, ונגמרו הניחושים. חידה חדשה בשישי!";
    renderMysteryGuessResults();
    renderMysteryCard();
    if(data.guesses_left===0) setTimeout(()=> closeSheet("mysteryGuessSheet","mysteryGuessScrim"), 1800);
    return;
  }
  // נכון!
  Object.assign(m, { solved:true, answer:data.answer, my_rank:data.rank, solvers:(Number(m.solvers)||0)+(data.already?0:1) });
  // מספר הפתרונות *לפני* הפתרון הזה צריך להיות ידוע קודם, אחרת setMysterySolves היה רושם את
  // חותמת "בלש" החדשה כאילו כבר הושגה, ו-checkNewBadges לא היה חוגג אותה
  const total = data.my_total_solves!=null ? Number(data.my_total_solves) : myMysterySolves + (data.already?0:1);
  if(!mysterySolvesKnown) setMysterySolves(Math.max(0, total - (data.already?0:1)));
  myMysterySolves = total;
  closeSheet("mysteryGuessSheet","mysteryGuessScrim");
  renderMysteryCard();
  const lm = lmById[data.answer];
  const steps = [{
    icon:"eye", title:"פיצחת!", subtitle: lm ? lm.name : "",
    sub: data.rank ? "פתרת "+data.rank+" מכל הארץ" : null,
    confetti:true, haptic:"success",
  }];
  const newBadges = checkNewBadges();
  if(newBadges.length && session){
    supabase.from("user_badges").insert(newBadges.map(b=>({ user_id:session.user.id, badge_id:b.id }))).then(()=>{});
  }
  newBadges.forEach(b=> steps.push({ stampId:b.id, metal:badgeMetal(b.id), title:"חותמת חדשה", subtitle:b.label, confetti:false, haptic:"milestone" }));
  if(lm && !myVisits.some(v=> v.landmark_id===lm.id)){
    steps.push({ icon:"compass", title:"עכשיו לכבוש", sub:"צ'ק-אין במקום עצמו פותח את הכיבוש והנקודות",
      actions:[{ label:"לעמוד היעד", primary:true, onClick:()=> goToDestination(lm.id) }] });
  }
  celebrate(steps);
  renderProfile();
}
// רמז שלישי: עיגול על המפה. מרכזו מוזז בשרת, כך שהמקום בתוכו אבל לא באמצע.
function showMysteryArea(area){
  if(!area) return;
  keepMapFraming = true;
  navigate("#/map");
  setTimeout(()=>{
    if(!leafletMap) return;
    clearMysteryArea();
    mysteryAreaLayer = L.circle([area.lat, area.lon], {
      radius: Number(area.radius_km)*1000, color:"#6b4bc4", weight:2, dashArray:"6 6", fillOpacity:0.08, interactive:false,
    }).addTo(leafletMap);
    leafletMap.fitBounds(mysteryAreaLayer.getBounds(), { padding:[24,24] });
    toast("המקום של החידה נמצא איפשהו בתוך העיגול");
    track("mystery_area_opened");
  }, 0);
}
function clearMysteryArea(){
  if(mysteryAreaLayer && leafletMap) leafletMap.removeLayer(mysteryAreaLayer);
  mysteryAreaLayer = null;
}
function initMysteryUI(){
  $("mysteryGuessInput").oninput = ()=>{ mysteryGuessPick = null; $("mysteryGuessSubmit").disabled = true; renderMysteryGuessResults(); };
  $("mysteryGuessSubmit").onclick = submitMysteryGuess;
  $("mysteryGuessClose").onclick = ()=> closeSheet("mysteryGuessSheet","mysteryGuessScrim");
  $("mysteryGuessScrim").onclick = ()=> closeSheet("mysteryGuessSheet","mysteryGuessScrim");
  initAdminMysteryForm();
}

/* ============ ADMIN: החידה השבועית ============ */
// הכתיבה רק דרך admin_save_mystery / admin_delete_mystery בשרת (בודקות is_admin, שישי בלבד,
// רק חידה שעוד לא פורסמה). כאן: רשימה, טופס, ובחירת יעד מתוך החיפוש הקיים.
const ADMIN_MYSTERY_ERRORS = {
  not_authenticated:"צריך להתחבר מחדש.", not_authorized:"אין לך הרשאת מנהל.",
  invalid_date:"תאריך לא תקין.", not_friday:"חידה מתפרסמת רק ביום שישי - בחרו תאריך של יום שישי.",
  already_released:"החידה הזו כבר פורסמה, ואי אפשר לשנות או למחוק אותה.", invalid_landmark:"בחרו יעד מהרשימה.",
  invalid_riddle:"החידה צריכה להכיל 5–500 תווים.", invalid_hint:"הרמז ארוך מדי (עד 300 תווים).", not_found:"החידה לא נמצאה.",
};
let adminMysteries = [];
let adminMysteryPick = null;
function isoDateLocal(d){ return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
// השישי הקרוב שעוד אין לו חידה (שישי היום אחרי 8:00 כבר לא נחשב)
function nextFreeFriday(){
  const taken = new Set(adminMysteries.map(m=> isoDateLocal(new Date(m.release_at))));
  const d = new Date();
  d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7));
  if(d.getDay()===5 && new Date().getDay()===5 && new Date().getHours()>=8) d.setDate(d.getDate()+7);
  for(let i=0; i<52 && taken.has(isoDateLocal(d)); i++) d.setDate(d.getDate()+7);
  return isoDateLocal(d);
}
async function renderAdminMysteries(){
  const box = $("admMysteryList");
  if(!box) return;
  const { data, error } = await supabase.rpc("admin_list_mysteries");
  if(error || !data || data.error){
    box.innerHTML = `<p class="t-caption">לא ניתן לטעון חידות${error ? " (יתכן שהמיגרציה migrations_weekly_mystery.sql טרם רצה)" : ""}.</p>`;
    return;
  }
  adminMysteries = data.mysteries || [];
  const now = Date.now();
  const isOut = m=> new Date(m.release_at).getTime() <= now;
  const row = m=>{
    const released = isOut(m);
    const date = new Date(m.release_at).toLocaleDateString("he-IL", { day:"numeric", month:"numeric" });
    return `<div class="adm-mystery-row">
      <div class="adm-mystery-main">
        <div class="adm-mystery-title">שישי ${date} · ${escapeHtml(m.landmark_name || m.landmark_id)}</div>
        <div class="adm-mystery-riddle">${escapeHtml(m.riddle)}</div>
        <div class="adm-mystery-sub">${released ? (m.solvers+" פתרו מתוך "+m.players+" ששיחקו") : "מתוזמנת"}</div>
      </div>
      ${released ? "" : `<div class="adm-mystery-actions">
        <button type="button" class="btn btn-outline btn-sm" data-myst-edit="${m.id}">עריכה</button>
        <button type="button" class="btn btn-outline btn-sm" data-myst-del="${m.id}">מחיקה</button></div>`}
    </div>`;
  };
  const upcoming = adminMysteries.filter(m=> !isOut(m)), past = adminMysteries.filter(isOut);
  box.innerHTML = upcoming.length ? upcoming.map(row).join("") : `<p class="t-caption">אין חידה מתוזמנת. כתבו את הבאה כאן למטה.</p>`;
  const pastBox = $("admMysteryPast");
  pastBox.classList.toggle("hidden", !past.length);
  pastBox.querySelector("summary").textContent = "חידות שכבר פורסמו ("+past.length+")";
  pastBox.querySelector("div").innerHTML = past.map(row).join("");
  box.querySelectorAll("[data-myst-edit]").forEach(b=> b.onclick = ()=>{
    const m = adminMysteries.find(x=> x.id===b.dataset.mystEdit);
    if(!m) return;
    $("admMysteryDate").value = isoDateLocal(new Date(m.release_at));
    setAdminMysteryPick(m.landmark_id);
    $("admMysteryRiddle").value = m.riddle || "";
    $("admMysteryHint").value = m.hint || "";
    $("admMysteryForm").scrollIntoView({ behavior:"smooth", block:"start" });
  });
  box.querySelectorAll("[data-myst-del]").forEach(b=> b.onclick = async ()=>{
    const ok = await confirmAction({ title:"למחוק את החידה?", message:"החידה עוד לא פורסמה, ואפשר יהיה לכתוב חידה אחרת לאותו שישי.", confirmLabel:"מחיקה", destructive:true });
    if(!ok) return;
    const { data: r, error: e } = await supabase.rpc("admin_delete_mystery", { p_id: b.dataset.mystDel });
    if(e || !r || r.error){ toast(ADMIN_MYSTERY_ERRORS[r && r.error] || "המחיקה נכשלה."); return; }
    renderAdminMysteries();
  });
  if(!$("admMysteryDate").value) $("admMysteryDate").value = nextFreeFriday();
}
function setAdminMysteryPick(id){
  adminMysteryPick = id && lmById[id] ? id : null;
  const picked = $("admMysteryPicked");
  picked.classList.toggle("hidden", !adminMysteryPick);
  $("admMysterySearchBox").classList.toggle("hidden", !!adminMysteryPick);
  $("admMysteryPickedName").textContent = adminMysteryPick ? "התשובה: "+lmById[adminMysteryPick].name : "";
  if(!adminMysteryPick){ $("admMysterySearch").value = ""; $("admMysteryResults").innerHTML = ""; }
}
function initAdminMysteryForm(){
  $("admMysterySearch").oninput = ()=>{
    const q = $("admMysterySearch").value, box = $("admMysteryResults");
    if(!q.trim()){ box.innerHTML = ""; return; }
    const list = searchLandmarks(q).slice(0,8);
    box.innerHTML = list.map(l=>`<button type="button" class="trip-result" data-id="${escapeHtml(l.id)}">${escapeHtml(l.name)}<small>${escapeHtml(REGIONS[l.region]||"")}</small></button>`).join("")
      || `<p class="t-caption" style="margin:6px 0 0;">לא נמצא יעד כזה.</p>`;
    box.querySelectorAll(".trip-result").forEach(b=> b.onclick = ()=> setAdminMysteryPick(b.dataset.id));
  };
  $("admMysteryChange").onclick = ()=>{ setAdminMysteryPick(null); $("admMysterySearch").focus(); };
  $("admMysteryForm").onsubmit = async e=>{
    e.preventDefault();
    const note = $("admMysteryNote"), btn = $("admMysterySubmit");
    const show = msg=>{ note.textContent = msg; note.classList.add("show"); };
    note.classList.remove("show");
    if(!adminMysteryPick){ show(ADMIN_MYSTERY_ERRORS.invalid_landmark); $("admMysterySearch").focus(); return; }
    btn.disabled = true;
    const { data, error } = await supabase.rpc("admin_save_mystery", { p: {
      release_date: $("admMysteryDate").value, landmark_id: adminMysteryPick,
      riddle: $("admMysteryRiddle").value.trim(), hint: $("admMysteryHint").value.trim(),
    }});
    btn.disabled = false;
    if(error || !data){ show("שגיאה בשמירה (יתכן שהמיגרציה טרם רצה)."); return; }
    if(data.error){ show(ADMIN_MYSTERY_ERRORS[data.error] || "שגיאה בשמירה."); return; }
    show("החידה נשמרה ותתפרסם בשישי ב-8:00.");
    $("admMysteryForm").reset();
    setAdminMysteryPick(null);
    $("admMysteryDate").value = "";
    renderAdminMysteries();
  };
}

/* ============ ירד גשם — הנחלים מתעוררים ============ */
// נתוני גשם מ-Open-Meteo (חינמי, בלי מפתח; רישיון CC BY 4.0 - הקרדיט מוצג בבאנר). הבקשה
// כוללת רק קואורדינטות של יעדים קבועים מכל אזור - אף פעם לא את המיקום של המשתמש.
// רק אזורי הים-התיכון: בדרום, ים המלח ואילת גשם הוא סכנת שיטפונות בערוצים, לא הזמנה לטיול.
const RAIN_REGIONS = ["north","center","jerusalem"];
const RAIN_MM_THRESHOLD = 10;            // סה"כ 48 השעות האחרונות, בנקודה הגשומה ביותר באזור
const RAIN_TTL_MS = 3*60*60*1000;        // לא בודקים שוב יותר מפעם ב-3 שעות
const RAIN_RETRY_MS = 30*60*1000;        // אחרי כישלון - שוב רק בעוד חצי שעה
const RAIN_DISMISS_DAYS = 3;
const RAIN_CACHE_KEY = "megalim_rain_v1";
const RAIN_DISMISS_KEY = "megalim_rain_dismissed_v1";
let rainState = null;    // { at, regions:{ north: mm, ... } }
let rainInFlight = false;
// עד 3 יעדי מים לאזור, פרושים לאורכו (לפי קו רוחב) - הצפון ארוך, וגשם יכול להיות מקומי
function rainSamplePoints(){
  const pts = [];
  RAIN_REGIONS.forEach(r=>{
    const w = LANDMARKS.filter(l=> l.region===r && isWaterSite(l)).sort((a,b)=> a.lat-b.lat);
    if(!w.length) return;
    new Set([w[Math.floor(w.length*0.15)], w[Math.floor(w.length*0.5)], w[Math.floor(w.length*0.85)]])
      .forEach(l=> pts.push({ r, lat:Math.round(l.lat*100)/100, lon:Math.round(l.lon*100)/100 }));
  });
  return pts;
}
// סכום הגשם ב-48 השעות האחרונות לכל אזור (המקסימום בין נקודות האזור), מתוך תשובת Open-Meteo.
// כמה מיקומים בבקשה אחת = מערך; מיקום יחיד = אובייקט. ערכים חסרים נספרים כאפס.
function rainByRegion(data, pts, nowSec){
  const list = Array.isArray(data) ? data : [data];
  const from = nowSec - 48*3600, regions = {};
  list.forEach((loc,i)=>{
    const p = pts[i], h = loc && loc.hourly;
    if(!p || !h || !Array.isArray(h.time) || !Array.isArray(h.precipitation)) return;
    let sum = 0;
    h.time.forEach((t,j)=>{ if(t>=from && t<=nowSec) sum += Number(h.precipitation[j]) || 0; });
    regions[p.r] = Math.max(regions[p.r]||0, Math.round(sum*10)/10);
  });
  return regions;
}
async function checkRain(){
  if(rainInFlight || !LANDMARKS.length) return;
  if(rainState && Date.now()-rainState.at < RAIN_TTL_MS) return;
  try{
    const cached = JSON.parse(localStorage.getItem(RAIN_CACHE_KEY) || "null");
    if(cached && cached.regions && Date.now()-cached.at < RAIN_TTL_MS){ rainState = cached; renderRainBanner(); return; }
  }catch(e){}
  const pts = rainSamplePoints();
  if(!pts.length) return;
  rainInFlight = true;
  try{
    const url = "https://api.open-meteo.com/v1/forecast"
      + "?latitude=" + pts.map(p=>p.lat).join(",") + "&longitude=" + pts.map(p=>p.lon).join(",")
      + "&hourly=precipitation&past_days=2&forecast_days=1&timeformat=unixtime&timezone=Asia%2FJerusalem";
    const res = await fetch(url);
    if(!res.ok) throw new Error("HTTP "+res.status);
    rainState = { at: Date.now(), regions: rainByRegion(await res.json(), pts, Date.now()/1000) };
    try{ localStorage.setItem(RAIN_CACHE_KEY, JSON.stringify(rainState)); }catch(e){}
    renderRainBanner();
  }catch(err){
    // שקט: בלי נתונים פשוט אין באנר. לא מנסים שוב בכל רינדור של הבית.
    console.warn("נתוני גשם לא נטענו:", err.message||err);
    rainState = { at: Date.now()-RAIN_TTL_MS+RAIN_RETRY_MS, regions:{} };
  }finally{
    rainInFlight = false;
  }
}
function rainyRegions(){
  if(!rainState || !rainState.regions) return [];
  return RAIN_REGIONS.filter(r=> (rainState.regions[r]||0) >= RAIN_MM_THRESHOLD);
}
function rainDismissed(regs){
  try{
    const d = JSON.parse(localStorage.getItem(RAIN_DISMISS_KEY) || "null");
    return !!d && d.regions===regs.join(",") && Date.now()-d.at < RAIN_DISMISS_DAYS*86400000;
  }catch(e){ return false; }
}
// חזרה לאפליקציה אחרי כמה שעות ברקע: הבית לא בהכרח מתרנדר מחדש, אז בודקים כאן (ה-TTL מונע עודף בקשות)
document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible" && currentView==="home"){ checkRain(); loadWeeklyMystery(); } });
function hebrewList(items){ return items.length<=1 ? (items[0]||"") : items.slice(0,-1).join(", ")+" ו"+items[items.length-1]; }
function renderRainBanner(){
  const el = $("rainBanner");
  if(!el) return;
  const regs = rainyRegions();
  const places = LANDMARKS.filter(l=> regs.includes(l.region) && isWaterSite(l));
  if(!regs.length || !places.length || rainDismissed(regs)){ el.classList.add("hidden"); el.innerHTML = ""; return; }
  // 3 הצעות: הקרובים אליכם אם המיקום ידוע, אחרת מפלים קודם (הם הכי "מתעוררים" אחרי גשם)
  const picks = places.slice().sort((a,b)=> userLoc
      ? haversine(userLoc.lat,userLoc.lon,a.lat,a.lon) - haversine(userLoc.lat,userLoc.lon,b.lat,b.lon)
      : (/מפל/.test(b.name)?1:0) - (/מפל/.test(a.name)?1:0)).slice(0,3);
  const where = hebrewList(regs.map(r=> "ב"+REGIONS[r]));
  el.innerHTML = `<section class="rain-banner" aria-labelledby="rainBannerTitle">
    <button type="button" class="rain-banner-close" id="rainBannerClose" aria-label="סגירת ההתראה על הגשם">✕</button>
    <div class="rain-banner-head">${uiIcon("water",20)}<h2 id="rainBannerTitle">ירד גשם ${where} — הנחלים מתעוררים</h2></div>
    <p class="rain-banner-sub">${places.length} מקומות מים באזור. זה הזמן לראות אותם זורמים.</p>
    <div class="rain-banner-picks">${picks.map(l=>`<button type="button" class="chip teal" data-rain-go="${escapeHtml(l.id)}">${escapeHtml(l.name)}</button>`).join("")}</div>
    <button type="button" class="btn btn-primary btn-block" id="rainBannerMap">הצג את כולם על המפה</button>
    <p class="rain-banner-safety">${uiIcon("warning",13)} אחרי גשם חזק: אל תיכנסו לערוצי נחלים בזמן גשם או כשיש אזהרת שיטפונות.</p>
    <p class="rain-banner-credit">נתוני גשם: <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a></p>
  </section>`;
  el.classList.remove("hidden");
  el.querySelectorAll("[data-rain-go]").forEach(b=> b.onclick = ()=>{
    track("rain_banner_place", { landmark_id: b.dataset.rainGo });
    goToDestination(b.dataset.rainGo);
  });
  $("rainBannerMap").onclick = ()=>{
    track("rain_banner_map", { regions: regs.join(",") });
    showPlacesOnMap(places, "נחלים אחרי הגשם");
  };
  $("rainBannerClose").onclick = ()=>{
    try{ localStorage.setItem(RAIN_DISMISS_KEY, JSON.stringify({ regions: regs.join(","), at: Date.now() })); }catch(e){}
    el.classList.add("hidden"); el.innerHTML = "";
  };
}
// האטלס בבית: אותה מפה בדיוק כמו בפרופיל (paintIsraelMap), בצבעי "לילה" - יבשה בגוון נייר
// שקוף, נקודות-חלודה למקומות שנכבשו. הקנבס מצויר ברזולוציית-המסך כדי שלא ייראה מטושטש.
function renderHomeAtlas(){
  const canvas = $("homeAtlasCanvas");
  if(canvas){
    const box = canvas.parentElement.getBoundingClientRect();
    const w = Math.max(96, Math.round(box.width)), h = Math.max(200, Math.min(330, Math.round(box.height || 300)));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = w*dpr; canvas.height = h*dpr;
    canvas.style.width = w+"px"; canvas.style.height = h+"px";
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr,0,0,dpr,0,0);
    paintIsraelMap(ctx, w, h, { padFrac:0.04, landColor:"rgba(238,242,246,.07)", outlineColor:"rgba(238,242,246,.34)",
      dotVisited:"#3DDB84", dotOther:"rgba(238,242,246,.26)" });
  }
  const regEl = $("homeAtlasRegions");
  if(regEl){
    regEl.innerHTML = Object.keys(REGIONS).map(r=>{
      const total = regionCount(r), done = regionVisited(myVisits, r);
      const pct = total ? Math.round(done/total*100) : 0;
      return `<div class="atlas-region"><span>${REGIONS[r]}</span><span class="atlas-region-bar"><i style="width:${Math.max(pct, done?4:0)}%"></i></span><span class="atlas-region-n">${done}/${total}</span></div>`;
    }).join("");
  }
}
window.addEventListener("resize", ()=>{ if(currentView==="home" && LANDMARKS.length) renderHomeAtlas(); });
/* ============ בודקים לקראת Google Play ============ */
// חשבון מפתח אישי חדש חייב 12 בודקים באנדרואיד לפני פרסום. מוצג רק למחוברים בטלפון אנדרואיד שלא
// הגיעו מהאפליקציה מ-Google Play. בסיום הבדיקה: false כאן, ומחיקת השורות ב-play_testers.
const PLAY_TESTER_CALL = true;
const PLAY_APP_ID = "il.co.megalimisrael.app";
const PLAY_TESTER_DISMISS_KEY = "magalim-play-tester-dismissed";
let playTester = null;   // null = עוד לא נטען; { uid, email } - email ריק = לא רשום
function playTesterDismissed(){
  try{
    // האתר והאפליקציה מ-Google Play חולקים את אותו אחסון, ולכן מי שהתקין לא יראה את זה גם בדפדפן
    if(document.referrer.startsWith("android-app://"+PLAY_APP_ID)) localStorage.setItem(PLAY_TESTER_DISMISS_KEY, "1");
    return !!localStorage.getItem(PLAY_TESTER_DISMISS_KEY);
  }catch(e){ return true; }
}
async function renderPlayTesterCard(){
  const el = $("playTesterCard"); if(!el) return;
  const hide = ()=>{ el.classList.add("hidden"); el.innerHTML = ""; el.dataset.key = ""; };
  if(!PLAY_TESTER_CALL || !session || devicePlatform()!=="android" || playTesterDismissed()){ hide(); return; }
  const uid = session.user.id;
  if(!playTester || playTester.uid!==uid){
    hide();
    const { data, error } = await supabase.from("play_testers").select("email").eq("user_id", uid).maybeSingle();
    if(error || !session || session.user.id!==uid) return;   // הטבלה עוד לא קיימת / אין רשת - לא מציגים
    playTester = { uid, email: data ? data.email : "" };
  }
  // מסך הבית מצויר שוב ברקע; בלי הבדיקה הזו הוא היה מוחק כתובת באמצע הקלדה
  const key = uid+"|"+playTester.email;
  if(el.dataset.key===key) return;
  el.dataset.key = key;
  const close = `<button type="button" class="rain-banner-close" id="playTesterClose" aria-label="סגירת ההודעה">✕</button>`;
  el.innerHTML = playTester.email ? `<section class="play-tester" aria-labelledby="playTesterTitle">${close}
      <h2 id="playTesterTitle">תודה, נרשמתם כבודקים</h2>
      <p>כשהבדיקה תיפתח נשלח קישור הצטרפות אל <bdi>${escapeHtml(playTester.email)}</bdi>.</p>
      <button type="button" class="play-tester-leave" id="playTesterLeave">ביטול ההרשמה</button>
    </section>` : `<section class="play-tester" aria-labelledby="playTesterTitle">${close}
      <h2 id="playTesterTitle">רוצים לעזור לנו לעלות ל-Google Play?</h2>
      <p>אנחנו מחפשים בודקים. נשלח לכם קישור, תתקינו את האפליקציה ותישארו רשומים לבדיקה 14 ימים. הנקודות והביקורים שלכם נשמרים.</p>
      <form id="playTesterForm" novalidate>
        <label class="field-label" for="playTesterEmail">כתובת ה-Gmail שמחוברת ל-Google Play בטלפון</label>
        <input class="text-input" id="playTesterEmail" type="email" inputmode="email" autocomplete="email" dir="ltr" maxlength="254" aria-describedby="playTesterErr" placeholder="name@gmail.com">
        <div class="field-err" id="playTesterErr" role="alert"></div>
        <button type="submit" class="btn btn-primary btn-block" id="playTesterSubmit">אני רוצה לעזור</button>
      </form>
      <p class="play-tester-note">לבני 18 ומעלה. הכתובת תשמש רק לבדיקה, ותועבר ל-Google כדי לצרף אתכם. <a href="/privacy/" target="_blank" rel="noopener">מדיניות הפרטיות</a></p>
    </section>`;
  el.classList.remove("hidden");
  $("playTesterClose").onclick = ()=>{ try{ localStorage.setItem(PLAY_TESTER_DISMISS_KEY, "1"); }catch(e){} hide(); };
  if(playTester.email){
    $("playTesterLeave").onclick = async ()=>{
      const { error } = await supabase.from("play_testers").delete().eq("user_id", uid);
      if(error){ toast("לא הצלחנו לבטל כרגע. נסו שוב."); return; }
      playTester = { uid, email:"" }; renderPlayTesterCard(); toast("ההרשמה לבדיקה בוטלה");
    };
    return;
  }
  const input = $("playTesterEmail"), errEl = $("playTesterErr");
  if(/@gmail\.com$/i.test(session.user.email||"")) input.value = session.user.email;
  const showErr = msg=>{ errEl.textContent = msg; errEl.classList.toggle("show", !!msg); input.setAttribute("aria-invalid", msg ? "true" : "false"); };
  input.oninput = ()=> showErr("");
  $("playTesterForm").onsubmit = async e=>{
    e.preventDefault();
    const email = input.value.trim().toLowerCase(), btn = $("playTesterSubmit");
    if(!/^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(email)){ showErr("כתבו כתובת אימייל מלאה, למשל name@gmail.com"); input.focus(); return; }
    btn.disabled = true;
    const { error } = await supabase.from("play_testers").insert({ user_id: uid, email });
    btn.disabled = false;
    if(error){
      // כבר נרשמו ממכשיר אחר: טוענים מחדש את מה ששמור
      if(error.code==="23505"){ playTester = null; renderPlayTesterCard(); return; }
      showErr("לא הצלחנו לשמור כרגע. נסו שוב."); return;
    }
    playTester = { uid, email }; renderPlayTesterCard(); announce("תודה, נרשמתם כבודקים");
  };
}
// לוח הניהול: הכתובות להדבקה ברשימת הבודקים ב-Play Console
async function renderAdmTesters(){
  const { data } = await supabase.from("play_testers").select("email, created_at").order("created_at");
  const box = $("admTesters");
  if(!box || !data || !data.length) return;
  box.innerHTML = `<div class="adm-sub">בודקים ל-Google Play · ${data.length}</div>
    <div class="adm-msgs"><div class="adm-msg"><div dir="ltr">${data.map(r=>escapeHtml(r.email)).join("<br>")}</div></div></div>
    <button type="button" class="btn btn-outline btn-block" id="admTestersCopy" style="margin-top:8px;">העתקת כל הכתובות</button>`;
  $("admTestersCopy").onclick = async ()=>{
    try{ await navigator.clipboard.writeText(data.map(r=>r.email).join(", ")); toast("הכתובות הועתקו"); }
    catch(e){ toast("לא הצלחנו להעתיק. סמנו את הכתובות והעתיקו ידנית."); }
  };
}

function renderHome(){
  if(!$("homeNextGoal") || !LANDMARKS.length) return;
  renderRainBanner();
  renderPlayTesterCard();
  checkRain();
  renderMysteryCard();
  loadWeeklyMystery();
  const discPct = LANDMARKS.length ? Math.round(myVisits.length/LANDMARKS.length*100) : 0;
  // אחוז שלם "0%" אחרי כמה ביקורים נראה כאילו לא קרה כלום - מתחת ל-1% מציגים עשרונית אחת
  const rawPct = LANDMARKS.length ? myVisits.length/LANDMARKS.length*100 : 0;
  $("homeRingPct").textContent = (rawPct>0 && rawPct<1 ? rawPct.toFixed(1) : String(discPct))+"%";
  const firstName = myProfile && myProfile.name ? myProfile.name.trim().split(" ")[0] : null;
  $("homeHeadGreet").textContent = greetingForNow() + (firstName ? ", "+firstName : "");
  $("homeDateline").textContent = new Date().toLocaleDateString("he-IL", { weekday:"long", day:"numeric", month:"long" });
  renderHomeAtlas();
  renderWeeklyChallenge();
  $("homeGreet").textContent = firstName ? firstName+", המסע שלך בישראל" : "המסע שלך בישראל";
  $("homeHeroSub").textContent = myVisits.length
    ? (myVisits.length===1 ? "מקום אחד נכבש" : myVisits.length+" מקומות נכבשו")+" · "+(LANDMARKS.length-myVisits.length)+" מחכים לכם"
    : "המקום הראשון שלכם מחכה ממש מעבר לפינה";

  const rec = recommendDestination();
  const goalEl = $("homeNextGoal");
  if(rec){
    goalEl.innerHTML = nextGoalCardHtml(rec);
    goalEl.querySelector("[data-go]").onclick = (e)=>{ e.stopPropagation();
      track("next_destination_clicked", { landmark_id: rec.landmark.id, match_pct: rec.matchPct||0 });
      goToDestination(rec.landmark.id); };
    makeCardActivatable(goalEl.querySelector(".feature-media"), ()=> goToDestination(rec.landmark.id));
    $("homeMoreOptions").onclick = (e)=>{ e.stopPropagation(); openTodaySheet(); };
    track("recommendation_generated", { source:"home", match_pct: rec.matchPct||0 });
  } else {
    goalEl.innerHTML = emptyStateHtml({ icon: uiIcon("compass",26), title:"כבשתם הכול!",
      sub:"גיליתם את כל המקומות שיש לנו כרגע. עוד יעדים בדרך.", ctaId:"homeEmptyCta", ctaLabel:"למפה" });
    const cta = $("homeEmptyCta"); if(cta) cta.onclick = ()=> navigate("#/map");
  }

  const daily = recommendDestination({ salt:"daily", excludeId: rec ? rec.landmark.id : null });
  const dailyEl = $("homeDaily");
  const moreList = [];
  if(daily) moreList.push({ l: daily.landmark, kicker:"הגילוי היומי" });
  moreRecommendations(6, [rec && rec.landmark.id, daily && daily.landmark.id].filter(Boolean)).forEach(l=> moreList.push({ l }));
  $("homeDailyHead").classList.toggle("hidden", !moreList.length);
  dailyEl.innerHTML = moreList.length ? `<div class="more-row scroll-fade" id="homeMoreRow">${moreList.map(x=> moreCardHtml(x.l, x.kicker)).join("")}</div>` : "";
  dailyEl.querySelectorAll(".more-card").forEach(c=> c.onclick = ()=> goToDestination(c.dataset.id));
  const moreRow = $("homeMoreRow");
  if(moreRow && !moreRow.dataset.fade){ moreRow.dataset.fade = "1"; wireScrollFade(moreRow); }

  // מתכנן סופ״ש (§12)
  const ideas = isWeekendWindow() ? weekendIdeas() : [];
  $("homeWeekendHead").classList.toggle("hidden", !ideas.length);
  $("homeWeekend").innerHTML = ideas.map(({pick,landmark})=>
    `<button class="weekend-idea" data-id="${landmark.id}" type="button">
       <span class="weekend-idea-ic">${uiIcon(pick.icon,17)}</span>
       <span class="weekend-idea-body"><span class="weekend-idea-kind">${pick.label}</span>
         <span class="weekend-idea-name">${landmark.name}</span></span>
       <span class="place-pts">+${pointsForLandmark(landmark)}</span></button>`).join("");
  $("homeWeekend").querySelectorAll("[data-id]").forEach(b=> b.onclick = ()=> goToDestination(b.dataset.id));
  if(ideas.length) track("weekend_planner_shown", { ideas: ideas.length });

  // "כמעט שם" - open loop אמיתי מתוך התקדמות האזורים הקיימת (§10)
  const almostEl = $("homeAlmost");
  const almost = Object.keys(REGIONS).map(r=>{
    const all = LANDMARKS.filter(l=>l.region===r);
    const done = all.filter(l=> myVisits.some(v=>v.landmark_id===l.id)).length;
    return { r, done, total: all.length, left: all.length-done };
  }).filter(x=> x.total>0 && x.left>0 && x.done>0).sort((a,b)=>a.left-b.left)[0];
  if(almost && almost.left<=3){
    almostEl.innerHTML = `<div class="almost-card" id="homeAlmostCard">${uiIcon("trophy",20)}
      <div class="almost-text">נשאר${almost.left===1?"":"ו"} <b>${almost.left===1?"מקום אחד":almost.left+" מקומות"}</b> כדי להשלים את ${REGIONS[almost.r]}</div>
      ${uiIcon("compass",18)}</div>`;
    $("homeAlmostCard").onclick = ()=> navigate("#/map");
  } else almostEl.innerHTML = "";
  renderHomeTrips();
}

function wizIntroWhyText(l){
  const tier = tierForDb(l.difficulty);
  const parts = [tierDotHtml(tier)+tier.label];
  if(l.category==="water"||l.hasWater) parts.push("יש מים");
  if(l.accessible) parts.push("נגיש");
  if(l.priceType==="free") parts.push("חינם");
  if(userLoc) parts.push("כ-"+estimateDriveMinutes(haversine(userLoc.lat,userLoc.lon,l.lat,l.lon))+" דק' נסיעה");
  return parts.join(" · ");
}
function wizIntroDismissKey(){ return "magalim-wiz-intro-"+(session ? session.user.id : "guest"); }
function renderWizIntro(){
  const introEl = $("wizIntro");
  const actionsEl = $("todaySheetActions");
  if(!introEl) return false;
  const today = new Date().toDateString();
  let dismissed = false;
  try{ dismissed = localStorage.getItem(wizIntroDismissKey())===today; }catch(e){}
  const rec = !dismissed ? getRecommendedDestination() : null;
  if(!rec){
    introEl.classList.add("hidden");
    $("wizForm").classList.remove("hidden");
    $("wizResults").classList.add("hidden");
    if(actionsEl) actionsEl.classList.remove("hidden");
    $("wizFindBtn").classList.remove("hidden");
    $("wizBackBtn").classList.add("hidden");
    return false;
  }
  const l = rec.landmark;
  const cat = CATEGORIES[l.category];
  const photoUrl = landmarkPhotos[l.id];
  introEl.classList.remove("hidden");
  $("wizForm").classList.add("hidden");
  $("wizResults").classList.add("hidden");
  if(actionsEl) actionsEl.classList.add("hidden");
  introEl.innerHTML = `
    <p class="wiz-intro-greet">לאן ממשיכים?</p>
    <div class="wiz-intro-card">
      <div class="wiz-intro-hero">${photoUrl ? photoImgHtml(l, photoUrl, { alt:"", size:30 }) : photoFallbackHtml(l, 30)}
        <div class="wiz-intro-name">${escapeHtml(l.name)}</div></div>
      <div class="wiz-intro-body">
        <div class="wiz-intro-sub">${rec.reason}</div>
        <button class="wiz-intro-why" id="wizIntroWhy" type="button">למה דווקא זה?</button>
        <div class="wiz-intro-reason hidden" id="wizIntroReason">${wizIntroWhyText(l)}</div>
      </div>
    </div>
    <div class="wiz-intro-actions">
      <button class="btn btn-outline" id="wizIntroOther" type="button">תציע לי משהו אחר</button>
      <button class="btn btn-primary" id="wizIntroGo" type="button">נראה מעולה</button>
    </div>`;
  $("wizIntroGo").onclick = ()=>{ closeSheet("todaySheet","todayScrim"); goToDestination(l.id); };
  $("wizIntroOther").onclick = ()=>{
    try{ localStorage.setItem(wizIntroDismissKey(), today); }catch(e){}
    introEl.classList.add("hidden");
    $("wizForm").classList.remove("hidden");
    if(actionsEl) actionsEl.classList.remove("hidden");
  };
  $("wizIntroWhy").onclick = ()=> $("wizIntroReason").classList.toggle("hidden");
  return true;
}
function openTodaySheet(){
  track("discovery_started", {});
  openSheet("todaySheet","todayScrim");
  renderWizIntro();
}
function renderWizardResults(){
  const { results, relaxed } = wizardMatches();
  $("wizForm").classList.add("hidden");
  $("wizResults").classList.remove("hidden");
  $("wizBackBtn").classList.remove("hidden");
  $("wizFindBtn").classList.add("hidden");
  if(!results.length){
    $("wizResults").innerHTML = emptyStateHtml({ icon: uiIcon("compass",26), title: "לא מצאנו התאמה מדויקת",
      sub: "נסו להרחיב את המרחק או לשחרר קריטריון." });
    return;
  }
  let note = "";
  if(relaxed.length){
    const labels = { water:"מים", duration:"משך הזמן", difficulty:"רמת הקושי", accessible:"נגישות", free:"חינם" };
    note = `<div class="wiz-relaxed-note">לא מצאנו התאמה מלאה, אז הרחבנו את החיפוש (בלי דרישת ${relaxed.map(r=>labels[r]).join(", ")})</div>`;
  }
  const scored = results.map(l=>({ l, pct: wizMatchScore(l) }));
  const tagLabels = assignWizLabels(scored);
  $("wizResults").innerHTML = `<h3 style="margin:4px 0 12px;">מצאנו לך ${results.length} טיולים להיום</h3>${note}` +
    scored.map((s,i)=>{
      const l = s.l;
      const cat = CATEGORIES[l.category];
      const tag = tagLabels[i] ? `<div class="wiz-match-tag">${tagLabels[i]}</div>` : "";
      const pctChip = s.pct!=null ? `<div class="wiz-match-pct">${s.pct}% התאמה</div>` : "";
      return `<div class="mini-card wiz-result-card" data-id="${l.id}" role="button" tabindex="0" aria-label="${l.name}">
        <div class="mini-thumb">${photoFallbackHtml(l, 28)}</div>
        <div class="mini-info">${tag}<div class="name">${l.name}</div><div class="sub">${wizExplain(l)}</div>${pctChip}</div>
      </div>`;
    }).join("");
  $("wizResults").querySelectorAll(".wiz-result-card").forEach(el=>{
    const go = ()=>{ closeSheet("todaySheet","todayScrim"); goToDestination(el.dataset.id); };
    el.onclick = go;
    el.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
  });
}
function wizMatchScore(l){
  const criteria = [];
  if(wizState.difficulty) criteria.push(l.difficulty===wizState.difficulty);
  if(wizState.duration){
    const h = l.durationHours!=null ? l.durationHours : estimateHours(l);
    criteria.push(!!DURATION_BUCKETS[wizState.duration](h));
  }
  if(wizState.water) criteria.push(l.category==="water"||l.hasWater);
  if(wizState.accessible) criteria.push(!!l.accessible);
  if(wizState.free) criteria.push(l.priceType==="free");
  if(wizState.company==="family") criteria.push(!!l.familyFriendly);
  if(!criteria.length) return null;
  return Math.round(criteria.filter(Boolean).length/criteria.length*100);
}
function assignWizLabels(scored){
  const labels = {};
  const n = scored.length;
  if(!n) return labels;
  let bestIdx = 0;
  for(let i=1;i<n;i++){ if((scored[i].pct??-1) > (scored[bestIdx].pct??-1)) bestIdx=i; }
  labels[bestIdx] = uiIcon("points",13)+" הכי מתאים";
  if(n>1){
    let closestIdx = -1;
    if(wizState.loc){
      let minDist = Infinity;
      scored.forEach((s,i)=>{
        if(labels[i]) return;
        const d = haversine(wizState.loc.lat,wizState.loc.lon,s.l.lat,s.l.lon);
        if(d<minDist){ minDist=d; closestIdx=i; }
      });
    }
    if(closestIdx>=0) labels[closestIdx] = uiIcon("region",13)+" הכי קרוב";
    let adventureIdx = -1, maxPts = -1;
    scored.forEach((s,i)=>{
      if(labels[i]) return;
      const pts = pointsForLandmark(s.l);
      if(pts>maxPts){ maxPts=pts; adventureIdx=i; }
    });
    if(adventureIdx>=0) labels[adventureIdx] = uiIcon("compass",13)+" יותר הרפתקני";
  }
  return labels;
}

let israelBounds = null;
// המסגור ההתחלתי של המפה: כל הארץ. משמש גם בטעינה הראשונה, גם בכפתור "אפס זום"
// וגם בכל כניסה מחדש למסך המפה, כדי שלשלושתם תהיה בדיוק אותה תוצאה.
function fitIsrael(){
  if(!leafletMap) return;
  if(israelBounds) leafletMap.fitBounds(israelBounds, { padding:[28,28] });
  else leafletMap.setView(ISRAEL_CENTER, DEFAULT_ZOOM);
}
// מסלול-כניסה שמביא מסגור משלו (אתגר/אוסף שעושה fitBounds ליעדים שנותרו) מסמן את
// הדגל לפני navigate, כדי שהאיפוס לא ימחק את המסגור שלו. נצרך פעם אחת.
let keepMapFraming = false;
function initLeafletMap(){
  leafletMap = L.map("mapSvg", { zoomControl:false, attributionControl:true, minZoom:6, maxZoom:17 })
    .setView(ISRAEL_CENTER, DEFAULT_ZOOM);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(leafletMap);
  // מעל markerPane (600) ו-overlayPane (400), מתחת ל-popupPane (700). נוצר מיד עם
  // המפה, לפני כל שכבה, כדי ש-renderUserLocation לעולם לא יבקש pane שעוד לא קיים.
  leafletMap.createPane(USER_LOC_PANE).style.zIndex = 655;
  clusterGroup = L.markerClusterGroup({ maxClusterRadius:55, spiderfyOnMaxZoom:true, showCoverageOnHover:false, removeOutsideVisibleBounds:true });
  leafletMap.addLayer(clusterGroup);
  leafletMap.on("click", (e)=>{
    if(pickingLocation){ setManualLocation(e.latlng.lat, e.latlng.lng); return; }
    closePreview();
  });
  let moveDebounce = null;
  leafletMap.on("moveend", ()=>{ clearTimeout(moveDebounce); moveDebounce = setTimeout(renderDiscoveryCarousel, 150); });
  leafletMap.on("zoomend", syncPinLabels);
  syncPinLabels();
  if(LANDMARKS.length){
    israelBounds = L.latLngBounds(LANDMARKS.map(l=>[l.lat,l.lon]));
    fitIsrael();
  }
  renderFogOfWar();
}

// שם ליד כל סיכה בכל רמות הזום הפך את המפה לקיר טקסט - בתצוגת "כל הארץ" התוויות
// נחתכות זו בזו ומסתירות את הסיכות עצמן. מציגים אותן רק כשהזום מספיק קרוב כדי שהן
// לא יתנגשו; הסיכה הנבחרת והסיכה שזה עתה בוצע בה צ'ק-אין מסומנות תמיד (CSS).
const PIN_LABEL_MIN_ZOOM = 11;
function syncPinLabels(){
  if(!leafletMap) return;
  const wrap = document.querySelector(".map-wrap");
  if(wrap) wrap.classList.toggle("labels-on", leafletMap.getZoom() >= PIN_LABEL_MIN_ZOOM);
}
let previewId = null;
let justCheckedInId = null;
function openPreview(id){
  const l = lmById[id]; if(!l) return;
  previewId = id;
  const cat = CATEGORIES[l.category];
  const wished = myWishlist.includes(id);
  const photoUrl = landmarkPhotos[id];
  $("destPreviewHero").innerHTML = photoUrl ? photoImgHtml(l, photoUrl, { eager:true, alt:"", size:26 }) : photoFallbackHtml(l, 26);
  $("destPreviewName").textContent = l.name;
  $("destPreviewOpen").setAttribute("aria-label", "פתח את עמוד היעד "+l.name);
  // הפעולה הראשית בכרטיס היא כיבוש - לא ניווט. ליעד שכבר נכבש הכפתור פותח את עמוד-היעד
  // (שם עריכת התמונה/ביקורת), ולא disabled - כדי שהקשה עליו לא "תיפול" לכרטיס בדפדפנים
  // שמעבירים קליק של כפתור מנוטרל להורה.
  const previewVisited = myVisits.some(v=>v.landmark_id===id);
  const conquerBtn = $("destPreviewConquer");
  conquerBtn.innerHTML = previewVisited ? "✓ נכבש" : uiIcon("trophy",16)+" כבשתי";
  conquerBtn.classList.toggle("is-done", previewVisited);
  const conquerNear = !previewVisited && isNearForCheckin(l);
  conquerBtn.classList.toggle("btn-accent", conquerNear);
  conquerBtn.classList.toggle("btn-secondary", !conquerNear);
  conquerBtn.setAttribute("aria-label", previewVisited ? "כבשת את "+l.name+" — לעמוד היעד" : "כבשתי את "+l.name+" — צ'ק-אין");
  const distText = userLoc ? Math.round(haversine(userLoc.lat,userLoc.lon,l.lat,l.lon))+' ק"מ ממך · ' : "";
  const previewTier = tierForDb(l.difficulty);
  $("destPreviewFacts").innerHTML = (distText ? '<span class="place-meta-item">'+distText.replace(/ · $/,"")+'</span>' : "")
    + '<span class="place-meta-item">'+uiIcon("difficulty",13)+previewTier.label+'</span>'
    + (l.duration ? '<span class="place-meta-item">'+uiIcon("duration",13)+l.duration+'</span>' : "")
    + '<span class="place-pts">+'+pointsForLandmark(l)+'</span>';
  $("destPreviewTrip").innerHTML = uiIcon("family",17);
  $("destPreviewWish").innerHTML = uiIcon("heart",17);
  $("destPreviewWish").classList.toggle("active", !!wished);
  wireWazeButton($("destPreviewNav"), l);
  $("destPreview").classList.add("open");
  renderMap();
}
function closePreview(){
  $("diffLegendPopover").classList.add("hidden");
  $("diffLegendBtn").setAttribute("aria-expanded", "false");
  if(!previewId) return;
  previewId = null;
  $("destPreview").classList.remove("open");
  renderMap();
}
// ~1,500 יעדים: בנייה מחדש של כל הסמנים בכל renderMap (פתיחת תצוגה מקדימה, לייק, פילטר) היא
// מה שתקע טלפונים. עכשיו: (1) Set במקום some/includes לכל יעד, (2) סמן וסיגנטורה מוחזקים
// במטמון - סמן שלא השתנה לא נבנה מחדש, (3) כשהרשימה המסוננת זהה רק סמנים ששינו מצב מקבלים
// אייקון חדש, וכשהיא השתנתה מוסיפים את כולם בבת-אחת (addLayers), (4) addLayers סינכרוני
// (בלי chunkedLoading: הוא מוסיף באופן אסינכרוני ולא מתבטל ב-clearLayers, ומשאיר סמנים ישנים).
const markerCache = new Map();   // landmark id -> { marker, sig }
let renderedMarkerIds = "";
function landmarkPinIcon(l, visited, wished, selected, justIn){
  const cat = CATEGORIES[l.category];
  // Gamification Overhaul, Phase 4 - צבע-הפין לפי קושי (לא קטגוריה), האייקון הפנימי נשאר
  // קטגוריה ללא שינוי - דרישה מפורשת ("לעולם לא להחליף אייקון/קטגוריה"). ראו legend חדש
  // ב-map-controls להסבר-נגיש (טקסט+צבע, לא צבע-בלבד).
  // Leaflet נותן לכל סיכה role="button", אבל בזום רחוק התווית מוסתרת (display:none) ו-VoiceOver
  // הקריא רק "כפתור" (או "✓ כפתור") לכל אחד מ-1,500 היעדים. השם והמצב נקראים מ-sr-only, והסימנים
  // הוויזואליים מוסתרים מקורא-המסך כדי לא להקריא אותם פעמיים.
  const srState = [visited ? "נכבש" : "", wished ? "ברשימת המשאלות" : ""].filter(Boolean).join(", ");
  const label = '<div class="lm-pin-label" aria-hidden="true">'+escapeHtml(l.name)+'</div>';
  const sr = '<span class="sr-only">'+escapeHtml(l.name)+(srState?", "+srState:"")+'</span>';
  // היעד הנבחר הופך לבועת-צילום עם טבעת ירוקה - אותה תמונה בדיוק כמו בכרטיס התחתון, כדי
  // שהקשר בין הנקודה במפה לכרטיס יהיה מיידי. רק לנבחר: 1,500 תמונות ממוזערות היו מכבידות.
  if(selected){
    const url = landmarkPhotos[l.id] || l.stockPhotoUrl;
    const face = url ? photoImgHtml(l, url, { alt:"", size:18 }) : photoFallbackHtml(l, 18);
    return L.divIcon({
      className: "lm-divicon",
      html: '<div class="lm-pin-wrap is-selected">'+sr
        + '<div class="lm-bubble'+(visited?" visited":"")+(justIn?" pulse":"")+'" aria-hidden="true">'+face
        + (visited?'<span class="lm-bubble-check">✓</span>':"")+(wished?'<span class="lm-pin-saved">'+uiIcon("heart",10)+'</span>':"")+'</div>'
        + '<span class="lm-bubble-tail" aria-hidden="true"></span>'+label+'</div>',
      iconSize:[60,74], iconAnchor:[30,70], popupAnchor:[0,-66],
    });
  }
  return L.divIcon({
    className: "lm-divicon",
    html: '<div class="lm-pin-wrap">'+sr
      + '<div class="lm-pin'+(visited?" visited":"")+(justIn?" pulse":"")+'" style="--pin-color:'+tierForDb(l.difficulty).color+'" aria-hidden="true">'
      + (visited?'<span class="check">✓</span>':'<span class="lm-pin-icon">'+catIconSvg(cat.icon,12)+'</span>')
      + '</div>'
      + (wished?'<span class="lm-pin-saved" aria-hidden="true">'+uiIcon("heart",9)+'</span>':"")
      + label+'</div>',
    iconSize:[28,28], iconAnchor:[14,36], popupAnchor:[0,-32],
  });
}
function renderMap(){
  if(!leafletMap) return;
  const list = filteredLandmarks();
  updateFilterBadge(list);
  if(previewId && !list.some(l=>l.id===previewId)){ previewId = null; $("destPreview").classList.remove("open"); }
  const visitedSet = new Set(myVisits.map(v=>v.landmark_id));
  const wishedSet = new Set(myWishlist);
  const markers = [];
  list.forEach(l=>{
    const visited = visitedSet.has(l.id), wished = wishedSet.has(l.id);
    const selected = l.id===previewId, justIn = l.id===justCheckedInId;
    const sig = (visited?1:0)+""+(wished?1:0)+(selected?1:0)+(justIn?1:0);
    let entry = markerCache.get(l.id);
    if(!entry){
      const marker = L.marker([l.lat,l.lon], { icon: landmarkPinIcon(l, visited, wished, selected, justIn), riseOnHover:true });
      marker.on("click", (e)=>{ L.DomEvent.stopPropagation(e); openPreview(l.id); });
      entry = { marker, sig };
      markerCache.set(l.id, entry);
    } else if(entry.sig !== sig){
      entry.marker.setIcon(landmarkPinIcon(l, visited, wished, selected, justIn));
      entry.sig = sig;
    }
    markers.push(entry.marker);
  });
  const ids = list.map(l=>l.id).join("|");
  if(ids !== renderedMarkerIds){
    clusterGroup.clearLayers();
    clusterGroup.addLayers(markers);
    renderedMarkerIds = ids;
  }
  renderUserLocation();
  renderFogOfWar();
  renderDiscoveryCarousel();
}

// הפס התחתון של המפה (קרוסלת-הגילוי או כרטיס-התצוגה) פרוס לרוחב מלא ומעל כפתורי-
// המפה ב-z-index, כך שכפתור "המיקום שלי", איפוס-הזום והמקרא נקברו מתחתיו ולחיצה
// עליהם נחתה בפועל על כרטיס-יעד. מרימים אותם בדיוק מעל מה שמוצג כרגע - לפי הגובה
// האמיתי שלו, כי הקרוסלה משנה גובה בין כרטיסים למצב "אין יעדים באזור", ובדסקטופ
// שני הפסים בכלל מוסתרים (offsetHeight אפס) והכפתורים חוזרים למקומם.
const MAP_OVERLAY_INSET = 12;  // ה-bottom של הפס התחתון
const MAP_CTL_GAP = 8;         // רווח בין הפס לכפתורים
function syncMapControlsOffset(){
  const wrap = $("mapWrap"); if(!wrap) return;
  const preview = $("destPreview"), section = $("discoverySection");
  let h = 0;
  if(preview.classList.contains("open")) h = preview.offsetHeight;
  else if(!section.classList.contains("hidden")) h = section.offsetHeight;
  wrap.style.setProperty("--map-ctl-bottom", h ? (h + MAP_OVERLAY_INSET + MAP_CTL_GAP) + "px" : "");
}
function renderDiscoveryCarousel(){
  fillDiscoveryCarousel();
  syncMapControlsOffset();
  if($("mapListSheet").classList.contains("open")) renderMapList();
}
// אותם יעדים שבקרוסלה, כרשימה מלאה. הקרוסלה היא ההצצה; זו התצוגה שאפשר לגלול בה.
// הרשימה עצמה קצרה (הקרובים למרכז המפה), אבל הכותרת תמיד אומרת כמה יעדים באמת יש באזור.
const AREA_LIST_LIMIT = 30, AREA_PANEL_LIMIT = 40;
let discoveryList = [];
let discoveryTotal = 0;
function landmarksInMapArea(){
  const bounds = leafletMap.getBounds(), center = leafletMap.getCenter();
  return filteredLandmarks()
    .filter(l=> bounds.contains([l.lat,l.lon]))
    .map(l=> ({ l, d: haversine(center.lat,center.lng,l.lat,l.lon) }))
    .sort((a,b)=> a.d - b.d)
    .map(x=> x.l);
}
function areaCountLabel(n){
  return n===0 ? "אין יעדים באזור המוצג" : n===1 ? "יעד אחד באזור המוצג" : n.toLocaleString()+" יעדים באזור המוצג";
}
function areaCapNoteHtml(shown, total){
  return total > shown ? '<p class="list-cap-note">מוצגים '+shown+' הקרובים למרכז המפה. התקרבו במפה כדי לראות עוד.</p>' : "";
}
function renderMapList(){
  const el = $("mapListBody");
  if(!el) return;
  $("mapListTitle").textContent = areaCountLabel(discoveryTotal);
  el.innerHTML = discoveryList.length
    ? areaCapNoteHtml(discoveryList.length, discoveryTotal)
      + discoveryList.map(l=> placeCardHtml(l, { photo: landmarkPhotos[l.id] })).join("")
    : emptyStateHtml({ icon: uiIcon("compass",26), title:"אין יעדים באזור המוצג",
        sub:"הזיזו את המפה או הרחיבו את הסינון כדי לראות עוד." });
  el.querySelectorAll(".mini-card").forEach(card=> card.onclick = ()=>{
    closeMapList();
    goToDestination(card.dataset.id);
  });
  wireMiniCardKeydown(el);
}
function openMapList(){
  renderMapList();
  openSheet("mapListSheet","mapListScrim", closeMapList);
}
function closeMapList(){
  closeSheet("mapListSheet","mapListScrim");
}
function fillDiscoveryCarousel(){
  if(!leafletMap) return;
  renderMapSidePanel();
  const section = $("discoverySection");
  const el = $("discoveryCarousel");
  section.classList.toggle("hidden", !!previewId);
  if(previewId) return;
  const inArea = landmarksInMapArea();
  const list = inArea.slice(0, AREA_LIST_LIMIT);
  discoveryList = list;
  discoveryTotal = inArea.length;
  const headText = $("discoveryHeadingText");
  if(headText) headText.textContent = areaCountLabel(discoveryTotal);
  if(!list.length){
    el.innerHTML = '<div class="discovery-empty">אין יעדים באזור המוצג — נסו לזוז במפה או לרענן את הסינון.</div>';
    syncScrollFade(el);
    return;
  }
  el.innerHTML = list.map(l=>{
    const cat = CATEGORIES[l.category];
    const photoUrl = landmarkPhotos[l.id];
    const thumb = photoUrl ? photoImgHtml(l, photoUrl, { alt:"", size:24 }) : photoFallbackHtml(l, 24);
    const tier = tierForDb(l.difficulty);
    return '<div class="discovery-card" data-id="'+l.id+'" role="button" tabindex="0" aria-label="'+l.name+'">'
      + '<div class="discovery-card-thumb">'+thumb+'<span class="discovery-card-pts"><bdi dir="ltr">+'+pointsForLandmark(l)+'</bdi></span></div>'
      + '<div class="discovery-card-name">'+l.name+'</div>'
      + '<div class="discovery-card-facts">'+uiIcon("difficulty",12)+tier.label+(l.duration?'<span class="dot-sep"></span>'+uiIcon("duration",12)+l.duration:"")+'</div>'
      + '</div>';
  }).join("");
  el.querySelectorAll(".discovery-card").forEach(card=>{
    const go = ()=>{
      const l = lmById[card.dataset.id];
      if(!l) return;
      leafletMap.panTo([l.lat,l.lon]);
      openPreview(l.id);
    };
    card.onclick = go;
    card.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
  });
  syncScrollFade(el);
}

function renderMapSidePanel(){
  const panel = $("mapSidePanel");
  if(!panel || !leafletMap) return;
  if(previewId && lmById[previewId]){
    const l = lmById[previewId];
    const cat = CATEGORIES[l.category];
    const wished = myWishlist.includes(l.id);
    const photoUrl = landmarkPhotos[l.id];
    const panelConquest = myConquests.find(c=>c.landmark_id===l.id);
    panel.innerHTML = `
      <div class="lm-hero${photoUrl?" has-photo":""}" style="height:150px;${photoUrl?"":`background:linear-gradient(135deg, ${cat.color}, color-mix(in srgb, ${cat.color} 60%, #000 15%))`}">
        ${photoUrl ? `<img src="${safeUrl(photoUrl)}" alt="${escapeHtml(l.name)}">` : catIconSvg(cat.icon,90).replace('<svg ','<svg style="color:#fff" ')}
      </div>
      <div class="lm-title-row"><div><h2>${l.name}</h2>
        <div class="lm-region">${REGIONS[l.region]} · <span class="cat-tag" style="background:${cat.color}">${catIconSvg(cat.icon,12)} ${cat.label}</span></div>
      </div></div>
      <div class="lm-stats">
        <div class="lm-stat"><div class="v">${tierDotHtml(tierForDb(l.difficulty))}${tierForDb(l.difficulty).label}</div><div class="l">קושי</div></div>
        ${l.duration ? `<div class="lm-stat"><div class="v">${l.duration}</div><div class="l">זמן משוער</div></div>` : ""}
        ${l.distanceKm!=null ? `<div class="lm-stat"><div class="v">${l.distanceKm} ק"מ</div><div class="l">הליכה</div></div>` : ""}
        <div class="lm-stat"><div class="v">${panelConquest ? '<span class="ltr">✓ '+panelConquest.xp_awarded.toLocaleString()+'</span>' : '<span class="ltr">+'+pointsForLandmark(l)+'</span>'}</div><div class="l">${panelConquest ? "נכבש" : effortClassFor(l).label}</div></div>
      </div>
      <p class="lm-desc">${l.desc}</p>
      <div class="lm-actions">
        <button class="btn btn-primary" id="panelDetailBtn">פרטים מלאים</button>
        <button class="btn btn-outline${wished?" is-wished":""}" id="panelWishBtn">${uiIcon("heart",16)}${wished?"ברשימת המשאלות":"רוצה להגיע"}</button>
        <button class="icon-btn waze-btn" id="panelWazeBtn"></button>
      </div>
    `;
    wireWazeButton($("panelWazeBtn"), l);
    $("panelWishBtn").onclick = ()=>{
      const run = async ()=>{
        const justAdded = await toggleWishlist(l.id);
        renderMapSidePanel();
        if(justAdded) $("panelWishBtn").classList.add("wish-pop");
      };
      if(!requireAuth("רוצים לשמור את המקום?", run)) return;
      run();
    };
    $("panelDetailBtn").onclick = ()=> goToDestination(l.id);
  } else {
    const inArea = landmarksInMapArea();
    const list = inArea.slice(0, AREA_PANEL_LIMIT);
    panel.innerHTML = '<div class="side-panel-head"><h3>'+areaCountLabel(inArea.length)+'</h3></div>'
      + areaCapNoteHtml(list.length, inArea.length) + '<div class="side-list">' + list.map(l=>{
      return placeCardHtml(l, { photo: landmarkPhotos[l.id], region:false });
    }).join("") + '</div>';
    panel.querySelectorAll(".mini-card").forEach(card=>{
      const go = ()=>{
        const l = lmById[card.dataset.id];
        if(!l) return;
        leafletMap.panTo([l.lat,l.lon]);
        openPreview(l.id);
      };
      card.onclick = go;
      card.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
    });
  }
}

function wireStaticUI(){
  wireTripMode();
  wireAuthViews();
  initLeafletMap();
  document.querySelectorAll(".scroll-fade").forEach(wireScrollFade);
  $("onboardingSkip").onclick = closeOnboarding;
  $("onboardingNext").onclick = ()=>{
    if(onboardingStep<2){ onboardingStep++; updateOnboardingStep(); } else { closeOnboarding(); }
  };
  $("zoomIn").onclick=()=> leafletMap.zoomIn();
  $("zoomOut").onclick=()=> leafletMap.zoomOut();
  $("zoomReset").onclick = fitIsrael;
  // Gamification Overhaul, Phase 4 - מקרא-קושי: תוכן סטטי מ-DIFF_TIERS (טקסט+נקודת-צבע
  // אמיתית, לא אימוג'י ולא צבע-בלבד), נבנה פעם אחת. נסגר אוטומטית עם closePreview (אותה
  // קריאה שכבר קיימת על לחיצה על המפה) כדי לא להישאר פתוח ולחסום תוך כדי שימוש רגיל במפה.
  $("diffLegendPopover").innerHTML =
    '<div class="legend-title">צבע הסיכה — רמת קושי</div>'
    + DIFF_TIERS.map(t=>`<div class="diff-legend-row">${tierDotHtml(t)} ${t.label}</div>`).join("")
    + '<div class="legend-title legend-title-gap">מצב היעד</div>'
    + '<div class="diff-legend-row"><span class="legend-state legend-visited">✓</span> כבשתי</div>'
    + '<div class="diff-legend-row"><span class="legend-state legend-saved">'+uiIcon("heart",9)+'</span> שמרתי</div>'
    + '<div class="diff-legend-row"><span class="legend-state legend-selected"></span> נבחר עכשיו</div>'
    + '<div class="legend-title legend-title-gap">ניקוד — לפי המאמץ</div>'
    + Object.values(EFFORT_TIERS).map(t=>
        `<div class="diff-legend-row"><span class="legend-pts">+${effortPtsRange(t)}</span> ${t.label} <span class="legend-hint">${t.hint}</span></div>`
      ).join("");
  $("diffLegendBtn").onclick = (e)=>{
    e.stopPropagation();
    const open = $("diffLegendPopover").classList.toggle("hidden")===false;
    $("diffLegendBtn").setAttribute("aria-expanded", String(open));
  };
  $("locateBtn").onclick=()=>{
    if(!navigator.geolocation){ toast("המכשיר לא תומך באיתור מיקום"); return; }
    dismissLocateHint();
    handleLocateTap();
  };
  $("locateHintBtn").onclick = ()=>{ dismissLocateHint(); $("locateBtn").click(); };
  $("locateHintClose").onclick = (e)=>{ e.stopPropagation(); dismissLocateHint(); };
  $("locationTestBtn").onclick = runLocationTest;
  $("locationManualBtn").onclick = startManualLocationPick;
  $("locationApproxBtn").onclick = useApproxLocation;
  $("liveTrackingToggle").onchange = (e)=> setLiveTracking(e.target.checked);
  $("locationClearManualBtn").onclick = clearManualLocation;
  $("manualLocCancel").onclick = cancelManualLocationPick;
  $("locationCopyBtn").onclick = async ()=>{
    try{ await navigator.clipboard.writeText($("locationDiag").textContent); toast("הדוח הועתק"); }
    catch(e){ toast("לא הצלחנו להעתיק — אפשר לסמן ולהעתיק ידנית"); }
  };
  $("openFilters").onclick=()=>{ syncFilterUI(); openSheet("filterSheet","filterScrim"); };
  $("openFilters").onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); syncFilterUI(); openSheet("filterSheet","filterScrim"); } };
  $("closeFilters").onclick=()=>closeSheet("filterSheet","filterScrim");
  $("filterScrim").onclick=()=>closeSheet("filterSheet","filterScrim");
  $("clearFilters").onclick=()=>{ filters=defaultFilters(); syncFilterUI(); syncQuickChips(); renderMap(); };
  $("applyFilters").onclick=()=>{ renderMap(); closeSheet("filterSheet","filterScrim"); syncFilterUI(); syncQuickChips(); };
  // הקשה על השם/התמונה/שטח ריק בכרטיס פותחת את עמוד-היעד. מקלדת וקורא-מסך מגיעים לכאן דרך
  // כפתור-השם (destPreviewOpen) - הקליק שלו מבעבע לכאן. כפתורי-הפעולה עוצרים propagation.
  $("destPreview").onclick = ()=> previewId && goToDestination(previewId);
  $("destPreviewConquer").onclick = (e)=>{
    e.stopPropagation();
    const l = previewId && lmById[previewId];
    if(!l) return;
    if(myVisits.some(v=>v.landmark_id===l.id)){ goToDestination(l.id); return; }
    // סוגרים את התצוגה המקדימה כדי שלא תישאר עם "כבשתי" ישן אחרי צ'ק-אין מוצלח
    closePreview();
    if(!requireAuth("רוצים לסמן שכבשתם?", ()=>startCheckin(l))) return;
    startCheckin(l);
  };
  $("destPreviewTrip").onclick = (e)=>{
    e.stopPropagation();
    if(previewId) openTripPostSheet(previewId);
  };
  $("destPreviewWish").onclick = (e)=>{
    e.stopPropagation();
    if(!previewId) return;
    const id = previewId;
    const run = async ()=>{
      const justAdded = await toggleWishlist(id);
      $("destPreviewWish").classList.toggle("active", justAdded);
      if(justAdded){
        $("destPreviewWish").classList.remove("wish-pop");
        void $("destPreviewWish").offsetWidth;
        $("destPreviewWish").classList.add("wish-pop");
      }
      renderProfile();
    };
    if(!requireAuth("רוצים לשמור את המקום?", run)) return;
    run();
  };
  wireSingleSelectChips("durationChips", "duration");
  wireSingleSelectChips("seasonChips", "season");
  // אותם אייקונים בדיוק כמו amenityChips() בדף הפרטים (לא אימוג'י בכפתור סינון
  // ואייקון-קו בכרטיס - שני עיצובים לאותו מושג).
  const AMENITY_FILTER_CHIPS = [
    ["family","family","מתאים למשפחות"], ["dog","dog","אפשר עם כלב"], ["water","water","יש מים"],
    ["accessible","wheelchair","נגיש"], ["free",null,"חינם"],
  ];
  $("amenityChips").innerHTML = AMENITY_FILTER_CHIPS.map(([id,icon,label])=>
    '<button class="chip" data-id="'+id+'">'+(icon?uiIcon(icon,14):"")+label+'</button>').join("");
  wireBooleanChips("amenityChips", { family:"family", dog:"dog", water:"water", accessible:"accessible", free:"free" });
  document.querySelectorAll(".quick-chip-row .quick-chip").forEach(chip=>{
    chip.onclick = ()=>{
      const key = chip.dataset.quick;
      if(key==="near"){
        if(!userLoc){ $("locateBtn").click(); }
        filters.maxDist = filters.maxDist<400 ? 400 : 15;
      } else if(key==="water") filters.water = !filters.water;
      else if(key==="easy") filters.diffs = filters.diffs.includes("easy") ? filters.diffs.filter(x=>x!=="easy") : [...filters.diffs, "easy"];
      else if(key==="short") filters.duration = filters.duration==="short" ? null : "short";
      else if(key==="north") filters.regions = filters.regions.includes("north") ? filters.regions.filter(x=>x!=="north") : [...filters.regions, "north"];
      else if(key==="family") filters.family = !filters.family;
      else if(key==="accessible") filters.accessible = !filters.accessible;
      else if(key==="free") filters.free = !filters.free;
      renderMap(); syncFilterUI(); syncQuickChips();
      // אותה שורת-צ'יפים קיימת גם במסך הבית: שם הכוונה היא "תראה לי את אלה", אז עוברים
      // למפה עם הסינון שכבר הוחל (במפה עצמה נשארים במקום).
      if(!location.hash || location.hash==="#/home") navigate("#/map");
    };
  });
  $("openMapList").onclick = openMapList;
  $("closeMapList").onclick = closeMapList;
  $("mapListScrim").onclick = closeMapList;
  $("shareMapBtn").onclick = ()=> shareMyMap();
  Object.entries(DIFF_CHIPS_DICT).forEach(([id,d])=>{
    const chip = document.createElement("button");
    chip.className = "chip teal"; chip.dataset.id = id; chip.textContent = d.label;
    $("wizDifficulty").appendChild(chip);
  });
  Object.entries(DIFF_CHIPS_DICT).forEach(([id,d])=>{
    const chip = document.createElement("button");
    chip.className = "chip teal"; chip.dataset.id = id; chip.textContent = d.label;
    $("prefDifficulty").appendChild(chip);
  });
  document.querySelectorAll("#wizDuration .chip, #wizDifficulty .chip, #wizCompany .chip").forEach(chip=>{
    const key = chip.closest("#wizDuration") ? "duration" : chip.closest("#wizDifficulty") ? "difficulty" : "company";
    chip.onclick = ()=>{
      wizState[key] = wizState[key]===chip.dataset.id ? null : chip.dataset.id;
      chip.parentElement.querySelectorAll(".chip").forEach(c=>c.classList.toggle("active", c.dataset.id===wizState[key]));
    };
  });
  $("wizWaterChip").onclick = ()=>{ wizState.water = !wizState.water; $("wizWaterChip").classList.toggle("active", wizState.water); };
  $("wizAccessibleChip").onclick = ()=>{ wizState.accessible = !wizState.accessible; $("wizAccessibleChip").classList.toggle("active", wizState.accessible); };
  $("wizFreeChip").onclick = ()=>{ wizState.free = !wizState.free; $("wizFreeChip").classList.toggle("active", wizState.free); };
  $("wizDistRange").oninput = e=>{ wizState.maxDist = Number(e.target.value); $("wizDistVal").textContent = wizState.maxDist>=400?"ללא הגבלה":wizState.maxDist+' ק"מ'; };
  $("wizLocateBtn").onclick = ()=>{
    if(!navigator.geolocation){ toast("המכשיר לא תומך באיתור מיקום"); return; }
    $("wizLocStatus").innerHTML = '<span class="ic">'+uiIcon("compass",19)+'</span> מאתר מיקום...';
    locateUser(()=>{
      wizState.loc = userLoc;
      $("wizLocStatus").className = "checkin-status ok";
      $("wizLocStatus").innerHTML = '<span class="ic">✓</span> המיקום אותר בהצלחה';
    }, err=>{
      $("wizLocStatus").className = "checkin-status bad";
      $("wizLocStatus").innerHTML = '<span class="ic">✕</span> ' + escapeHtml(geoErrorMessage(err)) + ' — עדיין אפשר לחפש בלי זה';
    });
  };
  $("wizFindBtn").onclick = ()=> renderWizardResults();
  $("wizBackBtn").onclick = ()=>{
    $("wizForm").classList.remove("hidden");
    $("wizResults").classList.add("hidden");
    $("wizBackBtn").classList.add("hidden");
    $("wizFindBtn").classList.remove("hidden");
  };
  $("openTodayWizard").onclick = openTodaySheet;
  $("welcomeFindBtn").onclick = ()=> { navigate("#/map"); openTodaySheet(); };
  $("nextLevelCta").onclick = ()=> { navigate("#/map"); openTodaySheet(); };
  $("closeToday").onclick = ()=> closeSheet("todaySheet","todayScrim");
  $("todayScrim").onclick = ()=> closeSheet("todaySheet","todayScrim");
  $("closeRegionSheet").onclick = ()=> closeSheet("regionSheet","regionScrim");
  $("regionScrim").onclick = ()=> closeSheet("regionSheet","regionScrim");
  $("openSettingsBtn").onclick = ()=>{
    openSheet("settingsSheet","settingsScrim");
    updateSettingsInstallRow();
    renderBlockedUsers();
    renderLocationPermStatus();
    const av = (myProfile && myProfile.activity_visibility) || "friends_groups";
    document.querySelectorAll("#activityVisibilitySeg button").forEach(b=> b.classList.toggle("active", b.dataset.val===av));
    const np = (myProfile && myProfile.notification_prefs) || { enabled:true, friends:true, groups:true };
    $("notifEnabledToggle").checked = np.enabled!==false;
    $("notifFriendsToggle").checked = np.friends!==false;
    $("notifGroupsToggle").checked = np.groups!==false;
    $("notifMysteryToggle").checked = np.mystery!==false;
    $("notifCategoryToggles").classList.toggle("hidden", np.enabled===false);
    refreshPushRow();
  };
  async function saveNotificationPrefs(){
    const prefs = {
      enabled: $("notifEnabledToggle").checked,
      friends: $("notifFriendsToggle").checked,
      groups: $("notifGroupsToggle").checked,
      mystery: $("notifMysteryToggle").checked,   // התראת "החידה השבועית" בשישי (notify_weekly_mystery)
    };
    $("notifCategoryToggles").classList.toggle("hidden", !prefs.enabled);
    try{
      const { error } = await supabase.from("profiles").update({ notification_prefs: prefs }).eq("id", session.user.id);
      if(error) throw error;
      myProfile.notification_prefs = prefs;
      toast("✓ ההעדפה נשמרה");
    }catch(err){
      console.error(err);
      toast("לא ניתן לעדכן כרגע (יתכן שהתכונה עדיין לא מופעלת)");
    }
  }
  $("notifEnabledToggle").onchange = saveNotificationPrefs;
  $("notifFriendsToggle").onchange = saveNotificationPrefs;
  $("notifGroupsToggle").onchange = saveNotificationPrefs;
  $("notifMysteryToggle").onchange = saveNotificationPrefs;
  $("pushToggle").onchange = async (e)=>{
    e.target.disabled = true;
    if(e.target.checked) await enablePush(); else await disablePush();
    await refreshPushRow();
  };
  $("closeSettingsSheet").onclick = ()=> closeSheet("settingsSheet","settingsScrim");
  $("settingsScrim").onclick = ()=> closeSheet("settingsSheet","settingsScrim");
  $("closeCheckinSheet").onclick = ()=> closeSheet("checkinSheet","checkinScrim");
  $("checkinScrim").onclick = ()=> closeSheet("checkinSheet","checkinScrim");
  $("closeReviewSheet").onclick = ()=> closeSheet("reviewSheet","reviewScrim");
  $("reviewScrim").onclick = ()=> closeSheet("reviewSheet","reviewScrim");
  $("saveReviewBtn").onclick = ()=> saveReview();
  wireTripPartners();
  $("closeReportSheet").onclick = ()=> closeSheet("reportSheet","reportScrim");
  $("reportScrim").onclick = ()=> closeSheet("reportSheet","reportScrim");
  $("reportSubmitBtn").onclick = async ()=>{
    if(!reportSheetState.reason){ toast("בחרו סיבה לפני השליחה"); return; }
    const btn = $("reportSubmitBtn"); btn.disabled = true;
    try{
      await reportSheetState.onSubmit(reportSheetState.reason, $("reportMessageText").value.trim());
      closeSheet("reportSheet","reportScrim");
      toast("✓ תודה, הדיווח נשלח");
    }catch(err){
      console.error(err);
      toast("לא הצלחנו לשלוח את הדיווח. נסה שוב.");
    }finally{
      btn.disabled = false;
    }
  };
  $("confirmOkBtn").onclick = ()=>{ closeSheet("confirmSheet","confirmScrim"); const r=confirmResolve; confirmResolve=null; r && r(true); };
  $("confirmCancelBtn").onclick = ()=>{ closeSheet("confirmSheet","confirmScrim"); const r=confirmResolve; confirmResolve=null; r && r(false); };
  $("confirmScrim").onclick = ()=>{ closeSheet("confirmSheet","confirmScrim"); const r=confirmResolve; confirmResolve=null; r && r(false); };
  document.querySelectorAll("#activityVisibilitySeg button").forEach(b=>{
    b.onclick = async ()=>{
      document.querySelectorAll("#activityVisibilitySeg button").forEach(x=>x.classList.remove("active"));
      b.classList.add("active");
      try{
        const { error } = await supabase.from("profiles").update({ activity_visibility: b.dataset.val }).eq("id", session.user.id);
        if(error) throw error;
        myProfile.activity_visibility = b.dataset.val;
        toast("✓ ההעדפה נשמרה");
      }catch(err){
        console.error(err);
        toast("לא ניתן לעדכן כרגע (יתכן שהתכונה עדיין לא מופעלת)");
      }
    };
  });
  document.querySelectorAll("#themeSeg button").forEach(b=>{
    b.classList.toggle("active", b.dataset.theme===themePref);
    b.onclick = ()=> setTheme(b.dataset.theme);
  });
  $("reduceMotionToggle").checked = reduceMotionPref;
  $("reduceMotionToggle").onchange = e=> setReduceMotion(e.target.checked);
  $("headerLoginBtn").onclick = ()=> openAuthSheet();
  $("boardGuestBtn").onclick = ()=> openAuthSheet();
  $("profileGuestBtn").onclick = ()=> openAuthSheet();
  $("distRange").oninput = e=>{ filters.maxDist=Number(e.target.value); updateDistVal(); syncDistQuickChips(); updateApplyCTA(); };
  document.querySelectorAll("#distQuickChips .chip").forEach(chip=>{
    chip.onclick = ()=>{
      const min = Number(chip.dataset.min);
      if(min>0 && !userLoc){ $("locateBtn").click(); }
      filters.maxDist = min>0 ? kmForDriveMinutes(min) : 400;
      updateDistVal(); syncDistQuickChips(); renderMap(); syncQuickChips(); updateApplyCTA();
    };
  });
  $("detailScrim").onclick=()=> goBack();
  document.querySelectorAll(".nav-btn").forEach(btn=>{
    btn.onclick=()=> navigate("#/"+btn.dataset.view);
  });
  // מקפיץ את הפוקוס אל המסך הפעיל, כדי לא לעבור בטאב על הכותרת בכל מסך מחדש
  $("skipToContent").onclick=(e)=>{ e.preventDefault(); focusView(currentView); };
  document.querySelectorAll(".tab-row [data-list]").forEach(btn=>{
    btn.onclick=()=>{
      setProfileListTab(btn.dataset.list); renderProfile();
    };
  });
  $("editNameBtn").onclick = ()=> navigate("#/settings/profile");
  $("editProfileLinkBtn").onclick = ()=>{ closeSheet("settingsSheet","settingsScrim"); navigate("#/settings/profile"); };
  $("editProfileCloseBtn").onclick = leaveEditProfile;
  $("settingsAboutBtn").onclick = ()=>{ closeSheet("settingsSheet","settingsScrim"); navigate("#/about"); };
  $("aboutCloseBtn").onclick = goBack;
  $("aboutTermsBtn").onclick = ()=> navigate("#/terms");
  $("aboutPrivacyBtn").onclick = ()=> navigate("#/privacy-policy");
  $("termsCloseBtn").onclick = goBack;
  $("privacyPolicyCloseBtn").onclick = goBack;
  $("settingsHelpBtn").onclick = ()=>{ closeSheet("settingsSheet","settingsScrim"); navigate("#/help"); };
  $("installBannerActionBtn").onclick = async ()=>{
    if(!deferredInstallPrompt) return;
    $("installBanner").classList.add("hidden");
    deferredInstallPrompt.prompt();
    try{ await deferredInstallPrompt.userChoice; }catch(e){}
    deferredInstallPrompt = null;
  };
  $("installBannerDismissBtn").onclick = ()=>{
    $("installBanner").classList.add("hidden");
    try{ localStorage.setItem("magalim-install-dismissed","1"); }catch(e){}
  };
  $("settingsInstallBtn").onclick = async ()=>{
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      try{ await deferredInstallPrompt.userChoice; }catch(e){}
      deferredInstallPrompt = null;
      updateSettingsInstallRow();
    } else if(isIOSSafariNotStandalone()){
      toast('הקישו על כפתור השיתוף ואז "הוסף למסך הבית"');
    }
  };
  $("brandHomeLink").onclick = e=>{ e.preventDefault(); if(location.hash!=="#/home") navigate("#/home"); };
  $("notifBellBtn").onclick = ()=> navigate("#/notifications");
  $("notificationsCloseBtn").onclick = goBack;
  $("openSearchBtn").onclick = openSearchSheet;
  $("homeSearchBtn").onclick = openSearchSheet;
  $("homeAtlasBtn").onclick = ()=> navigate("#/profile");
  // מכשיר בלי Vibration API (כל ה-iPhone, למשל) - מציגים מצב אמיתי במקום מתג שלא עושה כלום
  const hapticsToggle = $("hapticsToggle");
  if(!navigator.vibrate){
    hapticsToggle.checked = false;
    hapticsToggle.disabled = true;
    $("hapticsStatusText").textContent = "המכשיר הזה לא תומך ברטט מתוך הדפדפן.";
  } else {
    hapticsToggle.checked = hapticsEnabled();
    hapticsToggle.onchange = ()=>{
      setHapticsEnabled(hapticsToggle.checked);
      if(hapticsToggle.checked) haptic("success");
    };
  }
  $("closeSearchSheet").onclick = ()=> closeSheet("searchSheet","searchScrim");
  $("searchScrim").onclick = ()=> closeSheet("searchSheet","searchScrim");
  let searchInputDebounce = null;
  $("searchInput").oninput = ()=>{
    clearTimeout(searchInputDebounce);
    searchInputDebounce = setTimeout(()=>{
      const q = $("searchInput").value;
      if(q.trim()) renderSearchResults(q); else renderSearchDefault();
    }, 150);
  };
  $("helpCloseBtn").onclick = goBack;
  $("reportProblemToggle").onclick = ()=> $("reportProblemForm").classList.toggle("hidden");
  $("sendIdeaToggle").onclick = ()=> $("sendIdeaForm").classList.toggle("hidden");
  $("reportProblemSubmit").onclick = ()=> submitFeedback("bug", $("reportProblemText"));
  $("sendIdeaSubmit").onclick = ()=> submitFeedback("idea", $("sendIdeaText"));
  $("changeAvatarBtn").onclick = ()=> $("avatarInput").click();
  $("avatarInput").onchange = e=>{
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ev=>{
      const img = new Image();
      img.onload = ()=>{
        const maxW=240, scale=Math.min(1,maxW/img.width);
        const c = document.createElement("canvas");
        c.width = img.width*scale; c.height = img.height*scale;
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        c.toBlob(blob=>{
          editAvatarPhoto = { blob, dataUrl: c.toDataURL("image/jpeg",0.85) };
          $("editAvatarPreview").innerHTML = `<img src="${safeUrl(editAvatarPhoto.dataUrl)}" alt="תמונת פרופיל">`;
        }, "image/jpeg", 0.85);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };
  wireMultiChips("prefCompany", ()=>editPrefs.company);
  wireMultiChips("prefInterests", ()=>editPrefs.interests);
  wireMultiChips("prefAmenities", ()=>editPrefs.amenities);
  wireSingleChip("prefDifficulty", "difficulty");
  wireSingleChip("prefDuration", "duration");
  wireSingleChip("prefDistance", "distance");
  $("saveProfileBtn").onclick = saveProfile;
  $("sharingToggle").onchange = e=> setSharingEnabled(e.target.checked);
  document.querySelectorAll("#travelRegionChips .chip").forEach(chip=>{
    chip.onclick = ()=>{
      document.querySelectorAll("#travelRegionChips .chip").forEach(c=>c.classList.remove("active"));
      chip.classList.add("active");
    };
  });
  $("setTravelingBtn").onclick = ()=>{
    const active = document.querySelector("#travelRegionChips .chip.active");
    if(!active){ toast("בחרו אזור קודם"); return; }
    setTravelingToday(active.dataset.region);
  };
  $("revokeSharingBtn").onclick = revokeSharing;
  $("adminCloseBtn").onclick = closeAdmin;
  $("admSaveBtn").onclick = saveAdminSettings;
  initAdminDashboardUI();
  initAdminAddLandmarkForm();
  initMysteryUI();
  $("adminLinkBtn").onclick = ()=> navigate("#/admin");
  // קובצי התמונות יושבים ב-Storage, מחוץ למסד, ולכן מחיקת המשתמש לא נוגעת בהם. מוחקים אותם
  // לפני החשבון: אחרי שהוא נמחק כבר אין הרשאה לתיקייה, והקבצים נשארים נגישים בקישור ישיר.
  const deleteMyPhotoFiles = async ()=>{
    for(const bucket of ["checkin-photos","avatars"]){
      const store = supabase.storage.from(bucket);
      for(;;){
        const { data: files, error } = await store.list(session.user.id, { limit:100 });
        if(error) throw error;
        if(!files || !files.length) break;
        const { data: removed, error: rmErr } = await store.remove(files.map(f=> `${session.user.id}/${f.name}`));
        if(rmErr) throw rmErr;
        // חסימת הרשאה מחזירה רשימה ריקה בלי שגיאה - בלי הבדיקה הלולאה לא תיגמר
        if(!removed || !removed.length) throw new Error("photo files were not removed");
      }
    }
  };
  $("deleteAccountBtn").onclick = async ()=>{
    const ok = await confirmAction({
      title: "למחוק את החשבון?",
      message: 'הפעולה תמחק לצמיתות את החשבון ואת כל המידע האישי המשויך אליו — פרופיל, ביקורים, תמונות, רשימת משאלות, חברים וקבוצות שיצרתם. אי אפשר לבטל את זה.',
      confirmLabel: "מחק את החשבון", destructive: true,
    });
    if(!ok) return;
    try{
      await deleteMyPhotoFiles();
      const { error } = await supabase.rpc("delete_my_account");
      if(error) throw error;
      closeSheet("settingsSheet","settingsScrim");
      await supabase.auth.signOut();
      toast("החשבון נמחק");
      navigate("#/map");
    }catch(err){
      console.error(err);
      toast("לא הצלחנו למחוק את החשבון כרגע. נסה שוב.");
    }
  };
  $("markAllReadBtn").onclick = async ()=>{ await markAllNotificationsRead(); renderNotifications(); };
  document.querySelectorAll("#boardTabs button").forEach(b=> b.onclick = ()=> switchBoardTab(b.dataset.tab));
  $("periodSeg").querySelectorAll("button").forEach(b=>b.onclick=()=>{
    setBoardPeriod(b.dataset.period); renderBoard();
  });
  $("inviteBtn").onclick = async ()=>{
    let url;
    try{
      const code = await getOrCreateInvite("friend", null);
      url = `${location.origin}${location.pathname}#/invite/${code}`;
    }catch(err){
      // בלי נפילה לקישור ?ref=<user id> הישן: הוא חושף מזהה משתמש בכתובת שמשותפת הלאה
      toast(err.code ? err.message : "לא הצלחנו ליצור קישור הזמנה. "+friendlyError(err, "נסו שוב."));
      return;
    }
    shareLink(url, "מגלים", "בוא/י תצטרף/י אליי לכבוש יעדים בישראל באפליקציית מגלים את ישראל!");
  };
  $("groupSelect").onchange = e=>{ activeGroupId = e.target.value; expandedLists.delete("groupFeed"); updateGroupBarVisibility(); renderGroupPanel(); };
  $("groupNewBtn").onclick = createGroup;
  $("groupDeleteBtn").onclick = deleteActiveGroup;
  $("groupCreateBtn").onclick = createGroup;
  $("groupInviteBtn").onclick = async ()=>{
    if(!activeGroupId){ toast("צור קבוצה קודם"); return; }
    const g = myGroups.find(g=>g.id===activeGroupId);
    let url;
    try{
      const code = await getOrCreateInvite("circle", activeGroupId);
      url = `${location.origin}${location.pathname}#/invite/${code}`;
    }catch(err){
      toast(err.code ? err.message : "לא הצלחנו ליצור קישור הזמנה. "+friendlyError(err, "נסו שוב."));
      return;
    }
    shareLink(url, "מגלים", `הצטרפ/י לקבוצה "${g?g.name:''}" באפליקציית מגלים!`);
  };
  window.addEventListener("online", ()=>{ updateOnlineStatus(); flushPendingQueue(); });
  window.addEventListener("offline", updateOnlineStatus);
  $("updateBannerBtn").onclick = ()=> location.reload(true);
  document.addEventListener("visibilitychange", ()=>{ if(document.visibilityState==="visible") checkForNewVersion(); });
  setInterval(checkForNewVersion, 5*60*1000);
}

function buildChips(container, dict, filterKey, extraClass){
  const el = $(container);
  el.innerHTML = Object.entries(dict).map(([id,v])=>{
    const label = typeof v==="string"?v:v.label;
    const color = v && v.color ? '<span class="sw" style="background:'+v.color+'"></span>' : "";
    return '<button class="chip'+(extraClass?" "+extraClass:"")+'" data-id="'+id+'">'+color+label+"</button>";
  }).join("");
  el.querySelectorAll(".chip").forEach(chip=>{
    chip.onclick=()=>{
      const id = chip.getAttribute("data-id");
      const arr = filters[filterKey];
      const idx = arr.indexOf(id);
      if(idx>=0){arr.splice(idx,1); chip.classList.remove("active");} else {arr.push(id); chip.classList.add("active");}
      updateApplyCTA();
    };
  });
}
function wireSingleSelectChips(containerId, filterKey){
  document.querySelectorAll("#"+containerId+" .chip").forEach(chip=>{
    chip.onclick = ()=>{
      const id = chip.dataset.id;
      filters[filterKey] = filters[filterKey]===id ? null : id;
      document.querySelectorAll("#"+containerId+" .chip").forEach(c=>c.classList.toggle("active", c.dataset.id===filters[filterKey]));
      updateApplyCTA();
    };
  });
}
function wireBooleanChips(containerId, keyMap){
  document.querySelectorAll("#"+containerId+" .chip").forEach(chip=>{
    const key = keyMap[chip.dataset.id];
    chip.onclick = ()=>{ filters[key] = !filters[key]; chip.classList.toggle("active", filters[key]); updateApplyCTA(); };
  });
}
function syncQuickChips(){
  document.querySelectorAll(".quick-chip-row .quick-chip").forEach(chip=>{
    const key = chip.dataset.quick;
    let active = false;
    if(key==="near") active = filters.maxDist<400;
    else if(key==="water") active = filters.water;
    else if(key==="easy") active = filters.diffs.includes("easy");
    else if(key==="short") active = filters.duration==="short";
    else if(key==="north") active = filters.regions.includes("north");
    else if(key==="family") active = filters.family;
    else if(key==="accessible") active = filters.accessible;
    else if(key==="free") active = filters.free;
    chip.classList.toggle("active", active);
  });
}
function syncFilterUI(){
  document.querySelectorAll("#catChips .chip").forEach(c=>c.classList.toggle("active", filters.cats.includes(c.dataset.id)));
  document.querySelectorAll("#diffChips .chip").forEach(c=>c.classList.toggle("active", filters.diffs.includes(c.dataset.id)));
  document.querySelectorAll("#regionChips .chip").forEach(c=>c.classList.toggle("active", filters.regions.includes(c.dataset.id)));
  document.querySelectorAll("#durationChips .chip").forEach(c=>c.classList.toggle("active", c.dataset.id===filters.duration));
  document.querySelectorAll("#seasonChips .chip").forEach(c=>c.classList.toggle("active", c.dataset.id===filters.season));
  const amenityKeyMap = { family:"family", dog:"dog", water:"water", accessible:"accessible", free:"free" };
  document.querySelectorAll("#amenityChips .chip").forEach(c=>c.classList.toggle("active", !!filters[amenityKeyMap[c.dataset.id]]));
  $("distRange").value = filters.maxDist;
  updateDistVal();
  syncDistQuickChips();
  updateApplyCTA();
  syncQuickChips();
}
function updateDistVal(){
  $("distVal").textContent = filters.maxDist>=400 ? "ללא הגבלה" : filters.maxDist+' ק"מ · כ-'+estimateDriveMinutes(filters.maxDist)+' דק׳ נסיעה (משוער)';
}
function syncDistQuickChips(){
  document.querySelectorAll("#distQuickChips .chip").forEach(chip=>{
    const min = Number(chip.dataset.min);
    const active = min===0 ? filters.maxDist>=400 : Math.abs(filters.maxDist - kmForDriveMinutes(min)) <= 2;
    chip.classList.toggle("active", active);
  });
}
function skeletonRows(n){
  return Array.from({length:n}).map(()=>`<div class="lb-row skel-row"><div class="skel skel-circle" style="width:22px;height:16px;"></div><div class="skel skel-circle" style="width:38px;height:38px;"></div><div class="skel skel-line" style="flex:1;"></div><div class="skel skel-line" style="width:40px;"></div></div>`).join("");
}
function skeletonNotifRows(n){
  return Array.from({length:n}).map(()=>`<div class="notif-row"><div class="skel skel-circle" style="width:36px;height:36px;"></div><div style="flex:1"><div class="skel skel-line" style="width:70%;margin-bottom:6px;"></div><div class="skel skel-line" style="width:30%;height:9px;"></div></div></div>`).join("");
}
function skeletonCards(n){
  return Array.from({length:n}).map(()=>`<div class="feed-card skel-card">
    <div class="feed-head"><div class="skel skel-circle" style="width:34px;height:34px;"></div><div style="flex:1"><div class="skel skel-line" style="width:40%;margin-bottom:6px;"></div><div class="skel skel-line" style="width:65%;height:9px;"></div></div></div>
    <div class="skel skel-block" style="height:150px;margin:10px 12px 12px;border-radius:12px;"></div>
  </div>`).join("");
}
function setGuestGate(prefix, isGuest){
  $(prefix+"GuestGate").classList.toggle("hidden", !isGuest);
  $(prefix+"RealContent").classList.toggle("hidden", isGuest);
}
// App Essentials Phase 0F, Round 3 - ניהול focus: פותח מזיז focus לתוך ה-sheet (כפתור-סגירה או
// ראשון-בר-פוקוס), סוגר מחזיר אותו לאלמנט שהפעיל את הפתיחה - כדי שמשתמש מקלדת/קורא-מסך לא
// "יברח" ל-scroll/ילדים מאחורי ה-scrim. onEscape אופציונלי: sheets עם ניקוי-state ייעודי
// (כמו confirmSheet שצריך לפתור promise) מעבירים callback משלהם במקום סגירה גנרית.
let sheetFocusReturnEl = null;
let openSheetStack = [];
// בלי role="dialog" + aria-modal, משתמש VoiceOver באייפון שמחליק ימינה/שמאלה יוצא מה-sheet
// הפתוח אל המפה והכפתורים שמאחוריו. השם נלקח מהכותרת הראשונה של ה-sheet (גם כשהיא מתמלאת
// דינמית - aria-labelledby קורא אותה ברגע ההקראה). sheets שכבר הוגדרו ב-HTML נשארים כפי שהם.
function markAsModalDialog(el){
  if(!el) return;
  if(!el.hasAttribute("role")) el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  if(!el.hasAttribute("aria-label") && !el.hasAttribute("aria-labelledby")){
    const h = el.querySelector("h2, h3");
    if(h){
      if(!h.id) h.id = el.id + "Heading";
      el.setAttribute("aria-labelledby", h.id);
    }
  }
}
// כרטיס שהוא div לחיץ (לא <button> כי יש בו מבנה פנימי) - נגיש למקלדת ול-VoiceOver
function makeCardActivatable(el, onActivate){
  if(!el) return;
  el.setAttribute("role", "button");
  el.tabIndex = 0;
  el.onclick = onActivate;
  el.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); onActivate(e); } };
}
function openSheet(sheetId, scrimId, onEscape){
  // באג-אמת שדווח ממכשיר פיזי: sheet חדש (למשל תצוגת-הזמנה שנפתחת מקישור) שנפתח בזמן ש-sheet
  // אחר (למשל הגדרות) כבר פתוח, השאיר את שניהם "open" בו-זמנית - נראה כמו שני מסכים דלוקים
  // אחד מעל השני. סוגרים כל sheet אחר לפני פתיחת החדש; קוראים ל-onEscape שלו אם יש (כמו
  // confirmSheet שצריך לפתור promise תלוי) כדי לא להשאיר state תקוע.
  [...openSheetStack].forEach(s=>{
    if(s.sheetId===sheetId) return;
    if(s.onEscape) s.onEscape(); else closeSheet(s.sheetId, s.scrimId);
  });
  sheetFocusReturnEl = document.activeElement;
  markAsModalDialog($(sheetId));
  $(sheetId).classList.add("open"); $(scrimId).classList.add("open");
  openSheetStack.push({ sheetId, scrimId, onEscape });
  const sheetEl = $(sheetId);
  const target = sheetEl.querySelector(".sheet-close") || sheetEl.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if(target) setTimeout(()=> target.focus(), 60);
}
function closeSheet(sheetId, scrimId){
  $(sheetId).classList.remove("open"); $(scrimId).classList.remove("open");
  openSheetStack = openSheetStack.filter(s=> s.sheetId!==sheetId);
  if(sheetFocusReturnEl && typeof sheetFocusReturnEl.focus==="function" && document.contains(sheetFocusReturnEl)){
    sheetFocusReturnEl.focus();
  }
  sheetFocusReturnEl = null;
}
document.addEventListener("keydown", e=>{
  if(e.key!=="Escape") return;
  if($("photoLightbox").classList.contains("show")){ closePhotoLightbox(); return; }
  const top = openSheetStack[openSheetStack.length-1];
  if(!top) return;
  if(top.onEscape) top.onEscape();
  else closeSheet(top.sheetId, top.scrimId);
});
// גרירה-למטה-לסגירה: גנרית לכל ה-sheets (לא רק עמוד-יעד) דרך ה-sheet-handle שכבר קיים בכולם -
// אותו דפוס בדיוק כמו Escape (openSheetStack, כולל onEscape ל-sheets עם ניקוי-state ייעודי כמו
// confirmSheet). מבוטל דרך transform מוטבע-inline בזמן הגרירה בלבד; ברגע שהוא מוסר (touchend)
// חוזרים לחלוטין למנגנון ה-CSS class-based הקיים (transform:translateY(100%)/(0)) - לא נבנה
// מנגנון-אנימציה מקביל.
// snap-sheets (§6): גובה ה-sheet נעצר באחת משלוש מדרגות במקום להיות קבוע. אותו handler
// של הגרירה משרת גם אותם - גרירה למעלה מגדילה את הגובה, גרירה למטה מקטינה ובסוף סוגרת.
const SHEET_SNAPS = { collapsed:0.42, mid:0.68, full:0.92 };
function sheetContainerHeight(sheetEl){
  return (sheetEl.offsetParent || document.documentElement).clientHeight || window.innerHeight;
}
function setSheetSnap(sheetEl, name){
  if(!sheetEl || !sheetEl.classList.contains("snap-sheet")) return;
  sheetEl.classList.remove("snap-collapsed","snap-mid","snap-full");
  sheetEl.classList.add("snap-"+name);
  sheetEl.style.height = "";
  const scrim = $("detailScrim");
  if(scrim) scrim.classList.toggle("soft", name !== "full");
}
(function wireSheetSwipeToClose(){
  let drag = null;
  document.addEventListener("touchstart", e=>{
    const handle = e.target.closest(".sheet-handle");
    const sheetEl = handle && handle.closest(".sheet");
    if(!sheetEl || !sheetEl.classList.contains("open")) return;
    drag = { sheetEl, startY: e.touches[0].clientY, dy: 0,
             height: sheetEl.getBoundingClientRect().height,
             snap: sheetEl.classList.contains("snap-sheet") };
    if(drag.snap) sheetEl.classList.add("dragging"); else sheetEl.style.transition = "none";
  }, {passive:true});
  document.addEventListener("touchmove", e=>{
    if(!drag) return;
    const raw = e.touches[0].clientY - drag.startY;
    if(drag.snap){
      const containerH = sheetContainerHeight(drag.sheetEl);
      const maxH = containerH*SHEET_SNAPS.full;
      const wanted = drag.height - raw;            // גרירה למעלה (raw שלילי) מגדילה
      if(wanted <= maxH){
        drag.dy = Math.max(0, raw);
        drag.sheetEl.style.height = Math.max(60, wanted)+"px";
        drag.sheetEl.style.transform = "";
      }
      return;
    }
    drag.dy = Math.max(0, raw);
    drag.sheetEl.style.transform = `translateY(${drag.dy}px)`;
  }, {passive:true});
  document.addEventListener("touchend", ()=>{
    if(!drag) return;
    const { sheetEl, dy, height, snap } = drag;
    drag = null;
    const closeIt = ()=>{
      const entry = openSheetStack.find(s=> s.sheetId===sheetEl.id);
      if(entry){ if(entry.onEscape) entry.onEscape(); else closeSheet(entry.sheetId, entry.scrimId); }
    };
    if(snap){
      sheetEl.classList.remove("dragging");
      const containerH = sheetContainerHeight(sheetEl);
      const frac = sheetEl.getBoundingClientRect().height / containerH;
      sheetEl.style.height = "";
      if(frac < SHEET_SNAPS.collapsed*0.72){ closeIt(); return; }
      const nearest = Object.keys(SHEET_SNAPS).reduce((best,k)=>
        Math.abs(SHEET_SNAPS[k]-frac) < Math.abs(SHEET_SNAPS[best]-frac) ? k : best, "mid");
      setSheetSnap(sheetEl, nearest);
      return;
    }
    sheetEl.style.transition = ""; sheetEl.style.transform = "";
    if(dy > Math.min(110, height*0.28)) closeIt();
  }, {passive:true});
})();

/* ============ LANDMARK DETAIL & CHECK-IN ============ */
let activeCheckinPhoto = null;
let reportState = { water:null, crowding:null, parking:null };
const SEASON_LABEL = { spring:"אביב", summer:"קיץ", autumn:"סתיו", winter:"חורף" };
// אייקון+טקסט (לא אימוג'י) לכל "חשוב לדעת" - אותם UI_ICON_PATHS שכבר משמשים בשאר
// האפליקציה. "בתשלום/חינם" ו"עונה מומלצת" נשארים טקסט-בלבד בכוונה: לא לכל תג צריך
// אייקון, וסמל-שקל/לוח-שנה גנרי לא מוסיף מידע שהמילה עצמה לא כבר נותנת.
function amenityChips(l){
  const chips = [];
  if(l.familyFriendly) chips.push(uiIcon("family",14)+" מתאים למשפחות");
  if(l.dogFriendly) chips.push(uiIcon("dog",14)+" אפשר עם כלב");
  if(l.hasWater) chips.push(uiIcon("water",14)+" יש מים");
  if(l.accessible) chips.push(uiIcon("wheelchair",14)+" נגיש");
  chips.push(l.priceType==="paid" ? "בתשלום" : "חינם");
  if(l.season) chips.push("עונה מומלצת: "+SEASON_LABEL[l.season]);
  return chips;
}
let pendingWishlistRemovals = {};
function refreshOpenDetailIfShowing(id){
  if(location.hash === "#/destination/"+encodeURIComponent(id)) openDetail(id);
}
async function toggleWishlist(id){
  track("destination_saved", { landmark_id: id, saved: !myWishlist.includes(id) });
  let justAdded = false;
  if(myWishlist.includes(id)){
    myWishlist = myWishlist.filter(x=>x!==id);
    renderMap();
    pendingWishlistRemovals[id] = setTimeout(async ()=>{
      delete pendingWishlistRemovals[id];
      await supabase.from("wishlist").delete().eq("user_id",session.user.id).eq("landmark_id",id);
    }, 4000);
    toast("הוסר מהשמורים", { label:"ביטול", onClick: async ()=>{
      const stillPending = !!pendingWishlistRemovals[id];
      if(stillPending){ clearTimeout(pendingWishlistRemovals[id]); delete pendingWishlistRemovals[id]; }
      if(!myWishlist.includes(id)){ myWishlist.push(id); renderMap(); renderProfile(); refreshOpenDetailIfShowing(id); }
      if(!stillPending){
        // ה-timer כבר ירה וה-DELETE כבר בוצע בפועל - הביטול חייב להכניס את השורה מחדש,
        // לא רק לשחזר state מקומי (אחרת המסך יראה "שמור" בזמן שב-DB זה כבר נמחק).
        const { error } = await supabase.from("wishlist").insert({ user_id:session.user.id, landmark_id:id });
        if(error){ myWishlist = myWishlist.filter(x=>x!==id); renderMap(); renderProfile(); refreshOpenDetailIfShowing(id); toast("לא הצלחנו לבטל. נסה שוב."); }
      }
    }});
  } else if(pendingWishlistRemovals[id]){
    // הוסר ואז נוסף שוב לפני שה-timer ירה - השורה ב-DB מעולם לא נמחקה בפועל, רק מבטלים
    clearTimeout(pendingWishlistRemovals[id]);
    delete pendingWishlistRemovals[id];
    myWishlist.push(id);
    renderMap();
  } else {
    const { error } = await supabase.from("wishlist").insert({ user_id:session.user.id, landmark_id:id });
    if(!error){ myWishlist.push(id); justAdded = true; }
    renderMap();
  }
  return justAdded;
}
// "כבשתי" בולט רק כשיש סיכוי ממשי להצליח: הצ'ק-אין דורש 1.5 ק"מ, ואנחנו מוסיפים מרווח קטן
// לאי-דיוק. מיקום לפי הרשת גס מדי (15 ק"מ) ולכן לא נחשב. בטיול פעיל ליעד - תמיד בולט.
const CHECKIN_NEAR_KM = 2;
function isNearForCheckin(l){
  if(activeTrip && activeTrip.landmarkId===l.id) return true;
  return !!(userLoc && !userLoc.approx && haversine(userLoc.lat,userLoc.lon,l.lat,l.lon)<=CHECKIN_NEAR_KM);
}
// כפתור ראשי אחד בדף: קרוב - "כבשתי", רחוק או בלי מיקום - "יוצאים לדרך". שניהם תמיד זמינים.
// נקרא גם בעדכון מיקום, כדי שמי שמגיע ליעד כשהדף פתוח יראה את הכפתור מתחלף.
function syncDetailPrimary(){
  const check = $("checkinBtn"), trip = $("startTripBtn");
  const l = check && lmById[check.dataset.landmark];
  if(!l || !trip) return;
  const near = isNearForCheckin(l);
  check.classList.toggle("btn-accent", near);
  check.classList.toggle("btn-secondary", !near);
  trip.classList.toggle("btn-accent", !near);
  trip.classList.toggle("btn-secondary", near);
  // הראשי יושב בשורה הדביקה שתמיד על המסך; המשני בראש שורת הפעולות. מזיזים רק כשמשהו השתנה.
  const cta = document.querySelector("#detailBody .detail-cta"), actions = document.querySelector("#detailBody .lm-actions");
  const main = near ? check : trip, second = near ? trip : check;
  main.classList.add("btn-block"); second.classList.remove("btn-block");
  if(main.parentElement!==cta){ cta.append(main); actions.prepend(second); }
}
function openDetail(id){
  closePreview();
  const l = lmById[id];
  if(l) addRecentlyViewed(id);
  const visitedEntry = myVisits.find(v=>v.landmark_id===id);
  const conquestEntry = myConquests.find(c=>c.landmark_id===id);
  const wished = myWishlist.includes(id);
  const cat = CATEGORIES[l.category];
  const totalVisits = l.baseVisits + (visitCounts[id]||0);
  const amenities = amenityChips(l);
  const photoUrl = landmarkPhotos[id];
  $("detailBody").innerHTML = `
    <div class="lm-hero${photoUrl?" has-photo":""}">
      ${photoUrl ? photoImgHtml(l, photoUrl, { eager:true, size:56 }) : photoFallbackHtml(l, 56)}
      <!-- חזרה ושיתוף על הצילום: עיגול כהה-שקוף עם טשטוש - ניגודיות מובטחת על כל תמונה -->
      <button type="button" class="lm-hero-btn lm-hero-back" id="detailBackBtn" aria-label="חזרה"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      <button type="button" class="lm-hero-btn lm-hero-share" id="detailShareBtn" aria-label="שיתוף" title="שיתוף"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="2.6" stroke="currentColor" stroke-width="1.8"/><circle cx="6" cy="12" r="2.6" stroke="currentColor" stroke-width="1.8"/><circle cx="18" cy="19" r="2.6" stroke="currentColor" stroke-width="1.8"/><path d="M8.2 10.6 15.8 6.4M8.2 13.4l7.6 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>
      <span class="badge-count">${uiIcon("trophy",13)} ${totalVisits.toLocaleString()} כובשים</span>
      ${photoUrl && photoUrl===l.stockPhotoUrl && l.stockPhotoCredit ? `<span class="lm-photo-credit">${escapeHtml(l.stockPhotoCredit)}</span>` : ""}
    </div>
    <div class="lm-title-row"><div>
      <div class="kicker lm-kicker"><span class="lm-cat-dot" style="background:${cat.color}"></span>${REGIONS[l.region]} · ${cat.label}</div>
      <h2>${escapeHtml(l.name)}</h2>
      <div class="lm-coord" aria-hidden="true">${coordLabel(l)}</div>
      ${userLoc ? `<div class="lm-from-you">${uiIcon("region",13)} ${Math.round(haversine(userLoc.lat,userLoc.lon,l.lat,l.lon))} ק"מ ממך · כ-${estimateDriveMinutes(haversine(userLoc.lat,userLoc.lon,l.lat,l.lon))} דק׳ נסיעה (משוער)</div>` : ""}
    </div></div>
    <!-- העובדות שמחליטות אם לצאת - ישר אחרי השם, לפני התיאור, כדי שייראו בלי לגלול -->
    <div class="lm-stats">
      <div class="lm-stat"><div class="v">${tierDotHtml(tierForDb(l.difficulty))}${tierForDb(l.difficulty).label}</div><div class="l">קושי</div></div>
      ${l.duration ? `<div class="lm-stat"><div class="v">${l.duration}</div><div class="l">זמן משוער</div></div>` : ""}
      ${l.distanceKm!=null ? `<div class="lm-stat"><div class="v">${l.distanceKm} ק"מ</div><div class="l">הליכה</div></div>` : ""}
      <div class="lm-stat"><div class="v">${conquestEntry ? '<span class="ltr">✓ '+conquestEntry.xp_awarded.toLocaleString()+'</span>' : '<span class="ltr">+'+pointsForLandmark(l)+'</span>'}</div><div class="l">${conquestEntry ? "נכבש" : effortClassFor(l).label}</div></div>
    </div>
    <div id="photoGalleryBox"></div>
    <p class="lm-desc">${l.desc}</p>
    ${isWaterSite(l) ? `<div id="waterReportsBox" data-landmark="${escapeHtml(id)}"></div>` : ""}
    <div class="lm-important-head">${uiIcon("warning",15)} חשוב לדעת לפני שיוצאים</div>
    <div class="amenity-row">${amenities.map(a=>`<span class="amenity-chip">${a}</span>`).join("")}</div>
    <div id="fieldReportsBox"></div>
    <div id="tripPartnersBox"></div>
    ${l.officialUrl ? `<a href="${l.officialUrl}" target="_blank" rel="noopener noreferrer" class="lm-official-link">מידע נוסף באתר הרשמי</a>` : ""}
    ${visitedEntry ? `<div class="checkin-status ok"><span class="ic">✓</span> כבשת את היעד הזה ב-${new Date(visitedEntry.visited_at).toLocaleDateString('he-IL')}${visitedEntry.pending?' · ממתין לסנכרון':''}</div>` : ""}
    <!-- RTL: הראשון בתור הוא הימני ביותר, שם האגודל נוחת ראשון - לכן "כבשתי" ראשון ו-Waze אחרון -->
    <div class="lm-actions">
      <button class="btn btn-secondary" id="checkinBtn" data-landmark="${escapeHtml(id)}" ${visitedEntry?"disabled":""}>${visitedEntry?"✓ כבשתי":uiIcon("trophy",16)+" כבשתי"}</button>
      <button class="btn btn-outline${wished?" is-wished":""}" id="wishBtn">${uiIcon("heart",16)}${wished?"ברשימת המשאלות":"רוצה להגיע"}</button>
      <button class="icon-btn waze-btn" id="detailWazeBtn"></button>
    </div>
    <div class="detail-cta">
      ${visitedEntry
        ? (visitedEntry.pending
          ? `<button class="btn btn-secondary btn-block" id="detailNavBtn">נווטו למקום</button>`
          : `<button class="btn btn-secondary btn-block" id="detailReviewBtn">${uiIcon("camera",16)} ${visitedEntry.photo_url||visitedEntry.note ? "עריכת התמונה והביקורת שלכם" : "הוספת תמונה וביקורת"}</button>`)
        : `<button class="btn btn-secondary btn-block" id="startTripBtn">יוצאים לדרך</button>`}
    </div>
    <button type="button" id="reportPlaceInfoBtn" style="display:block;margin:16px auto 4px;background:none;border:none;color:var(--text-muted);font-size:13.5px;text-decoration:underline;cursor:pointer;">מצאת מידע לא נכון? דווח על טעות</button>
  `;
  wireWazeButton($("detailWazeBtn"), l);
  const startTripBtn = $("startTripBtn");
  if(startTripBtn) startTripBtn.onclick = ()=> startTrip(l.id);
  syncDetailPrimary();
  // ליעד שכבר נכבש אין "יוצאים לדרך" - שם ה-CTA הדביק הוא ניווט. אותה פעולה בדיוק כמו
  // כפתור-האייקון למעלה, אבל בלי wireWazeButton שדורס את התווית באייקון בלבד.
  const detailNavBtn = $("detailNavBtn");
  if(detailNavBtn) detailNavBtn.onclick = (e)=>{
    e.stopPropagation();
    track("navigation_started", { landmark_id: l.id });
    openWazeNavigation(l.lat, l.lon, l.name);
  };
  $("detailBackBtn").onclick = ()=> goBack();
  $("detailShareBtn").onclick = ()=>{
    const url = `${location.origin}${location.pathname}#/destination/${encodeURIComponent(id)}`;
    shareLink(url, l.name, `${l.name} — גלו את זה באפליקציית מגלים!`);
  };
  $("reportPlaceInfoBtn").onclick = ()=>{
    openReportSheet("דיווח על "+l.name, PLACE_REPORT_REASONS, async (reason, message)=>{
      const { error } = await supabase.from("place_corrections").insert({
        landmark_id: id, user_id: session ? session.user.id : null, reason, message: message||null,
      });
      if(error) throw error;
    });
  };
  const toggleWish = async ()=>{
    $("wishBtn").disabled = true;
    const justAdded = await toggleWishlist(id);
    openDetail(id); renderProfile();
    if(justAdded) $("wishBtn").classList.add("wish-pop");
  };
  $("wishBtn").onclick = ()=>{
    if(!requireAuth("רוצים לשמור את המקום?", toggleWish)) return;
    toggleWish();
  };
  if(!visitedEntry) $("checkinBtn").onclick=()=>{
    if(!requireAuth("רוצים לסמן שכבשתם?", ()=>startCheckin(l))) return;
    startCheckin(l);
  };
  const reviewBtn = $("detailReviewBtn");
  if(reviewBtn) reviewBtn.onclick = ()=> openReviewSheet(l, visitedEntry);
  setSheetSnap($("detailSheet"), "mid");
  openSheet("detailSheet","detailScrim");
  track("destination_viewed", { landmark_id: id, points: pointsForLandmark(l) });
  renderFieldReports(id, l);
  renderPhotoGallery(id);
  renderTripPartnersBox(id);
}

// כל תמונה חדשה מצטרפת כשורה נפרדת בטבלת landmark_photos, ולא רק דורסת את photo_url
// היחיד על visits (שם יש unique(user_id,landmark_id) - למשתמש יש לכל היותר שורת-visit
// אחת ליעד, אז שם תמונה שנייה הייתה נעלמת). נכשל בשקט - לא מפיל את זרימת ה-checkin/
// review העיקרית אם ההוספה לגלריה נכשלת.
async function addLandmarkPhoto(landmarkId, photoUrl){
  try{
    const { error } = await supabase.from("landmark_photos").insert({ landmark_id:landmarkId, user_id:session.user.id, photo_url:photoUrl });
    if(error) console.warn("הוספת תמונה לגלריה נכשלה:", error.message||error);
  }catch(err){ console.warn("הוספת תמונה לגלריה נכשלה:", err.message||err); }
}
// גלריית תמונות-קהילה ליעד - כל תמונה שמשתמש משתף (בצ'ק-אין או בעריכת ביקורת בדיעבד)
// מצטרפת לכאן, לא רק הופכת ל-hero הבודד של landmarkPhotos. אותו דפוס כמו
// renderFieldReports - נכשל בשקט (יעד בלי תמונות הוא מצב תקין, לא שגיאה).
async function renderPhotoGallery(id){
  const box = $("photoGalleryBox");
  if(!box) return;
  try{
    // שני מקורות, שתי רצועות, לייטבוקס אחד: תמונות-מטיילים (landmark_photos, דרך ה-RPC
    // שלא חושף מי צילם) ותמונות-מקור (landmark_stock_photos - נתוני-ייחוס ציבוריים עם
    // קרדיט חובה). רצועת תמונות-המקור מוצגת רק כשיש *יותר* מה-hero, אחרת היא רק תחזור
    // על התמונה שכבר פתוחה בראש העמוד.
    const l = lmById[id];
    const [comm, stock] = await Promise.all([
      supabase.rpc("get_landmark_photo_gallery", { p_landmark_id:id, p_limit:24 }),
      supabase.from("landmark_stock_photos").select("photo_url,credit").eq("landmark_id", id)
        .order("sort_order", { ascending:true }).order("created_at", { ascending:true }).limit(24),
    ]);
    if(!box.isConnected) return;
    const mine = (comm.error ? [] : (comm.data||[])).filter(r=>r.photo_url)
      .map(r=>({ url:r.photo_url, credit:"" }));
    const extras = (stock.error ? [] : (stock.data||[])).filter(r=>r.photo_url)
      .map(r=>({ url:r.photo_url, credit:r.credit||"" }));
    const source = [];
    if(extras.length && l && l.stockPhotoUrl) source.push({ url:l.stockPhotoUrl, credit:l.stockPhotoCredit||"" });
    extras.forEach(e=>{ if(!source.some(s=>s.url===e.url)) source.push(e); });

    const all = mine.concat(source);
    if(!all.length){ box.innerHTML = ""; return; }
    // רצועה קומפקטית: עד ארבע תמונות, ואריח "+N" שפותח את השאר באותו lightbox
    const strip = (items, offset, title) => {
      if(!items.length) return "";
      const SHOW = 4, extra = items.length - SHOW;
      return `<div class="photo-gallery">
        <div class="photo-gallery-title">${title} · ${items.length}</div>
        <div class="photo-gallery-strip">` +
        items.slice(0, SHOW).map((p,i)=>`<button type="button" class="photo-gallery-thumb" data-idx="${offset+i}" aria-label="תמונה ${i+1} מתוך ${items.length}"><img src="${safeUrl(p.url)}" loading="lazy" alt=""></button>`).join("") +
        (extra > 0 ? `<button type="button" class="photo-gallery-thumb photo-gallery-more" data-idx="${offset+SHOW}" aria-label="עוד ${extra} תמונות"><span class="ltr">+${extra}</span></button>` : "") +
        `</div></div>`;
    };
    box.innerHTML = strip(mine, 0, `${uiIcon("camera",13)} תמונות מהמטיילים`)
      + strip(source, mine.length, `${uiIcon("camera",13)} עוד תמונות מהמקום`);
    box.querySelectorAll(".photo-gallery-thumb").forEach(btn=>{
      btn.onclick = ()=> openPhotoLightbox(all.map(p=>p.url), Number(btn.dataset.idx), id, all.map(p=>p.credit));
    });
  }catch(err){
    box.innerHTML = "";
  }
}
// לייטבוקס עם דפדוף - נבנה כי בהתחלה הוצגה רק התמונה שנלחצה, בלי אפשרות לעבור לשאר
// תמונות-הגלריה. galleryPhotos/galleryIndex הם ה-state של הדפדוף הנוכחי; חצי הניווט
// וההחלקה-באצבע (swipe) עובדים על אותו state, וה-RTL מטופל דרך inset-inline-start/end
// ב-CSS (לא hardcoded left/right) - כפתור prev תמיד בצד ה"התחלה" (ימין ב-RTL).
let galleryPhotos = [], galleryIndex = 0, galleryLandmarkId = null, galleryCredits = [];
function openPhotoLightbox(photos, idx, landmarkId, credits){
  galleryPhotos = photos; galleryIndex = idx; galleryLandmarkId = landmarkId;
  galleryCredits = credits || [];
  updateLightboxImage();
  $("photoLightbox").classList.remove("hidden");
  requestAnimationFrame(()=> $("photoLightbox").classList.add("show"));
}
function updateLightboxImage(){
  $("photoLightboxImg").src = galleryPhotos[galleryIndex];
  const multi = galleryPhotos.length > 1;
  $("photoLightboxPrev").classList.toggle("hidden", !multi);
  $("photoLightboxNext").classList.toggle("hidden", !multi);
  $("photoLightboxCounter").textContent = multi ? (galleryIndex+1)+" / "+galleryPhotos.length : "";
  // תמונת-מקור מגיעה עם קרדיט שחובה להציג לפי רישיון ה-CC שלה; תמונה של מטייל מגיעה
  // בלי קרדיט - ועליה, ורק עליה, יש טעם בכפתור "דיווח על התמונה".
  const credit = galleryCredits[galleryIndex] || "";
  const creditEl = $("photoLightboxCredit");
  if(creditEl){ creditEl.textContent = credit; creditEl.classList.toggle("hidden", !credit); }
  $("photoLightboxReport").classList.toggle("hidden", !!credit);
}
function lightboxGo(delta){
  if(galleryPhotos.length < 2) return;
  galleryIndex = (galleryIndex + delta + galleryPhotos.length) % galleryPhotos.length;
  updateLightboxImage();
}
function closePhotoLightbox(){
  $("photoLightbox").classList.remove("show");
  setTimeout(()=> $("photoLightbox").classList.add("hidden"), 200);
}
$("photoLightboxClose").onclick = closePhotoLightbox;
$("photoLightboxReport").onclick = ()=>{
  // הנתיב באחסון (uid/יעד-זמן.jpg) בתחילת ההודעה: לפיו מוצאים את התמונה המדויקת
  const file = String(galleryPhotos[galleryIndex]||"").split("/").slice(-2).join("/").slice(0, 120);
  const landmarkId = galleryLandmarkId;
  closePhotoLightbox();
  openReportSheet("דיווח על תמונה", PHOTO_REPORT_REASONS, async (reason, message)=>{
    const { error } = await supabase.from("place_corrections").insert({
      landmark_id: landmarkId, user_id: session ? session.user.id : null, reason,
      message: (file + (message ? " | "+message : "")).slice(0, 1000),
    });
    if(error) throw error;
  });
};
$("photoLightboxPrev").onclick = e=>{ e.stopPropagation(); lightboxGo(-1); };
$("photoLightboxNext").onclick = e=>{ e.stopPropagation(); lightboxGo(1); };
$("photoLightbox").onclick = e=>{ if(e.target.id==="photoLightbox") closePhotoLightbox(); };
document.addEventListener("keydown", e=>{
  if(!$("photoLightbox").classList.contains("show")) return;
  if(e.key==="ArrowLeft") lightboxGo(1);
  else if(e.key==="ArrowRight") lightboxGo(-1);
});
(function wireLightboxSwipe(){
  let startX = null;
  const img = $("photoLightboxImg");
  img.addEventListener("touchstart", e=>{ startX = e.touches[0].clientX; }, {passive:true});
  img.addEventListener("touchend", e=>{
    if(startX==null) return;
    const dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if(Math.abs(dx) < 40) return;
    lightboxGo(dx < 0 ? 1 : -1);
  }, {passive:true});
})();

// אייקון אחד לכל קטגוריה (לא לכל ערך בתוכה) - בדיוק כמו amenityChips. קודם היו אימוג'ים
// על כל ערך שגם שימשו בפועל כתחליף-לכותרת-הקבוצה (המשתמש היה מזהה "זו שורת החניה"
// לפי ה-🅿️, לא לפי טקסט) - עכשיו הכותרת עצמה נושאת את האייקון, והערכים טקסט נקי.
const FIELD_REPORT_LABELS = {
  // הערכים במסד (flowing/low/dry) לא השתנו - רק התווית של flowing ("הרבה מים").
  water: { flowing:"הרבה מים", low:"מעט מים", dry:"יבש" },
  crowding: { quiet:"שקט", moderate:"בינוני", crowded:"עמוס" },
  parking: { available:"יש מקום", limited:"מוגבל", full:"מלא" },
};
const FIELD_REPORT_TITLES = { water:"מצב מים", crowding:"עומס", parking:"חניה" };
const FIELD_REPORT_ICONS = { water:"water", crowding:"family", parking:"car" };
// קריאה אחת ל-RPC, שתי תיבות: מצב המים (רק ביעדי מים, ברמת "mid" - נראה מיד כשעמוד היעד נפתח)
// ו"דיווחים מהשטח" לעומס/חניה (ברמת "full", כמו קודם).
const WATER_REPORTS_SHOWN = 5;
const REPORT_STALE_DAYS = 14;
async function renderFieldReports(id, l){
  const box = $("fieldReportsBox");
  const waterBox = $("waterReportsBox");
  if(!box && !waterBox) return;
  let data;
  try{
    const res = await supabase.rpc("get_landmark_field_reports", { p_landmark_id: id });
    if(res.error) throw res.error;
    data = res.data || [];
  }catch(err){
    if(box) box.innerHTML = "";
    if(waterBox) waterBox.innerHTML = "";
    return;
  }
  if(waterBox && waterBox.isConnected && waterBox.dataset.landmark===id) renderWaterReports(waterBox, id, data);
  if(!box || !box.isConnected) return;
  const latest = {};
  for(const row of data){
    if(row.crowding && !latest.crowding) latest.crowding = { val:row.crowding, at:row.created_at };
    if(row.parking && !latest.parking) latest.parking = { val:row.parking, at:row.created_at };
    // יעד שהוגדר בלי מים אבל יש לו דיווח מים ישן - נשאר כאן, כי אין לו תיבת מים משלו
    if(!waterBox && row.water_level && !latest.water) latest.water = { val:row.water_level, at:row.created_at };
  }
  const keys = Object.keys(latest);
  if(!keys.length){ box.innerHTML = ""; return; }
  box.innerHTML = `<div class="field-reports"><div class="field-reports-title">דיווחים מהשטח</div>` +
    keys.map(key=>{
      const r = latest[key];
      const ageDays = (Date.now()-new Date(r.at).getTime())/86400000;
      const stale = ageDays>REPORT_STALE_DAYS;
      return `<div class="field-report-row${stale?" stale":""}">
        <span>${uiIcon(FIELD_REPORT_ICONS[key],13)} ${FIELD_REPORT_TITLES[key]}: ${FIELD_REPORT_LABELS[key][r.val]}</span>
        <span class="field-report-time">${timeAgo(r.at)}${stale?" · ייתכן שהמצב השתנה":""}</span>
      </div>`;
    }).join("") + `</div>`;
}
function renderWaterReports(waterBox, id, data){
  const rows = data.filter(r=> r.water_level && FIELD_REPORT_LABELS.water[r.water_level]).slice(0, WATER_REPORTS_SHOWN);
  // עדכון אפשרי רק למי שכבש (ה-RLS דורש visit בשרת) - צ'ק-אין שעוד ממתין לסנכרון לא נחשב
  const canReport = !!session && myVisits.some(v=> v.landmark_id===id && !v.pending);
  const latestStale = rows.length && (Date.now()-new Date(rows[0].created_at).getTime())/86400000 > REPORT_STALE_DAYS;
  const dateOf = iso=> new Date(iso).toLocaleDateString("he-IL", { day:"numeric", month:"numeric", year:"numeric" });
  waterBox.innerHTML = `<section class="water-reports" aria-labelledby="waterReportsTitle">
    <h3 class="water-reports-title" id="waterReportsTitle">${uiIcon("water",15)} מצב המים במסלול</h3>
    ${rows.length
      ? `<ul class="water-report-list">${rows.map(r=>`<li class="water-report-row">
          <span class="water-level level-${r.water_level}">${FIELD_REPORT_LABELS.water[r.water_level]}</span>
          <span class="water-report-date"><time datetime="${escapeHtml(r.created_at)}">${dateOf(r.created_at)}</time> · ${timeAgo(r.created_at)}</span>
        </li>`).join("")}</ul>`
      : `<p class="water-reports-empty">עוד אין דיווחים על מצב המים. מי שכובש את המקום יכול לדווח ראשון.</p>`}
    ${latestStale ? `<p class="water-reports-stale">${uiIcon("warning",13)} הדיווח האחרון לפני יותר משבועיים — ייתכן שהמצב השתנה</p>` : ""}
    ${canReport ? `<div class="water-report-update">
        <span class="water-report-update-label" id="waterReportUpdateLabel">הייתם שם לאחרונה? עדכנו:</span>
        <div class="water-report-btns" role="group" aria-labelledby="waterReportUpdateLabel">
          ${WATER_REPORT_CHOICES.map(v=>`<button type="button" class="chip teal" data-water="${v}">${FIELD_REPORT_LABELS.water[v]}</button>`).join("")}
        </div>
      </div>` : ""}
  </section>`;
  waterBox.querySelectorAll("[data-water]").forEach(btn=> btn.onclick = async ()=>{
    waterBox.querySelectorAll("[data-water]").forEach(b=> b.disabled = true);
    const ok = await submitWaterReport(id, btn.dataset.water);   // בהצלחה - מרנדר את התיבה מחדש
    if(!ok) waterBox.querySelectorAll("[data-water]").forEach(b=> b.disabled = false);
  });
}

function fieldReportChips(l){
  // מצב המים נשאל בנפרד, מיד אחרי הכיבוש (waterReportStep) - לא כאן, כדי לא לשאול פעמיים
  const groups = ["crowding","parking"];
  return `<label class="field-label" style="margin-top:10px;">איך המצב בשטח עכשיו? (אופציונלי)</label>` +
    groups.map(key=>`<div class="report-group">
      <div class="report-group-title">${uiIcon(FIELD_REPORT_ICONS[key],13)} ${FIELD_REPORT_TITLES[key]}</div>
      <div class="chip-row report-chip-row" id="report_${key}">` +
      Object.entries(FIELD_REPORT_LABELS[key]).map(([val,label])=>`<button type="button" class="chip teal" data-report="${key}" data-val="${val}">${label}</button>`).join("") +
      `</div></div>`).join("");
}
function wireFieldReportChips(){
  document.querySelectorAll(".report-chip-row .chip").forEach(chip=>{
    chip.onclick = ()=>{
      const { report, val } = chip.dataset;
      reportState[report] = reportState[report]===val ? null : val;
      document.querySelectorAll(`.chip[data-report="${report}"]`).forEach(c=>c.classList.toggle("active", c.dataset.val===reportState[report]));
    };
  });
}
/* ============ דיווח מצב מים (מסלולי מים/נחלים) ============ */
// רק ליעדים עם מים. הדיווח נשמר כשורה ב-field_reports (water_level בלבד); ה-RLS מאפשר להוסיף
// רק למי שיש לו visit ביעד, כלומר רק מי שכבש. הקריאה ציבורית דרך get_landmark_field_reports,
// בלי זהות המדווח - כל המשתמשים (גם אורחים) רואים את הדיווח והתאריך שלו בעמוד היעד.
const WATER_REPORT_CHOICES = ["flowing","low","dry"];
function isWaterSite(l){ return !!l && (l.hasWater || l.category==="water"); }
let waterReportInFlight = false;
async function submitWaterReport(landmarkId, level){
  if(!session || waterReportInFlight || !WATER_REPORT_CHOICES.includes(level)) return false;
  waterReportInFlight = true;
  try{
    const { error } = await supabase.from("field_reports").insert({
      landmark_id: landmarkId, user_id: session.user.id, water_level: level,
    });
    if(error) throw error;
    track("water_report_submitted", { landmark_id: landmarkId, level });
    toast("תודה! הדיווח שלך מופיע עכשיו בעמוד היעד");
    // עמוד היעד פתוח על אותו יעד? מרעננים את הדיווחים כדי שהדיווח החדש יופיע מיד
    const box = $("waterReportsBox");
    if(box && box.isConnected && box.dataset.landmark===landmarkId) renderFieldReports(landmarkId, lmById[landmarkId]);
    return true;
  }catch(err){
    console.warn("דיווח מצב המים לא נשמר:", err.message||err);
    toast("לא הצלחנו לשמור את הדיווח. נסו שוב בעוד רגע.");
    return false;
  }finally{
    waterReportInFlight = false;
  }
}
// כרטיס-שאלה בתוך רצף החגיגה, מיד אחרי "עוד מקום נכבש!". hold - לא נעלם לבד; continueAfter -
// התשובה ממשיכה לחותמות/רמה/היעד הבא במקום לסגור את כל החגיגה.
function waterReportStep(l){
  return {
    icon: "water",
    title: "איך המים במסלול?",
    subtitle: l.name,
    sub: "הדיווח שלך יופיע בעמוד היעד לכל המטיילים, עם התאריך של היום",
    stackActions: true,
    actions: [
      { label: FIELD_REPORT_LABELS.water.flowing, primary:true, continueAfter:true, onClick:()=> submitWaterReport(l.id, "flowing") },
      { label: FIELD_REPORT_LABELS.water.low, primary:true, continueAfter:true, onClick:()=> submitWaterReport(l.id, "low") },
      { label: FIELD_REPORT_LABELS.water.dry, primary:true, continueAfter:true, onClick:()=> submitWaterReport(l.id, "dry") },
      { label: "דלג", link:true, continueAfter:true, onClick:()=>{} },
    ],
  };
}
function startCheckin(l){
  // הצ׳ק-אין נפתח כ-sheet נפרד משלו (לא כהרחבה בתוך עמוד-היעד הארוך) - כדי שכפתור-האישור
  // יהיה מיד גלוי במסך משלו, בלי שהמשתמש יצטרך לגלול קודם דרך כל תוכן עמוד-היעד. openSheet
  // הקיים כבר סוגר את detailSheet אוטומטית (מנגנון "sheet חדש סוגר sheets אחרים").
  $("checkinSheetTitle").textContent = l.name;
  openSheet("checkinSheet","checkinScrim");
  activeCheckinPhoto = null;
  reportState = { water:null, crowding:null, parking:null };
  $("checkinFlow").innerHTML = `
    <div class="checkin-status" id="gpsStatus" role="status" aria-live="polite"><span class="ic">${uiIcon("compass",19)}</span> מאתר מיקום GPS...</div>
    <div id="photoStep" class="hidden">
      <button class="btn btn-primary btn-block" id="confirmCheckin">${uiIcon("trophy",16)} אשר צ'ק-אין וקבל נקודות</button>
      <div class="checkin-extras-divider">תוספות אופציונליות (לא נדרש כדי לקבל נקודות)</div>
      <button type="button" class="photo-drop" id="photoDrop">${uiIcon("camera",17)} הוסיפו תמונה מהמקום (אופציונלי)</button>
      <input type="file" accept="image/*" id="photoInput">
      <img class="photo-preview hidden" id="photoPreview">
      <label class="field-label" style="margin-top:6px;">הערה קצרה לחברים (אופציונלי)</label>
      <input class="text-input" id="checkinNote" maxlength="120" placeholder="לדוגמה: יש מים עכשיו, המסלול מעולה!">
      ${fieldReportChips(l)}
    </div>
    <button type="button" id="checkinReportProblemBtn" style="display:block;margin:16px auto 4px;background:none;border:none;color:var(--text-muted);font-size:13.5px;text-decoration:underline;cursor:pointer;">נתקלתם בבעיה באפליקציה? דווחו לנו</button>`;
  $("checkinReportProblemBtn").onclick = ()=>{
    closeSheet("checkinSheet","checkinScrim");
    navigate("#/help");
    $("reportProblemForm").classList.remove("hidden");
    $("reportProblemText").focus();
  };
  $("photoDrop").onclick=()=>$("photoInput").click();
  wireFieldReportChips();
  $("photoInput").onchange = e=>{
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ev=>{
      const img = new Image();
      img.onload = ()=>{
        const maxW=320, scale=Math.min(1,maxW/img.width);
        const c = document.createElement("canvas");
        c.width = img.width*scale; c.height = img.height*scale;
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        c.toBlob(blob=>{
          activeCheckinPhoto = { blob, dataUrl: c.toDataURL("image/jpeg",0.7) };
          $("photoPreview").src = activeCheckinPhoto.dataUrl;
          $("photoPreview").classList.remove("hidden");
          $("photoDrop").classList.add("hidden");
          $("confirmCheckin").disabled=false;
        }, "image/jpeg", 0.7);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };
  $("confirmCheckin").onclick=()=>confirmCheckin(l);
  runGpsCheck(l);
}
function runGpsCheck(l){
  const statusEl = $("gpsStatus"), photoStep = $("photoStep");
  checkinFix = null;
  const fail = (msg, tooFar)=>{
    statusEl.className="checkin-status bad";
    statusEl.innerHTML = '<span class="ic">✕</span><span class="checkin-status-text">'+escapeHtml(msg)+'</span>'
      +'<div class="checkin-status-actions">'
      +(tooFar ? '<button type="button" class="btn btn-primary" id="gpsNavBtn">נווטו ליעד</button>' : '')
      +'<button type="button" class="btn btn-outline" id="gpsRetryBtn">נסו שוב</button></div>';
    if(tooFar) $("gpsNavBtn").onclick = ()=>{ track("navigation_started", { landmark_id: l.id }); openWazeNavigation(l.lat, l.lon, l.name); };
    photoStep.classList.add("hidden");
    const retry = $("gpsRetryBtn");
    if(retry) retry.onclick = ()=>{
      statusEl.className="checkin-status"; statusEl.innerHTML='<span class="ic">'+uiIcon("compass",19)+'</span> מאתר מיקום GPS...';
      runGpsCheck(l);
    };
  };
  if(!navigator.geolocation){ fail("המכשיר לא תומך באיתור מיקום"); return; }
  locateUser(pos=>{
    const d = haversine(pos.coords.latitude,pos.coords.longitude,l.lat,l.lon)*1000;
    const acc = pos.coords.accuracy;
    if(acc!=null && acc>1500){ fail("דיוק המיקום נמוך מדי ("+Math.round(acc)+" מטר). צאו לשטח פתוח ונסו שוב."); return; }
    if(d<=1500){
      checkinFix = { landmarkId:l.id, lat:pos.coords.latitude, lon:pos.coords.longitude, accuracy: acc!=null ? acc : null };
      statusEl.className="checkin-status ok";
      statusEl.innerHTML = '<span class="ic">✓</span> אומת! את/ה במרחק '+Math.round(d)+' מטר מהיעד';
      photoStep.classList.remove("hidden");
    } else {
      fail('את/ה במרחק '+(d/1000).toFixed(1)+' ק"מ מהיעד — יש להגיע עד 1.5 ק"מ כדי לבצע צ׳ק-אין', true);
    }
  }, err=>{
    fail(geoErrorMessage(err));
  }, { preciseOnly:true });
}

// הניקוד נקבע בשרת בלבד (RPC checkin_landmark ב-supabase/migrations_hardening_1_rpcs.sql):
// אימות קרבה, כיבוש-ראשון אידמפוטנטי (PK על user+landmark), בונוסים חד-פעמיים והגבלת קצב.
// הלקוח רק שולח היכן הוא נמצא ומציג את מה שהשרת החליט - הוא לעולם לא כותב נקודות בעצמו.
const CHECKIN_ERRORS = {
  too_far: "לא הצלחנו לאמת שאת/ה קרוב/ה מספיק ליעד. התקרבו ונסו שוב.",
  no_location: "לא הצלחנו לאמת את המיקום שלך. הפעילו GPS ונסו שוב.",
  poor_accuracy: "דיוק המיקום נמוך מדי. צאו לשטח פתוח ונסו שוב.",
  rate_limited: "ביצעתם הרבה צ׳ק-אינים בזמן קצר. נסו שוב בעוד כמה דקות.",
  impossible_travel: "לא הצלחנו לאמת את הצ׳ק-אין הזה — הוא רחוק מדי מהצ׳ק-אין הקודם שלכם.",
  invalid_photo: "לא הצלחנו לשמור את התמונה. נסו שוב.",
  account_unavailable: "החשבון שלך אינו פעיל כרגע.",
  landmark_not_found: "היעד לא נמצא.",
  not_authenticated: "פג תוקף ההתחברות. התחברו מחדש.",
};
// שגיאות שאין טעם לנסות שוב אוטומטית (צ'ק-אין אופליין שנדחה בשרת נמחק מהתור)
const CHECKIN_PERMANENT_ERRORS = new Set(["too_far","no_location","poor_accuracy","impossible_travel","invalid_photo","account_unavailable","landmark_not_found"]);
function checkinErrorMessage(code){ return CHECKIN_ERRORS[code] || "לא הצלחנו לאמת את הצ'ק-אין. נסו שוב."; }
const BONUS_LABELS = {
  weekly_challenge: "אתגר השבוע הושלם!", first_destination: "יעד ראשון!", new_region: "אזור חדש!", new_category: "קטגוריה חדשה!",
};
function bonusLabel(b, l){
  if(BONUS_LABELS[b.type]) return BONUS_LABELS[b.type];
  const m = /^region_(\d+)$/.exec(b.type);
  if(m) return regionMilestoneLabel(Number(m[1]), l.region)+"!";
  if(b.type==="collection_complete"){
    const col = COLLECTIONS.find(c=>c.id===b.id);
    return "אוסף הושלם: "+(col?col.label:"")+"!";
  }
  return "בונוס!";
}
// ממיר את תשובת ה-RPC לצורה שהחגיגה משתמשת בה
function checkinGrantFromResult(data, l){
  return {
    baseXP: Number(data.base_xp)||0,
    bonuses: (data.bonuses||[]).map(b=>({ type:b.type, xp:Number(b.xp)||0, label:bonusLabel(b, l) })),
    totalGranted: Number(data.total_granted)||0,
    isFirstConquest: !!data.first_conquest,
  };
}
// מיקום שאומת בבדיקת ה-GPS של הצ'ק-אין הנוכחי, נשלח לשרת בעת האישור (השרת מאמת מחדש בעצמו)
let checkinFix = null;
let checkinInFlight = false;
function loadPendingQueue(){
  try{
    const q = JSON.parse(localStorage.getItem(PENDING_KEY)||"[]");
    return Array.isArray(q) ? q : [];
  }catch(e){ return []; }
}
function savePendingQueue(q){
  try{ localStorage.setItem(PENDING_KEY, JSON.stringify(q)); return true; }catch(e){ return false; }
}
async function submitFieldReport(landmarkId){
  if(!reportState.water && !reportState.crowding && !reportState.parking) return;
  try{
    const { error } = await supabase.from("field_reports").insert({
      landmark_id: landmarkId, user_id: session.user.id,
      water_level: reportState.water, crowding: reportState.crowding, parking: reportState.parking,
    });
    if(error) throw error;
  }catch(err){ console.warn("דיווח שטח לא נשמר (יתכן שהטבלה עדיין לא נוצרה):", err.message||err); }
}

async function confirmCheckin(l){
  if(checkinInFlight) return;   // דאבל-קליק / לחיצות חוזרות בזמן שהבקשה בדרך
  const fix = checkinFix && checkinFix.landmarkId===l.id ? checkinFix : null;
  if(!fix){ toast("עדיין לא אימתנו את המיקום שלך. נסו שוב בעוד רגע."); return; }
  const prevTotalXP = totalXP();
  const optimisticXp = pointsForLandmark(l);
  const note = ($("checkinNote")?.value || "").trim().slice(0,120) || null;
  if(!navigator.onLine){
    // אופליין - אין גישה לשרת, אז שומרים בתור (יחד עם המיקום שאומת) ומציגים הערכה אופטימית
    // בלבד; הניקוד האמיתי נקבע בשרת ב-flushPendingQueue כשהחיבור חוזר.
    const queue = loadPendingQueue();
    if(queue.some(q=>q.landmarkId===l.id && q.uid===session.user.id)){ toast("הצ'ק-אין הזה כבר ממתין לסנכרון"); closeSheet("checkinSheet","checkinScrim"); return; }
    const pending = { uid:session.user.id, landmarkId:l.id, dataUrl:activeCheckinPhoto?activeCheckinPhoto.dataUrl:null, note, ts:new Date().toISOString(),
      lat:fix.lat, lon:fix.lon, accuracy:fix.accuracy };
    queue.push(pending);
    if(!savePendingQueue(queue)){
      // אחסון מלא (לרוב בגלל התמונה) - שומרים בלי התמונה כדי לא לאבד את הצ'ק-אין עצמו
      pending.dataUrl = null; savePendingQueue(queue) || toast("לא הצלחנו לשמור את הצ'ק-אין במכשיר");
    }
    myVisits.push({ landmark_id:l.id, visited_at:pending.ts, photo_url:pending.dataUrl, points_awarded:optimisticXp, note, pending:true });
    refreshHeader(); closeSheet("checkinSheet","checkinScrim");
    toast("נשמר במצב אופליין — יסונכרן כשהחיבור יחזור");
    renderMap(); renderProfile(); return;
  }
  checkinInFlight = true;
  const btn = $("confirmCheckin"); if(btn){ btn.disabled=true; btn.textContent="שומר..."; }
  try{
    let photoUrl = null;
    if(activeCheckinPhoto){
      const path = `${session.user.id}/${l.id}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage.from("checkin-photos").upload(path, activeCheckinPhoto.blob, { contentType:"image/jpeg" });
      if(upErr){ console.warn("photo upload failed", upErr); toast("התמונה לא הועלתה, אבל הצ'ק-אין ימשיך"); }
      else photoUrl = supabase.storage.from("checkin-photos").getPublicUrl(path).data.publicUrl;
    }
    const { data: res, error } = await supabase.rpc("checkin_landmark", {
      p_landmark_id: l.id, p_lat: fix.lat, p_lon: fix.lon, p_accuracy: fix.accuracy,
      p_photo_url: photoUrl, p_note: note,
    });
    if(error) throw error;
    if(!res || !res.ok){
      const code = res && res.error;
      track("checkin_failed", { landmark_id:l.id, reason:code||"unknown" });
      toast(checkinErrorMessage(code));
      if(code==="not_authenticated") openAuthSheet("התחברו מחדש כדי להמשיך");
      return;
    }
    const grant = checkinGrantFromResult(res, l);
    if(res.visit && !myVisits.some(v=>v.id===res.visit.id)) myVisits.push(res.visit);
    await loadMyConquestsAndBonuses();   // מקור-האמת של ה-XP הוא מה שהשרת שמר
    if(photoUrl) landmarkPhotos[l.id] = photoUrl;
    if(activeTrip && activeTrip.landmarkId===l.id) endTrip(true);
    track("checkin_completed", { landmark_id: l.id, first: grant.isFirstConquest, points: grant.totalGranted });
    submitFieldReport(l.id);
    refreshHeader(); closeSheet("checkinSheet","checkinScrim");
    if(!grant.isFirstConquest){
      // ביקור חוזר (למשל דאבל-קליק/race/סנכרון-כפול) - נרשם בהיסטוריה, בלי XP נוסף ובלי חגיגה
      toast("היעד הזה כבר נכבש בעבר — לא הוענקו נקודות נוספות");
      renderProfile(); renderBoard(); renderFeed();
      return;
    }
    const newBadges = checkNewBadges();
    newBadges.forEach(b=> track("badge_unlocked", { badge_id: b.id }));
    if(newBadges.length){
      supabase.from("user_badges").insert(newBadges.map(b=>({ user_id:session.user.id, badge_id:b.id }))).then(()=>{});
    }
    const newTotalXP = totalXP();
    const prevLevelIndex = getLevelFromXP(prevTotalXP);
    const newLevelIndex = getLevelFromXP(newTotalXP);
    const leveledUpTo = newLevelIndex>prevLevelIndex ? LEVELS_V2[newLevelIndex] : null;
    const regionLabel = REGIONS[l.region];
    const regionInfo = regionLabel ? regionLabel+" — "+regionVisited(myVisits,l.region)+"/"+regionCount(l.region) : null;
    const bonusLines = grant.bonuses.map(b=>"+"+b.xp+" נקודות — "+b.label);
    // Gamification Overhaul, Phase 3 - פס-התקדמות-לרמה-הבאה בתוך כרטיס-החגיגה הראשי (reuse
    // getCurrentLevelProgress/getLevelProgressPercentage/getXPToNextLevel מ-Phase 1, אותם
    // utility functions שכבר משמשים את הפרופיל - לא לוגיקה נפרדת).
    const lvlProgress = getCurrentLevelProgress(newTotalXP);
    const levelField = {
      levelLabel: stampGlyph(levelGlyphName(lvlProgress.index),15)+" רמה "+(lvlProgress.index+1)+" — "+lvlProgress.level.name,
      current: lvlProgress.xpIntoLevel, total: lvlProgress.xpForLevel,
      pct: getLevelProgressPercentage(newTotalXP), isMax: lvlProgress.isMax,
      hint: lvlProgress.isMax ? stampGlyph("trophy",13)+" הגעתם לרמה הגבוהה ביותר!" : "עוד "+getXPToNextLevel(newTotalXP).toLocaleString()+" נקודות לרמה הבאה",
    };
    const steps = [{
      photoUrl: photoUrl || landmarkPhotos[l.id] || null,
      title: "עוד מקום נכבש!",
      subtitle: l.name,
      tag: tierDotHtml(tierForDb(l.difficulty))+tierForDb(l.difficulty).label,
      xp: grant.baseXP,
      sub: bonusLines.length ? bonusLines.join(" · ") : null,
      totalLine: grant.bonuses.length ? "סה\"כ +"+grant.totalGranted.toLocaleString()+" נקודות" : null,
      region: regionInfo,
      progress: levelField,
      confetti: true,
      haptic: "success",
    }];
    if(isWaterSite(l)) steps.push(waterReportStep(l));
    newBadges.forEach(b=> steps.push({
      stampId: b.id, metal: badgeMetal(b.id),
      title: "חותמת חדשה", subtitle: b.label,
      confetti: false, haptic: "milestone",
    }));
    if(leveledUpTo){
      steps.push({
        levelIndex: newLevelIndex,
        title: "עליתם רמה!",
        subtitle: "רמה "+(newLevelIndex+1),
        tag: leveledUpTo.name,
        confetti: true,
        haptic: "milestone",
      });
    }
    // Next Adventure - הצעת המשך מיידית מהיעד שזה עתה נכבש, לא מהמיקום החי (עובד גם ב-demo mode)
    const visitedIds = new Set(myVisits.map(v=>v.landmark_id));
    let nextPlace = null, nextDist = Infinity;
    LANDMARKS.forEach(cand=>{
      if(visitedIds.has(cand.id) || cand.id===l.id) return;
      const d = haversine(l.lat,l.lon,cand.lat,cand.lon);
      if(d<=15 && d<nextDist){ nextDist=d; nextPlace=cand; }
    });
    // §6 - צ׳ק-אין תמיד נגמר ביעד הבא, אף פעם לא ב-dead end. אם אין מקום קרוב (עד 15 ק"מ),
    // נופלים להמלצה האישית במקום לסיים ב"געו כדי להמשיך".
    let nextStep = nextPlace
      ? { place: nextPlace, title:"כבר באזור? יש עוד מקום קרוב",
          sub: nextPlace.name+" · כ-"+estimateDriveMinutes(nextDist)+" דק' נסיעה" }
      : null;
    if(!nextStep){
      const rec = recommendDestination({ excludeId: l.id });
      if(rec) nextStep = { place: rec.landmark, title:"היעד הבא שלכם",
        sub: rec.landmark.name + (rec.reasons.length ? " · "+rec.reasons[0] : "") };
    }
    if(nextStep){
      const np = nextStep.place;
      steps.push({
        icon:"compass",
        title: nextStep.title,
        sub: nextStep.sub,
        actions: [
          { label:"קחו אותי לשם", primary:true, onClick:()=> goToDestination(np.id) },
          { label:"שמור לפעם הבאה", onClick:()=>{ if(!myWishlist.includes(np.id)) toggleWishlist(np.id).then(()=>renderProfile()); } },
        ],
      });
    }
    celebrate(steps);
    justCheckedInId = l.id;
    loadVisitCounts().then(()=>{
      renderMap();
      setTimeout(()=>{ justCheckedInId=null; }, 1200);
    });
    renderProfile(); renderBoard(); renderFeed();
  }catch(err){
    console.error(err);
    track("checkin_failed", { landmark_id:l.id, reason:"network" });
    toast("לא הצלחנו לשמור את הצ'ק-אין. "+friendlyError(err, "נסו שוב בעוד רגע."));
  }finally{
    checkinInFlight = false;
    if(btn){ btn.disabled=false; btn.textContent="אשר צ'ק-אין"; }
  }
}

// תמונה+ביקורת אחרי כיבוש (לא רק בזמן ה-checkin עצמו) - אותו רכיב-תמונה/עיבוד בדיוק כמו
// ב-startCheckin (input+FileReader+canvas-resize ל-320px/jpeg 0.7), רק שכאן זו עריכה ל-
// שורת visits קיימת (update) ולא יצירה חדשה (insert) - אין GPS/נקודות/חגיגה, זו רק
// מטא-דאטה. reviewSheet נפתח מ-openDetail כשיש visitedEntry.
let activeReviewPhoto = null, reviewTargetLandmark = null, reviewTargetVisit = null;
function openReviewSheet(l, visitedEntry){
  reviewTargetLandmark = l; reviewTargetVisit = visitedEntry; activeReviewPhoto = null;
  $("reviewSheetTitle").textContent = l.name;
  $("reviewNoteText").value = visitedEntry.note || "";
  const drop = $("reviewPhotoDrop"), preview = $("reviewPhotoPreview");
  if(visitedEntry.photo_url){
    preview.src = visitedEntry.photo_url; preview.classList.remove("hidden");
    drop.innerHTML = uiIcon("camera",17)+" החליפו תמונה"; drop.classList.remove("hidden");
  } else {
    preview.classList.add("hidden");
    drop.innerHTML = uiIcon("camera",17)+" הוסיפו תמונה מהמקום"; drop.classList.remove("hidden");
  }
  $("saveReviewBtn").disabled = false; $("saveReviewBtn").textContent = "שמירה";
  openSheet("reviewSheet","reviewScrim");
  drop.onclick = ()=> $("reviewPhotoInput").click();
  $("reviewPhotoInput").value = "";
  $("reviewPhotoInput").onchange = e=>{
    const file = e.target.files[0]; if(!file) return;
    const reader = new FileReader();
    reader.onload = ev=>{
      const img = new Image();
      img.onload = ()=>{
        const maxW=320, scale=Math.min(1,maxW/img.width);
        const c = document.createElement("canvas");
        c.width = img.width*scale; c.height = img.height*scale;
        c.getContext("2d").drawImage(img,0,0,c.width,c.height);
        c.toBlob(blob=>{
          activeReviewPhoto = { blob, dataUrl: c.toDataURL("image/jpeg",0.7) };
          preview.src = activeReviewPhoto.dataUrl;
          preview.classList.remove("hidden");
          drop.innerHTML = uiIcon("camera",17)+" החליפו תמונה";
        }, "image/jpeg", 0.7);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };
}
async function saveReview(){
  const l = reviewTargetLandmark, visitedEntry = reviewTargetVisit;
  if(!l || !visitedEntry) return;
  const btn = $("saveReviewBtn"); btn.disabled = true; btn.textContent = "שומר...";
  try{
    let photoUrl = visitedEntry.photo_url || null;
    let isNewPhoto = false;
    if(activeReviewPhoto){
      const path = `${session.user.id}/${l.id}-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage.from("checkin-photos").upload(path, activeReviewPhoto.blob, { contentType:"image/jpeg" });
      if(upErr) throw upErr;
      photoUrl = supabase.storage.from("checkin-photos").getPublicUrl(path).data.publicUrl;
      isNewPhoto = true;
    }
    const note = ($("reviewNoteText").value || "").trim().slice(0,300) || null;
    const { error } = await supabase.from("visits").update({ photo_url: photoUrl, note }).eq("id", visitedEntry.id);
    if(error) throw error;
    visitedEntry.photo_url = photoUrl; visitedEntry.note = note;
    if(photoUrl) landmarkPhotos[l.id] = photoUrl;
    if(isNewPhoto) await addLandmarkPhoto(l.id, photoUrl);
    closeSheet("reviewSheet","reviewScrim");
    toast("הביקורת נשמרה, תודה!");
    renderProfile(); renderFeed();
    if(isNewPhoto) renderPhotoGallery(l.id);
  }catch(err){
    console.error(err);
    toast("לא הצלחנו לשמור את הביקורת. "+friendlyError(err, "נסו שוב."));
  }finally{
    btn.disabled = false; btn.textContent = "שמירה";
  }
}

let flushingQueue = false;
const queueKey = i=> [i.uid||"", i.landmarkId, i.ts||""].join("|");
async function flushPendingQueue(){
  if(flushingQueue) return;   // online + boot יכולים לקרוא במקביל; שרת אידמפוטנטי, אבל אין סיבה להכפיל עבודה
  const startQueue = loadPendingQueue();
  if(!startQueue.length || !navigator.onLine || !session) return;
  flushingQueue = true;
  // התור נשמר במכשיר; במכשיר משותף לא מסנכרנים צ'ק-אין של משתמש אחר בשם המשתמש המחובר עכשיו
  const mine = startQueue.filter(i=> !i.uid || i.uid===session.user.id);
  const handled = new Set();      // פריטים שסונכרנו או נדחו סופית - רק אותם מסירים מהתור
  const updated = new Map();      // פריטים שנשארים עם מונה ניסיונות מעודכן
  let dropped = 0, synced = 0;
  try{
    for(const item of mine){
      try{
        const l = lmById[item.landmarkId];
        if(!l || typeof item.lat!=="number" || typeof item.lon!=="number"){
          // פריט מגרסה ישנה (נשמר בלי מיקום מאומת) / יעד שנמחק - השרת לא יכול לאמת אותו
          dropped++; handled.add(queueKey(item));
          if(l) toast("צ'ק-אין אופליין ישן ב"+escapeHtml(l.name)+" לא נשמר כי אין בו מיקום מאומת");
          continue;
        }
        let photoUrl = null;
        if(item.dataUrl){
          try{
            const blob = await (await fetch(item.dataUrl)).blob();
            const path = `${session.user.id}/${item.landmarkId}-${Date.now()}.jpg`;
            const { error: upErr } = await supabase.storage.from("checkin-photos").upload(path, blob, { contentType:"image/jpeg" });
            if(upErr) throw upErr;
            photoUrl = supabase.storage.from("checkin-photos").getPublicUrl(path).data.publicUrl;
          }catch(e){
            // כשל זמני בהעלאה: מנסים את כל הפריט שוב בסנכרון הבא (עד 3 פעמים), ורק אז בלי התמונה
            const tries = (item.photoTries||0)+1;
            if(tries<3){ updated.set(queueKey(item), Object.assign({}, item, { photoTries:tries })); continue; }
          }
        }
        const { data: res, error } = await supabase.rpc("checkin_landmark", {
          p_landmark_id:item.landmarkId, p_lat:item.lat, p_lon:item.lon, p_accuracy:item.accuracy ?? null,
          p_photo_url:photoUrl, p_note:item.note||null, p_client_ts:item.ts||null,
        });
        if(error) throw error;
        if(!res || !res.ok){
          if(res && CHECKIN_PERMANENT_ERRORS.has(res.error)){
            dropped++; handled.add(queueKey(item));
            track("checkin_failed", { landmark_id:item.landmarkId, reason:res.error, offline:true });
            toast("צ'ק-אין אופליין ב"+escapeHtml(l.name)+" לא אושר: "+checkinErrorMessage(res.error));
          }
          continue;   // rate_limited / not_authenticated - נשאר בתור לפעם הבאה
        }
        synced++; handled.add(queueKey(item));
        myVisits = myVisits.filter(v=>!(v.pending && v.landmark_id===item.landmarkId));
        toast("סונכרן צ'ק-אין: "+escapeHtml(l.name));
      }catch(err){ /* נשאר בתור */ }
    }
  } finally {
    // קוראים את התור מחדש: צ'ק-אין שנשמר אופליין בזמן הסנכרון לא ייעלם
    savePendingQueue(loadPendingQueue().filter(i=> !handled.has(queueKey(i))).map(i=> updated.get(queueKey(i)) || i));
    flushingQueue = false;
  }
  if(synced || dropped){
    await loadMyVisits().catch(()=>{}); await loadMyConquestsAndBonuses();
    loadVisitCounts().then(renderMap);
    refreshHeader(); renderProfile(); renderBoard(); renderFeed();
  }
}

/* ============ BADGES / STREAK ============ */
function unlockedBadges(){ return BADGES.filter(b=>b.current(myVisits)>=b.target(myVisits)); }
function checkNewBadges(){
  const now = unlockedBadges();
  const newOnes = now.filter(b=>!prevBadgeSet.has(b.id));
  prevBadgeSet = new Set(now.map(b=>b.id));
  // מסומנות כ"חדשות" עד הפעם הראשונה שמסך-החותמות מצייר אותן (renderAchievementsPanel
  // מנקה את הסט), כדי שאנימציית ההטבעה תרוץ כשרואים אותן - לא בזמן שהמסך סגור.
  newOnes.forEach(b=> freshStamps.add(b.id));
  // התאריך מגיע מה-DB רק בטעינה הבאה; בינתיים מציגים את הזמן האמיתי של עכשיו
  newOnes.forEach(b=>{ if(!myBadgeDates[b.id]) myBadgeDates[b.id] = new Date().toISOString(); });
  return newOnes;
}
function isoWeekKey(d){
  const date = new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
  const day = (date.getUTCDay()+6)%7;
  date.setUTCDate(date.getUTCDate()-day+3);
  const firstThu = new Date(Date.UTC(date.getUTCFullYear(),0,4));
  const week = 1+Math.round(((date-firstThu)/86400000-3+((firstThu.getUTCDay()+6)%7))/7);
  return date.getUTCFullYear()+"-W"+week;
}
function streakFromVisits(visits){
  if(!visits.length) return 0;
  const weeks = new Set(visits.map(v=>isoWeekKey(new Date(v.visited_at))));
  let cursor = new Date(), streak=0;
  while(weeks.has(isoWeekKey(cursor))){ streak++; cursor.setDate(cursor.getDate()-7); }
  return streak;
}
function computeStreak(){ return streakFromVisits(myVisits); }

// Gamification Overhaul - טעינת שתי הטבלאות החדשות + totalXP() - מקור-האמת היחיד ל-XP-כולל
// בכל האפליקציה (header/פרופיל/כרטיס-שיתוף/ליברבורד). מחליף את totalPoints() הישן (סכום
// visits.points_awarded), שהיה מערבב נתונים היסטוריים בסולם-הישן עם נתונים חדשים בסולם-החדש.
let myConquests = [];   // שורות landmark_conquests של המשתמש הנוכחי
let myBonusGrants = []; // שורות xp_bonus_grants של המשתמש הנוכחי
async function loadMyConquestsAndBonuses(){
  // כשל טעינה (רשת חלשה / טוקן שפג) משאיר את המצב הקודם במקום לאפס אותו: XP שמוצג כ-0
  // אחרי צ'ק-אין מוצלח גרוע מנתון שלא התעדכן. האיפוס מתבצע רק בהתנתקות (bootUserData).
  const uid = session.user.id;
  const [conq, bon, badges] = await Promise.all([
    supabase.from("landmark_conquests").select("*").eq("user_id", uid).then(r=>r, e=>({ error:e })),
    supabase.from("xp_bonus_grants").select("*").eq("user_id", uid).then(r=>r, e=>({ error:e })),
    // תאריכי-הזכייה בחותמות. הנעילה עצמה מחושבת תמיד מ-myVisits (unlockedBadges), אז אם
    // הטבלה חסרה החותמות עדיין נכונות - רק בלי תאריך ובלי "הושגו לאחרונה".
    supabase.from("user_badges").select("badge_id,unlocked_at").eq("user_id", uid).then(r=>r, e=>({ error:e })),
  ]);
  if(!conq.error) myConquests = conq.data || [];
  if(!bon.error) myBonusGrants = bon.data || [];
  if(!badges.error) myBadgeDates = Object.fromEntries((badges.data||[]).map(r=>[r.badge_id, r.unlocked_at]));
}
function totalXP(){
  return myConquests.reduce((s,c)=>s+(c.xp_awarded||0),0) + myBonusGrants.reduce((s,b)=>s+(b.xp_awarded||0),0);
}

/* ============ HEADER ============ */
function refreshHeader(){
  $("headerPoints").classList.toggle("hidden", !session);
  $("headerLoginBtn").classList.toggle("hidden", !!session);
  $("notifBellBtn").classList.toggle("hidden", !session);
  if(session){
    $("pointsVal").textContent = totalXP().toLocaleString();
    $("streakVal").textContent = computeStreak();
  }
  // בכוונה לא מציגים "0%"/"0 מתוך" למשתמש שעוד לא ביקר בשום מקום - נשאר רק ה-welcome-banner
  // החיובי (renderProfile). ה-badge הזה מופיע רק אחרי הביקור הראשון.
  const pct = (session && LANDMARKS.length && myVisits.length>0) ? Math.round(myVisits.length/LANDMARKS.length*100) : null;
  const discEl = $("discoveryPct");
  if(discEl){
    discEl.classList.toggle("hidden", pct==null);
    if(pct!=null) discEl.textContent = `גיליתם ${pct}% מהארץ — ${myVisits.length} מתוך ${LANDMARKS.length} יעדים`;
  }
}

/* ============ PERSONAL MAP / SHARE CARD (canvas) ============ */
const SHARE_LON_MIN=34.2, SHARE_LON_MAX=35.9, SHARE_LAT_MIN=29.45, SHARE_LAT_MAX=33.35;
const SHARE_OUTLINE = [
  [33.09,35.11],[33.15,35.30],[33.25,35.55],[33.32,35.78],[33.13,35.82],
  [32.87,35.78],[32.72,35.75],[32.45,35.65],[32.45,35.60],[32.20,35.58],
  [31.85,35.55],[31.53,35.52],[31.30,35.45],[31.10,35.42],[30.95,35.40],
  [30.60,35.30],[30.20,35.15],[29.90,35.05],[29.55,34.97],[29.50,34.85],
  [29.55,34.70],[30.10,34.45],[30.85,34.35],[31.10,34.28],[31.22,34.24],
  [31.45,34.35],[31.80,34.62],[32.05,34.77],[32.35,34.87],[32.50,34.90],
  [32.60,34.93],[32.83,34.97],[32.93,35.07],[33.02,35.10],[33.09,35.11],
];
function getCssVar(name, fallback){ const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; }
function fitIsraelTransform(w, h, padFrac){
  const pad = Math.min(w,h)*(padFrac==null?0.1:padFrac);
  const availW = w-pad*2, availH = h-pad*2;
  const lonRange = SHARE_LON_MAX-SHARE_LON_MIN, latRange = SHARE_LAT_MAX-SHARE_LAT_MIN;
  const scale = Math.min(availW/lonRange, availH/latRange);
  const mapW = lonRange*scale, mapH = latRange*scale;
  const offX = (w-mapW)/2, offY = (h-mapH)/2;
  return (lat,lon)=> [ offX + (lon-SHARE_LON_MIN)*scale, offY + (SHARE_LAT_MAX-lat)*scale ];
}
function paintIsraelMap(ctx, w, h, { padFrac, landColor, outlineColor, dotVisited, dotOther, waterColor, bgColor } = {}){
  if(bgColor){ ctx.fillStyle = bgColor; ctx.fillRect(0,0,w,h); } else ctx.clearRect(0,0,w,h);
  const project = fitIsraelTransform(w, h, padFrac);
  ctx.beginPath();
  SHARE_OUTLINE.forEach(([la,lo],i)=>{ const [x,y]=project(la,lo); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
  ctx.closePath();
  ctx.fillStyle = landColor || getCssVar("--map-land","#EEE9DA");
  ctx.fill();
  ctx.lineWidth = Math.max(1, w/300);
  ctx.strokeStyle = outlineColor || getCssVar("--map-outline","#C9BF9E");
  ctx.stroke();
  // ערפל לפי אזור - אותה גיאומטריה בדיוק כמו שכבת ה-Fog of War על ה-Leaflet map (Phase 1),
  // מוקרנת דרך אותה fitIsraelTransform - כך שגם כרטיס השיתוף (generateShareCard) מקבל את זה בחינם.
  const hulls = computeRegionHulls();
  Object.keys(REGIONS).forEach(r=>{
    const hull = hulls[r];
    if(!hull || hull.length<3) return;
    const opacity = Math.max(0, 0.18*(1-regionDiscoveryPct(r)));
    if(opacity<=0) return;
    ctx.beginPath();
    hull.forEach(([la,lo],i)=>{ const [x,y]=project(la,lo); if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y); });
    ctx.closePath();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = "#8a9187";
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  const visitedSet = new Set(myVisits.map(v=>v.landmark_id));
  const r = Math.max(2, w/130);
  LANDMARKS.forEach(l=>{
    const [x,y] = project(l.lat,l.lon);
    const visited = visitedSet.has(l.id);
    ctx.beginPath();
    ctx.arc(x,y, visited?r*1.5:r*0.75, 0, Math.PI*2);
    ctx.globalAlpha = visited?1:0.4;
    ctx.fillStyle = visited ? (dotVisited || getCssVar("--accent-strong","#145C3C")) : (dotOther || outlineColor || getCssVar("--map-outline","#C9BF9E"));
    ctx.fill();
    if(visited){ ctx.lineWidth = Math.max(0.6, w/500); ctx.strokeStyle = "#fff"; ctx.stroke(); }
  });
  ctx.globalAlpha = 1;
}
function drawPersonalMap(canvas){
  if(!canvas) return;
  paintIsraelMap(canvas.getContext("2d"), canvas.width, canvas.height, {});
}
// Gamification Overhaul, Phase 6 - שם אבן-הדרך הנוכחית באזור, לפי 25/50/75/100% (מפרש
// נפרד מ-3 דרגות-התג הקיימות ב-BADGES, שם 25/60/100 - כדי לא לבלבל בין "תג שנפתח" לבין
// "תווית-התקדמות בפרופיל", ראו plan). null אם עוד לא הגיעו ל-25%.
// אותה שפת-חותמות בדיוק כמו region tier badges (regionTierBadges) - גליף+צבע-דרגה,
// לא אימוג'י. שני הצרכנים (שורת התקדמות-אזור ושורת-בונוס בחגיגת ה-Check-in) מציגים
// HTML, אז מותר להטביע כאן span צבוע במקום טקסט בלבד.
function regionMilestoneLabel(pct, r){
  const metalIcon = m=>'<span class="milestone-ic" style="color:var(--metal-'+m+')">'+stampGlyph("seal",13)+'</span>';
  if(pct>=100) return uiIcon("trophy",13)+" אלוף "+REGION_THE[r];
  if(pct>=75) return metalIcon("gold")+" מומחה "+REGION_THE[r];
  if(pct>=50) return metalIcon("silver")+" חוקר "+REGION_THE[r];
  if(pct>=25) return metalIcon("bronze")+" מגלה "+REGION_THE[r];
  return null;
}
// "עוד 446 להשלמת צפון" מרתיע ולא עוזר לתכנן טיול. מציגים את התחנה הקרובה בדרך.
const PROGRESS_STEPS = [1,5,10,25,50,100,150,200,300,400,500,750,1000];
function nextStepText(done, total, wholeName){
  if(done>=total) return "";
  if(done===0) return "היעד הראשון מחכה לכם";
  const step = PROGRESS_STEPS.find(n=>n>done);
  const goal = step && step<total ? step : total, left = goal-done;
  const more = left===1 ? "עוד יעד אחד" : `עוד ${left} יעדים`;
  return goal===total ? `${more} להשלמת ${wholeName}` : `${more} ותגיעו ל-${goal}`;
}
function renderRegionProgress(){
  const el = $("regionProgressList");
  if(!el) return;
  el.innerHTML = Object.keys(REGIONS).map(r=>{
    const total = regionCount(r), done = regionVisited(myVisits, r);
    const pct = total ? Math.round(done/total*100) : 0;
    const milestone = regionMilestoneLabel(pct, r);
    const next = nextStepText(done, total, REGIONS[r]);
    const nudge = next ? `<div class="region-row-nudge">${next}</div>` : "";
    return `<div class="region-row" data-region="${r}">
      <div class="region-row-head"><span class="name">${REGIONS[r]}</span><span class="count">${done} מתוך ${total} · ${pct}%</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      ${milestone ? `<div class="region-row-milestone">${milestone}</div>` : ""}
      ${nudge}
    </div>`;
  }).join("");
  el.querySelectorAll(".region-row").forEach(row=> makeCardActivatable(row, ()=> openRegionSheet(row.dataset.region)));
}
function renderPlaceListSheet(title, list, subtitle){
  $("regionSheetTitle").textContent = title;
  const visitedIds = new Set(myVisits.map(v=>v.landmark_id));
  const subtitleHtml = subtitle ? `<p class="region-sheet-subtitle">${escapeHtml(subtitle)}</p>` : "";
  const visited = list.filter(l=>visitedIds.has(l.id)), remaining = list.filter(l=>!visitedIds.has(l.id));
  // מאות שורות "מקום שעוד לא גילית" שלא מגיבות ללחיצה לא עוזרות לאף אחד - את מה שנותר מראים במפה
  const visitedHtml = visited.map(l=>{
    const cat = CATEGORIES[l.category];
    const photoUrl = landmarkPhotos[l.id];
    const thumb = photoUrl ? `<img src="${safeUrl(photoUrl)}" loading="lazy" decoding="async" alt="${escapeHtml(l.name)}">` : catIconSvg(cat.icon,20);
    return `<div class="region-place-row visited" data-goto="${l.id}" role="button" tabindex="0" aria-label="${l.name}"><div class="thumb">${thumb}</div><div class="info"><div class="name">${l.name}</div><div class="sub">${tierDotHtml(tierForDb(l.difficulty))}${tierForDb(l.difficulty).label} · ${cat.label}</div></div></div>`;
  }).join("");
  const remainingText = remaining.length===1 ? "הצג במפה את היעד שנותר" : `הצג במפה את ${remaining.length} היעדים שנותרו`;
  $("regionSheetBody").innerHTML = subtitleHtml
    + (visited.length ? `<div class="stamp-section-head">כבשתם כאן ${visited.length===1 ? "יעד אחד" : visited.length+" יעדים"}</div>` + visitedHtml
        : '<div class="friends-empty">עוד לא כבשתם כאן יעד. הראשון מחכה לכם במפה.</div>')
    + (remaining.length ? `<button type="button" class="btn btn-primary btn-block show-more" id="regionRemainingBtn">${remainingText}</button>` : "");
  if(remaining.length) $("regionRemainingBtn").onclick = ()=>{ closeSheet("regionSheet","regionScrim"); showPlacesOnMap(remaining, title); };
  $("regionSheetBody").querySelectorAll("[data-goto]").forEach(elm=>{
    const go = ()=>{ closeSheet("regionSheet","regionScrim"); goToDestination(elm.dataset.goto); };
    elm.onclick = go;
    elm.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
  });
  openSheet("regionSheet","regionScrim");
}
function openRegionSheet(r){
  renderPlaceListSheet(REGIONS[r], LANDMARKS.filter(l=>l.region===r));
}
function renderCollections(){
  const el = $("collectionGrid");
  if(!el) return;
  // מיון לפי "כמה קרוב להשלמה" - האוסף שנשאר בו הכי מעט עולה למעלה, כי זה ה-open loop
  // שהכי סביר שיגרום ליציאה לטיול הבא (§10). אוספים שהושלמו יורדים לסוף.
  const rows = COLLECTIONS.map(c=>{
    const { done, total } = collectionProgress(c);
    return { c, done, total, left: total-done, pct: total ? Math.round(done/total*100) : 0 };
  }).filter(r=> r.total>0)
    .sort((a,b)=>{
      const aDone = a.left===0, bDone = b.left===0;
      if(aDone!==bDone) return aDone ? 1 : -1;
      if(a.done===0 && b.done>0) return 1;
      if(b.done===0 && a.done>0) return -1;
      return a.left-b.left;
    });
  const COLLECTIONS_LIMIT = 3;
  el.innerHTML = rows.slice(0, shownCount("collections", rows.length, COLLECTIONS_LIMIT)).map(r=>{
    const left = r.left===0
      ? "הושלם!"
      : (r.done===0 ? `${r.total} מקומות באוסף` : nextStepText(r.done, r.total, "האוסף"));
    return `<div class="collection-card${r.left===0?" done":""}" data-id="${r.c.id}" role="button" tabindex="0">
      <div class="collection-icon">${collectionIconHtml(r.c, 22)}</div>
      <div class="collection-body">
        <div class="collection-title">${r.c.label}</div>
        <div class="collection-left">${left}</div>
        <div class="collection-bar"><i style="width:${r.pct}%"></i></div>
      </div>
      <div class="collection-count">${r.done}/${r.total}</div>
    </div>`;
  }).join("") + moreBtnHtml("collections", rows.length, COLLECTIONS_LIMIT, "האוספים");
  wireMoreBtn(el, "collections", renderCollections);
  el.querySelectorAll("[data-id]").forEach(elm=>{
    const go = ()=> navigate("#/collection/"+elm.dataset.id);
    elm.onclick = go;
    elm.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); go(); } };
  });
}
function openCollectionSheet(id){
  const c = COLLECTIONS.find(x=>x.id===id); if(!c) return;
  const { done, total } = collectionProgress(c);
  track("collection_progressed", { collection: id, done, total });
  const subtitle = (c.description||"")+"  ·  "+done+"/"+total+" הושלמו";
  // הכותרת מוצגת כ-textContent (לא innerHTML) - כמו openRegionSheet, בלי אייקון בכותרת
  // עצמה; האייקון כבר מופיע על כרטיס האוסף שהוביל לכאן.
  renderPlaceListSheet(c.label, collectionLandmarks(c), subtitle);
}
async function generateShareCard(){
  const W=1080, H=1600;
  const canvas = document.createElement("canvas");
  canvas.width=W; canvas.height=H;
  const ctx = canvas.getContext("2d");
  const bg = getCssVar("--bg","#F7F5EF"), surface = getCssVar("--surface","#FFFFFF"), text = getCssVar("--text","#202622"), muted = getCssVar("--text-muted","#6F7772"), accent = getCssVar("--accent-strong","#145C3C"), teal = getCssVar("--teal","#2D838C");
  ctx.fillStyle = bg; ctx.fillRect(0,0,W,H);
  ctx.textAlign = "center";
  ctx.fillStyle = text; ctx.font = "700 84px Karantina, 'IBM Plex Sans Hebrew', sans-serif";
  ctx.fillText("מגלים", W/2, 130);
  ctx.fillStyle = muted; ctx.font = "400 32px 'IBM Plex Sans Hebrew', sans-serif";
  ctx.fillText("המסע של "+(myProfile?myProfile.name:"מטייל/ת"), W/2, 185);
  const pct = LANDMARKS.length ? Math.round(myVisits.length/LANDMARKS.length*100) : 0;
  ctx.fillStyle = accent; ctx.font = "700 150px Karantina, 'IBM Plex Sans Hebrew', sans-serif";
  ctx.fillText("גיליתי "+pct+"% 🇮🇱", W/2, 350);
  ctx.save();
  ctx.translate(80, 420);
  paintIsraelMap(ctx, W-160, 950, { padFrac:0.06 });
  ctx.restore();
  ctx.fillStyle = surface; ctx.fillRect(60, 1400, W-120, 150);
  ctx.fillStyle = text; ctx.font = "800 46px 'IBM Plex Sans Hebrew', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText(myVisits.length+" יעדים כבשתי", W-110, 1465);
  ctx.fillStyle = teal; ctx.font = "700 34px 'IBM Plex Sans Hebrew', sans-serif";
  ctx.fillText(totalXP().toLocaleString()+" נקודות · רצף "+computeStreak()+" שבועות", W-110, 1515);
  ctx.textAlign = "center";
  ctx.fillStyle = muted; ctx.font = "400 28px 'IBM Plex Sans Hebrew', sans-serif";
  ctx.fillText(SITE_HOST, W/2, H-40);
  return new Promise(resolve=> canvas.toBlob(blob=>resolve(blob), "image/png"));
}
async function shareMyMap(){
  const btn = $("shareMapBtn");
  if(btn){ btn.disabled = true; btn.textContent = "מכין תמונה..."; }
  try{
    const blob = await generateShareCard();
    const file = new File([blob], "המסע-שלי-בישראל.png", { type:"image/png" });
    if(navigator.canShare && navigator.canShare({ files:[file] })){
      await navigator.share({ files:[file], title:"מגלים", text:"המסע שלי בישראל 🇮🇱" });
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = "המסע-שלי-בישראל.png";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(url), 4000);
      toast("התמונה הורדה — אפשר לשתף אותה בוואטסאפ או באינסטגרם");
    }
  }catch(err){
    if(err.name!=="AbortError"){ console.error(err); toast("לא הצלחנו להכין את התמונה לשיתוף"); }
  }finally{
    if(btn){ btn.disabled=false; btn.textContent="שתף את המפה שלי"; }
  }
}

/* ============ WISHLIST CONTEXT (Smart Wishlist) ============ */
function currentSeasonKey(){
  const m = new Date().getMonth()+1;
  if(m===12||m<=2) return "winter";
  if(m<=5) return "spring";
  if(m<=8) return "summer";
  return "fall";
}
let wishlistFriendVisits = {};
let wishlistFriendVisitsKey = "";
function loadWishlistFriendVisits(){
  if(!session || !myWishlist.length) return;
  const key = myWishlist.slice().sort().join(",");
  if(key===wishlistFriendVisitsKey) return;
  wishlistFriendVisitsKey = key;
  getFriends().then(friends=>{
    if(!friends.length){ wishlistFriendVisits = {}; return; }
    const friendIds = friends.map(f=>f.userId);
    return supabase.from("visits").select("landmark_id,user_id").in("user_id",friendIds).in("landmark_id",myWishlist).then(({data,error})=>{
      if(error){ console.warn("wishlist friend-visits unavailable:", error.message); return; }
      const counts = {};
      data.forEach(v=>{ counts[v.landmark_id] = (counts[v.landmark_id]||0)+1; });
      wishlistFriendVisits = counts;
      if(profileListTab==="saved") renderProfile();   // רשימת "שמורים" בפרופיל צריכה להציג שורות "חברים ביקרו כאן"
    });
  });
}
function wishlistContextLines(l){
  const lines = [];
  if(userLoc){
    const km = haversine(userLoc.lat,userLoc.lon,l.lat,l.lon);
    lines.push(uiIcon("region",13)+" כ-"+estimateDriveMinutes(km)+" דק' נסיעה ממך");
  }
  const friendCount = wishlistFriendVisits[l.id] || 0;
  if(friendCount>0){
    lines.push(uiIcon("family",13)+" "+friendCount+" "+(friendCount===1?"חבר/ה ביקר/ה":"חברים ביקרו")+" כאן");
  } else if(l.season && l.season===currentSeasonKey()){
    lines.push(uiIcon("leaf",13)+" עונה מומלצת לביקור עכשיו");
  }
  return lines.slice(0,2);
}
/* ============ EDIT PROFILE (App Essentials Phase 0A, Round 1) ============ */
let editPrefs = {};
let editProfileBaseline = "";
function setChipOn(chip, on){ chip.classList.toggle("active", on); chip.setAttribute("aria-pressed", on ? "true" : "false"); }
function editProfileState(){
  const p = editPrefs, sorted = v=> (v||[]).slice().sort();
  return JSON.stringify([$("editNameInput").value.trim(), sorted(p.company), sorted(p.interests), sorted(p.amenities),
    p.difficulty||null, p.duration||null, p.distance||null]);
}
function editProfileDirty(){ return !!editAvatarPhoto || editProfileState()!==editProfileBaseline; }
let editAvatarPhoto = null;
function wireMultiChips(containerId, arrGetter){
  document.querySelectorAll("#"+containerId+" .chip").forEach(chip=>{
    chip.onclick = ()=>{
      const id = chip.dataset.id;
      const arr = arrGetter();
      const idx = arr.indexOf(id);
      if(idx>=0) arr.splice(idx,1); else arr.push(id);
      setChipOn(chip, arr.includes(id));
    };
  });
}
function wireSingleChip(containerId, key){
  document.querySelectorAll("#"+containerId+" .chip").forEach(chip=>{
    chip.onclick = ()=>{
      editPrefs[key] = editPrefs[key]===chip.dataset.id ? null : chip.dataset.id;
      document.querySelectorAll("#"+containerId+" .chip").forEach(c=> setChipOn(c, c.dataset.id===editPrefs[key]));
    };
  });
}
function openEditProfile(){
  if(!session || !myProfile){ toast("צריך להתחבר קודם"); navigate("#/map", false); return; }
  editAvatarPhoto = null;
  editPrefs = JSON.parse(JSON.stringify(myProfile.travel_preferences || {}));
  editPrefs.company = editPrefs.company || [];
  editPrefs.interests = editPrefs.interests || [];
  editPrefs.amenities = editPrefs.amenities || [];
  $("editNameInput").value = myProfile.name || "";
  if(safeUrl(myProfile.avatar_url)) $("editAvatarPreview").innerHTML = `<img src="${safeUrl(myProfile.avatar_url)}" alt="תמונת פרופיל">`;
  else $("editAvatarPreview").innerHTML = `<span id="editAvatarLetter">${escapeHtml((myProfile.name||"א").trim().charAt(0))}</span>`;
  ["prefCompany","prefInterests","prefAmenities"].forEach(id=>{
    const key = id==="prefCompany" ? "company" : id==="prefInterests" ? "interests" : "amenities";
    document.querySelectorAll("#"+id+" .chip").forEach(c=> setChipOn(c, editPrefs[key].includes(c.dataset.id)));
  });
  ["prefDifficulty","prefDuration","prefDistance"].forEach(id=>{
    const key = id==="prefDifficulty" ? "difficulty" : id==="prefDuration" ? "duration" : "distance";
    document.querySelectorAll("#"+id+" .chip").forEach(c=> setChipOn(c, c.dataset.id===editPrefs[key]));
  });
  editProfileBaseline = editProfileState();
  $("editProfileScreen").classList.remove("hidden");
  $("editProfileScreen").scrollTop = 0;
}
async function leaveEditProfile(){
  if(editProfileDirty()){
    const ok = await confirmAction({ title:"לצאת בלי לשמור?", message:"השינויים שעשיתם בפרופיל עוד לא נשמרו.",
      confirmLabel:"יציאה בלי שמירה", cancelLabel:"להמשיך לערוך", destructive:true });
    if(!ok) return;
  }
  closeEditProfile();
}
function closeEditProfile(){
  editAvatarPhoto = null;
  $("editProfileScreen").classList.add("hidden");
  navigate("#/profile");
}
async function saveProfile(){
  const name = $("editNameInput").value.trim();
  if(!name){ toast("נא להזין שם"); return; }
  const btn = $("saveProfileBtn"); btn.disabled = true; btn.textContent = "שומר...";
  try{
    let avatarUrl = myProfile.avatar_url || null;
    if(editAvatarPhoto){
      const path = `${session.user.id}/avatar-${Date.now()}.jpg`;
      const { error: upErr } = await supabase.storage.from("avatars").upload(path, editAvatarPhoto.blob, { contentType:"image/jpeg" });
      if(upErr) throw upErr;
      avatarUrl = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    }
    const { error } = await supabase.from("profiles").update({
      name, avatar_url: avatarUrl, travel_preferences: editPrefs,
    }).eq("id", session.user.id);
    if(error){
      if(/travel_preferences/i.test(error.message||"")){
        const { error: err2 } = await supabase.from("profiles").update({ name, avatar_url: avatarUrl }).eq("id", session.user.id);
        if(err2) throw err2;
        toast("השם והתמונה נשמרו — סגנון הטיולים יישמר אחרי עדכון קרוב");
        myProfile.name = name; myProfile.avatar_url = avatarUrl;
        renderProfile(); closeEditProfile();
        return;
      }
      throw error;
    }
    myProfile.name = name; myProfile.avatar_url = avatarUrl; myProfile.travel_preferences = editPrefs;
    toast("✓ הפרופיל נשמר");
    renderProfile(); closeEditProfile();
  }catch(err){
    console.error(err);
    toast("לא הצלחנו לשמור. נסו שוב.");
  }finally{
    btn.disabled = false; btn.textContent = "שמירה";
  }
}
/* ============ GLOBAL SEARCH + RECENT/HISTORY (per-device localStorage) ============ */
const RECENT_SEARCHES_KEY = "magalim-recent-searches";
const RECENTLY_VIEWED_KEY = "magalim-recently-viewed";
function getRecentSearches(){ try{ return JSON.parse(localStorage.getItem(RECENT_SEARCHES_KEY)||"[]"); }catch(e){ return []; } }
function addRecentSearch(q){
  q = (q||"").trim(); if(!q) return;
  let list = getRecentSearches().filter(x=>x!==q);
  list.unshift(q);
  try{ localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list.slice(0,5))); }catch(e){}
  track("search_used", { query_length: q.length });
}
function getRecentlyViewed(){ try{ return JSON.parse(localStorage.getItem(RECENTLY_VIEWED_KEY)||"[]"); }catch(e){ return []; } }
function addRecentlyViewed(id){
  let list = getRecentlyViewed().filter(x=>x!==id);
  list.unshift(id);
  try{ localStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(list.slice(0,15))); }catch(e){}
}
function searchLandmarks(query){
  const q = query.trim().toLowerCase();
  if(!q) return [];
  return LANDMARKS.filter(l=>{
    const cat = CATEGORIES[l.category];
    return l.name.toLowerCase().includes(q)
      || (REGIONS[l.region]||"").toLowerCase().includes(q)
      || (cat && cat.label.toLowerCase().includes(q));
  }).slice(0,40);
}
function searchMiniCardHtml(l, subLine){
  return placeCardHtml(l, { metaHtml: subLine ? `<div class="sub">${subLine}</div>` : undefined });
}
function wireMiniCardKeydown(container){
  container.querySelectorAll(".mini-card").forEach(card=>{
    card.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); card.onclick && card.onclick(); } };
  });
}
// קיצורים לחיפוש ריק או בלי תוצאות: כל אחד פותח את המפה עם סינון אחד, נקי משאריות קודמות
const SEARCH_SHORTCUTS = [
  { label:"לידי", set:f=>{ f.maxDist = 15; }, near:true },
  { label:"מים", set:f=>{ f.water = true; } },
  { label:"עם ילדים", set:f=>{ f.family = true; } },
  { label:"קל", set:f=>{ f.diffs = ["easy"]; } },
  { label:"עד שעה", set:f=>{ f.duration = "short"; } },
  { label:"מתאים לעגלות", set:f=>{ f.accessible = true; } },
];
function searchShortcutsHtml(title){
  return `<div class="section-head" style="margin-top:0;"><h2>${title}</h2></div>
    <div class="chip-row search-shortcuts">${SEARCH_SHORTCUTS.map((c,i)=>`<button type="button" class="chip" data-shortcut="${i}">${c.label}</button>`).join("")}</div>`;
}
function wireSearchShortcuts(el){
  el.querySelectorAll("[data-shortcut]").forEach(btn=> btn.onclick = ()=>{
    const c = SEARCH_SHORTCUTS[Number(btn.dataset.shortcut)];
    closeSheet("searchSheet","searchScrim");
    if(c.near && !userLoc) $("locateBtn").click();
    filters = defaultFilters();
    c.set(filters);
    navigate("#/map");
    renderMap(); syncFilterUI(); syncQuickChips();
  });
}
function renderSearchDefault(){
  const el = $("searchResults");
  const recent = getRecentSearches();
  const viewed = getRecentlyViewed().map(id=>lmById[id]).filter(Boolean).slice(0,10);
  let html = "";
  if(recent.length){
    html += `<div class="section-head" style="margin-top:0;"><h2>חיפשת לאחרונה</h2></div>
      <div class="chip-row">${recent.map(q=>`<button type="button" class="chip" data-recent-q="${q.replace(/"/g,"&quot;")}">${q}</button>`).join("")}</div>`;
  }
  if(viewed.length){
    html += `<div class="section-head"${recent.length?"":' style="margin-top:0;"'}><h2>נצפו לאחרונה</h2></div>`
      + viewed.map(l=> searchMiniCardHtml(l, REGIONS[l.region])).join("");
  }
  el.innerHTML = html || searchShortcutsHtml("או התחילו מכאן");
  wireSearchShortcuts(el);
  el.querySelectorAll("[data-recent-q]").forEach(chip=> chip.onclick = ()=>{
    $("searchInput").value = chip.dataset.recentQ;
    renderSearchResults(chip.dataset.recentQ);
  });
  el.querySelectorAll(".mini-card").forEach(card=> card.onclick = ()=> openSearchedPlace(card.dataset.id));
  wireMiniCardKeydown(el);
}
function renderSearchResults(query){
  const el = $("searchResults");
  const results = searchLandmarks(query);
  if(!results.length){
    el.innerHTML = '<div class="empty-state">לא מצאנו יעד כזה. נסו שם קצר יותר או אזור.</div>' + searchShortcutsHtml("אולי יתאים לכם");
    wireSearchShortcuts(el);
    return;
  }
  el.innerHTML = results.map(l=> searchMiniCardHtml(l, REGIONS[l.region]+" · "+tierDotHtml(tierForDb(l.difficulty))+tierForDb(l.difficulty).label)).join("");
  el.querySelectorAll(".mini-card").forEach(card=> card.onclick = ()=>{
    addRecentSearch(query);
    openSearchedPlace(card.dataset.id);
  });
  wireMiniCardKeydown(el);
}
function openSearchedPlace(id){
  closeSheet("searchSheet","searchScrim");
  addRecentlyViewed(id);
  showPlaceOnMap(id);
}
function openSearchSheet(){
  $("searchInput").value = "";
  renderSearchDefault();
  openSheet("searchSheet","searchScrim");
  setTimeout(()=> $("searchInput").focus(), 150);
}
/* ============ PROFILE ============ */
function renderProfile(){
  if(!session){ setGuestGate("profile", true); $("navUnreadDot").classList.remove("show"); $("bellUnreadDot").classList.remove("show"); return; }
  setGuestGate("profile", false);
  if(!myProfile) return;
  $("adminLinkBtn").classList.toggle("hidden", !myProfile.is_admin);
  // Gamification Overhaul, Phase 2 - totalXP()/getCurrentLevelProgress() (עקומת-20-הרמות
  // החדשה) מחליפים את totalPoints()/getLevel() (עקומת-6-הרמות הישנה) - יחד, לא בנפרד, כדי
  // לא להציג רמה מוטעית-זמנית תוך כדי מעבר (ראו הערה ב-Phase 1).
  const xp = totalXP();
  const progress = getCurrentLevelProgress(xp);
  const level = progress.level;
  $("avatarLetter").innerHTML = safeUrl(myProfile.avatar_url) ? `<img src="${safeUrl(myProfile.avatar_url)}" alt="">` : escapeHtml(myProfile.name.trim().charAt(0) || "א");
  $("avatarLevelBadge").innerHTML = stampGlyph(levelGlyphName(progress.index), 14);
  $("profName").firstChild.textContent = myProfile.name;
  $("profSub").innerHTML = `<span class="level-chip">${stampGlyph(levelGlyphName(progress.index),14)} ${level.name}</span> · ${myVisits.length===1 ? "יעד אחד נכבש" : myVisits.length+" יעדים נכבשו"}`;
  const levelPct = getLevelProgressPercentage(xp);
  $("progNum").firstChild.textContent = progress.next ? progress.xpIntoLevel.toLocaleString() : xp.toLocaleString();
  $("progNum").querySelector("span").textContent = progress.next ? "/ "+progress.xpForLevel.toLocaleString()+" נקודות" : "נקודות · רמה מקסימלית";
  $("progPct").textContent = levelPct+"%";
  $("progBar").style.width = levelPct+"%";
  $("levelHint").innerHTML = progress.next
    ? `${stampGlyph(levelGlyphName(progress.index+1),14)} עוד ${getXPToNextLevel(xp).toLocaleString()} נקודות לרמת "${progress.next.name}"`
    : `${stampGlyph("trophy",14)} הגעתם לרמה הגבוהה ביותר!`;
  // Gamification Overhaul, Phase 6 - "NEXT LEVEL CTA": מצביע לאותו openTodaySheet() הקיים
  // (המלצה מבוססת בטיחות/העדפות, לא "הכי הרבה XP") - לא מנוע-המלצות חדש. לא מוצג ברמה
  // מקסימלית (אין "רמה הבאה" למצוא-לקראתה).
  $("nextLevelCta").classList.toggle("hidden", progress.isMax);
  $("welcomeBanner").classList.toggle("hidden", myVisits.length>0);
  $("progressSection").classList.toggle("hidden", myVisits.length===0);
  // Gamification Overhaul, Phase 6 - ציר-הסיכום הראשון מציג את אחוז-הגילוי ("ישראל שלי X%",
  // בדיוק כמו הדוגמה במפרט), לא ספירה גולמית של יעדים - הספירה הגולמית עדיין מוצגת ב-profSub
  // ("X יעדים נכבשו") וברשימת "כבשתי" למטה, אז שום מידע לא אבד.
  const discPct = LANDMARKS.length ? Math.round(myVisits.length/LANDMARKS.length*100) : 0;
  const regionsVisited = new Set(myVisits.map(v=>lmById[v.landmark_id]?.region).filter(Boolean));
  $("statRegions").textContent = regionsVisited.size+"/"+Object.keys(REGIONS).length;
  $("statPlaces").textContent = myVisits.length;
  drawPersonalMap($("profileMapCanvas"));
  // Hero metric: אותו נתון-גילוי, עכשיו כטבעת-התקדמות + כותרת ראשית (ולא שורת-טקסט קטנה)
  $("myIsraelPct").textContent = "גילית "+discPct+"% מישראל";
  $("israelRingPct").textContent = discPct+"%";
  const RING_C = 213.6;
  $("israelRing").style.strokeDashoffset = (RING_C*(1-discPct/100)).toFixed(1);
  $("myIsraelSub").textContent = myVisits.length
    ? myVisits.length+" מתוך "+LANDMARKS.length+" מקומות · "+(regionsVisited.size===1 ? "אזור אחד" : regionsVisited.size+" אזורים")
    : "כל צ׳ק-אין פותח עוד פיסה מהמפה";
  renderRegionProgress();
  // רק כש"המסע שלי" על המסך: הציור מסמן חותמות חדשות כ"נראו" (freshStamps.clear), ו-renderProfile
  // רץ גם ברקע (למשל אחרי צ'ק-אין) - אז אנימציית ההטבעה הייתה "נצרכת" בלי שאיש ראה אותה.
  // switchView("profile") קורא ל-renderProfile, כך שהמקטע מתעדכן בכל כניסה למסך.
  if(currentView==="profile") renderAchievementsPanel();
  $("statPoints").textContent = xp.toLocaleString();
  $("statStreak").textContent = computeStreak();
  $("statBadges").textContent = unlockedBadges().length+"/"+visibleBadges().length;
  const listEl = $("profList");
  const PLACES_LIMIT = 5;
  const cutPlaces = arr=> arr.slice(0, shownCount("places", arr.length, PLACES_LIMIT));
  const morePlaces = arr=> moreBtnHtml("places", arr.length, PLACES_LIMIT, "המקומות");
  if(profileListTab==="visited"){
    if(!myVisits.length){
      listEl.innerHTML = emptyStateHtml({ icon: uiIcon("compass",26), title: "עוד לא כבשת אף מקום",
        sub: "הטיול הראשון שלך מחכה ממש מעבר לפינה.", ctaId: "emptyVisitedCta", ctaLabel: "גלו מקומות" });
      $("emptyVisitedCta").onclick = ()=> navigate("#/map");
    } else {
      const visitsShown = myVisits.filter(v=>lmById[v.landmark_id]).sort((a,b)=>new Date(b.visited_at)-new Date(a.visited_at));
      listEl.innerHTML = cutPlaces(visitsShown).map(v=>{
        const l = lmById[v.landmark_id];
        const cat = CATEGORIES[l.category];
        const thumb = safeUrl(v.photo_url) ? `<img src="${safeUrl(v.photo_url)}" loading="lazy" alt="תמונה מהצ'ק-אין ב${escapeHtml(l.name)}">` : photoFallbackHtml(l,30);
        return placeCardHtml(l, {
          thumb,
          metaHtml: `<div class="sub">${new Date(v.visited_at).toLocaleDateString('he-IL')}${v.pending?' · ממתין לסנכרון':''}</div>`,
          points: v.points_awarded, done: true,
        });
      }).join("") + morePlaces(visitsShown);
    }
  } else if(profileListTab==="saved"){
    if(!myWishlist.length){
      listEl.innerHTML = emptyStateHtml({ icon: uiIcon("heart",26), title: "עוד לא שמרתם מקומות",
        sub: "סמנו בלב כל מקום שתרצו להגיע אליו, והוא יחכה לכם כאן.", ctaId:"savedEmptyCta", ctaLabel:"גלו מקומות" });
      $("savedEmptyCta").onclick = ()=> navigate("#/home");
    } else {
      loadWishlistFriendVisits();
      const wishes = myWishlist.filter(id=>lmById[id]);
      const sorted = userLoc
        ? wishes.sort((a,b)=>{
            const la=lmById[a], lb=lmById[b]; if(!la||!lb) return 0;
            return haversine(userLoc.lat,userLoc.lon,la.lat,la.lon) - haversine(userLoc.lat,userLoc.lon,lb.lat,lb.lon);
          })
        : wishes;
      listEl.innerHTML = cutPlaces(sorted).map(id=>{
        const l = lmById[id]; if(!l) return "";
        const ctx = wishlistContextLines(l).map(t=>`<div class="wishlist-context">${t}</div>`).join("");
        return placeCardHtml(l, { extra: ctx });
      }).join("") + morePlaces(sorted);
    }
  } else {
    const recentlyViewed = getRecentlyViewed().map(id=>lmById[id]).filter(Boolean);
    if(!recentlyViewed.length){
      listEl.innerHTML = emptyStateHtml({ icon: uiIcon("duration",26), title: "עדיין אין היסטוריה",
        sub: "מקומות שתצפו בהם יופיעו כאן.", ctaId: "emptyHistoryCta", ctaLabel: "גלו מקומות" });
      $("emptyHistoryCta").onclick = ()=> navigate("#/map");
    } else {
      listEl.innerHTML = cutPlaces(recentlyViewed).map(l=> placeCardHtml(l)).join("") + morePlaces(recentlyViewed);
    }
  }
  listEl.querySelectorAll(".mini-card").forEach(el=>el.onclick=()=>goToDestination(el.dataset.id));
  wireMiniCardKeydown(listEl);
  wireMoreBtn(listEl, "places", renderProfile);
  renderPrivacySection();
  renderNotifications();
}

/* ============ FRIENDSHIPS ============ */
async function sendFriendRequest(addresseeId){
  if(addresseeId === session.user.id) throw new Error("אי אפשר לשלוח בקשת חברות לעצמך");
  const { error } = await supabase.from("friendships").insert({ requester_id: session.user.id, addressee_id: addresseeId });
  if(error) throw error;
}
async function acceptFriendRequest(id){
  const { error } = await supabase.from("friendships").update({ status:"accepted", accepted_at: new Date().toISOString() }).eq("id", id);
  if(error) throw error;
}
async function declineFriendRequest(id){
  const { error } = await supabase.from("friendships").update({ status:"declined" }).eq("id", id);
  if(error) throw error;
}
async function removeFriend(id){
  const { error } = await supabase.from("friendships").delete().eq("id", id);
  if(error) throw error;
}
async function blockUser(otherUserId){
  const mine = session.user.id;
  const { data: existing } = await supabase.from("friendships").select("id")
    .or(`and(requester_id.eq.${mine},addressee_id.eq.${otherUserId}),and(requester_id.eq.${otherUserId},addressee_id.eq.${mine})`)
    .maybeSingle();
  if(existing){
    const { error } = await supabase.from("friendships").update({ status:"blocked" }).eq("id", existing.id);
    if(error) throw error;
  } else {
    const { data, error: insErr } = await supabase.from("friendships").insert({ requester_id:mine, addressee_id:otherUserId }).select().single();
    if(insErr) throw insErr;
    const { error: updErr } = await supabase.from("friendships").update({ status:"blocked" }).eq("id", data.id);
    if(updErr) throw updErr;
  }
}
async function unblockUser(friendshipId){
  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  if(error) throw error;
}
async function getBlockedUsers(){
  const mine = session.user.id;
  const { data, error } = await supabase.from("friendships").select("id,requester_id,addressee_id")
    .eq("status","blocked").or(`requester_id.eq.${mine},addressee_id.eq.${mine}`);
  if(error){ console.warn("friendships feature unavailable:", error.message); return []; }
  return data.map(f=>({ friendshipId:f.id, userId: f.requester_id===mine ? f.addressee_id : f.requester_id }));
}
async function renderBlockedUsers(){
  const el = $("blockedUsersList");
  if(!el) return;
  const blocked = await getBlockedUsers();
  if(!blocked.length){ el.innerHTML = '<div class="friends-empty">אין לך משתמשים חסומים.</div>'; return; }
  const ids = blocked.map(b=>b.userId);
  const { data } = await supabase.from("profiles").select("id,name,avatar_url").in("id", ids);
  const names = {}, avatars = {}; (data||[]).forEach(p=>{ names[p.id]=escapeHtml(p.name); avatars[p.id]=p.avatar_url; });
  el.innerHTML = blocked.map(b=>{
    const name = names[b.userId] || "מטייל/ת";
    return `<div class="friend-row" data-id="${b.friendshipId}">
      <div class="avatar">${avatarInner(name,avatars[b.userId])}</div>
      <div class="friend-name">${name}</div>
      <button class="btn btn-ghost" data-act="unblock">בטל חסימה</button>
    </div>`;
  }).join("");
  el.querySelectorAll(".friend-row").forEach(row=>{
    row.querySelector('[data-act="unblock"]').onclick = async ()=>{ await unblockUser(row.dataset.id); toast("החסימה בוטלה"); renderBlockedUsers(); renderFriends(); };
  });
}
async function getPendingFriendRequests(){
  const { data, error } = await supabase.from("friendships").select("id,requester_id,created_at").eq("addressee_id", session.user.id).eq("status","pending");
  if(error){ console.warn("friendships feature unavailable:", error.message); return []; }
  return data;
}
async function getFriends(){
  const mine = session.user.id;
  const { data, error } = await supabase.from("friendships").select("id,requester_id,addressee_id")
    .eq("status","accepted").or(`requester_id.eq.${mine},addressee_id.eq.${mine}`);
  if(error){ console.warn("friendships feature unavailable:", error.message); return []; }
  return data.map(f=>({ friendshipId:f.id, userId: f.requester_id===mine ? f.addressee_id : f.requester_id }));
}
async function renderFriends(){
  const reqBox = $("friendRequestsBox"), listBox = $("friendsListBox");
  if(!reqBox || !listBox || !session) return;
  getInviteQuota().then(q=>{
    $("inviteQuotaText").textContent = `הזמנות שנותרו: ${q.remaining}`;
    $("inviteQuotaText").classList.remove("hidden");
  }).catch(()=>{});
  const [pending, friends] = await Promise.all([ getPendingFriendRequests(), getFriends() ]);
  const otherIds = [...new Set([...pending.map(p=>p.requester_id), ...friends.map(f=>f.userId)])];
  let names = {}, avatars = {};
  if(otherIds.length){
    const { data } = await supabase.from("profiles").select("id,name,avatar_url").in("id", otherIds);
    (data||[]).forEach(p=>{ names[p.id]=escapeHtml(p.name); avatars[p.id]=p.avatar_url; });
  }
  reqBox.innerHTML = pending.length ? '<div class="section-head"><h2>בקשות חברות</h2></div>' + pending.map(p=>{
    const name = names[p.requester_id] || "מטייל/ת";
    return `<div class="friend-row" data-id="${p.id}">
      <div class="avatar">${avatarInner(name,avatars[p.requester_id])}</div>
      <div class="friend-name">${name}</div>
      <div class="friend-actions">
        <button class="btn btn-primary" data-act="accept">אישור</button>
        <button class="btn btn-ghost" data-act="decline">דחייה</button>
      </div>
    </div>`;
  }).join("") : "";
  reqBox.querySelectorAll(".friend-row").forEach(row=>{
    const id = row.dataset.id;
    row.querySelector('[data-act="accept"]').onclick = async ()=>{ await acceptFriendRequest(id); toast("בקשת החברות אושרה!"); renderBoard(); };
    row.querySelector('[data-act="decline"]').onclick = async ()=>{ await declineFriendRequest(id); renderFriends(); };
  });
  if(!friends.length){
    listBox.innerHTML = '<div class="friends-empty">שלחו קישור הזמנה, ומי שיצטרף יופיע כאן.</div>';
  } else {
    listBox.innerHTML = friends.map(f=>{
      const name = names[f.userId] || "מטייל/ת";
      return `<div class="friend-row" data-id="${f.friendshipId}" data-user="${f.userId}">
        <div class="avatar">${avatarInner(name,avatars[f.userId])}</div>
        <div class="friend-name">${name}</div>
        <button class="icon-btn" data-act="menu" aria-haspopup="dialog" aria-label="אפשרויות עבור ${name}" title="אפשרויות"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>
      </div>`;
    }).join("");
    listBox.querySelectorAll(".friend-row").forEach(row=>{
      row.querySelector('[data-act="menu"]').onclick = ()=>
        openFriendMenu({ friendshipId: row.dataset.id, userId: row.dataset.user, name: row.querySelector(".friend-name").textContent });
    });
  }
}

// דיווח, חסימה והסרה הם פעולות נדירות: כפתור אחד לכל חבר, והסרה וחסימה תמיד עם אישור.
function openFriendMenu(f){
  $("friendMenuTitle").textContent = f.name;
  const act = (id, fn)=>{ $(id).onclick = ()=>{ closeSheet("friendMenuSheet","friendMenuScrim"); fn(); }; };
  act("friendMenuReport", ()=> openReportSheet("דיווח על "+f.name, USER_REPORT_REASONS, async (reason, message)=>{
    const { error } = await supabase.from("user_reports").insert({
      reporter_id: session.user.id, reported_user_id: f.userId, reason, message: message||null,
    });
    if(error) throw error;
  }));
  act("friendMenuBlock", async ()=>{
    const ok = await confirmAction({
      title: "לחסום את "+f.name+"?",
      message: "החסימה תסיר את החברות ביניכם, ותמנע ראיית פעילות ואינטראקציה הדדית.",
      confirmLabel: "חסום", destructive: true,
    });
    if(!ok) return;
    try{ await blockUser(f.userId); toast("המשתמש נחסם"); renderBlockedUsers(); }
    catch(err){ toast(friendlyError(err, "לא הצלחנו לחסום. נסו שוב.")); }
    renderBoard();
  });
  act("friendMenuRemove", async ()=>{
    const ok = await confirmAction({
      title: "להסיר את "+f.name+" מהחברים?",
      message: "החברות ביניכם תבוטל בשני הצדדים. כדי לחזור להיות חברים תצטרכו קישור הזמנה.",
      confirmLabel: "הסר מהחברים", destructive: true,
    });
    if(!ok) return;
    try{ await removeFriend(f.friendshipId); toast("החבר/ה הוסר/ה"); }
    catch(err){ toast(friendlyError(err, "לא הצלחנו להסיר. נסו שוב.")); }
    renderBoard();
  });
  $("friendMenuCancel").onclick = $("friendMenuScrim").onclick = ()=> closeSheet("friendMenuSheet","friendMenuScrim");
  openSheet("friendMenuSheet","friendMenuScrim");
}

/* ============ TRIP PARTNERS (חיפוש שותף לטיול) ============ */
// הצעה = יעד + תאריך אחד. כל משתמש מחובר רואה אותה (שם פרטי + תמונה בלבד, מה-RPC), המפרסם/ת מאשר/ת
// ידנית, ובאישור נוצרת קבוצה רגילה. כל הכתיבה דרך RPC-ים (ראו migrations_trip_partners.sql).
const TRIP_ERRORS = {
  not_authenticated:"צריך להתחבר כדי להמשיך", account_unavailable:"החשבון אינו זמין כרגע",
  landmark_not_found:"היעד לא נמצא", invalid_date:"בחרו תאריך בין היום לחצי השנה הקרובה",
  invalid_count:"בחרו בין 1 ל-10 שותפים", note_too_long:"ההערה ארוכה מדי", message_too_long:"ההודעה ארוכה מדי",
  rate_limited:"יותר מדי פעולות ברצף. נסו שוב מאוחר יותר", too_many_posts:"יש לכם כבר 5 הצעות פעילות",
  duplicate:"כבר פרסמתם הצעה לאותו יעד ולאותו תאריך", post_unavailable:"ההצעה כבר לא זמינה",
  own_post:"זו ההצעה שלכם", too_many_requests:"להצעה הזו כבר יש הרבה בקשות", full:"כל המקומות כבר מלאים",
  not_found:"לא נמצא",
};
function tripErrorText(code){ return TRIP_ERRORS[code] || "משהו השתבש. נסו שוב."; }
function tripDateLabel(d){
  const dt = new Date(d+"T00:00:00");
  return dt.toLocaleDateString("he-IL", { weekday:"long", day:"numeric", month:"numeric" });
}
function tripTodayIso(offsetDays){
  const d = new Date(); d.setDate(d.getDate()+(offsetDays||0));
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
async function fetchTripPosts(landmarkId, limit){
  if(!session) return [];
  const { data, error } = await supabase.rpc("get_trip_posts", { p_landmark_id: landmarkId||null, p_limit: limit||20 });
  if(error) throw error;
  return data||[];
}
function tripCardHtml(p, withPlace){
  const l = lmById[p.landmark_id];
  const name = escapeHtml(p.poster_name||"מטייל/ת");
  const av = safeUrl(p.poster_avatar) ? `<img src="${safeUrl(p.poster_avatar)}" alt="">` : escapeHtml((p.poster_name||"?").charAt(0));
  const spots = p.spots_left===1 ? "מחפש/ת שותף/ה אחד/ת" : "מחפש/ת "+p.spots_left+" שותפים";
  let action;
  if(p.is_mine) action = `<span class="trip-badge">ההצעה שלכם</span>`;
  else if(p.my_request_status==="pending") action = `<span class="trip-badge">הבקשה נשלחה</span><button class="trip-link" data-act="cancel" type="button">ביטול בקשה</button>`;
  else if(p.my_request_status==="accepted") action = `<span class="trip-badge">אושרתם ✓</span>`;
  else if(p.my_request_status==="declined") action = `<span class="trip-badge muted">הפעם לא התאפשר</span>`;
  else action = `<button class="btn btn-primary" data-act="join" type="button">אני רוצה להצטרף</button>`;
  const more = p.is_mine ? "" : `<button class="trip-link" data-act="report" type="button">דיווח</button><button class="trip-link" data-act="block" type="button">חסימה</button>`;
  return `<div class="trip-card" data-post="${escapeHtml(p.id)}">
    <div class="trip-card-top"><div class="trip-avatar">${av}</div>
      <div class="trip-card-main"><div class="trip-card-title">${name} · ${spots}</div>
        <div class="trip-card-sub">${withPlace && l ? escapeHtml(l.name)+" · " : ""}${tripDateLabel(p.trip_date)}</div></div></div>
    ${p.note ? `<p class="trip-card-note">${escapeHtml(p.note)}</p>` : ""}
    <div class="trip-card-actions">${action}${more}</div></div>`;
}
// מחבר את כפתורי הכרטיסים (הצטרפות/ביטול/דיווח/חסימה) בתוך מיכל, ומרענן דרך reload אחרי כל שינוי
function wireTripCards(container, posts, reload){
  container.querySelectorAll(".trip-card").forEach(card=>{
    const p = posts.find(x=>x.id===card.dataset.post);
    if(!p) return;
    const on = (act, fn)=>{ const b = card.querySelector(`[data-act="${act}"]`); if(b) b.onclick = fn; };
    on("join", ()=> openTripJoinSheet(p, reload));
    on("cancel", async ()=>{
      const { data, error } = await supabase.rpc("cancel_trip_request", { p_post_id: p.id });
      if(error || !data || !data.ok){ toast(tripErrorText(data && data.error)); return; }
      toast("הבקשה בוטלה"); reload();
    });
    on("report", ()=>{
      openReportSheet("דיווח על הצעת טיול", USER_REPORT_REASONS, async (reason, message)=>{
        const { error } = await supabase.from("user_reports").insert({
          reporter_id: session.user.id, reported_user_id: p.poster_id, reason,
          message: ("[הצעת טיול] "+(message||"")).trim(),
        });
        if(error) throw error;
      });
    });
    on("block", async ()=>{
      const ok = await confirmAction({ title:"לחסום את "+(p.poster_name||"המשתמש/ת")+"?",
        message:"ההצעות שלו/ה יוסתרו מכם וההצעות שלכם יוסתרו ממנו/ה.", confirmLabel:"חסום", destructive:true });
      if(!ok) return;
      try{ await blockUser(p.poster_id); toast("המשתמש נחסם"); reload(); }
      catch(err){ console.error(err); toast("לא הצלחנו לחסום. נסו שוב."); }
    });
  });
}
async function renderTripPartnersBox(landmarkId){
  const box = $("tripPartnersBox");
  if(!box) return;
  const head = `<div class="trip-box-head"><h3>${uiIcon("family",16)} שותפים לטיול</h3>
    <button class="btn btn-outline" id="tripBoxPostBtn" type="button">מחפשים שותף</button></div>`;
  const wirePost = ()=>{
    const b = $("tripBoxPostBtn");
    if(b) b.onclick = ()=>{
      if(!requireAuth("מחפשים שותפים לטיול?", ()=>openTripPostSheet(landmarkId))) return;
      openTripPostSheet(landmarkId);
    };
  };
  if(!session){
    box.innerHTML = head+`<p class="t-caption" style="margin:0;">רוצים לצאת לכאן עם מישהו? התחברו כדי לראות מי מחפש שותף ליעד הזה.</p>`;
    wirePost();
    return;
  }
  try{
    const posts = await fetchTripPosts(landmarkId, 20);
    if(!box.isConnected) return;
    box.innerHTML = head + (posts.length
      ? posts.map(p=>tripCardHtml(p,false)).join("")
      : `<p class="t-caption" style="margin:0;">עוד אף אחד לא חיפש שותף ליעד הזה. אתם יכולים להיות הראשונים.</p>`);
    wirePost();
    wireTripCards(box, posts, ()=> renderTripPartnersBox(landmarkId));
  }catch(err){
    box.innerHTML = "";
  }
}
// כשאין הצעות: שורה אחת קצרה, לא מצב-ריק מלא - זה מדור משני בתחתית הבית
function homeTripsEmptyHtml(text, ctaId, ctaLabel){
  return `<div class="trips-empty"><p>${text}</p><button class="btn btn-secondary btn-sm" id="${ctaId}" type="button">${ctaLabel}</button></div>`;
}
async function renderHomeTrips(){
  const box = $("homeTrips");
  if(!box) return;
  $("homeTripsManageBtn").classList.toggle("hidden", !session);
  if(!session){
    box.innerHTML = homeTripsEmptyHtml("התחברו כדי לראות מי מחפש שותפים, או לפרסם טיול משלכם.", "homeTripsAuthCta", "התחברות");
    const cta = $("homeTripsAuthCta");
    if(cta) cta.onclick = ()=> requireAuth("מחפשים שותפים לטיול?", renderHomeTrips);
    return;
  }
  try{
    const posts = await fetchTripPosts(null, 6);
    if(!box.isConnected) return;
    if(!posts.length){
      box.innerHTML = homeTripsEmptyHtml("עוד אין הצעות. פרסמו טיול וקבלו בקשות מאנשים שמתאימים לכם.", "homeTripsPostCta", "פרסום הצעה");
      $("homeTripsPostCta").onclick = ()=> openTripPostSheet(null);
      return;
    }
    box.innerHTML = posts.map(p=>tripCardHtml(p,true)).join("")
      + `<button class="btn btn-secondary btn-block" id="homeTripsPostBtn" type="button">+ פרסום הצעה לטיול</button>`;
    $("homeTripsPostBtn").onclick = ()=> openTripPostSheet(null);
    wireTripCards(box, posts, renderHomeTrips);
    box.querySelectorAll(".trip-card-sub").forEach((el,i)=>{
      el.style.cursor = "pointer";
      el.onclick = ()=> goToDestination(posts[i].landmark_id);
    });
  }catch(err){
    box.innerHTML = "";
  }
}

let tripPostCount = 1, tripPostLandmarkId = null;
function setTripPostLandmark(id){
  tripPostLandmarkId = id && lmById[id] ? id : null;
  const l = tripPostLandmarkId ? lmById[tripPostLandmarkId] : null;
  $("tripPostPicked").classList.toggle("hidden", !l);
  $("tripPostSearchBox").classList.toggle("hidden", !!l);
  if(l){
    $("tripPostPickedName").textContent = l.name+" · "+(REGIONS[l.region]||"");
  } else {
    $("tripPostSearch").value = ""; $("tripPostResults").innerHTML = "";
    setTimeout(()=> $("tripPostSearch").focus(), 60);
  }
}
function renderTripPostResults(){
  const q = $("tripPostSearch").value;
  const box = $("tripPostResults");
  if(!q.trim()){ box.innerHTML = ""; return; }
  const list = searchLandmarks(q).slice(0,8);
  box.innerHTML = list.length
    ? list.map(l=>`<button type="button" class="trip-result" role="option" data-id="${escapeHtml(l.id)}">${escapeHtml(l.name)}<small>${escapeHtml(REGIONS[l.region]||"")} · ${escapeHtml((CATEGORIES[l.category]||{}).label||"")}</small></button>`).join("")
    : `<p class="t-caption" style="margin:6px 0 0;">לא נמצא יעד כזה. נסו שם אחר או אזור.</p>`;
  box.querySelectorAll(".trip-result").forEach(b=> b.onclick = ()=> setTripPostLandmark(b.dataset.id));
}
function openTripPostSheet(landmarkId){
  if(!requireAuth("מחפשים שותפים לטיול?", ()=>openTripPostSheet(landmarkId))) return;
  setTripPostLandmark(landmarkId);
  const dateEl = $("tripPostDate");
  dateEl.min = tripTodayIso(0); dateEl.max = tripTodayIso(180);
  if(!dateEl.value || dateEl.value<dateEl.min) dateEl.value = tripTodayIso(7);
  tripPostCount = 1;
  $("tripPostCount").innerHTML = [1,2,3,4,5].map(n=>`<button type="button" class="chip${n===1?" active":""}" data-n="${n}">${n}</button>`).join("");
  $("tripPostCount").querySelectorAll(".chip").forEach(c=> c.onclick = ()=>{
    tripPostCount = Number(c.dataset.n);
    $("tripPostCount").querySelectorAll(".chip").forEach(x=> x.classList.toggle("active", x===c));
  });
  $("tripPostNote").value = "";
  openSheet("tripPostSheet","tripPostScrim");
}
async function submitTripPost(){
  const btn = $("tripPostSubmit");
  const date = $("tripPostDate").value;
  if(!tripPostLandmarkId){ toast("בחרו יעד"); return; }
  if(!date){ toast("בחרו תאריך"); return; }
  btn.disabled = true;
  try{
    const landmarkId = tripPostLandmarkId;
    const { data, error } = await supabase.rpc("create_trip_post", {
      p_landmark_id: landmarkId, p_trip_date: date, p_looking_for: tripPostCount, p_note: $("tripPostNote").value.trim() || null,
    });
    if(error) throw error;
    if(!data || !data.ok){ toast(tripErrorText(data && data.error)); return; }
    track("trip_post_created", { landmark_id: landmarkId });
    closeSheet("tripPostSheet","tripPostScrim");
    toast("✓ ההצעה פורסמה. נעדכן כשמישהו יבקש להצטרף");
    renderHomeTrips(); renderTripPartnersBox(landmarkId);
  }catch(err){
    console.error(err);
    toast(friendlyError(err, "לא הצלחנו לפרסם. נסו שוב."));
  }finally{
    btn.disabled = false;
  }
}
let tripJoinState = null;
function openTripJoinSheet(post, reload){
  if(!requireAuth("רוצים להצטרף לטיול?", ()=>openTripJoinSheet(post, reload))) return;
  tripJoinState = { post, reload };
  const l = lmById[post.landmark_id];
  $("tripJoinSub").textContent = (post.poster_name||"המפרסם/ת")+" יראה את הבקשה ויחליט. "+(l?l.name+" · ":"")+tripDateLabel(post.trip_date);
  $("tripJoinMessage").value = "";
  openSheet("tripJoinSheet","tripJoinScrim");
}
async function submitTripJoin(){
  if(!tripJoinState) return;
  const { post, reload } = tripJoinState;
  const btn = $("tripJoinSubmit"); btn.disabled = true;
  try{
    const { data, error } = await supabase.rpc("request_join_trip", { p_post_id: post.id, p_message: $("tripJoinMessage").value.trim() || null });
    if(error) throw error;
    if(!data || !data.ok){ toast(tripErrorText(data && data.error)); return; }
    track("trip_join_requested", { landmark_id: post.landmark_id });
    closeSheet("tripJoinSheet","tripJoinScrim");
    toast("✓ הבקשה נשלחה");
    if(reload) reload();
  }catch(err){
    console.error(err);
    toast(friendlyError(err, "לא הצלחנו לשלוח. נסו שוב."));
  }finally{
    btn.disabled = false;
  }
}
async function openTripManageSheet(){
  if(!requireAuth("רוצים לנהל הצעות לטיול?", openTripManageSheet)) return;
  openSheet("tripManageSheet","tripManageScrim");
  const body = $("tripManageBody");
  body.innerHTML = `<p class="t-caption">טוענים…</p>`;
  try{
    const { data: posts, error } = await supabase.from("trip_posts")
      .select("id,landmark_id,trip_date,looking_for,status,group_id")
      .eq("user_id", session.user.id).in("status", ["open","closed"]).gte("trip_date", tripTodayIso(0)).order("trip_date");
    if(error) throw error;
    if(!posts.length){
      body.innerHTML = emptyStateHtml({ icon: uiIcon("family",26), title:"עוד לא פרסמתם הצעות",
        sub:"פרסמו הצעה לטיול ספציפי ואנשים יוכלו לבקש להצטרף.", ctaId:"tripManagePostCta", ctaLabel:"פרסום הצעה" });
      $("tripManagePostCta").onclick = ()=> openTripPostSheet(null);
      return;
    }
    const reqLists = await Promise.all(posts.map(async p=>{
      const { data } = await supabase.rpc("get_trip_requests", { p_post_id: p.id });
      return data||[];
    }));
    body.innerHTML = posts.map((p,i)=>{
      const l = lmById[p.landmark_id];
      const reqs = reqLists[i];
      const rows = reqs.map(r=>{
        const av = safeUrl(r.avatar_url) ? `<img src="${safeUrl(r.avatar_url)}" alt="">` : escapeHtml((r.name||"?").charAt(0));
        const act = r.status==="pending"
          ? `<div class="trip-request-actions"><button class="btn btn-primary" data-req="${escapeHtml(r.id)}" data-accept="1" type="button">אישור</button><button class="btn btn-ghost" data-req="${escapeHtml(r.id)}" data-accept="0" type="button">דחייה</button></div>`
          : `<span class="trip-badge">אושר/ה ✓</span>`;
        return `<div class="trip-request"><div class="trip-avatar">${av}</div>
          <div class="trip-card-main"><div class="trip-card-title">${escapeHtml(r.name)}</div>${r.message?`<div class="trip-request-msg">${escapeHtml(r.message)}</div>`:""}</div>${act}</div>`;
      }).join("");
      return `<div class="trip-card" data-post="${escapeHtml(p.id)}">
        <div class="trip-card-title">${l?escapeHtml(l.name):""} · ${tripDateLabel(p.trip_date)}</div>
        <div class="trip-card-sub">${p.status==="closed"?"מלא · ":""}מחפשים ${p.looking_for} ${p.looking_for===1?"שותף/ה":"שותפים"}</div>
        ${rows || `<p class="t-caption" style="margin:8px 0 0;">עוד לא הגיעו בקשות.</p>`}
        <div class="trip-card-actions">
          ${p.group_id?`<button class="btn btn-secondary" data-group type="button">לקבוצה</button>`:""}
          <button class="trip-link" data-cancel-post type="button">ביטול ההצעה</button></div></div>`;
    }).join("");
    body.querySelectorAll("[data-req]").forEach(b=> b.onclick = async ()=>{
      b.disabled = true;
      const { data, error: rpcErr } = await supabase.rpc("respond_trip_request", { p_request_id: b.dataset.req, p_accept: b.dataset.accept==="1" });
      if(rpcErr || !data || !data.ok){ toast(tripErrorText(data && data.error)); b.disabled = false; return; }
      if(data.status==="accepted"){
        toast("✓ אושר/ה. נפתחה קבוצה לתיאום");
        await loadMyGroups(); renderGroupPanel();
      }
      openTripManageSheet(); renderHomeTrips();
    });
    body.querySelectorAll(".trip-card").forEach(card=>{
      const cancel = card.querySelector("[data-cancel-post]");
      if(cancel) cancel.onclick = async ()=>{
        const ok = await confirmAction({ title:"לבטל את ההצעה?", message:"הבקשות הממתינות יבוטלו וההצעה תוסר מהרשימה.", confirmLabel:"ביטול ההצעה", cancelLabel:"חזרה", destructive:true });
        if(!ok) return;
        const { data } = await supabase.rpc("cancel_trip_post", { p_post_id: card.dataset.post });
        if(!data || !data.ok){ toast(tripErrorText(data && data.error)); return; }
        toast("ההצעה בוטלה"); openTripManageSheet(); renderHomeTrips();
      };
      const g = card.querySelector("[data-group]");
      if(g) g.onclick = ()=>{
        const post = posts.find(x=>x.id===card.dataset.post);
        if(post && post.group_id) activeGroupId = post.group_id;
        closeSheet("tripManageSheet","tripManageScrim");
        navigate("#/board"); switchBoardTab("group");
      };
    });
  }catch(err){
    console.error(err);
    body.innerHTML = `<p class="t-caption">${escapeHtml(friendlyError(err, "לא הצלחנו לטעון את ההצעות."))}</p>`;
  }
}
function wireTripPartners(){
  $("closeTripPostSheet").onclick = ()=> closeSheet("tripPostSheet","tripPostScrim");
  $("tripPostScrim").onclick = ()=> closeSheet("tripPostSheet","tripPostScrim");
  $("tripPostSubmit").onclick = submitTripPost;
  $("tripPostSearch").oninput = renderTripPostResults;
  $("tripPostChange").onclick = ()=> setTripPostLandmark(null);
  $("closeTripJoinSheet").onclick = ()=> closeSheet("tripJoinSheet","tripJoinScrim");
  $("tripJoinScrim").onclick = ()=> closeSheet("tripJoinSheet","tripJoinScrim");
  $("tripJoinSubmit").onclick = submitTripJoin;
  $("closeTripManageSheet").onclick = ()=> closeSheet("tripManageSheet","tripManageScrim");
  $("tripManageScrim").onclick = ()=> closeSheet("tripManageSheet","tripManageScrim");
  $("homeTripsManageBtn").onclick = openTripManageSheet;
}

/* ============ NOTIFICATIONS (Phase 9) ============ */
async function getNotifications(){
  const { data, error } = await supabase.from("notifications").select("*").order("created_at",{ascending:false}).limit(30);
  if(error){ console.warn("notifications feature unavailable:", error.message); return []; }
  return data;
}
async function markNotificationRead(id){
  const { error } = await supabase.from("notifications").update({ is_read:true }).eq("id",id);
  if(error) throw error;
}
async function markAllNotificationsRead(){
  if(!session) return;
  await supabase.from("notifications").update({ is_read:true }).eq("user_id",session.user.id).eq("is_read",false);
}
function notificationIcon(type){
  if(type==="friend_request") return uiIcon("family",18);
  if(type==="friend_accepted") return uiIcon("check",18);
  if(type==="circle_joined") return uiIcon("family",18);
  if(type==="new_user") return uiIcon("family",18);
  if(type==="trip_request" || type==="trip_accepted") return uiIcon("family",18);
  if(type==="friend_checkin") return uiIcon("trophy",18);
  if(type==="group_checkin") return uiIcon("trophy",18);
  if(type==="weekly_mystery") return stampGlyph("magnifier",18);
  return uiIcon("flame",18);
}
/* ============ WEB PUSH — התראות מחוץ לאפליקציה ============ */
// ההתראה עצמה תמיד נוצרת כשורה בטבלת notifications (דרך triggers ב-DB בלבד, ראו
// migrations_notifications.sql). ה-Push הוא רק *ערוץ המסירה* של אותה שורה אל מחוץ
// לאפליקציה - ולכן העדפות ההתראות הקיימות (notification_prefs) שולטות כבר גם בו:
// אם ה-trigger לא יצר שורה, אין מה לשלוח, בלי צורך בבדיקה כפולה כאן.
function pushSupported(){
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
// iOS תומך ב-Web Push רק כשהאפליקציה מותקנת למסך הבית (standalone). בטאב Safari רגיל
// PushManager פשוט לא קיים, ואז עדיף להסביר מה לעשות מאשר להציג toggle שלא יכול לעבוד.
function isIosDevice(){
  return /iP(hone|ad|od)/.test(navigator.userAgent);
}
function urlBase64ToUint8Array(base64String){
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for(let i=0; i<raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}
async function getExistingPushSubscription(){
  if(!pushSupported()) return null;
  try{
    const reg = await navigator.serviceWorker.ready;
    return await reg.pushManager.getSubscription();
  }catch(err){
    console.warn("push: getSubscription failed", err);
    return null;
  }
}
async function savePushSubscription(sub){
  const j = sub.toJSON();
  const { error } = await supabase.rpc("save_push_subscription", {
    _endpoint: j.endpoint,
    _p256dh: j.keys.p256dh,
    _auth_key: j.keys.auth,
    _user_agent: navigator.userAgent,
  });
  if(error) throw error;
}
async function enablePush(){
  if(!session){ toast("צריך להתחבר כדי לקבל התראות"); return false; }
  if(!pushSupported()){
    toast(isIosDevice() ? "ב-iPhone צריך קודם להתקין את האפליקציה למסך הבית" : "הדפדפן הזה לא תומך בהתראות");
    return false;
  }
  let perm = Notification.permission;
  if(perm === "default") perm = await Notification.requestPermission();
  if(perm !== "granted"){
    toast("ההרשאה להתראות נחסמה — אפשר לשנות אותה בהגדרות הדפדפן");
    return false;
  }
  try{
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if(!sub){
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
      });
    }
    await savePushSubscription(sub);
    toast("✓ התראות הופעלו למכשיר הזה");
    return true;
  }catch(err){
    console.error("push: subscribe failed", err);
    toast("לא הצלחנו להפעיל התראות במכשיר הזה");
    return false;
  }
}
async function disablePush(){
  try{
    const sub = await getExistingPushSubscription();
    if(sub){
      // מוחקים קודם מה-DB ורק אז מבטלים בדפדפן: בסדר ההפוך ה-endpoint כבר לא יהיה
      // בידינו כדי למחוק את השורה, והשרת ימשיך לשלוח לנקודת-קצה מתה עד שתיגזם.
      await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
      await sub.unsubscribe();
    }
    toast("ההתראות למכשיר הזה כובו");
    return true;
  }catch(err){
    console.error("push: unsubscribe failed", err);
    toast("לא הצלחנו לכבות את ההתראות");
    return false;
  }
}
// ה-endpoint של מנוי יכול להתחלף מעצמו (רוטציה בשירות ה-Push, התקנה מחדש), ואז השורה
// ב-DB מצביעה לנקודת-קצה מתה בלי ששום דבר בממשק ישתנה. שמירה חוזרת בכל התחברות מיישרת.
async function syncPushSubscription(){
  if(!session || !pushSupported() || Notification.permission !== "granted") return;
  const sub = await getExistingPushSubscription();
  if(!sub) return;
  try{ await savePushSubscription(sub); }
  catch(err){ console.warn("push: sync failed", err); }
}
async function refreshPushRow(){
  const statusEl = $("pushStatusText"), toggle = $("pushToggle");
  if(!statusEl || !toggle) return;
  if(!pushSupported()){
    toggle.checked = false;
    toggle.disabled = true;
    statusEl.textContent = isIosDevice()
      ? "ב-iPhone: הקישו על כפתור השיתוף ואז \"הוסף למסך הבית\", ומשם אפשר להפעיל התראות."
      : "הדפדפן הזה לא תומך בהתראות מחוץ לאפליקציה.";
    return;
  }
  if(Notification.permission === "denied"){
    toggle.checked = false;
    toggle.disabled = true;
    statusEl.textContent = "ההרשאה חסומה בהגדרות הדפדפן עבור האתר הזה.";
    return;
  }
  const sub = await getExistingPushSubscription();
  toggle.disabled = false;
  toggle.checked = Boolean(sub) && Notification.permission === "granted";
  statusEl.textContent = toggle.checked
    ? "מקבלים התראות על המכשיר הזה גם כשהאפליקציה סגורה."
    : "הפעילו כדי לקבל עדכונים גם כשהאפליקציה סגורה.";
}
function notificationText(n){
  const p = n.payload || {};
  const fromName = escapeHtml(p.from_name||"מטייל/ת");
  const joinerName = escapeHtml(p.joiner_name||"מטייל/ת");
  const circleName = escapeHtml(p.circle_name||"");
  const visitorName = escapeHtml(p.visitor_name||"מטייל/ת");
  const landmarkName = escapeHtml(p.landmark_name||"");
  if(n.type==="friend_request") return `${fromName} שלח/ה לך בקשת חברות`;
  if(n.type==="friend_accepted") return `${fromName} אישר/ה את בקשת החברות שלך`;
  if(n.type==="new_user") return `משתמש חדש נרשם: ${escapeHtml(p.new_user_name||"מטייל/ת חדש/ה")}`;
  if(n.type==="circle_joined") return `${joinerName} הצטרפ/ה למעגל "${circleName}"`;
  if(n.type==="trip_request") return `${fromName} ביקש/ה להצטרף לטיול שלך${landmarkName?" — "+landmarkName:""}`;
  if(n.type==="trip_accepted") return `הבקשה שלך להצטרף לטיול${landmarkName?" ל"+landmarkName:""} אושרה. נפתחה קבוצה לתיאום`;
  // הנקודות מגיעות ב-payload רק מהתראות שנוצרו אחרי migrations_group_checkin_notifications -
  // התראות ישנות יותר פשוט לא יציגו אותן, בלי "undefined" ובלי לשבור את השורה.
  const pointsSuffix = Number.isFinite(p.points) && p.points > 0 ? ` · +${p.points} נקודות` : "";
  if(n.type==="friend_checkin") return `${visitorName} כבש/ה יעד חדש${landmarkName?" — "+landmarkName:""}${pointsSuffix}`;
  if(n.type==="group_checkin") return `${visitorName} מהקבוצה כבש/ה ${landmarkName||"יעד חדש"}${pointsSuffix}`;
  if(n.type==="weekly_mystery") return "החידה השבועית החדשה מחכה לכם. מצליחים לנחש איפה זה?";
  return "התראה חדשה";
}
function goToNotificationContext(n){
  const p = n.payload || {};
  if(n.type==="friend_request" || n.type==="friend_accepted"){
    navigate("#/board");
    switchBoardTab("leaders");
    setTimeout(()=> $(n.type==="friend_request" ? "friendRequestsBox" : "friendsListBox")?.scrollIntoView({behavior:"smooth",block:"center"}), 250);
  } else if(n.type==="new_user"){
    navigate("#/admin");
  } else if(n.type==="trip_request"){
    navigate("#/home");   // מסך ההתראות הוא overlay מעל ה-sheets; יוצאים ממנו לפני הפתיחה
    setTimeout(openTripManageSheet, 250);
  } else if(n.type==="trip_accepted"){
    loadMyGroups().then(()=>{ if(p.circle_id) activeGroupId = p.circle_id; renderGroupPanel(); });
    navigate("#/board");
    switchBoardTab("group");
  } else if(n.type==="circle_joined" && p.circle_id){
    navigate("#/board");
    switchBoardTab("group");
  } else if((n.type==="friend_checkin" || n.type==="group_checkin") && p.landmark_id){
    goToDestination(p.landmark_id);
  } else if(n.type==="weekly_mystery"){
    navigate("#/home");
    loadWeeklyMystery(true);
    setTimeout(()=> $("mysteryCard")?.scrollIntoView({behavior:"smooth",block:"center"}), 300);
  }
}
async function renderNotifications(){
  if(!session) return;
  const listEl = $("notifList");
  listEl.innerHTML = skeletonNotifRows(4);
  const list = await getNotifications();
  const unread = list.filter(n=>!n.is_read).length;
  $("navUnreadDot").classList.toggle("show", unread>0);
  $("bellUnreadDot").classList.toggle("show", unread>0);
  $("markAllReadBtn").classList.toggle("hidden", unread===0);
  if(!list.length){
    listEl.innerHTML = emptyStateHtml({ icon: uiIcon("flame",26), title: "הכול שקט כאן",
      sub: "התראות חדשות יופיעו כאן." });
    return;
  }
  listEl.innerHTML = list.map(n=>
    `<div class="notif-row${n.is_read?"":" unread"}" data-id="${n.id}">
      <div class="notif-icon">${notificationIcon(n.type)}</div>
      <div><div class="notif-text">${notificationText(n)}</div><div class="notif-time">${timeAgo(n.created_at)}</div></div>
    </div>`
  ).join("");
  listEl.querySelectorAll(".notif-row").forEach(row=>{
    const n = list.find(x=>x.id===row.dataset.id);
    row.onclick = async ()=>{
      if(row.classList.contains("unread")){
        row.classList.remove("unread");
        try{ await markNotificationRead(row.dataset.id); }catch(err){}
        const stillUnread = listEl.querySelectorAll(".notif-row.unread").length;
        $("navUnreadDot").classList.toggle("show", stillUnread>0);
        $("bellUnreadDot").classList.toggle("show", stillUnread>0);
        $("markAllReadBtn").classList.toggle("hidden", stillUnread===0);
      }
      closeSheet("settingsSheet","settingsScrim");
      if(n) goToNotificationContext(n);
    };
  });
}

/* ============ PRIVACY / TRAVEL STATUS ("מטיילים עכשיו") ============ */
function renderPrivacySection(){
  const enabled = !!(myTravelStatus && myTravelStatus.sharing_enabled);
  $("sharingToggle").checked = enabled;
  $("travelStatusBox").classList.toggle("hidden", !enabled);
  if(!enabled) return;
  const region = myTravelStatus.region;
  document.querySelectorAll("#travelRegionChips .chip").forEach(c=> c.classList.toggle("active", c.dataset.region===region));
  const until = myTravelStatus.travel_until ? new Date(myTravelStatus.travel_until) : null;
  const active = until && until.getTime()>Date.now();
  $("travelStatusText").innerHTML = active
    ? `${uiIcon("region",13)} משותף כרגע (${REGIONS[region]||region}) עד ${until.toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'})}`
    : "השיתוף פעיל, אבל עדיין לא סימנתם שאתם מטיילים היום.";
}
async function setSharingEnabled(enabled){
  try{
    const { error } = await supabase.from("travel_status").upsert({ user_id:session.user.id, sharing_enabled:enabled, updated_at:new Date().toISOString() });
    if(error) throw error;
    myTravelStatus = { ...(myTravelStatus||{}), sharing_enabled:enabled };
    renderPrivacySection();
    toast(enabled ? "שיתוף אזור-הטיול עם חברים הופעל" : "שיתוף אזור-הטיול כובה");
  }catch(err){ toast("לא ניתן לעדכן כרגע (יתכן שהתכונה עדיין לא מופעלת)"); $("sharingToggle").checked = !enabled; }
}
async function setTravelingToday(region){
  try{
    const until = new Date(Date.now()+24*3600*1000).toISOString();
    const { error } = await supabase.from("travel_status").upsert({ user_id:session.user.id, sharing_enabled:true, region, travel_until:until, updated_at:new Date().toISOString() });
    if(error) throw error;
    myTravelStatus = { sharing_enabled:true, region, travel_until:until };
    renderPrivacySection();
    toast("שותף! חברים שעוקבים אחריכם יראו שאתם מטיילים היום ב"+REGIONS[region]);
  }catch(err){ toast("לא ניתן לשתף כרגע"); }
}
async function revokeSharing(){ await setSharingEnabled(false); }
async function renderFriendsTravelBanner(){
  const box = $("friendsTravelBanner");
  if(!session){ box.classList.add("hidden"); return; }
  try{
    const friends = await getFriends();
    if(!friends.length){ box.classList.add("hidden"); return; }
    const ids = friends.map(f=>f.userId);
    // ה-RLS על travel_status כבר מגביל לשורות ששותפו במפורש (sharing_enabled) ועדיין בתוקף (travel_until) - כל שורה שחוזרת כאן פעילה
    const { data, error } = await supabase.from("travel_status").select("user_id,region,profiles(name)").in("user_id", ids);
    if(error) throw error;
    if(!data || !data.length){ box.classList.add("hidden"); return; }
    const names = data.map(r=> `${escapeHtml(r.profiles?.name||"מטייל/ת")} (${REGIONS[r.region]||r.region})`).join(", ");
    box.innerHTML = `${uiIcon("eye",14)} ${data.length===1?"חבר/ה אחד/ת מטייל/ת":data.length+" מהחברים שלכם מטיילים"} היום: ${names}`;
    box.classList.remove("hidden");
  }catch(err){ box.classList.add("hidden"); }
}

/* ============ LEADERBOARD ============ */
function renderLbSummary(rows){
  const el = $("lbSummary");
  const myIndex = rows.findIndex(r=>r.id===session.user.id);
  if(myIndex<0 || rows.length<2){ el.classList.add("hidden"); return; }
  el.classList.remove("hidden");
  const rank = myIndex+1, total = rows.length;
  const metalIcon = m=>'<span class="milestone-ic" style="color:var(--metal-'+m+')">'+stampGlyph("seal",17)+'</span>';
  let headline;
  if(myIndex===0) headline = `${metalIcon("gold")} את/ה במקום הראשון מתוך ${total}!`;
  else {
    const medal = myIndex===1?metalIcon("silver"):myIndex===2?metalIcon("bronze"):uiIcon("region",16);
    headline = `${medal} את/ה במקום ${rank} מתוך ${total}`;
  }
  let sub = "";
  if(myIndex>0){
    const above = rows[myIndex-1];
    const aboveName = escapeHtml(above.name);
    const gap = above.val - rows[myIndex].val;
    sub = gap>0 ? `${aboveName} מוביל/ה עליך ב-${gap.toLocaleString()} נקודות` : `את/ה צמוד/ה ל${aboveName}!`;
  } else if(rows.length>1){
    sub = `${(rows[0].val-rows[1].val).toLocaleString()} נקודות לפני ${escapeHtml(rows[1].name)}`;
  }
  el.innerHTML = `<div class="lb-summary-head">${headline}</div><div class="lb-summary-sub">${sub}</div><button class="btn btn-primary lb-summary-cta" id="lbFindNext">מצא את היעד הבא</button>`;
  $("lbFindNext").onclick = ()=> navigate("#/map");
}
async function renderBoard(){
  if(!session){ setGuestGate("board", true); return; }
  setGuestGate("board", false);
  renderFriends();
  const listEl = $("lbList");
  listEl.innerHTML = skeletonRows(5);
  try{
    const friends = await getFriends();
    const ids = Array.from(new Set([...friends.map(f=>f.userId), session.user.id]));
    // Gamification Overhaul - XP מחושב מ-landmark_conquests+xp_bonus_grants (אותו מקור-אמת
    // בדיוק כמו totalXP() העצמי), לא מ-visits.points_awarded - כדי שלא יתערבבו נתונים
    // היסטוריים בסולם-הישן עם נתונים חדשים בסולם-החדש בתוך אותה טבלת-דירוג.
    const [{ data: profs, error: pErr }, { data: conquests, error: cErr }, { data: bonuses, error: bErr }] = await Promise.all([
      supabase.from("profiles").select("id,name,avatar_url").in("id", ids),
      supabase.from("landmark_conquests").select("user_id,landmark_id,xp_awarded,conquered_at").in("user_id", ids),
      supabase.from("xp_bonus_grants").select("user_id,xp_awarded,granted_at").in("user_id", ids),
    ]);
    if(pErr) throw pErr; if(cErr) throw cErr; if(bErr) throw bErr;
    const cutoff = lbPeriod==="week" ? Date.now()-7*86400000 : lbPeriod==="month" ? Date.now()-30*86400000 : 0;
    const totals = {};
    profs.forEach(p=> totals[p.id]=0);
    conquests.forEach(c=>{ if(new Date(c.conquered_at).getTime()>=cutoff) totals[c.user_id]=(totals[c.user_id]||0)+c.xp_awarded; });
    bonuses.forEach(b=>{ if(new Date(b.granted_at).getTime()>=cutoff) totals[b.user_id]=(totals[b.user_id]||0)+b.xp_awarded; });
    // Gamification Overhaul, Phase 7 - יעדים-שנכבשו+אזורים-שהתגלו הם מדדים כלל-זמניים (לא
    // מסוננים לפי lbPeriod כמו ה-XP) - "מי אתה כמטייל" לא אמור להתאפס כל שבוע, בניגוד ל-XP
    // התקופתי. נגזר מאותו conquests שכבר נשלף, בלי שאילתה נוספת.
    const destCount = {}, regionsSet = {};
    profs.forEach(p=>{ destCount[p.id]=0; regionsSet[p.id]=new Set(); });
    conquests.forEach(c=>{
      destCount[c.user_id] = (destCount[c.user_id]||0)+1;
      const region = lmById[c.landmark_id] && lmById[c.landmark_id].region;
      if(region) regionsSet[c.user_id].add(region);
    });
    const rows = profs.map(p=>({ id:p.id, name:p.name, avatarUrl:p.avatar_url, val:totals[p.id]||0, destCount:destCount[p.id]||0, regionCount:regionsSet[p.id].size })).sort((a,b)=>b.val-a.val);
    renderLbSummary(rows);
    const friendsEmptyBanner = (rows.length<=1)
      ? emptyStateHtml({ icon: uiIcon("family",26), title: "המסע מהנה יותר ביחד",
          sub: "הזמינו חברים ותראו מי מכיר את ישראל טוב יותר.", ctaId: "emptyFriendsCta", ctaLabel: "הזמן חברים" })
      : "";
    listEl.innerHTML = friendsEmptyBanner + rows.map((r,i)=>{
      const isMe = r.id===session.user.id;
      const rankClass = i===0?"top1":i===1?"top2":i===2?"top3":"";
      const safeName = escapeHtml(r.name);
      return `<div class="lb-row${isMe?" me":""}"><div class="lb-rank ${rankClass}">${i+1}</div>
        <div class="lb-avatar" style="background:${stringColor(r.name)}">${avatarInner(r.name,r.avatarUrl)}</div>
        <div class="lb-name">${safeName}${isMe?'<small>הדירוג שלך</small>':''}</div>
        <div class="lb-mini-stats"><span>${uiIcon("trophy",12)}<bdi dir="ltr">${r.destCount}</bdi></span><span>${uiIcon("region",12)}<bdi dir="ltr">${r.regionCount}</bdi></span></div>
        <div class="lb-pts">${r.val.toLocaleString()}</div></div>`;
    }).join("");
    if(friendsEmptyBanner) $("emptyFriendsCta").onclick = ()=> $("inviteBtn").click();
  }catch(err){ console.error(err); listEl.innerHTML = errorStateHtml("שגיאה בטעינת הדירוג.", renderBoard); }
}
function stringColor(str){
  const palette = ["#4C7A4A","#3E6E96","#7A5C8C","#B08A3E","#1B7A72","#8C5A3C","#AD8A1E","#5A6572"];
  let h=0; for(let i=0;i<str.length;i++) h = (h*31+str.charCodeAt(i))>>>0;
  return palette[h%palette.length];
}
// תוכן פנימי לעיגול-אווטאר (lb-avatar/avatar) של משתמש אחר - תמונת-פרופיל אם הועלתה, אחרת
// האות הראשונה בשם (ההתנהגות הקיימת). ה-img נראה זהה בכל מקום כי .avatar/.lb-avatar כבר
// מוגדרים ל-overflow:hidden+border-radius:50%.
function avatarInner(name, avatarUrl){
  return safeUrl(avatarUrl) ? `<img src="${safeUrl(avatarUrl)}" alt="">` : escapeHtml((name||"א").trim().charAt(0)||"א");
}

/* ============ FEED ============ */
function feedCardHtml(row){
  const l = lmById[row.landmark_id]; if(!l) return "";
  const cat = CATEGORIES[l.category];
  const name = escapeHtml(row.profiles ? row.profiles.name : "מטייל/ת");
  const avatarUrl = row.profiles ? row.profiles.avatar_url : null;
  const likedByMe = row.likes.some(x=>x.user_id===session.user.id);
  const wished = myWishlist.includes(l.id);
  const visited = myVisits.some(v=>v.landmark_id===l.id);
  const photoCss = cssUrlValue(row.photo_url);
  const bg = photoCss ? `background-image:${photoCss};` : `background:linear-gradient(135deg,${cat.color},color-mix(in srgb, ${cat.color} 55%, #000 20%));`;
  return `<div class="feed-card">
    <div class="feed-head"><div class="lb-avatar" style="background:${stringColor(name)};width:34px;height:34px;font-size:13.5px;">${avatarInner(name,avatarUrl)}</div>
      <div><div class="feed-name">${name}</div><div class="feed-time">${timeAgo(row.visited_at)} · כבש/ה את ${l.name}</div></div></div>
    <div class="feed-photo" data-goto="${l.id}" role="button" tabindex="0" aria-label="${l.name}" style="${bg}cursor:pointer;">${photoCss?"":catIconSvg(cat.icon,52).replace('<svg ','<svg style="color:#fff" ')}<span class="lm-label">${l.name}</span></div>
    ${row.note ? `<div class="feed-note">"${escapeHtml(row.note)}"</div>` : ""}
    <div class="feed-actions">
      <button class="like-btn${likedByMe?" liked":""}" data-id="${row.id}" aria-label="${likedByMe?"בטל לייק":"סמן לייק"}" aria-pressed="${likedByMe}"><svg viewBox="0 0 24 24" fill="${likedByMe?"currentColor":"none"}" stroke="currentColor" stroke-width="1.8"><path d="M12 20s-7-4.4-9.5-9C.7 7.8 2.6 4 6.2 4c2 0 3.5 1.1 4.3 2.4C11.3 5.1 12.8 4 14.8 4c3.6 0 5.5 3.8 3.7 7-2.5 4.6-9.5 9-9.5 9Z"/></svg><span>${row.likes.length}</span></button>
      ${visited ? "" : `<button class="feed-wish-btn${wished?" active":""}" data-lm="${l.id}">${uiIcon("heart",14)}${wished?"ברשימת המשאלות":"הוסף לרשימת המשאלות"}</button>`}
    </div>
  </div>`;
}
function wireFeedCards(listEl, onChange){
  listEl.querySelectorAll(".feed-photo").forEach(el=>{
    el.onclick = ()=> goToDestination(el.dataset.goto);
    el.onkeydown = e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); goToDestination(el.dataset.goto); } };
  });
  listEl.querySelectorAll(".feed-wish-btn").forEach(btn=>{
    btn.onclick = async ()=>{
      const lmId = btn.dataset.lm;
      btn.disabled = true;
      if(myWishlist.includes(lmId)){
        const { error } = await supabase.from("wishlist").delete().eq("user_id",session.user.id).eq("landmark_id",lmId);
        if(!error) myWishlist = myWishlist.filter(x=>x!==lmId);
      } else {
        const { error } = await supabase.from("wishlist").insert({ user_id:session.user.id, landmark_id:lmId });
        if(!error) myWishlist.push(lmId);
      }
      onChange(); renderMap();
    };
  });
  listEl.querySelectorAll(".like-btn").forEach(btn=>{
    btn.onclick = async ()=>{
      const visitId = btn.dataset.id;
      const liked = btn.classList.contains("liked");
      btn.disabled = true;
      if(liked) await supabase.from("likes").delete().eq("user_id",session.user.id).eq("visit_id",visitId);
      else await supabase.from("likes").insert({ user_id:session.user.id, visit_id:visitId });
      onChange();
    };
  });
}
function badgeFeedCardHtml(row){
  const name = escapeHtml(row.profiles ? row.profiles.name : "מטייל/ת");
  const avatarUrl = row.profiles ? row.profiles.avatar_url : null;
  const badge = BADGES.find(b=>b.id===row.badge_id);
  if(!badge) return "";
  return `<div class="feed-card badge-feed-card">
    <div class="feed-head"><div class="lb-avatar" style="background:${stringColor(name)};width:34px;height:34px;font-size:13.5px;">${avatarInner(name,avatarUrl)}</div>
      <div><div class="feed-name">${name}</div><div class="feed-time">${timeAgo(row.unlocked_at)} · פתח/ה תג חדש</div></div></div>
    <div class="badge-feed-body"><span class="badge-feed-icon${badgeMetal(badge.id)?" metal-"+badgeMetal(badge.id):""}">${stampGlyph(badgeGlyphName(badge.id),22)}</span><span class="badge-feed-label">${badge.label}</span></div>
  </div>`;
}
async function renderFeed(){
  if(!session){ setGuestGate("board", true); return; }
  setGuestGate("board", false);
  const listEl = $("feedList");
  listEl.innerHTML = skeletonCards(3);
  try{
    let { data, error } = await supabase.from("visits")
      .select("id,visited_at,photo_url,points_awarded,note,landmark_id,user_id,profiles!visits_user_id_fkey(name,avatar_url),likes(user_id)")
      .order("visited_at",{ascending:false}).limit(20);
    if(error && /note/i.test(error.message||"")){
      ({ data, error } = await supabase.from("visits")
        .select("id,visited_at,photo_url,points_awarded,landmark_id,user_id,profiles!visits_user_id_fkey(name,avatar_url),likes(user_id)")
        .order("visited_at",{ascending:false}).limit(20));
    }
    if(error) throw error;
    // user_badges - הרחבה תוספתית לפיד (Round A) - אם עדיין לא רץ ה-migration, נופל בחזרה
    // בחן לפיד-צ'ק-אינים-בלבד הקיים, בלי לשבור כלום.
    let badgeEvents = [];
    try{
      const { data: bdata, error: bErr } = await supabase.from("user_badges")
        .select("id,user_id,badge_id,unlocked_at,profiles!user_badges_user_id_fkey(name,avatar_url)")
        .order("unlocked_at",{ascending:false}).limit(15);
      if(!bErr && bdata) badgeEvents = bdata;
    }catch(e){}
    if(!data.length && !badgeEvents.length){
      listEl.innerHTML = emptyStateHtml({ icon: uiIcon("trophy",26), title: "הפיד עוד ריק",
      sub: "היו הראשונים לכבוש מקום ולספר עליו.", ctaId: "emptyFeedCta", ctaLabel: "גלו מקומות" });
      $("emptyFeedCta").onclick = ()=> navigate("#/map");
      renderChallenge(); renderPersonalChallenges(); return;
    }
    const merged = [
      ...data.map(row=>({type:"checkin", ts:row.visited_at, row})),
      ...badgeEvents.map(row=>({type:"badge", ts:row.unlocked_at, row})),
    ].sort((a,b)=> new Date(b.ts)-new Date(a.ts));
    listEl.innerHTML = merged.map(item=> item.type==="checkin" ? feedCardHtml(item.row) : badgeFeedCardHtml(item.row)).join("");
    wireFeedCards(listEl, renderFeed);
    renderChallenge();
    renderPersonalChallenges();
  }catch(err){ console.error(err); listEl.innerHTML = errorStateHtml("שגיאה בטעינת הפיד.", renderFeed); }
}
async function renderGroupFeed(memberIds){
  const listEl = $("groupFeedList");
  if(!memberIds.length){ listEl.innerHTML = ""; return; }
  listEl.innerHTML = skeletonCards(2);
  try{
    let { data, error } = await supabase.from("visits")
      .select("id,visited_at,photo_url,points_awarded,note,landmark_id,user_id,profiles!visits_user_id_fkey(name,avatar_url),likes(user_id)")
      .in("user_id", memberIds).order("visited_at",{ascending:false}).limit(10);
    if(error && /note/i.test(error.message||"")){
      ({ data, error } = await supabase.from("visits")
        .select("id,visited_at,photo_url,points_awarded,landmark_id,user_id,profiles!visits_user_id_fkey(name,avatar_url),likes(user_id)")
        .in("user_id", memberIds).order("visited_at",{ascending:false}).limit(10));
    }
    if(error) throw error;
    if(!data.length){ listEl.innerHTML = '<div class="empty-state">עדיין אין פעילות בקבוצה. היו הראשונים!</div>'; return; }
    const GROUP_FEED_LIMIT = 3;
    const draw = ()=>{
      listEl.innerHTML = data.slice(0, shownCount("groupFeed", data.length, GROUP_FEED_LIMIT)).map(feedCardHtml).join("")
        + moreBtnHtml("groupFeed", data.length, GROUP_FEED_LIMIT, "הפעילות האחרונה");
      wireFeedCards(listEl, ()=> renderGroupPanel());
      wireMoreBtn(listEl, "groupFeed", draw);
    };
    draw();
  }catch(err){ console.error(err); listEl.innerHTML = ""; }
}
async function renderGroupPanel(){
  if(!session){ setGuestGate("board", true); return; }
  setGuestGate("board", false);
  updateGroupBarVisibility();
  if(!myGroups.length || !activeGroupId) return;
  $("groupMemberStats").innerHTML = skeletonRows(3);
  try{
    const { data: members, error: mErr } = await supabase.from("group_members").select("user_id, profiles(name,avatar_url)").eq("group_id", activeGroupId);
    if(mErr) throw mErr;
    const memberIds = members.map(m=>m.user_id);
    const nameById = Object.fromEntries(members.map(m=>[m.user_id, escapeHtml(m.profiles?.name || "מטייל/ת")]));
    const avatarById = Object.fromEntries(members.map(m=>[m.user_id, m.profiles?.avatar_url || null]));
    const [{ data: visits, error: vErr }, { data: conquests, error: cErr }, { data: bonuses, error: bErr }] = await Promise.all([
      supabase.from("visits").select("user_id,landmark_id,points_awarded,visited_at").in("user_id", memberIds),
      supabase.from("landmark_conquests").select("user_id,xp_awarded").in("user_id", memberIds),
      supabase.from("xp_bonus_grants").select("user_id,xp_awarded").in("user_id", memberIds),
    ]);
    if(vErr) throw vErr; if(cErr) throw cErr; if(bErr) throw bErr;
    const byMember = {};
    memberIds.forEach(id=> byMember[id] = []);
    visits.forEach(v=> byMember[v.user_id].push(v));
    // Gamification Overhaul - XP חברי-הקבוצה, כמו בליברבורד, מגיע מ-landmark_conquests+
    // xp_bonus_grants (לא visits.points_awarded) כדי לא לערבב סולם-ישן/חדש. streak/badges
    // ממשיכים להיגזר מ-visits, שנשאר לוג-ההיסטוריה המלא.
    const xpByMember = {};
    memberIds.forEach(id=> xpByMember[id]=0);
    conquests.forEach(c=> xpByMember[c.user_id]=(xpByMember[c.user_id]||0)+c.xp_awarded);
    bonuses.forEach(b=> xpByMember[b.user_id]=(xpByMember[b.user_id]||0)+b.xp_awarded);

    const statRows = memberIds.map(id=>{
      const vs = byMember[id];
      return { id, name: nameById[id], avatarUrl: avatarById[id], xp: xpByMember[id]||0, streak: streakFromVisits(vs), badgeCount: BADGES.filter(b=>b.current(vs)>=b.target(vs)).length };
    }).sort((a,b)=>b.xp-a.xp);
    $("groupMemberStats").innerHTML = statRows.length ? statRows.map((r,i)=>{
      const isMe = r.id===session.user.id;
      const rankClass = i===0?"top1":i===1?"top2":i===2?"top3":"";
      return `<div class="lb-row${isMe?" me":""}"><div class="lb-rank ${rankClass}">${i+1}</div>
        <div class="lb-avatar" style="background:${stringColor(r.name)}">${avatarInner(r.name,r.avatarUrl)}</div>
        <div class="lb-name">${escapeHtml(r.name)}${isMe?'<small>אתה/את</small>':''}</div>
        <div class="lb-mini-stats"><span>${uiIcon("flame",12)}<bdi dir="ltr">${r.streak}</bdi></span><span>${stampGlyph("medal",12)}<bdi dir="ltr">${r.badgeCount}</bdi></span></div>
        <div class="lb-pts">${r.xp.toLocaleString()}</div></div>`;
    }).join("") : '<div class="empty-state">אין עדיין נתונים.</div>';

    // §11 - hero משותף: פנים החברים, כמה נכבש יחד, ומה היעד הבא. מחושב מאותם נתונים
    // שכבר נטענו למעלה (members/visits/xpByMember) - בלי שאילתה נוספת.
    const groupName = (myGroups.find(g=>g.id===activeGroupId) || {}).name || "הקבוצה";
    const facePile = statRows.slice(0,5).map(r=>
      `<div class="face" style="background:${stringColor(r.name)}">${avatarInner(r.name, r.avatarUrl)}</div>`).join("")
      + (statRows.length>5 ? `<div class="face more">+${statRows.length-5}</div>` : "");
    const groupXp = statRows.reduce((sum,r)=>sum+r.xp, 0);
    const groupPlaces = new Set(visits.map(v=>v.landmark_id)).size;
    const groupRegions = new Set(visits.map(v=>lmById[v.landmark_id]?.region).filter(Boolean)).size;
    const combinedVisitedIds = new Set(visits.map(v=>v.landmark_id));
    let chosenChallenge = null, chProgress = 0;
    for(const ch of CHALLENGES){
      const matched = [...combinedVisitedIds].filter(id=> lmById[id] && ch.match(lmById[id])).length;
      const current = Math.min(matched, ch.target);
      if(current < ch.target){ chosenChallenge = ch; chProgress = current; break; }
    }
    if(chosenChallenge){
      const pct = Math.round(chProgress/chosenChallenge.target*100);
      $("groupChallengeCard").innerHTML = `<div class="pchallenge-card">
        <div class="pchallenge-head">
          <div class="pchallenge-icon" style="background:${chosenChallenge.color}">${stampGlyph(chosenChallenge.icon,20)}</div>
          <div><div class="pchallenge-title">${chosenChallenge.groupTitle||chosenChallenge.title}</div><div class="pchallenge-reward">יחד כקבוצה</div></div>
        </div>
        <div class="pchallenge-progress-row"><span>${chProgress} / ${chosenChallenge.target} הושלמו</span><span>${pct}%</span></div>
        <div class="bar"><i style="width:${pct}%;background:${chosenChallenge.color}"></i></div>
      </div>`;
    } else {
      $("groupChallengeCard").innerHTML = emptyStateHtml({ icon: uiIcon("trophy",26), title: "הקבוצה השלימה את כל האתגרים הזמינים!" });
    }

    $("groupHero").innerHTML = `<div class="group-hero">
      <div class="face-pile">${facePile}</div>
      <div class="group-hero-title">${escapeHtml(groupName)}</div>
      <div class="group-hero-sub">${groupPlaces===1 ? "מקום אחד נכבש" : groupPlaces+" מקומות נכבשו"} יחד · ${groupXp.toLocaleString()} נקודות · ${groupRegions===1 ? "אזור אחד" : groupRegions+" אזורים"}</div>
      ${chosenChallenge ? `<div class="group-hero-next">${uiIcon("compass",17)}<span>האתגר הבא: ${escapeHtml(chosenChallenge.groupTitle||chosenChallenge.title)} — ${chProgress} מתוך ${chosenChallenge.target}</span></div>` : ""}
    </div>`;

    // אותה שפת-חותמות של המסך האישי, רק שה"הושגה" כאן היא "מישהו בקבוצה השיג"
    // והכתובית סופרת כמה חברים - לא תאריך.
    // רק תגים שמישהו השיג: עשרות "0 / 5" דחקו למטה את מה שבאמת קרה.
    const groupBadges = visibleBadges().filter(b=>!b.mystery)
      .map(b=>({ b, count: memberIds.filter(id=> b.current(byMember[id])>=b.target(byMember[id])).length }))
      .filter(x=>x.count>0).sort((x,y)=>y.count-x.count);
    $("groupBadgesEmpty").classList.toggle("hidden", groupBadges.length>0);
    $("groupBadgeGrid").innerHTML = groupBadges.map(({ b, count })=>{
      const metal = badgeMetal(b.id);
      return `<div class="stamp is-earned${metal?" metal-"+metal:""}" role="listitem"
        aria-label="${b.label} — ${count} מתוך ${memberIds.length} חברים">
        <div class="stamp-disc"><div class="stamp-face">${stampGlyph(badgeGlyphName(b.id), 26)}</div></div>
        <div class="stamp-label">${b.label}</div>
        <div class="stamp-progress"><bdi dir="ltr">${count} / ${memberIds.length}</bdi></div>
      </div>`;
    }).join("");

    renderVoteBox();
    renderGroupFeed(memberIds);
  }catch(err){
    console.error(err);
    $("groupMemberStats").innerHTML = errorStateHtml("שגיאה בטעינת נתוני הקבוצה.", renderGroupPanel);
  }
}
async function renderVoteBox(){
  const box = $("groupVoteBox");
  if(!activeGroupId) return;
  try{
    const { data, error } = await supabase.from("group_destination_votes").select("landmark_id,user_id").eq("group_id", activeGroupId);
    if(error) throw error;
    const tally = {};
    (data||[]).forEach(v=> tally[v.landmark_id] = (tally[v.landmark_id]||0)+1);
    const top = Object.entries(tally).sort((a,b)=>b[1]-a[1]).slice(0,3);
    const myVote = (data||[]).find(v=>v.user_id===session.user.id);
    box.innerHTML = `
      <div id="voteResults">${top.length ? top.map(([lmId,count])=>{
        const l = lmById[lmId]; if(!l) return "";
        return `<div class="vote-row${myVote&&myVote.landmark_id===lmId?" mine":""}"><span>${l.name}</span><span class="vote-count">${count} ${count===1?"קול":"קולות"}</span></div>`;
      }).join("") : '<div class="empty-state">אף אחד עוד לא הצביע.</div>'}</div>
      <div class="vote-picker">
        <input class="text-input" id="voteSearch" placeholder="חפשו יעד להצבעה...">
        <div id="voteSearchResults"></div>
      </div>`;
    $("voteSearch").oninput = e=>{
      const q = e.target.value.trim();
      const resultsEl = $("voteSearchResults");
      if(q.length<2){ resultsEl.innerHTML=""; return; }
      const matches = LANDMARKS.filter(l=>l.name.includes(q)).slice(0,5);
      resultsEl.innerHTML = matches.map(l=>`<button type="button" class="vote-option" data-id="${l.id}">${l.name}${myVote&&myVote.landmark_id===l.id?" ✓":""}</button>`).join("");
      resultsEl.querySelectorAll(".vote-option").forEach(btn=> btn.onclick = ()=> castVote(btn.dataset.id));
    };
  }catch(err){ box.innerHTML = ""; }
}
async function castVote(landmarkId){
  try{
    const { error } = await supabase.from("group_destination_votes").upsert({ group_id:activeGroupId, user_id:session.user.id, landmark_id:landmarkId });
    if(error) throw error;
    toast("ההצבעה נשמרה!");
    renderVoteBox();
  }catch(err){ toast("לא ניתן להצביע כרגע"); }
}
const CHALLENGE_SEEN_KEY = "magalim-challenges-seen-v1";
function renderPersonalChallenges(){
  const seen = new Set(JSON.parse(localStorage.getItem(CHALLENGE_SEEN_KEY)||"[]"));
  $("personalChallenges").innerHTML = CHALLENGES.map(ch=>{
    const { current } = challengeProgress(ch);
    const done = current>=ch.target;
    if(done && !seen.has(ch.id)){
      seen.add(ch.id);
      setTimeout(()=>toast(uiIcon("trophy",15)+" השלמת אתגר: "+ch.title+"!"), 400);
    }
    const pct = Math.round(current/ch.target*100);
    return `<div class="pchallenge-card${done?" done":""}">
      <div class="pchallenge-head">
        <div class="pchallenge-icon" style="background:${ch.color}">${stampGlyph(ch.icon,20)}</div>
        <div class="pchallenge-title">${ch.title}</div>
      </div>
      <div class="pchallenge-progress-row"><span>${current} / ${ch.target} הושלמו</span><span>${done?uiIcon("check",13)+" הושלם!":pct+"%"}</span></div>
      <div class="bar"><i style="width:${pct}%;background:${ch.color}"></i></div>
      ${done ? "" : `<button class="pchallenge-cta" data-ch="${ch.id}">${ch.target-current===1 ? "עוד יעד אחד" : `עוד ${ch.target-current} יעדים`} · הצג במפה</button>`}
    </div>`;
  }).join("");
  localStorage.setItem(CHALLENGE_SEEN_KEY, JSON.stringify([...seen]));
  document.querySelectorAll(".pchallenge-cta").forEach(btn=>{
    btn.onclick = ()=>{
      const ch = CHALLENGES.find(c=>c.id===btn.dataset.ch);
      const { remaining } = challengeProgress(ch);
      showPlacesOnMap(remaining, ch.title);
    };
  });
}
// מפה מסוננת לרשימת יעדים מסוימת (אתגר, חותמת עונתית, נחלים אחרי גשם), ממוסגרת עליהם
function showPlacesOnMap(list, label){
  filters = defaultFilters();
  filters.customIds = new Set(list.map(l=>l.id));
  filters.customLabel = label;
  keepMapFraming = true;
  navigate("#/map");
  setTimeout(()=>{
    syncFilterUI(); renderMap();
    if(list.length && leafletMap){
      const bounds = L.latLngBounds(list.map(l=>[l.lat,l.lon]));
      leafletMap.fitBounds(bounds,{padding:[36,36]});
    }
  },0);
}
// יעד בודד על המפה: זום למיקום שלו וכרטיס-התצוגה פתוח (הקשה עליו פותחת את עמוד היעד המלא)
const PLACE_FOCUS_ZOOM = 14;
function showPlaceOnMap(id){
  const l = lmById[id]; if(!l) return;
  if(!leafletMap){ goToDestination(id); return; }
  // הדגל נצרך רק במעבר מסך; אם כבר על המפה הוא היה נשאר דלוק ומבטל את האיפוס בכניסה הבאה
  if(currentView!=="map") keepMapFraming = true;
  navigate("#/map");
  // אחרי ה-setTimeout של switchView, שבו המפה מקבלת את הגודל האמיתי שלה
  setTimeout(()=>{
    // סינון פעיל שמסתיר את היעד היה משאיר מפה בלי הסיכה שחיפשו
    if(!filteredLandmarks().some(x=>x.id===id)){
      filters = defaultFilters();
      syncFilterUI();
      toast("הסינון במפה נוקה כדי להציג את היעד");
    }
    leafletMap.setView([l.lat,l.lon], PLACE_FOCUS_ZOOM, { animate:false });
    openPreview(id);
    // יעדים צמודים מתקבצים לעיגול-מספר גם בזום הזה - מתקרבים עד שהסיכה עצמה נראית
    const entry = markerCache.get(id);
    if(entry) clusterGroup.zoomToShowLayer(entry.marker);
  },0);
}
function timeAgo(iso){
  const diff = Date.now()-new Date(iso).getTime();
  const mins = Math.floor(diff/60000);
  if(mins<1) return "עכשיו";
  if(mins<60) return mins===1 ? "לפני דקה" : "לפני "+mins+" דק'";
  const hrs = Math.floor(mins/60);
  if(hrs<24) return hrs===1 ? "לפני שעה" : hrs===2 ? "לפני שעתיים" : "לפני "+hrs+" שעות";
  const days = Math.floor(hrs/24);
  return days===1 ? "אתמול" : days===2 ? "לפני יומיים" : "לפני "+days+" ימים";
}
// App Essentials Phase 0F, Round 1 - מונע XSS מאוחסן: כל טקסט-חופשי שמשתמש הזין (שם/הערה/וכו')
// חייב לעבור דרך זה לפני הזרקה ל-innerHTML, כי הוא עלול להיות מוצג למשתמשים אחרים.
function escapeHtml(str){
  if(str===null || str===undefined) return "";
  return String(str)
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#39;");
}
// כתובות תמונה מגיעות ממשתמשים אחרים (צ'ק-אין, גלריה, אווטאר) ומוזרקות ל-src / ל-CSS. בלי
// בדיקה, ערך כמו  x" onerror="...  שנכתב ל-DB הופך ל-XSS מאוחסן אצל כל מי שרואה אותו.
// safeUrl: לשימוש בתוך מאפיין HTML (מחזיר מחרוזת מוגנת או "").
// cssUrlValue: לשימוש בתוך style="" (url('...') עם קידוד מלא של תווים מסוכנים, או "").
const SAFE_URL_RE = /^(https:\/\/|blob:|data:image\/(?:png|jpe?g|webp|gif);base64,)/i;
// כתובת תקינה של האפליקציה לעולם לא מכילה רווחים, מרכאות או סוגריים משולשים - כל אחד מהם הוא סימן
// לניסיון פריצה מתוך מאפיין, ולכן הכתובת נפסלת כולה במקום "לנקות" אותה.
const UNSAFE_URL_CHARS = /[\s"'<>\\`]/;
function safeUrl(u){
  if(u===null || u===undefined) return "";
  const raw = String(u).trim();
  return SAFE_URL_RE.test(raw) && !UNSAFE_URL_CHARS.test(raw) ? escapeHtml(raw) : "";
}
function cssUrlValue(u){
  if(u===null || u===undefined) return "";
  const raw = String(u).trim();
  if(!SAFE_URL_RE.test(raw) || UNSAFE_URL_CHARS.test(raw)) return "";
  return "url('" + raw.replace(/[\s"'()\\<>&;]/g, c=>"%"+c.charCodeAt(0).toString(16).toUpperCase().padStart(2,"0")) + "')";
}
// הודעת שגיאה ידידותית: לעולם לא מציגים למשתמש הודעת API גולמית / stack / undefined.
function friendlyError(err, fallback){
  fallback = fallback || "משהו השתבש. נסו שוב.";
  if(typeof navigator !== "undefined" && navigator.onLine === false) return "אין כרגע חיבור לאינטרנט";
  const msg = String((err && (err.message || err.error_description)) || err || "");
  if(/Failed to fetch|NetworkError|Load failed|network|timeout|timed out|AbortError/i.test(msg)) return "אין חיבור יציב לשרת. בדקו את הרשת ונסו שוב.";
  if(/JWT|not authenticated|not_authenticated|expired/i.test(msg)) return "פג תוקף ההתחברות. התחברו מחדש.";
  return fallback;
}
async function renderChallenge(){
  try{
    const northIds = LANDMARKS.filter(l=>l.region==="north").map(l=>l.id);
    if(!northIds.length) return;
    const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0,0,0,0);
    let { data, error } = await supabase.rpc("get_community_landmark_activity", { p_landmark_ids: northIds, p_since: startOfMonth.toISOString() });
    if(error){
      ({ data } = await supabase.from("visits").select("landmark_id").in("landmark_id",northIds).gte("visited_at", startOfMonth.toISOString()));
    }
    const uniqueLandmarks = new Set((data||[]).map(r=>r.landmark_id)).size;
    const goal = 10;
    $("challengeSub").textContent = `הקהילה כבשה ${uniqueLandmarks} מתוך ${goal} יעדי צפון החודש`;
    $("challengeBar").style.width = Math.min(100, uniqueLandmarks/goal*100)+"%";
  }catch(err){}
}

/* ============ OFFLINE ============ */
function updateOnlineStatus(){
  $("offlineBanner").classList.toggle("show", !navigator.onLine);
}

/* ============ UPDATE CHECK (מזהה כשהדפדפן תקוע על גרסה ישנה בקאש) ============ */
function checkForNewVersion(){
  if(!navigator.onLine) return;
  fetch("./index.html", { cache:"no-store" }).then(r=>r.text()).then(html=>{
    const m = html.match(/app\.js\?v=([\w.-]+)/);
    if(m && m[1]!==APP_VERSION) $("updateBanner").classList.remove("hidden");
  }).catch(()=>{});
}

/* ============ INIT ============ */
/* bootPublic() loads the map/landmarks and shows the app immediately for guests.
   onAuthStateChange (registered above) fires once on subscribe with the current
   session state (logged in or not) and drives bootUserData(), which awaits
   publicBootPromise first so ordering is correct regardless of which resolves first. */
publicBootPromise = bootPublic();
