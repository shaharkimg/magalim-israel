/* ביס־סייפ — ניתוב ותצוגות. אתר סטטי, ללא build. */
(function () {
  "use strict";

  /* ================== הגדרות ==================
     formEndpoint   – כתובת לקבלת הפניות (למשל Formspree: https://formspree.io/f/XXXX).
                      כל עוד ריק, הטופס מציג הודעת הצלחה בלי לשלוח בפועל (מצב תצוגה).
     whatsappNumber – מספר בפורמט בינלאומי בלי + ובלי מקפים, למשל 972501234567. */
  const CONFIG = {
    formEndpoint: "",
    whatsappNumber: "",
    whatsappText: "שלום לירון, הגעתי מאתר ביס־סייפ ואשמח לשאול על",
  };

  /* ================== נתונים ================== */
  const AGES = [
    { id: "0-3m", label: "לידה עד 3 חודשים", tag: "מתחילים להכיר" },
    { id: "3-6m", label: "3–6 חודשים", tag: "קולות, חיוכים וקשר" },
    { id: "6-9m", label: "6–9 חודשים", tag: "מגלים עוד דרכים לתקשר" },
    { id: "9-12m", label: "9–12 חודשים", tag: "מבינים, מסמנים ומשתתפים" },
    { id: "12-18m", label: "שנה עד שנה וחצי", tag: "מגלים מילים ומשמעויות" },
    { id: "18-24m", label: "שנה וחצי עד שנתיים", tag: "מחברים מילים ורעיונות" },
    { id: "2-3y", label: "שנתיים עד שלוש", tag: "מדברים, משחקים ומגלים עצמאות" },
    { id: "3-4y", label: "שלוש עד ארבע", tag: "מספרים יותר על העולם שלנו" },
    { id: "4-6y", label: "ארבע עד שש", tag: "מרחיבים שפה, לקראת בית הספר" },
  ];

  const TOPICS = [
    { id: "language", cls: "t-language", icon: "chat", name: "שפה ודיבור", desc: "הבנה, מילים, משפטים והדרך שבה הילדים מבטאים את עצמם.", cta: "לתוכן על שפה ודיבור" },
    { id: "play", cls: "t-play", icon: "blocks", name: "תקשורת ומשחק", desc: "מחוות, יוזמה, שיתוף ומשחק משותף ברגעים הקטנים של היום.", cta: "לתוכן על תקשורת ומשחק" },
    { id: "eating", cls: "t-eating", icon: "bowl", name: "אכילה ותפקודי פה", short: "אכילה", desc: "התנסויות באוכל, מרקמים, לעיסה והחוויה המשפחתית סביב הארוחה.", cta: "לתוכן על אכילה" },
  ];

  /* פריטי ספרייה לדוגמה — להחלפה בתוכן האמיתי */
  const LIBRARY = [
    { id: "l1", title: "פרצופים, קולות ותגובות", age: "3-6m", topic: "play", includes: ["סרטון הדגמה"], dur: 4, open: true },
    { id: "l2", title: "היכרות עם מרקמים חדשים", age: "6-9m", topic: "eating", includes: ["סרטון הדגמה", "דף עזר"], dur: 10, open: false },
    { id: "l3", title: "משחק תורות על השטיח", age: "9-12m", topic: "play", includes: ["סרטון הדגמה", "מדריך"], dur: 6, open: false },
    { id: "l4", title: "קריאה משותפת בספר תמונות", age: "12-18m", topic: "language", includes: ["סרטון הדגמה", "דף עזר"], dur: 8, open: true },
    { id: "l5", title: "שירים ותנועות בשגרת הבוקר", age: "18-24m", topic: "language", includes: ["סרטון הדגמה"], dur: 5, open: true },
    { id: "l6", title: "ארוחה משפחתית רגועה", age: "2-3y", topic: "eating", includes: ["מדריך", "דף עזר"], dur: 12, open: false },
    { id: "l7", title: "לספר מה קרה היום", age: "4-6y", topic: "language", includes: ["סרטון הדגמה", "דף עזר"], dur: 7, open: false },
    { id: "l8", title: "משחק דמיון עם חפצים מהבית", age: "3-4y", topic: "play", includes: ["סרטון הדגמה", "מדריך"], dur: 9, open: false },
  ];

  const FAQ = [
    ["אפשר לקרוא באתר בלי להירשם?", "כן. המידע הבסיסי על שלבי ההתפתחות והתכנים המסומנים כפתוחים זמינים ללא הרשמה. הגישה לתוכן נוסף מפורטת בעמוד הספרייה."],
    ["איך יודעים מאיפה להתחיל?", "אפשר לבחור לפי גיל הילד או לפי הנושא שמעסיק אתכם. אין צורך לקרוא הכול."],
    ["צריך לבצע את כל הפעילויות?", "לא. הרעיונות נועדו לבחירה ולהתאמה לשגרה שלכם. אין צורך להספיק את כולם."],
    ["אפשר לפנות גם בלי לדעת אם צריך אבחון?", "כן. אפשר לתאר את השאלה ולברר מה מתאים להמשך."],
    ["האם התוכן מחליף טיפול או אבחון?", "לא. התוכן באתר הוא מידע כללי. אבחון וטיפול דורשים התייחסות אישית."],
  ];

  const ageById = (id) => AGES.find((a) => a.id === id);
  const topicById = (id) => TOPICS.find((t) => t.id === id);

  /* ================== אחסון מקומי (עם הגנה) ================== */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem("bs_" + key); return v == null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, val) { try { localStorage.setItem("bs_" + key, JSON.stringify(val)); } catch (e) { /* ignore */ } },
  };
  const getSaved = () => store.get("saved", []);
  const isSaved = (id) => getSaved().includes(id);
  function toggleSaved(id) {
    const s = getSaved();
    const i = s.indexOf(id);
    if (i >= 0) s.splice(i, 1); else s.push(id);
    store.set("saved", s);
    return i < 0;
  }

  /* אייקונים: Phosphor Icons (MIT), משקל regular/fill, מוטמעים כ־SVG */
  const ICONS = {
      "chat": "<path d=\"M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM84,116a12,12,0,1,0,12,12A12,12,0,0,0,84,116Zm88,0a12,12,0,1,0,12,12A12,12,0,0,0,172,116Zm60,12A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-16,0A88,88,0,1,0,51.81,172.06a8,8,0,0,1,.66,6.54L40,216,77.4,203.53a7.85,7.85,0,0,1,2.53-.42,8,8,0,0,1,4,1.08A88,88,0,0,0,216,128Z\"/>",
      "blocks": "<path d=\"M220.27,158.54a8,8,0,0,0-7.7-.46,20,20,0,1,1,0-36.16A8,8,0,0,0,224,114.69V72a16,16,0,0,0-16-16H171.78a35.36,35.36,0,0,0,.22-4,36.11,36.11,0,0,0-11.36-26.24,36,36,0,0,0-60.55,23.62,36.56,36.56,0,0,0,.14,6.62H64A16,16,0,0,0,48,72v32.22a35.36,35.36,0,0,0-4-.22,36.12,36.12,0,0,0-26.24,11.36,35.7,35.7,0,0,0-9.69,27,36.08,36.08,0,0,0,33.31,33.6,35.68,35.68,0,0,0,6.62-.14V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V165.31A8,8,0,0,0,220.27,158.54ZM208,208H64V165.31a8,8,0,0,0-11.43-7.23,20,20,0,1,1,0-36.16A8,8,0,0,0,64,114.69V72h46.69a8,8,0,0,0,7.23-11.43,20,20,0,1,1,36.16,0A8,8,0,0,0,161.31,72H208v32.23a35.68,35.68,0,0,0-6.62-.14A36,36,0,0,0,204,176a35.36,35.36,0,0,0,4-.22Z\"/>",
      "bowl": "<path d=\"M224,104h-8.37a88,88,0,0,0-175.26,0H32a8,8,0,0,0-8,8,104.35,104.35,0,0,0,56,92.28V208a16,16,0,0,0,16,16h64a16,16,0,0,0,16-16v-3.72A104.35,104.35,0,0,0,232,112,8,8,0,0,0,224,104Zm-24.46,0H148.12a71.84,71.84,0,0,1,41.27-29.57A71.45,71.45,0,0,1,199.54,104ZM173.48,56.23q2.75,2.25,5.27,4.75a87.92,87.92,0,0,0-49.15,43H100.1A72.26,72.26,0,0,1,168,56C169.83,56,171.66,56.09,173.48,56.23ZM128,40a71.87,71.87,0,0,1,19,2.57A88.36,88.36,0,0,0,83.33,104H56.46A72.08,72.08,0,0,1,128,40Zm36.66,152A8,8,0,0,0,160,199.3V208H96v-8.7A8,8,0,0,0,91.34,192a88.29,88.29,0,0,1-51-72H215.63A88.29,88.29,0,0,1,164.66,192Z\"/>",
      "moon": "<path d=\"M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm72.77,97a8,8,0,0,1,1.43,8A96,96,0,1,1,95.07,37.8a8,8,0,0,1,10.6,9.06A88.07,88.07,0,0,0,209.14,150.33,8,8,0,0,1,216.77,153Zm-19.39,14.88c-1.79.09-3.59.14-5.38.14A104.11,104.11,0,0,1,88,64c0-1.79,0-3.59.14-5.38A80,80,0,1,0,197.38,167.86Z\"/>",
      "eye": "<path d=\"M247.31,124.76c-.35-.79-8.82-19.58-27.65-38.41C194.57,61.26,162.88,48,128,48S61.43,61.26,36.34,86.35C17.51,105.18,9,124,8.69,124.76a8,8,0,0,0,0,6.5c.35.79,8.82,19.57,27.65,38.4C61.43,194.74,93.12,208,128,208s66.57-13.26,91.66-38.34c18.83-18.83,27.3-37.61,27.65-38.4A8,8,0,0,0,247.31,124.76ZM128,192c-30.78,0-57.67-11.19-79.93-33.25A133.47,133.47,0,0,1,25,128,133.33,133.33,0,0,1,48.07,97.25C70.33,75.19,97.22,64,128,64s57.67,11.19,79.93,33.25A133.46,133.46,0,0,1,231.05,128C223.84,141.46,192.43,192,128,192Zm0-112a48,48,0,1,0,48,48A48.05,48.05,0,0,0,128,80Zm0,80a32,32,0,1,1,32-32A32,32,0,0,1,128,160Z\"/>",
      "home": "<path d=\"M219.31,108.68l-80-80a16,16,0,0,0-22.62,0l-80,80A15.87,15.87,0,0,0,32,120v96a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V160h32v56a8,8,0,0,0,8,8h64a8,8,0,0,0,8-8V120A15.87,15.87,0,0,0,219.31,108.68ZM208,208H160V152a8,8,0,0,0-8-8H104a8,8,0,0,0-8,8v56H48V120l80-80,80,80Z\"/>",
      "bulb": "<path d=\"M176,232a8,8,0,0,1-8,8H88a8,8,0,0,1,0-16h80A8,8,0,0,1,176,232Zm40-128a87.55,87.55,0,0,1-33.64,69.21A16.24,16.24,0,0,0,176,186v6a16,16,0,0,1-16,16H96a16,16,0,0,1-16-16v-6a16,16,0,0,0-6.23-12.66A87.59,87.59,0,0,1,40,104.49C39.74,56.83,78.26,17.14,125.88,16A88,88,0,0,1,216,104Zm-16,0a72,72,0,0,0-73.74-72c-39,.92-70.47,33.39-70.26,72.39a71.65,71.65,0,0,0,27.64,56.3A32,32,0,0,1,96,186v6h64v-6a32.15,32.15,0,0,1,12.47-25.35A71.65,71.65,0,0,0,200,104Zm-16.11-9.34a57.6,57.6,0,0,0-46.56-46.55,8,8,0,0,0-2.66,15.78c16.57,2.79,30.63,16.85,33.44,33.45A8,8,0,0,0,176,104a9,9,0,0,0,1.35-.11A8,8,0,0,0,183.89,94.66Z\"/>",
      "sign": "<path d=\"M246,106.65,212.33,69.3A16,16,0,0,0,200.44,64H136V32a8,8,0,0,0-16,0V64H40A16,16,0,0,0,24,80v64a16,16,0,0,0,16,16h80v64a8,8,0,0,0,16,0V160h64.44a16,16,0,0,0,11.89-5.3L246,117.35A8,8,0,0,0,246,106.65ZM200.44,144H40V80H200.44l28.8,32Z\"/>",
      "flask": "<path d=\"M221.69,199.77,160,96.92V40h8a8,8,0,0,0,0-16H88a8,8,0,0,0,0,16h8V96.92L34.31,199.77A16,16,0,0,0,48,224H208a16,16,0,0,0,13.72-24.23ZM110.86,103.25A7.93,7.93,0,0,0,112,99.14V40h32V99.14a7.93,7.93,0,0,0,1.14,4.11L183.36,167c-12,2.37-29.07,1.37-51.75-10.11-15.91-8.05-31.05-12.32-45.22-12.81ZM48,208l28.54-47.58c14.25-1.74,30.31,1.85,47.82,10.72,19,9.61,35,12.88,48,12.88a69.89,69.89,0,0,0,19.55-2.7L208,208Z\"/>",
      "tag": "<path d=\"M243.31,136,144,36.69A15.86,15.86,0,0,0,132.69,32H40a8,8,0,0,0-8,8v92.69A15.86,15.86,0,0,0,36.69,144L136,243.31a16,16,0,0,0,22.63,0l84.68-84.68a16,16,0,0,0,0-22.63Zm-96,96L48,132.69V48h84.69L232,147.31ZM96,84A12,12,0,1,1,84,72,12,12,0,0,1,96,84Z\"/>",
      "video": "<path d=\"M251.77,73a8,8,0,0,0-8.21.39L208,97.05V72a16,16,0,0,0-16-16H32A16,16,0,0,0,16,72V184a16,16,0,0,0,16,16H192a16,16,0,0,0,16-16V159l35.56,23.71A8,8,0,0,0,248,184a8,8,0,0,0,8-8V80A8,8,0,0,0,251.77,73ZM192,184H32V72H192V184Zm48-22.95-32-21.33V116.28L240,95Z\"/>",
      "guide": "<path d=\"M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64Z\"/>",
      "sheet": "<path d=\"M213.66,82.34l-56-56A8,8,0,0,0,152,24H56A16,16,0,0,0,40,40V216a16,16,0,0,0,16,16H200a16,16,0,0,0,16-16V88A8,8,0,0,0,213.66,82.34ZM160,51.31,188.69,80H160ZM200,216H56V40h88V88a8,8,0,0,0,8,8h48V216Zm-32-80a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,136Zm0,32a8,8,0,0,1-8,8H96a8,8,0,0,1,0-16h64A8,8,0,0,1,168,168Z\"/>",
      "bookmark": "<path d=\"M184,32H72A16,16,0,0,0,56,48V224a8,8,0,0,0,12.24,6.78L128,193.43l59.77,37.35A8,8,0,0,0,200,224V48A16,16,0,0,0,184,32Zm0,177.57-51.77-32.35a8,8,0,0,0-8.48,0L72,209.57V48H184Z\"/>",
      "info": "<path d=\"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm16-40a8,8,0,0,1-8,8,16,16,0,0,1-16-16V128a8,8,0,0,1,0-16,16,16,0,0,1,16,16v40A8,8,0,0,1,144,176ZM112,84a12,12,0,1,1,12,12A12,12,0,0,1,112,84Z\"/>",
      "calendar": "<path d=\"M208,32H184V24a8,8,0,0,0-16,0v8H88V24a8,8,0,0,0-16,0v8H48A16,16,0,0,0,32,48V208a16,16,0,0,0,16,16H208a16,16,0,0,0,16-16V48A16,16,0,0,0,208,32ZM72,48v8a8,8,0,0,0,16,0V48h80v8a8,8,0,0,0,16,0V48h24V80H48V48ZM208,208H48V96H208V208Z\"/>",
      "search": "<path d=\"M229.66,218.34l-50.07-50.06a88.11,88.11,0,1,0-11.31,11.31l50.06,50.07a8,8,0,0,0,11.32-11.32ZM40,112a72,72,0,1,1,72,72A72.08,72.08,0,0,1,40,112Z\"/>",
      "check": "<path d=\"M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z\"/>",
      "user": "<path d=\"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24ZM74.08,197.5a64,64,0,0,1,107.84,0,87.83,87.83,0,0,1-107.84,0ZM96,120a32,32,0,1,1,32,32A32,32,0,0,1,96,120Zm97.76,66.41a79.66,79.66,0,0,0-36.06-28.75,48,48,0,1,0-59.4,0,79.66,79.66,0,0,0-36.06,28.75,88,88,0,1,1,131.52,0Z\"/>",
      "heart": "<path d=\"M178,40c-20.65,0-38.73,8.88-50,23.89C116.73,48.88,98.65,40,78,40a62.07,62.07,0,0,0-62,62c0,70,103.79,126.66,108.21,129a8,8,0,0,0,7.58,0C136.21,228.66,240,172,240,102A62.07,62.07,0,0,0,178,40ZM128,214.8C109.74,204.16,32,155.69,32,102A46.06,46.06,0,0,1,78,56c19.45,0,35.78,10.36,42.6,27a8,8,0,0,0,14.8,0c6.82-16.67,23.15-27,42.6-27a46.06,46.06,0,0,1,46,46C224,155.61,146.24,204.15,128,214.8Z\"/>",
      "resume": "<path d=\"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48.24-94.78-64-40A8,8,0,0,0,100,88v80a8,8,0,0,0,12.24,6.78l64-40a8,8,0,0,0,0-13.56ZM116,153.57V102.43L156.91,128Z\"/>",
      "arrow": "<path d=\"M224,128a8,8,0,0,1-8,8H59.31l58.35,58.34a8,8,0,0,1-11.32,11.32l-72-72a8,8,0,0,1,0-11.32l72-72a8,8,0,0,1,11.32,11.32L59.31,120H216A8,8,0,0,1,224,128Z\"/>",
      "wa": "<path d=\"M187.58,144.84l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88,40,40,0,0,0,40-40A8,8,0,0,0,187.58,144.84ZM152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155l14.61-9.74,23,11.48A24,24,0,0,1,152,176ZM128,24A104,104,0,0,0,36.18,176.88L24.83,210.93a16,16,0,0,0,20.24,20.24l34.05-11.35A104,104,0,1,0,128,24Zm0,192a87.87,87.87,0,0,1-44.06-11.81,8,8,0,0,0-6.54-.67L40,216,52.47,178.6a8,8,0,0,0-.66-6.54A88,88,0,1,1,128,216Z\"/>",
      "x": "<path d=\"M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z\"/>",
      "plus": "<path d=\"M224,128a8,8,0,0,1-8,8H136v80a8,8,0,0,1-16,0V136H40a8,8,0,0,1,0-16h80V40a8,8,0,0,1,16,0v80h80A8,8,0,0,1,224,128Z\"/>",
      "smiley": "<path d=\"M128,24A104,104,0,1,0,232,128,104.11,104.11,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216ZM80,108a12,12,0,1,1,12,12A12,12,0,0,1,80,108Zm96,0a12,12,0,1,1-12-12A12,12,0,0,1,176,108Zm-1.07,48c-10.29,17.79-27.4,28-46.93,28s-36.63-10.2-46.92-28a8,8,0,1,1,13.84-8c7.47,12.91,19.21,20,33.08,20s25.61-7.1,33.07-20a8,8,0,0,1,13.86,8Z\"/>",
      "book": "<path d=\"M232,48H160a40,40,0,0,0-32,16A40,40,0,0,0,96,48H24a8,8,0,0,0-8,8V200a8,8,0,0,0,8,8H96a24,24,0,0,1,24,24,8,8,0,0,0,16,0,24,24,0,0,1,24-24h72a8,8,0,0,0,8-8V56A8,8,0,0,0,232,48ZM96,192H32V64H96a24,24,0,0,1,24,24V200A39.81,39.81,0,0,0,96,192Zm128,0H160a39.81,39.81,0,0,0-24,8V88a24,24,0,0,1,24-24h64ZM160,88h40a8,8,0,0,1,0,16H160a8,8,0,0,1,0-16Zm48,40a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,128Zm0,32a8,8,0,0,1-8,8H160a8,8,0,0,1,0-16h40A8,8,0,0,1,208,160Z\"/>",
      "baby": "<path d=\"M92,140a12,12,0,1,1,12-12A12,12,0,0,1,92,140Zm72-24a12,12,0,1,0,12,12A12,12,0,0,0,164,116Zm-12.27,45.23a45,45,0,0,1-47.46,0,8,8,0,0,0-8.54,13.54,61,61,0,0,0,64.54,0,8,8,0,0,0-8.54-13.54ZM232,128A104,104,0,1,1,128,24,104.11,104.11,0,0,1,232,128Zm-16,0a88.11,88.11,0,0,0-84.09-87.91C120.32,56.38,120,71.88,120,72a8,8,0,0,0,16,0,8,8,0,0,1,16,0,24,24,0,0,1-48,0c0-.73.13-14.3,8.46-30.63A88,88,0,1,0,216,128Z\"/>",
      "bookmarkFill": "<path d=\"M184,32H72A16,16,0,0,0,56,48V224a8,8,0,0,0,12.24,6.78L128,193.43l59.77,37.35A8,8,0,0,0,200,224V48A16,16,0,0,0,184,32Z\"/>",
      "playFill": "<path d=\"M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z\"/>",
      "waFill": "<path d=\"M152.58,145.23l23,11.48A24,24,0,0,1,152,176a72.08,72.08,0,0,1-72-72A24,24,0,0,1,99.29,80.46l11.48,23L101,118a8,8,0,0,0-.73,7.51,56.47,56.47,0,0,0,30.15,30.15A8,8,0,0,0,138,155ZM232,128A104,104,0,0,1,79.12,219.82L45.07,231.17a16,16,0,0,1-20.24-20.24l11.35-34.05A104,104,0,1,1,232,128Zm-40,24a8,8,0,0,0-4.42-7.16l-32-16a8,8,0,0,0-8,.5l-14.69,9.8a40.55,40.55,0,0,1-16-16l9.8-14.69a8,8,0,0,0,.5-8l-16-32A8,8,0,0,0,104,64a40,40,0,0,0-40,40,88.1,88.1,0,0,0,88,88A40,40,0,0,0,192,152Z\"/>"
  };

  const icon = (name) => `<svg class="ic" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">${ICONS[name] || ""}</svg>`;
  const PLAY = icon("playFill");
  const WA_ICON = icon("waFill");

  /* ================== רכיבים משותפים ================== */
  function waLink() {
    const text = encodeURIComponent(CONFIG.whatsappText);
    const n = (CONFIG.whatsappNumber || "").replace(/\D/g, "");
    return n ? `https://wa.me/${n}?text=${text}` : `https://wa.me/?text=${text}`;
  }

  /* מסלול הגילאים: נקודה שגדלה עם הילד */
  function ageCards(topicId) {
    return `<ol class="rail">${AGES.map((a, i) => {
      const href = `#/age/${a.id}${topicId ? "/" + topicId : ""}`;
      return `<li style="--i:${i}"><a class="stop" href="${href}">
        <span class="stop-dot" aria-hidden="true"><span></span></span>
        <span class="stop-text"><span class="stop-age">${a.label}</span><span class="stop-tag">${a.tag}</span></span>
      </a></li>`;
    }).join("")}</ol>`;
  }

  /* בנטו נושאים: שלושה תאים בשלושה משקלים */
  function topicCards(headingLevel) {
    const h = headingLevel || "h3";
    return `<div class="bento">${TOPICS.map((t, i) => `
      <article class="tile ${t.cls} ${i === 0 ? "tile-lg" : ""} reveal">
        <span class="tile-icon">${icon(t.icon)}</span>
        <${h} class="tile-title">${t.name}</${h}>
        <p>${t.desc}</p>
        <a class="btn ${i === 0 ? "btn-paper" : "btn-ink"}" href="#/topic/${t.id}">${t.cta}<span class="arr">${icon("arrow")}</span></a>
      </article>`).join("")}</div>`;
  }

  function faqBlock() {
    return `<div class="faq">${FAQ.map(([q, a]) => `<details><summary><span>${q}</span><span class="faq-plus">${icon("plus")}</span></summary><p>${a}</p></details>`).join("")}</div>`;
  }

  function slot(text) {
    return `<div class="slot"><span class="slot-tag">תוכן בהכנה</span><p>${text}</p></div>`;
  }

  function contactCta(title, text, btn) {
    return `<section class="section"><div class="container">
      <div class="say reveal">
        <div class="say-bubble">
          <h2>${title}</h2>
          ${text ? `<p>${text}</p>` : ""}
          <a class="btn btn-accent" href="#/consult">${btn}</a>
        </div>
        <span class="say-tail" aria-hidden="true"></span>
      </div>
    </div></section>`;
  }

  /* ================== תצוגות ================== */
  function viewHome() {
    return `
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="hand hero-kicker">שפה, תקשורת ואכילה. מלידה ועד כיתה א׳.</p>
          <h1 class="hero-title"><span>להבין את השלב שלהם.</span> <span class="accent">למצוא את הדרך שלכם.</span></h1>
          <p class="hero-sub">בין המלמול הראשון לשיחה שלמה, ובין ההתנסות הראשונה באוכל לארוחה משפחתית, עולות הרבה שאלות.</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-lg" type="button" data-scroll="ages">למציאת השלב שלנו</button>
            <a class="btn btn-line btn-lg" href="#/consult">יש לי שאלה</a>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <div class="bubble">
            <ul class="bubble-words">
              <li><span class="bw-ic">${icon("chat")}</span>שפה</li>
              <li><span class="bw-ic">${icon("blocks")}</span>תקשורת</li>
              <li><span class="bw-ic">${icon("bowl")}</span>אכילה</li>
            </ul>
          </div>
          <span class="bubble-tail"></span>
          <span class="crumb c1"></span><span class="crumb c2"></span><span class="crumb c3"></span>
        </div>
      </div>
    </section>

    <section class="lede">
      <div class="container lede-inner reveal">
        <p class="lede-text">כאן תמצאו מידע ברור על התפתחות שפה, תקשורת ואכילה, רעיונות לשגרה בבית ואפשרות לליווי אישי — בהתאם לגיל, לצרכים ולמשפחה שלכם.</p>
        <p class="lede-note">${icon("check")}אפשר להתחיל לקרוא בלי הרשמה.</p>
      </div>
    </section>

    <section class="section section-tint" id="ages">
      <div class="container">
        <div class="head reveal">
          <h2>מה מעסיק אתכם בשלב הזה?</h2>
          <p class="lead">בחרו את גיל הילד או הילדה כדי להגיע לתוכן המתאים לכם.</p>
        </div>
        ${ageCards()}
        <p class="note rail-note">החלוקה לגילאים עוזרת להתמצא בתוכן. היא אינה מבחן או קביעה לגבי ההתפתחות של ילדכם.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="head reveal"><h2>אפשר להתחיל גם מהשאלה שלכם</h2></div>
        ${topicCards()}
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="manifesto reveal">
          <h2 class="manifesto-title">לא צריך להפוך את הבית ל<s>חדר טיפולים</s></h2>
          <div class="manifesto-body">
            <p class="lead">ספר לפני השינה, משחק על השטיח או ארוחה משותפת יכולים להיות הזדמנות להתבונן, להתחבר וללמוד.</p>
            <p>המטרה כאן היא לעזור לכם להבין מה אתם רואים ולבחור רעיונות שמתאימים לחיים שלכם — בלי להעמיס עוד משימות על היום.</p>
          </div>
          <ul class="moments" aria-label="רגעים מהיום־יום">
            <li><span>${icon("moon")}</span>ספר לפני השינה</li>
            <li><span>${icon("blocks")}</span>משחק על השטיח</li>
            <li><span>${icon("bowl")}</span>ארוחה משותפת</li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section-tint">
      <div class="container split">
        <div class="split-side reveal">
          <h2>מההסבר אל היום־יום</h2>
          <a class="btn btn-primary" href="#/age/12-18m">להצצה במדריך לדוגמה</a>
        </div>
        <div class="gains">
          <div class="gain reveal"><span class="gain-ic">${icon("eye")}</span><h3>מבינים מה קורה</h3><p>הסברים על שפה, תקשורת ואכילה, עם פירוש פשוט למונחים המקצועיים.</p></div>
          <div class="gain reveal"><span class="gain-ic">${icon("home")}</span><h3>רואים איך זה נראה</h3><p>דוגמאות מתוך מצבים מוכרים בבית, במשחק ובארוחה.</p></div>
          <div class="gain reveal"><span class="gain-ic">${icon("bulb")}</span><h3>בוחרים מה לנסות</h3><p>רעיונות קטנים שאפשר לשלב בשגרה, בהתאם לילד ולמשפחה.</p></div>
          <div class="gain reveal"><span class="gain-ic">${icon("sign")}</span><h3>יודעים מתי לפנות</h3><p>מידע שעוזר לנסח את השאלה ולהבין מתי כדאי לקבל התייחסות אישית.</p></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container meet">
        <figure class="arch reveal">
          <!-- TODO: תמונה של לירון, 4:5, לפחות 900x1125 -->
          <span class="arch-initial">ל</span>
          <figcaption>כאן תופיע תמונה של לירון</figcaption>
        </figure>
        <div class="meet-text reveal">
          <p class="hand">היכרות קצרה</p>
          <h2>נעים להכיר, אני לירון</h2>
          <p class="lead">אני לירון מעודה־כהן, קלינאית תקשורת.</p>
          <p>יצרתי את ביס־סייפ כדי לתת להורים מקום נגיש לשאלות שעולות סביב שפה, תקשורת ואכילה: מה אנחנו רואים? איך אפשר לתמוך בילד בבית? ומתי כדאי לפנות לעזרה?</p>
          <p>חשוב לי לחבר בין ידע מקצועי לבין ההיכרות שלכם עם הילד שלכם, ולתת מקום גם לשאלות הקטנות שקשה לדעת את מי לשאול.</p>
          <a class="link-arrow" href="#/about">עוד עליי ועל הגישה שלי${icon("arrow")}</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="shelf reveal">
          <div class="shelf-text">
            <h2>רוצים לראות גם איך?</h2>
            <p>בספריית ההדרכות תמצאו סרטוני הדגמה, מדריכים ודפי עזר, מסודרים לפי גיל ונושא.</p>
            <p>אפשר לבחור את מה שרלוונטי לכם עכשיו ולחזור לתוכן בזמן שנוח לכם.</p>
            <a class="btn btn-primary" href="#/library">מה כוללת הספרייה?</a>
          </div>
          <ul class="books" aria-hidden="true">
            <li class="book b1">${icon("video")}<span>סרטוני הדגמה</span></li>
            <li class="book b2">${icon("guide")}<span>מדריכים ממוקדים</span></li>
            <li class="book b3">${icon("sheet")}<span>דפי עזר</span></li>
          </ul>
        </div>
      </div>
    </section>

    <section class="section section-tint">
      <div class="container">
        <div class="say reveal">
          <div class="say-bubble">
            <h2>יש שאלה שנשארה פתוחה?</h2>
            <p class="say-lead">לפעמים קוראים ומבינים, ועדיין רוצים לדבר על הילד שלנו.</p>
            <p>אפשר לפנות אליי, לתאר בקצרה מה מעסיק אתכם ולברר איזה סוג של מענה עשוי להתאים.</p>
            <a class="btn btn-accent btn-lg" href="#/consult">לפנייה ללירון</a>
            <p class="say-note">אין צורך לדעת מראש איזה שירות לבקש.</p>
          </div>
          <span class="say-tail" aria-hidden="true"></span>
        </div>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="container narrow">
        <h2 class="reveal">שאלות נפוצות</h2>
        ${faqBlock()}
      </div>
    </section>`;
  }

  /* ---------- רכיבים לעמודים הפנימיים ---------- */

  /* סימן בועה עם ביס לראש העמוד (דקורטיבי בלבד) */
  function headMark(ic, tone) {
    return `<div class="head-mark ${tone || ""}" aria-hidden="true">
      <span class="hm-bubble">${icon(ic)}</span><span class="hm-tail"></span>
      <span class="crumb c1"></span><span class="crumb c2"></span>
    </div>`;
  }

  /* רשימת גילאים מורחבת: נקודה שגדלה, גיל, תיאור וחץ */
  function ageList(topicId) {
    return `<ol class="age-list">${AGES.map((a, i) => `
      <li style="--i:${i}"><a href="#/age/${a.id}${topicId ? "/" + topicId : ""}">
        <span class="al-dot" aria-hidden="true"><span></span></span>
        <span class="al-age">${a.label}</span>
        <span class="al-tag">${a.tag}</span>
        <span class="al-go" aria-hidden="true">${icon("arrow")}</span>
      </a></li>`).join("")}</ol>`;
  }

  function viewAgeIndex() {
    return `
    <section class="page-head">
      <div class="container ph-grid">
        <div>
          <span class="eyebrow">לפי גיל</span>
          <h1>כל שלב והשאלות שלו</h1>
          <p class="lead">בחרו גיל כדי לקרוא על שפה, תקשורת ואכילה, ולמצוא רעיונות שמתאימים לשגרה שלכם.</p>
          <div class="note-box">${icon("info")}<p>המידע מחולק לתקופות כדי להקל על ההתמצאות. כל ילד מגיע עם דרך משלו, והמידע באתר אינו מחליף היכרות והערכה אישית.</p></div>
        </div>
        ${headMark("baby", "green")}
      </div>
    </section>
    <section class="section-sm pt-0">
      <div class="container">
        ${ageList()}
        <div class="topic-jump reveal">
          <div>
            <h2>מחפשים משהו מסוים?</h2>
            <p class="mb-0">אפשר לעבור ישירות לשפה ודיבור, תקשורת ומשחק או אכילה.</p>
          </div>
          <ul class="jump-links">
            ${TOPICS.map((t) => `<li><a class="jump ${t.cls}" href="#/topic/${t.id}"><span class="topic-icon">${icon(t.icon)}</span>${t.short || t.name}</a></li>`).join("")}
          </ul>
        </div>
      </div>
    </section>`;
  }

  function viewAge(ageId) {
    const age = ageById(ageId);
    if (!age) return viewNotFound();
    const idx = AGES.indexOf(age);
    const prev = AGES[idx - 1];
    const next = AGES[idx + 1];
    const nav = [
      ["language", "שפה ודיבור", "chat"], ["play", "תקשורת ומשחק", "blocks"], ["eating", "אכילה", "bowl"],
      ["home", "רעיונות לבית", "bulb"], ["consult", "מתי כדאי להתייעץ", "sign"],
    ];
    const part = (ic, title, text) => `<h3>${icon(ic)}${title}</h3>${slot(text)}`;

    const chapter = (t) => `
      <section class="chapter ${t.cls}" id="sec-${t.id}" aria-labelledby="h-${t.id}">
        <header class="chapter-head"><span class="topic-icon">${icon(t.icon)}</span><h2 id="h-${t.id}">${t.short || t.name}</h2></header>
        <div class="chapter-part">${part("eye", "מה אפשר לפגוש בתקופה הזאת?", `תיאור מקצועי של מיומנויות וטווחי התפתחות בתחום ${t.name}, בניסוח שאינו מציג את הגיל כתאריך יעד קשיח.`)}</div>
        <div class="chapter-row">
          <div class="chapter-part">${part("home", "איך זה נראה ביום־יום?", "דוגמאות שמחברות את ההסבר למצבים שהורים מכירים.")}</div>
          <div class="chapter-part term">${part("tag", "מונח קטן, הסבר פשוט", "הסבר קצר למונח מקצועי שמופיע בעמוד.")}</div>
        </div>
      </section>`;

    const pagerLink = (a, dir) => a ? `
      <a class="pager-${dir}" href="#/age/${a.id}" style="--i:${AGES.indexOf(a)}">
        <small>${dir === "prev" ? "→ הגיל הקודם" : "הגיל הבא ←"}</small>
        <span class="pager-row"><span class="pager-dot" aria-hidden="true"></span>${a.label}</span>
      </a>` : "<span></span>";

    return `
    <section class="page-head age-head">
      <div class="container">
        <nav class="breadcrumb" aria-label="מיקום באתר"><a href="#/age">ליווי לפי גיל</a><span class="sep" aria-hidden="true">/</span><span>${age.label}</span></nav>
        <h1><span class="h1-age">${age.label}:</span> <span class="h1-tag">${age.tag}</span></h1>
        <div class="age-head-foot">
          <div>
            <p class="lead">כאן ריכזתי מידע על שפה, תקשורת ואכילה בתקופה הזאת, לצד רעיונות להתבוננות ולזמן משותף בבית.</p>
            <p class="mb-0">אפשר לקרוא ברצף או לבחור את הנושא שמעסיק אתכם עכשיו.</p>
          </div>
          <nav class="age-strip" aria-label="מעבר בין שלבי הגיל">
            <ol>${AGES.map((a, i) => `<li style="--i:${i}"><a href="#/age/${a.id}" title="${a.label}" ${a.id === age.id ? 'aria-current="page"' : ""}><span class="sr-only">${a.label}</span><span class="as-dot" aria-hidden="true"></span></a></li>`).join("")}</ol>
            <p class="as-label">שלב ${idx + 1} מתוך ${AGES.length}</p>
          </nav>
        </div>
      </div>
    </section>

    <section class="section-sm pt-0">
      <div class="container age-layout">
        <aside class="toc" aria-label="ניווט בתוך העמוד">
          <p class="toc-title">בעמוד הזה</p>
          <ul>${nav.map(([id, label, ic]) => `<li><button type="button" data-scroll="sec-${id}">${icon(ic)}<span>${label}</span></button></li>`).join("")}</ul>
          <div class="age-switch">
            <label for="age-switch">מעבר לגיל אחר</label>
            <select id="age-switch">
              ${AGES.map((a) => `<option value="${a.id}" ${a.id === age.id ? "selected" : ""}>${a.label}</option>`).join("")}
            </select>
          </div>
        </aside>

        <div class="age-content">
          ${TOPICS.map(chapter).join("")}

          <section class="chapter t-home" id="sec-home" aria-labelledby="h-home">
            <header class="chapter-head"><span class="topic-icon">${icon("bulb")}</span><h2 id="h-home">רעיונות לבית</h2></header>
            <div class="chapter-row">
              <div class="chapter-part idea">${part("heart", "רעיון לזמן משותף", "פעילות אחת ברורה, עם הסבר איך להתאים אותה לתגובה ולעניין של הילד.")}</div>
              <div class="chapter-part">${part("flask", "מה עומד מאחורי ההסבר?", "תמצית מקצועית וקישור למקורות שעליהם מבוסס התוכן.")}</div>
            </div>
          </section>

          <section class="signpost" id="sec-consult" aria-labelledby="h-consult">
            <div class="signpost-head"><span class="topic-icon">${icon("sign")}</span><h2 id="h-consult">מתי כדאי לפנות להתייעצות?</h2></div>
            <div class="signpost-body">${part("info", "מה כדאי לדעת בגיל הזה", "מידע ייעודי לנושא ולגיל, שנבדק מקצועית לפני פרסום.")}</div>
          </section>

          <div class="band">
            <div>
              <h2>רוצים לראות הדגמה?</h2>
              <p>בספריית ההדרכות מחכים לכם סרטונים ודפי עזר בנושא הזה.</p>
              <a class="btn btn-light" href="#/library?age=${age.id}">להדרכות בנושא<span class="arr">${icon("arrow")}</span></a>
            </div>
            <div class="media-stack" aria-hidden="true">
              <div class="media-pill">${icon("video")}סרטוני הדגמה</div>
              <div class="media-pill">${icon("sheet")}דפי עזר</div>
            </div>
          </div>

          <div class="ask-strip">
            <h2>יש משהו שאתם רואים אצל הילד שלכם ורוצים להבין טוב יותר?</h2>
            <a class="btn btn-accent" href="#/consult?age=${age.id}">לשאלה אישית</a>
          </div>

          <nav class="age-pager" aria-label="מעבר בין גילאים">
            ${pagerLink(prev, "prev")}
            ${pagerLink(next, "next")}
          </nav>
        </div>
      </div>
    </section>`;
  }

  function viewTopics() {
    return `
    <section class="page-head">
      <div class="container ph-grid">
        <div>
          <span class="eyebrow">לפי נושא</span>
          <h1>אפשר להתחיל גם מהשאלה שלכם</h1>
          <p class="lead mb-0">בחרו את התחום שמעסיק אתכם, ומשם את הגיל המתאים.</p>
        </div>
        ${headMark("chat")}
      </div>
    </section>
    <section class="section-sm pt-0">
      <div class="container topic-rows">
        ${TOPICS.map((t) => `
        <article class="topic-row ${t.cls} reveal">
          <div class="tr-main">
            <span class="topic-icon">${icon(t.icon)}</span>
            <h2>${t.name}</h2>
            <p>${t.desc}</p>
            <a class="btn ${t.id === "language" ? "btn-paper" : "btn-ink"}" href="#/topic/${t.id}">${t.cta}<span class="arr">${icon("arrow")}</span></a>
          </div>
          <div class="tr-ages">
            <p class="tr-label">לפי גיל</p>
            <ul>${AGES.map((a) => `<li><a href="#/age/${a.id}/${t.id}">${a.label}</a></li>`).join("")}</ul>
          </div>
        </article>`).join("")}
        <p class="note">מעדיפים להתחיל מהגיל? <a href="#/age">לבחירה לפי גיל</a></p>
      </div>
    </section>
    ${contactCta("יש שאלה שלא מצאתם לה מקום?", "אפשר לתאר אותה בקצרה ולברר איזה מענה עשוי להתאים.", "לפנייה ללירון")}`;
  }

  function viewTopic(topicId) {
    const t = topicById(topicId);
    if (!t) return viewNotFound();
    const items = LIBRARY.filter((x) => x.topic === t.id);
    return `
    <section class="page-head">
      <div class="container">
        <nav class="breadcrumb" aria-label="מיקום באתר"><a href="#/topics">לפי נושא</a><span class="sep" aria-hidden="true">/</span><span>${t.name}</span></nav>
        <div class="topic-hero ${t.cls}">
          <div>
            <h1>${t.name}</h1>
            <p class="lead mb-0">${t.desc}</p>
          </div>
          <span class="topic-hero-mark" aria-hidden="true">${icon(t.icon)}</span>
        </div>
      </div>
    </section>
    <section class="section-sm pt-0">
      <div class="container">
        <div class="section-head"><h2>באיזה גיל הילד או הילדה?</h2><p class="mb-0">בחרו גיל כדי להגיע ישר לחלק על ${t.short || t.name} באותו שלב.</p></div>
        ${ageList(t.id)}
        <p class="note age-disclaimer">החלוקה לגילאים עוזרת להתמצא בתוכן. היא אינה מבחן או קביעה לגבי ההתפתחות של ילדכם.</p>
      </div>
    </section>
    ${items.length ? `
    <section class="section-sm">
      <div class="container">
        <div class="row-head">
          <h2>הדרכות בנושא ${t.short || t.name}</h2>
          <a class="link-arrow" href="#/library?topic=${t.id}">לספריית ההדרכות${icon("arrow")}</a>
        </div>
        <div class="lib-grid">${items.map(libCard).join("")}</div>
      </div>
    </section>` : ""}
    ${contactCta("יש משהו שאתם רואים אצל הילד שלכם ורוצים להבין טוב יותר?", "", "לשאלה אישית")}`;
  }

  function viewAbout() {
    return `
    <section class="page-head">
      <div class="container intro">
        <div class="portrait"><span class="portrait-initial">ל</span><span class="portrait-note">כאן תופיע תמונה</span></div>
        <div>
          <span class="eyebrow">עליי</span>
          <h1>נעים להכיר, אני לירון</h1>
          <p class="lead">אני לירון מעודה־כהן, קלינאית תקשורת.</p>
          <p>בעבודה עם ילדים ומשפחות, חשוב לי להבין גם את המיומנות שמעסיקה אותנו וגם את המקום שלה בחיים: מה קורה בזמן משחק, איך נראית ארוחה, ואילו רגעים מרגישים קלים או מורכבים בבית.</p>
          <p class="mb-0">הקמתי את ביס־סייפ כדי להנגיש מידע על שפה, תקשורת ואכילה, ולתת להורים נקודת התחלה ברורה לשאלות שלהם.</p>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container approach">
        <div>
          <span class="eyebrow">הגישה</span>
          <h2>איך אני רואה את התפקיד שלי?</h2>
        </div>
        <div>
          <blockquote class="quote"><p>להקשיב למה שאתם מביאים, להסביר את השיקולים המקצועיים ולבנות יחד דרך שאפשר לשלב בחיי המשפחה.</p></blockquote>
          <p class="mb-0">אתם מכירים את הילד שלכם מתוך היום־יום. המפגש עם הידע המקצועי מאפשר להתבונן יחד ולבחור במה כדאי להתמקד.</p>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head"><span class="eyebrow">רקע מקצועי</span><h2>הכשרה וניסיון</h2></div>
        <div class="cred-grid" aria-hidden="true">
          ${[["sign", "תארים ורישוי"], ["guide", "הכשרות"], ["heart", "ניסיון"]].map(([ic, l]) => `
            <div class="cred"><span class="cred-ic">${icon(ic)}</span><p class="cred-label">${l}</p><span class="sk"></span><span class="sk short"></span></div>`).join("")}
        </div>
        ${slot("כאן יופיעו התארים, הרישוי, ההכשרות והניסיון הרלוונטיים — לפי פרטים מאומתים.")}
      </div>
    </section>

    ${contactCta("רוצים שנכיר?", "אפשר לספר לי בקצרה מה מעסיק אתכם ולברר על אפשרויות הליווי.", "ליצירת קשר")}`;
  }

  function viewConsult(params) {
    const preAge = params.get("age") || "";
    return `
    <section class="page-head">
      <div class="container ph-grid">
        <div>
          <span class="eyebrow">ייעוץ אישי</span>
          <h1>מקום לשאלה שלכם</h1>
          <p class="lead">כשיש שאלה על שפה, תקשורת או אכילה, לא תמיד ברור מאיפה מתחילים.</p>
          <p class="mb-0 measure">אפשר לפנות גם כשהשאלה עדיין לא מסודרת. תארו בקצרה מה אתם רואים ומה הייתם רוצים להבין, ונברר מהו הצעד המתאים להמשך.</p>
        </div>
        ${headMark("chat", "green")}
      </div>
    </section>

    <section class="section-sm pt-0">
      <div class="container">
        <h2>איך מתחילים?</h2>
        <ol class="steps">
          <li class="step"><h3>משאירים פנייה קצרה</h3><p>שם, פרטי קשר, גיל הילד או הילדה וכמה מילים על סיבת הפנייה.</p></li>
          <li class="step"><h3>מבררים מה נדרש</h3><p>נבדוק אם הפנייה מתאימה לתחומי השירות שלי ואיזה סוג של מענה אפשר להציע.</p></li>
          <li class="step"><h3>מקבלים פרטים לפני קביעת המפגש</h3><p>אופי המפגש, המיקום או האפשרות המקוונת, משך ועלות יימסרו מראש.</p></li>
        </ol>
      </div>
    </section>

    <section class="section form-section" id="contact-form">
      <div class="container form-wrap">
        <div class="form-card" id="form-card">
          <h2>ספרו לי מה מעסיק אתכם</h2>
          <form id="consult-form" novalidate>
            <div class="field-row">
              <div class="field">
                <label for="f-name">איך קוראים לכם?</label>
                <input id="f-name" name="name" type="text" autocomplete="name" required>
                <p class="error">נשמח לדעת איך לפנות אליכם.</p>
              </div>
              <div class="field">
                <label for="f-phone">מספר טלפון</label>
                <input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="050-0000000">
                <p class="error">נראה שחסרה ספרה או שהמספר אינו תקין.</p>
              </div>
            </div>
            <div class="field-row">
              <div class="field">
                <label for="f-email">כתובת דוא״ל <span class="opt">— לא חובה</span></label>
                <input id="f-email" name="email" type="email" autocomplete="email">
                <p class="error">כתובת הדוא״ל אינה תקינה.</p>
              </div>
              <div class="field">
                <label for="f-age">גיל הילד או הילדה</label>
                <select id="f-age" name="childAge" required>
                  <option value="">בחרו קבוצת גיל</option>
                  ${AGES.map((a) => `<option value="${a.label}" ${a.id === preAge ? "selected" : ""}>${a.label}</option>`).join("")}
                  <option value="אחר">אחר</option>
                </select>
                <p class="error">בחרו את קבוצת הגיל הקרובה ביותר.</p>
              </div>
            </div>
            <fieldset class="field">
              <legend>באיזה נושא תרצו לפנות?</legend>
              <div class="chips">
                ${["שפה ודיבור", "תקשורת ומשחק", "אכילה", "לא בטוחים"].map((x) => `
                  <label class="chip"><input type="radio" name="topic" value="${x}"><span>${x}</span></label>`).join("")}
              </div>
            </fieldset>
            <div class="field">
              <label for="f-msg">מה הייתם רוצים שאדע?</label>
              <textarea id="f-msg" name="message"></textarea>
              <p class="hint">מספיק תיאור קצר. בשלב הזה אין צורך לצרף מסמכים רפואיים.</p>
            </div>
            <div class="form-foot">
              <button class="btn btn-primary btn-lg" type="submit">שליחת הפנייה</button>
              <p class="error" id="send-error" role="alert" style="display:none;margin:0">משהו השתבש בשליחה. אפשר לנסות שוב או לכתוב בוואטסאפ.</p>
            </div>
            <p class="privacy-note">הפרטים ישמשו רק לחזרה אליכם בעניין הפנייה. <a href="#/legal/privacy">מדיניות פרטיות</a></p>
          </form>
        </div>

        <aside class="side-stack">
          <div class="side-card wa-card">
            <h3>מעדיפים לפנות בוואטסאפ?</h3>
            <p>אפשר לכתוב כמה מילים, ואחזור אליכם.</p>
            <a class="btn btn-wa" href="${waLink()}" target="_blank" rel="noopener">${WA_ICON}כתבו לי בוואטסאפ</a>
          </div>
          <div class="side-card">
            <h3>לפני שפונים</h3>
            <ul class="check-list mb-0">
              <li>אין צורך לדעת מראש איזה שירות לבקש.</li>
              <li>אפשר לפנות גם בלי לדעת אם צריך אבחון.</li>
              <li>פרטי המפגש והעלות יימסרו מראש.</li>
            </ul>
          </div>
        </aside>
      </div>
    </section>`;
  }

  function libCard(item) {
    const t = topicById(item.topic);
    const a = ageById(item.age);
    const saved = isSaved(item.id);
    return `<article class="lib-card ${t.cls}">
      <button class="lib-thumb" type="button" data-open="${item.id}" aria-label="פתיחת ${item.title}">
        <span class="thumb-art" aria-hidden="true">${icon(t.icon)}</span>
        <span class="play">${PLAY}</span>
        <span class="dur">${item.dur} דק׳</span>
        <span class="sample">דוגמה</span>
      </button>
      <div class="lib-body">
        <h3>${item.title}</h3>
        <dl class="lib-meta">
          <div><dt>למי:</dt><dd>${a.label} · ${t.short || t.name}</dd></div>
          <div><dt>כולל:</dt><dd>${item.includes.join(" + ")}</dd></div>
          <div><dt>משך:</dt><dd>${item.dur} דקות</dd></div>
        </dl>
        <div class="lib-foot">
          <span class="badge ${item.open ? "badge-open" : "badge-sub"}">${item.open ? "פתוח לצפייה" : "כלול במנוי"}</span>
          <button class="save-btn" type="button" data-save="${item.id}" aria-pressed="${saved}" aria-label="${saved ? "הסרה מהתוכן השמור" : "שמירה לצפייה מאוחרת"}"><span class="i-off">${icon("bookmark")}</span><span class="i-on">${icon("bookmarkFill")}</span></button>
        </div>
      </div>
    </article>`;
  }

  function viewLibrary(params) {
    const fAge = params.get("age") || "";
    const fTopic = params.get("topic") || "";
    return `
    <section class="page-head">
      <div class="container ph-grid">
        <div>
          <span class="eyebrow">ספריית ההדרכות</span>
          <h1>להבין, לראות ולנסות בבית</h1>
          <p class="lead">סרטוני הדגמה, מדריכים ודפי עזר בנושאי שפה, תקשורת ואכילה — במקום אחד, עם אפשרות לבחור לפי גיל ולפי נושא.</p>
          <div class="actions"><button class="btn btn-primary" type="button" data-open="l4">${icon("playFill")}לצפייה בהדרכה לדוגמה</button></div>
        </div>
        ${headMark("book")}
      </div>
    </section>

    <section class="section-sm pt-0">
      <div class="container">
        <h2>מה תמצאו בספרייה?</h2>
        <div class="lib-types">
          <div class="lib-type t-language"><span class="topic-icon">${icon("video")}</span><h3>סרטוני הדגמה</h3><p>הסברים ודוגמאות שאפשר לצפות בהם שוב, בזמן שמתאים לכם.</p></div>
          <div class="lib-type t-play"><span class="topic-icon">${icon("guide")}</span><h3>מדריכים ממוקדים</h3><p>תוכן שעוזר להבין נושא אחד לעומק ולחבר אותו לחיי היום־יום.</p></div>
          <div class="lib-type t-eating"><span class="topic-icon">${icon("sheet")}</span><h3>דפי עזר</h3><p>תזכורות ורעיונות שאפשר לחזור אליהם בלי לחפש מחדש בתוך הסרטון.</p></div>
        </div>
      </div>
    </section>

    <section class="section" id="catalog">
      <div class="container">
        <h2>בחרו את התוכן שמתאים לכם עכשיו</h2>
        <div class="filters" role="search">
          <fieldset class="flt-topics">
            <legend>סינון לפי נושא</legend>
            <div class="chips">
              ${[{ id: "", name: "הכול" }, ...TOPICS].map((t) => `<label class="chip"><input type="radio" name="flt-topic" value="${t.id}" ${t.id === fTopic ? "checked" : ""}><span>${t.icon ? icon(t.icon) : ""}${t.short || t.name}</span></label>`).join("")}
            </div>
          </fieldset>
          <div class="flt-row">
            <div>
              <label for="flt-age">סינון לפי גיל</label>
              <select id="flt-age"><option value="">כל הגילאים</option>${AGES.map((a) => `<option value="${a.id}" ${a.id === fAge ? "selected" : ""}>${a.label}</option>`).join("")}</select>
            </div>
            <div>
              <label for="flt-q">חיפוש בספרייה</label>
              <div class="search-wrap">${icon("search")}<input id="flt-q" type="search" placeholder="למשל: ספר, ארוחה, משחק"></div>
            </div>
          </div>
        </div>
        <div class="result-meta"><span id="lib-count" aria-live="polite"></span><span>הפריטים כאן הם דוגמאות למבנה הספרייה</span></div>
        <div class="lib-grid" id="lib-grid"></div>

        <div class="join-box" id="join">
          <span class="join-ic" aria-hidden="true">${icon("book")}</span>
          <div>
            <p class="join-title">הצטרפות לספרייה</p>
            <p class="note mb-0">פרטי הגישה, המחיר ותנאי המנוי מופיעים כאן לפני ההצטרפות.</p>
          </div>
          <button class="btn btn-primary" type="button" data-join>לפרטי ההצטרפות</button>
        </div>

        <div class="note-box" style="margin-top:20px">${icon("info")}<p>ההדרכות מספקות מידע כללי ואינן כוללות הערכה אישית של הילד או התאמת טיפול.</p></div>
      </div>
    </section>`;
  }

  function renderLibraryGrid() {
    const grid = document.getElementById("lib-grid");
    if (!grid) return;
    const age = document.getElementById("flt-age").value;
    const tEl = document.querySelector('input[name="flt-topic"]:checked');
    const topic = tEl ? tEl.value : "";
    const q = document.getElementById("flt-q").value.trim();
    const items = LIBRARY.filter((it) => {
      if (age && it.age !== age) return false;
      if (topic && it.topic !== topic) return false;
      if (q) {
        const hay = [it.title, ageById(it.age).label, topicById(it.topic).name, it.includes.join(" ")].join(" ");
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    document.getElementById("lib-count").textContent = items.length ? `${items.length} הדרכות` : "";
    grid.innerHTML = items.length
      ? items.map(libCard).join("")
      : `<div class="empty" style="grid-column:1/-1">${icon("search")}<p class="mb-0">לא מצאנו הדרכה שמתאימה לבחירה הזו. נסו לשנות את הסינון.</p></div>`;
  }

  function viewAccount() {
    const myAge = store.get("age", "");
    const recent = LIBRARY.find((x) => x.id === store.get("recent", ""));
    return `
    <section class="page-head">
      <div class="container ph-grid">
        <div>
          <span class="eyebrow">האזור האישי</span>
          <h1>טוב שחזרתם</h1>
          <p class="lead mb-0">מה תרצו לפתוח היום?</p>
        </div>
        ${headMark("smiley")}
      </div>
    </section>
    <section class="section-sm pt-0">
      <div class="container">
        <div class="dash-grid">
          <button class="dash-tile dash-main" type="button" data-resume>
            <span class="topic-icon">${icon("resume")}</span>
            <span><strong>המשך צפייה</strong><small>${recent ? recent.title : "עוד לא התחלתם לצפות בהדרכה"}</small></span>
          </button>
          <button class="dash-tile" type="button" data-scroll="saved-panel"><span class="topic-icon">${icon("bookmark")}</span><strong>התוכן ששמרתי</strong></button>
          <a class="dash-tile" href="${myAge ? "#/age/" + myAge : "#/age"}"><span class="topic-icon">${icon("calendar")}</span><strong>לפי גיל</strong></a>
          <a class="dash-tile" href="#/topics"><span class="topic-icon">${icon("blocks")}</span><strong>לפי נושא</strong></a>
          <button class="dash-tile" type="button" data-scroll="sheets-panel"><span class="topic-icon">${icon("sheet")}</span><strong>דפי העזר שלי</strong></button>
        </div>

        <div class="account-cols">
          <div class="account-main">
            <div class="panel" id="saved-panel">
              <h2>התוכן ששמרתי</h2>
              <div id="saved-list"></div>
            </div>
            <div class="panel" id="sheets-panel">
              <h2>דפי העזר שלי</h2>
              <div id="sheets-list"></div>
            </div>
          </div>
          <aside class="panel panel-age">
            <h2>קבוצת הגיל שלי</h2>
            <div class="field" style="margin-bottom:10px">
              <label for="my-age" class="sr-only">קבוצת הגיל</label>
              <select id="my-age">
                <option value="">בחרו קבוצת גיל</option>
                ${AGES.map((a) => `<option value="${a.id}" ${a.id === myAge ? "selected" : ""}>${a.label}</option>`).join("")}
              </select>
            </div>
            <p class="note">אפשר לשנות את קבוצת הגיל בכל עת.</p>
            <a class="btn btn-outline btn-sm" id="my-age-link" href="${myAge ? "#/age/" + myAge : "#/age"}">לתוכן המתאים לגיל</a>
          </aside>
        </div>
      </div>
    </section>`;
  }

  function renderAccountLists() {
    const saved = getSaved().map((id) => LIBRARY.find((x) => x.id === id)).filter(Boolean);
    const emptyHtml = `<div class="empty">${icon("bookmark")}<p>עוד לא שמרתם הדרכות. לחצו על סימן השמירה ליד תוכן שתרצו לחזור אליו.</p><a class="btn btn-primary btn-sm" href="#/library">למציאת הדרכה</a></div>`;
    const row = (it) => `<div class="saved-item ${topicById(it.topic).cls}">
      <span class="topic-icon">${icon(topicById(it.topic).icon)}</span>
      <div class="grow"><strong>${it.title}</strong><small>${ageById(it.age).label} · ${it.includes.join(" + ")}</small></div>
      <button class="btn btn-ghost btn-sm" type="button" data-open="${it.id}">פתיחה</button>
    </div>`;
    const sl = document.getElementById("saved-list");
    const sh = document.getElementById("sheets-list");
    if (sl) sl.innerHTML = saved.length ? `<div class="saved-list">${saved.map(row).join("")}</div>` : emptyHtml;
    const sheets = saved.filter((it) => it.includes.includes("דף עזר"));
    if (sh) sh.innerHTML = sheets.length
      ? `<div class="saved-list">${sheets.map(row).join("")}</div>`
      : `<p class="note mb-0">דפי עזר מתוך הדרכות ששמרתם יופיעו כאן.</p>`;
  }

  function viewFaq() {
    return `
    <section class="page-head faq-page">
      <div class="container faq-layout">
        <div class="faq-side">
          <span class="eyebrow">שאלות נפוצות</span>
          <h1>שאלות שחוזרות על עצמן</h1>
          ${headMark("chat", "green")}
        </div>
        ${faqBlock()}
      </div>
    </section>
    ${contactCta("לא מצאתם תשובה?", "אפשר לכתוב לי ולברר.", "לפנייה ללירון")}`;
  }

  const LEGAL = {
    privacy: "מדיניות פרטיות",
    terms: "תנאי שימוש",
    accessibility: "הצהרת נגישות",
  };
  function viewLegal(id) {
    const title = LEGAL[id];
    if (!title) return viewNotFound();
    return `
    <section class="page-head legal"><div class="container"><div class="prose">
      <nav class="legal-tabs" aria-label="מסמכים">
        ${Object.entries(LEGAL).map(([k, v]) => `<a href="#/legal/${k}" ${k === id ? 'aria-current="page"' : ""}>${v}</a>`).join("")}
      </nav>
      <h1>${title}</h1>
      ${slot("הנוסח המלא יתווסף כאן לאחר בדיקה משפטית.")}
    </div></div></section>`;
  }

  function viewNotFound() {
    return `<section class="page-head not-found"><div class="container ph-grid">
      <div>
        <h1>העמוד לא נמצא</h1><p class="lead">ייתכן שהקישור השתנה.</p>
        <div class="actions">
          <a class="btn btn-primary" href="#/">לעמוד הבית</a>
          <a class="btn btn-ghost" href="#/age">לפי גיל</a>
          <a class="btn btn-ghost" href="#/topics">לפי נושא</a>
        </div>
      </div>
      ${headMark("search")}
    </div></section>`;
  }

  /* ================== מודאל ================== */
  const modal = document.getElementById("modal");
  const modalBody = document.getElementById("modal-body");
  let lastFocus = null;

  function openModal(html) {
    lastFocus = document.activeElement;
    modalBody.innerHTML = html;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal-close").focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function openItem(id) {
    const it = LIBRARY.find((x) => x.id === id);
    if (!it) return;
    store.set("recent", id);
    const t = topicById(it.topic);
    const a = ageById(it.age);
    const saved = isSaved(id);
    openModal(`
      <span class="badge ${it.open ? "badge-open" : "badge-sub"}">${it.open ? "פתוח לצפייה" : "כלול במנוי"}</span>
      <h2 id="modal-title" style="margin-top:10px">${it.title}</h2>
      <p class="note mb-0">${a.label} · ${t.name} · ${it.dur} דקות</p>
      <div class="video-ph"><div><span class="play">${PLAY}</span>${it.open ? "כאן יוטמע סרטון ההדגמה" : "התוכן זמין למנויים"}</div></div>
      <p style="font-weight:600;margin-bottom:8px">מה ההדרכה כוללת?</p>
      <ul class="check-list">${it.includes.map((x) => `<li>${x}</li>`).join("")}</ul>
      <div class="actions">
        <button class="btn ${saved ? "btn-ghost" : "btn-primary"}" type="button" data-save="${id}" aria-pressed="${saved}">${icon("bookmark")}${saved ? "שמור באזור האישי" : "שמירה לאזור האישי"}</button>
        ${it.open ? "" : `<button class="btn btn-outline" type="button" data-join>לפרטי ההצטרפות</button>`}
      </div>
      <p class="note" style="margin:16px 0 0">ההדרכות מספקות מידע כללי ואינן כוללות הערכה אישית של הילד או התאמת טיפול.</p>`);
  }

  function openJoin() {
    openModal(`
      <h2 id="modal-title">פרטי ההצטרפות</h2>
      <p>פרטי הגישה, המחיר ותנאי המנוי יופיעו כאן לפני ההצטרפות, כך שתוכלו לדעת בדיוק מה כלול.</p>
      ${slot("מחיר, משך המנוי, מה כלול ותנאי ביטול יתווספו כאן.")}
      <div class="actions" style="margin-top:20px">
        <a class="btn btn-primary" href="#/consult" data-close>לשאלה על הספרייה</a>
        <button class="btn btn-ghost" type="button" data-close>חזרה לספרייה</button>
      </div>`);
  }

  /* ================== Toast ================== */
  const toastEl = document.getElementById("toast");
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ================== טופס ================== */
  function bindForm() {
    const form = document.getElementById("consult-form");
    if (!form) return;

    const rules = {
      name: (v) => v.trim().length >= 2,
      phone: (v) => { const d = v.replace(/\D/g, ""); return /^(0\d{8,9}|972\d{8,9})$/.test(d); },
      email: (v) => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()),
      childAge: (v) => !!v,
    };
    const check = (el) => {
      const rule = rules[el.name];
      if (!rule) return true;
      const ok = rule(el.value);
      el.closest(".field").classList.toggle("invalid", !ok);
      el.setAttribute("aria-invalid", String(!ok));
      return ok;
    };
    form.querySelectorAll(".field").forEach((f, i) => {
      const ctl = f.querySelector("input:not([type=radio]), select, textarea");
      if (!ctl) return;
      const ids = [];
      f.querySelectorAll(".hint, .error").forEach((m, j) => { m.id = m.id || `f${i}-msg${j}`; ids.push(m.id); });
      if (ids.length) ctl.setAttribute("aria-describedby", ids.join(" "));
      if (ctl.required) ctl.setAttribute("aria-required", "true");
    });
    form.querySelectorAll("input, select").forEach((el) => {
      el.addEventListener("blur", () => { if (el.value) check(el); });
      el.addEventListener("input", () => { if (el.closest(".field") && el.closest(".field").classList.contains("invalid")) check(el); });
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const fields = ["name", "phone", "email", "childAge"].map((n) => form.elements[n]);
      const results = fields.map(check);
      const firstBad = fields[results.indexOf(false)];
      if (firstBad) { firstBad.focus(); return; }

      const data = Object.fromEntries(new FormData(form).entries());
      const btn = form.querySelector('button[type="submit"]');
      const err = document.getElementById("send-error");
      err.style.display = "none";
      btn.disabled = true;
      btn.textContent = "שולחים…";

      try {
        if (CONFIG.formEndpoint) {
          const res = await fetch(CONFIG.formEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(data),
          });
          if (!res.ok) throw new Error("send failed");
        }
        const card = document.getElementById("form-card");
        card.innerHTML = `<div class="success" tabindex="-1" id="success-msg">
          <div class="success-icon">${icon("check")}</div>
          <h2>הפנייה נשלחה</h2>
          <p class="lead mb-0">תודה ששיתפתם — אחזור אליכם לבירור הפרטים.</p>
        </div>`;
        document.getElementById("success-msg").focus();
      } catch (ex) {
        err.style.display = "block";
        btn.disabled = false;
        btn.textContent = "שליחת הפנייה";
      }
    });
  }

  /* ================== חשיפה בגלילה ================== */
  const io = "IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches
    ? new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.12 })
    : null;
  function observeReveals() {
    main.querySelectorAll(".reveal").forEach((el, i) => {
      if (!io) { el.classList.add("in"); return; }
      el.style.setProperty("--d", (i % 4) * 70 + "ms");
      io.observe(el);
    });
  }

  /* ================== ניתוב ================== */
  const main = document.getElementById("main");
  const navEl = document.getElementById("site-nav");
  const navToggle = document.querySelector(".nav-toggle");

  const TITLES = {
    "": "ביס־סייפ | לירון מעודה־כהן, קלינאית תקשורת",
    age: "לפי גיל | ביס־סייפ",
    topics: "לפי נושא | ביס־סייפ",
    topic: "לפי נושא | ביס־סייפ",
    about: "עליי | ביס־סייפ",
    consult: "ייעוץ אישי | ביס־סייפ",
    library: "ספריית ההדרכות | ביס־סייפ",
    account: "האזור האישי | ביס־סייפ",
    faq: "שאלות נפוצות | ביס־סייפ",
    legal: "ביס־סייפ",
  };

  function scrollToId(id, smooth) {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  }

  /* תוכן העניינים בעמוד גיל מסמן את המקטע שקוראים עכשיו */
  let tocSpy = null;
  function watchToc() {
    if (tocSpy) { tocSpy.disconnect(); tocSpy = null; }
    const btns = [...document.querySelectorAll(".toc button[data-scroll]")];
    if (!btns.length || !("IntersectionObserver" in window)) return;
    const setActive = (id) => btns.forEach((b) => {
      const on = b.dataset.scroll === id;
      b.classList.toggle("active", on);
      if (on) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    tocSpy = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
    }, { rootMargin: "-35% 0px -60% 0px" });
    btns.forEach((b) => { const s = document.getElementById(b.dataset.scroll); if (s) tocSpy.observe(s); });
  }

  function route() {
    const raw = location.hash.replace(/^#\/?/, "");
    const [path, query] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    const params = new URLSearchParams(query || "");
    const [p0, p1, p2] = parts;

    let html;
    switch (p0 || "") {
      case "": html = viewHome(); break;
      case "age": html = p1 ? viewAge(p1) : viewAgeIndex(); break;
      case "topics": html = viewTopics(); break;
      case "topic": html = viewTopic(p1); break;
      case "about": html = viewAbout(); break;
      case "consult": html = viewConsult(params); break;
      case "library": html = viewLibrary(params); break;
      case "account": html = viewAccount(); break;
      case "faq": html = viewFaq(); break;
      case "legal": html = viewLegal(p1); break;
      default: html = viewNotFound();
    }
    main.innerHTML = html;

    // כותרת
    let title = TITLES[p0 || ""] || TITLES[""];
    if (p0 === "age" && p1 && ageById(p1)) title = `${ageById(p1).label} | ביס־סייפ`;
    if (p0 === "topic" && topicById(p1)) title = `${topicById(p1).name} | ביס־סייפ`;
    if (p0 === "legal" && LEGAL[p1]) title = `${LEGAL[p1]} | ביס־סייפ`;
    document.title = title;

    // מצב תפריט
    const navKey = p0 === "topic" ? "topics" : p0;
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === navKey) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    navEl.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");

    // אתחול לפי עמוד
    if (p0 === "library") {
      document.getElementById("flt-age").addEventListener("change", renderLibraryGrid);
      document.querySelectorAll('input[name="flt-topic"]').forEach((r) => r.addEventListener("change", renderLibraryGrid));
      if (!document.querySelector('input[name="flt-topic"]:checked')) document.querySelector('input[name="flt-topic"]').checked = true;
      document.getElementById("flt-q").addEventListener("input", renderLibraryGrid);
      renderLibraryGrid();
    }
    if (p0 === "account") {
      renderAccountLists();
      document.getElementById("my-age").addEventListener("change", (e) => {
        store.set("age", e.target.value);
        const href = e.target.value ? "#/age/" + e.target.value : "#/age";
        document.getElementById("my-age-link").setAttribute("href", href);
        toast("קבוצת הגיל עודכנה");
      });
    }
    if (p0 === "age" && p1) {
      const sw = document.getElementById("age-switch");
      if (sw) sw.addEventListener("change", (e) => { location.hash = "#/age/" + e.target.value; });
    }
    watchToc();
    if (p0 === "consult") bindForm();

    observeReveals();
    main.focus({ preventScroll: true });
    const target = p0 === "age" && p2 ? "sec-" + p2 : null;
    if (target) requestAnimationFrame(() => scrollToId(target, false));
    else window.scrollTo(0, 0);
  }

  /* ================== אירועים גלובליים ================== */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-scroll],[data-open],[data-save],[data-join],[data-close],[data-resume]");
    if (!el) return;

    if (el.hasAttribute("data-close")) {
      closeModal();
      return; // קישורים עם data-close ממשיכים לנווט
    }
    if (el.dataset.scroll) {
      e.preventDefault();
      scrollToId(el.dataset.scroll, true);
      document.querySelectorAll(".toc button").forEach((b) => b.classList.toggle("active", b === el));
      return;
    }
    if (el.dataset.open) { openItem(el.dataset.open); return; }
    if (el.hasAttribute("data-join")) { if (!modal.hidden) closeModal(); openJoin(); return; }
    if (el.hasAttribute("data-resume")) {
      const r = store.get("recent", "");
      if (r) openItem(r); else toast("עוד לא התחלתם לצפות בהדרכה");
      return;
    }
    if (el.dataset.save) {
      const id = el.dataset.save;
      const nowSaved = toggleSaved(id);
      document.querySelectorAll(`[data-save="${id}"]`).forEach((b) => {
        b.setAttribute("aria-pressed", String(nowSaved));
        if (b.classList.contains("save-btn")) b.setAttribute("aria-label", nowSaved ? "הסרה מהתוכן השמור" : "שמירה לצפייה מאוחרת");
        else {
          b.className = "btn " + (nowSaved ? "btn-ghost" : "btn-primary");
          b.innerHTML = icon("bookmark") + (nowSaved ? "שמור באזור האישי" : "שמירה לאזור האישי");
        }
      });
      toast(nowSaved ? "נשמר באזור האישי" : "הוסר מהתוכן השמור");
      renderAccountLists();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (modal.hidden) return;
    if (e.key === "Escape") { closeModal(); return; }
    if (e.key === "Tab") {
      const f = [...modal.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  navToggle.addEventListener("click", () => {
    const open = navEl.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });

  document.getElementById("year").textContent = new Date().getFullYear();
  window.addEventListener("hashchange", route);
  route();
})();
