// Tera Sathi v1p — soft-launch app. Everything stays on this phone: no server,
// no account, no analytics, no background network requests. User-confirmed links may open other apps.
'use strict';
const KEY = 'terasathi_v1p';
const VERSION = 'v1p-2026-12-01-portal';

// ───── state (device only) ─────
const fresh = () => ({ lang:'', simple:false, text:'normal', theme:'light', cards:[], people:[], checkin:{ to:[], time:'09:00', last:'', streak:0, msg:'' }, fraud:{}, fraudNotes:{ complaint:'', bank:'' }, alert:{ location:true, medical:false }, medicines:[], doses:{}, readings:[], records:[], appointments:[], bloodRequests:[], activity:[], lastBackup:'', started:false });
// Mobility and care needs (V7 "Mobility and care needs") and what the QR / Medical ID may show.
const MOBILITY = [['stick','Walks with a stick','छड़ी के सहारे चलते हैं'],['wheelchair','Uses a wheelchair','व्हीलचेयर इस्तेमाल करते हैं'],['bedridden','Bedridden','बिस्तर पर हैं'],['oxygen','Needs oxygen','ऑक्सीजन चाहिए'],['hearing','Hard of hearing','कम सुनाई देता है'],['memory','Memory problems','याददाश्त की समस्या']];
const SHOWN = [['dob','Date of birth','जन्म तिथि',true],['group','Blood group','ब्लड ग्रुप',true],['allergies','Allergies','एलर्जी',true],['conditions','Illnesses','बीमारियाँ',true],['meds','Medicines','दवाइयाँ',true],['contacts','Who to call','किसे फ़ोन करें',true],['address','Home address and getting in','घर का पता और अंदर कैसे आएँ',false],['insurance','Insurance','बीमा',false]];
// Anything read from storage or a backup file is cleaned field by field: wrong types are dropped,
// ids are letters and digits only (they are used inside button actions), lengths are capped.
function cleanState(d){
  const f = fresh(); const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(d)) return f;
  const str = (v, n) => (typeof v === 'string' || typeof v === 'number') ? String(v).slice(0, n) : '';
  const newId = () => Math.random().toString(36).slice(2, 9);
  const seen = new Set(); const okId = v => { const id = (typeof v === 'string' && /^[a-z0-9]{1,16}$/i.test(v) && !seen.has(v)) ? v : newId(); seen.add(id); return id; };
  const CK = ['name','dob','group','phone','address','landmark','conditions','allergies','meds','doctor','callName','callPhone','pref','insurance','notes','floor','access','crewNotes','nearbyName','nearbyPhone'];
  const MOBK = ['stick','wheelchair','bedridden','oxygen','hearing','memory']; const SHOWD = { dob:true, group:true, allergies:true, conditions:true, meds:true, contacts:true, address:false, insurance:false };
  let selfSeen = false;
  f.cards = (Array.isArray(d.cards) ? d.cards : []).filter(obj).slice(0, 6).map(c => { const o = { id: okId(c.id), self: c.self === true && !selfSeen, who: str(c.who, 40) }; if (o.self) selfSeen = true; CK.forEach(k => { o[k] = str(c[k], 300); }); o.mobility = (Array.isArray(c.mobility) ? c.mobility : []).filter(m => MOBK.includes(m)); o.shown = {}; Object.keys(SHOWD).forEach(k => { o.shown[k] = obj(c.shown) && typeof c.shown[k] === 'boolean' ? c.shown[k] : SHOWD[k]; }); if (!['A+','A-','B+','B-','AB+','AB-','O+','O-'].includes(o.group)) o.group = ''; return o; }).filter(c => c.name);
  let favSeen = false;
  f.people = (Array.isArray(d.people) ? d.people : []).filter(obj).slice(0, 50).map(x => { const o = { id: okId(x.id), name: str(x.name, 60), phone: str(x.phone, 20), rel: str(x.rel, 30), area: str(x.area, 60), fav: x.fav === true && !favSeen, alert: x.alert !== false }; if (o.fav) favSeen = true; return o; }).filter(x => x.name && x.phone);
  const ci = obj(d.checkin) ? d.checkin : {}; const pids = new Set(f.people.map(x => x.id));
  f.checkin = { to: (Array.isArray(ci.to) ? ci.to : []).filter(x => typeof x === 'string' && pids.has(x)), time: /^\d\d:\d\d$/.test(ci.time) ? ci.time : '09:00', last: /^\d{4}-\d\d-\d\d$/.test(ci.last) ? ci.last : '', streak: Number.isInteger(ci.streak) && ci.streak >= 0 && ci.streak < 100000 ? ci.streak : 0, msg: str(ci.msg, 160) };
  f.fraud = {}; if (obj(d.fraud)) ['call','bank','report','keep','stop','change','police'].forEach(k => { if (d.fraud[k] === true) f.fraud[k] = true; });
  const fn = obj(d.fraudNotes) ? d.fraudNotes : {}; f.fraudNotes = { complaint: str(fn.complaint, 60), bank: str(fn.bank, 60) };
  f.lang = ['en','hi'].includes(d.lang) ? d.lang : ''; f.simple = d.simple === true; f.text = ['normal','large','xl'].includes(d.text) ? d.text : 'normal';
  f.theme = d.theme === 'dark' ? 'dark' : 'light'; f.started = d.started === true;
  const al = obj(d.alert) ? d.alert : {}; f.alert = { location: al.location !== false, medical: al.medical === true };
  const arr = (v, max) => (Array.isArray(v) ? v : []).filter(obj).slice(-max);
  const HM = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = /^\d{4}-\d\d-\d\d$/;
  const timesOf = v => (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[\s,;]+/) : []).map(t => String(t).trim().replace(/^(\d):/, '0$1:')).filter(t => HM.test(t));
  f.medicines = arr(d.medicines,50).map(x=>{ const times = [...new Set(timesOf(x.times))].sort().slice(0, 6); const left = Number.isInteger(x.left) && x.left >= 0 && x.left < 100000 ? x.left : null;
    return { id:okId(x.id), name:str(x.name,80), dose:str(x.dose,80), times, prn: x.prn === true || !times.length, forWhom:str(x.forWhom,50), left, note:str(x.note,120) }; }).filter(x=>x.name);
  const mids = new Set(f.medicines.map(m => m.id)); f.doses = {};
  if (obj(d.doses)) Object.keys(d.doses).filter(k => DAY.test(k)).sort().slice(-14).forEach(day => { const v = d.doses[day]; if (!obj(v)) return; const o = {};
    Object.keys(v).forEach(k => { const [mid, t] = k.split('@'); if (mids.has(mid) && HM.test(t || '') && (v[k] === 't' || v[k] === 's')) o[k] = v[k]; }); f.doses[day] = o; });
  f.readings = arr(d.readings,300).map(x=>{ const kind = ['bp','sugar','weight'].includes(x.kind) ? x.kind : ''; const a = Number(x.a), b = Number(x.b);
    return { id:okId(x.id), kind, a: Number.isFinite(a) ? a : NaN, b: kind === 'bp' && Number.isFinite(b) ? b : null, when: kind === 'sugar' && ['fasting','after','random'].includes(x.when) ? x.when : '', at: str(x.at, 32), forWhom: str(x.forWhom, 50) }; }).filter(x => x.kind && Number.isFinite(x.a) && !isNaN(Date.parse(x.at)) && (x.kind !== 'bp' || Number.isFinite(x.b)));
  let fileBudget=1200000; f.records = arr(d.records,8).map(x=>{let data=typeof x.data==='string'&&/^data:(application\/pdf|image\/(jpeg|png));base64,/.test(x.data)&&x.data.length<=250000&&x.data.length<=fileBudget?x.data:'';fileBudget-=data.length;return{id:okId(x.id),name:str(x.name,80),date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:'',forWhom:str(x.forWhom,50),notes:str(x.notes,500),fileName:str(x.fileName,100),mime:['application/pdf','image/jpeg','image/png'].includes(x.mime)?x.mime:'',data,added:/^\d{4}-\d\d-\d\d$/.test(x.added)?x.added:''}}).filter(x=>x.name&&x.data);
  f.appointments=arr(d.appointments,100).map(x=>({id:okId(x.id),title:str(x.title,80),where:str(x.where,100),date:/^\d{4}-\d\d-\d\d$/.test(x.date)?x.date:'',time:/^\d\d:\d\d$/.test(x.time)?x.time:'09:00',forWhom:str(x.forWhom,50),notes:str(x.notes,300),remind:['2h','1d','2d','none'].includes(x.remind)?x.remind:'1d'})).filter(x=>x.title&&x.date);
  f.bloodRequests=arr(d.bloodRequests,20).map(x=>({id:okId(x.id),group:['A+','A-','B+','B-','AB+','AB-','O+','O-'].includes(x.group)?x.group:'',component:str(x.component,40),units:Number.isInteger(x.units)&&x.units>=1&&x.units<=20?x.units:1,area:str(x.area,100),urgency:['Planned','Within hours','Right now'].includes(x.urgency)?x.urgency:'Planned',neededBy:/^\d{4}-\d\d-\d\d$/.test(x.neededBy)?x.neededBy:'',created:str(x.created,32)})).filter(x=>x.area);
  f.activity=arr(d.activity,100).map(x=>({id:okId(x.id),at:str(x.at,32),en:str(x.en||x.title,120),hi:str(x.hi||x.title,120),detail:str(x.detail,160)})).filter(x=>x.en);
  f.lastBackup = typeof d.lastBackup === 'string' && !isNaN(Date.parse(d.lastBackup)) ? d.lastBackup.slice(0, 32) : '';
  return f;
}
let S = (() => { try { return cleanState(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return fresh(); } })();
let saveFailed = false;
function save(){ try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch (e) { saveFailed = true; } }
let UI = { sheet:null, toast:[], editCard:null, editPerson:null, showCard:null, away:{ card:'', kind:'medical' }, q:'' };

// ───── words ─────
const L = (en, hi) => (S.lang === 'hi' && hi) ? hi : en;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => esc(v[k] ?? ''));

// ───── icons (drawn here, so the app needs nothing from outside) ─────
const P = {
  phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
  alert:'<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>',
  card:'<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2.5"/><path d="M13 10h6M13 14h4"/>',
  plane:'<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z"/>',
  users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  home:'<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
  back:'<path d="M19 12H5M12 19l-7-7 7-7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  trash:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4h6v2"/>',
  chat:'<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-3.8-.9L3 21l1.9-5.7A8.5 8.5 0 1 1 21 11.5z"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  link:'<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  print:'<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  star:'<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  fire:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3.3.3 1.5 1.3 2.8 2.5 2.8z"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
};
const MS = { phone:'call', alert:'emergency', card:'badge', plane:'flight', list:'contact_phone', shield:'gpp_maybe', pin:'share_location', check:'check_circle', heart:'favorite', users:'group', gear:'settings', home:'home', back:'arrow_back', plus:'add', edit:'edit', trash:'delete', chat:'chat', x:'close', search:'search', link:'open_in_new', calendar:'calendar_add_on', print:'print', download:'download', upload:'upload', star:'star', info:'info', fire:'local_fire_department', menu:'menu', chev:'chevron_right', warn:'warning', where:'location_on', tick:'check' };
// The QR icon is drawn here: it is not in the icon font kept inside the app.
const QR_ICON = '<svg viewBox="0 0 24 24" width="1em" height="1em" fill="currentColor" style="font-size:1.25em;vertical-align:-.2em"><path d="M3 3h8v8H3zm2 2v4h4V5zm8-2h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4zm8-2h3v3h-3zm3 3h2v2h-2zm2-3h3v3h-3zm-5 5h3v3h-3zm5 0h3v3h-3z"/></svg>';
const ic = (n, cls='') => n === 'qr' ? `<span class="${cls}" aria-hidden="true" style="display:inline-flex">${QR_ICON}</span>` : `<span class="ms fill ${cls}" aria-hidden="true">${MS[n] || 'info'}</span>`;

// ───── helpers ─────
const go = h => { location.hash = h; };
const uid = () => Math.random().toString(36).slice(2, 9);
const digits = p => String(p || '').replace(/\D/g, '');
const waNum = p => { let d = digits(p); if (d.startsWith('00')) d = d.slice(2); if (d.length === 11 && d[0] === '0') d = d.slice(1); return d.length === 10 ? '91' + d : d; };
const phoneOk = p => { const n = waNum(p); return /^91[1-9]\d{9}$/.test(n) || (/^\d{11,15}$/.test(n) && !n.startsWith('91') && !/^0+$/.test(n)); };
const waLink = (phone, text) => `https://wa.me/${phone ? waNum(phone) : ''}?text=${encodeURIComponent(text)}`;
const tel = n => 'tel:' + String(n).replace(/[^\d+]/g, '');
const callBtn = (n, label, cls='primary') => `<a class="btn ${cls}" href="${tel(n)}">${ic('phone')} ${esc(label)}</a>`;
const dayOf = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => dayOf(new Date());
const dayAdd = n => { const d = new Date(); d.setDate(d.getDate() + n); return dayOf(d); };
// A short local history (V7 Activity): kept in both languages so it follows the language switch.
const logAct = (en, hi, detail = '') => { S.activity.unshift({ id: uid(), at: new Date().toISOString(), en: String(en).slice(0, 120), hi: String(hi).slice(0, 120), detail: String(detail).slice(0, 160) }); S.activity = S.activity.slice(0, 100); };
const myCard = () => S.cards.find(c => c.self) || null;
function toast(msg){ const id = uid(); UI.toast.push({ id, msg }); drawToasts(); setTimeout(() => { UI.toast = UI.toast.filter(x => x.id !== id); drawToasts(); }, 3500); }
function drawToasts(){ const el = document.getElementById('toasts'); if (el) el.innerHTML = UI.toast.map(x => `<div class="toast" role="status">${esc(x.msg)}</div>`).join(''); }
const A = {}; window.A = A;

// ───── official numbers (government numbers; nothing here is a listing we checked) ─────
const NUMBERS = [
  ['Emergency','आपातकाल', [['112','National Emergency — police, fire, ambulance','राष्ट्रीय आपातकाल — पुलिस, आग, एम्बुलेंस'],['108','Ambulance (free)','एम्बुलेंस (मुफ़्त)'],['102','Pregnancy and infant transport','गर्भावस्था और शिशु परिवहन'],['101','Fire','आग'],['100','Police','पुलिस']]],
  ['Safety','सुरक्षा', [['181','Women helpline','महिला हेल्पलाइन'],['1091','Women in distress — police','मुश्किल में महिला — पुलिस'],['1098','CHILDLINE — child in danger','चाइल्डलाइन — ख़तरे में बच्चा'],['14567','Elderline — help for an older person','एल्डरलाइन — बुज़ुर्ग के लिए मदद']]],
  ['Health','स्वास्थ्य', [['14416','Tele-MANAS — someone to talk to, day and night','टेली-मानस — बात करने के लिए कोई, दिन-रात'],['104','Health advice by phone','फ़ोन पर स्वास्थ्य सलाह'],['14555','Ayushman Bharat — free treatment','आयुष्मान भारत — मुफ़्त इलाज'],['1800-180-8080','Jan Aushadhi — cheaper generic medicines','जन औषधि — सस्ती जेनेरिक दवाइयाँ']]],
  ['Money and rights','पैसा और अधिकार', [['1930','Cyber fraud — online or bank fraud','साइबर धोखाधड़ी — ऑनलाइन या बैंक'],['1915','National Consumer Helpline — overcharged or cheated','राष्ट्रीय उपभोक्ता हेल्पलाइन — ज़्यादा पैसे या धोखा'],['15100','Free legal aid (NALSA)','मुफ़्त क़ानूनी मदद (नालसा)']]],
];
const LINKS = [
  ['cybercrime.gov.in','https://cybercrime.gov.in','Report online fraud','ऑनलाइन धोखाधड़ी रिपोर्ट करें'],
  ['beneficiary.nha.gov.in','https://beneficiary.nha.gov.in','Check Ayushman eligibility','आयुष्मान पात्रता जाँचें'],
  ['janaushadhi.gov.in','https://janaushadhi.gov.in','Find a Jan Aushadhi store','जन औषधि केंद्र खोजें'],
  ['eraktkosh.mohfw.gov.in','https://eraktkosh.mohfw.gov.in','Blood centres and stock (government portal)','ब्लड सेंटर और स्टॉक (सरकारी पोर्टल)'],
  ['consumerhelpline.gov.in','https://consumerhelpline.gov.in','File a consumer complaint','उपभोक्ता शिकायत दर्ज करें'],
];

// ───── navigation ─────
const NAV = [
  ['home','home','Home','होम'], ['card','card','Emergency card','आपातकालीन कार्ड'], ['lockscreen','shield','Card on the lock screen','लॉक स्क्रीन पर कार्ड'], ['emergency','alert','Emergency','आपातकाल'],
  ['away','plane','Family in another city','दूसरे शहर में परिवार'], ['numbers','list','Right number','सही नंबर'], ['fraud','shield','Cyber fraud: first hour','साइबर धोखा: पहला घंटा'],
  ['location','pin','Share my location','मेरी लोकेशन भेजें'], ['checkin','heart','Daily "I\'m OK"','रोज़ "मैं ठीक हूँ"'], ['parent','users','Set it up for a parent','माता-पिता के लिए लगाएँ'], ['people','users','My people','मेरे लोग'], ['settings','gear','Settings','सेटिंग्स'],
];
const SCREENS = {};
function shell(id, inner){
  const navBtn = ([k,i,en,hi]) => `<button class="nav-item" ${id===k?'aria-current="page"':''} onclick="go('#/${k}')">${ic(i)}<span>${L(en,hi)}</span></button>`;
  const grp = (en, hi, keys) => `${en ? `<div class="group">${L(en,hi)}</div>` : ''}${keys.map(k => NAV.find(n => n[0] === k)).filter(Boolean).map(navBtn).join('')}`;
  const nav = grp('', '', ['home']) + grp('Be ready', 'तैयार रहें', ['card','qr','lockscreen','people','checkin','parent']) + grp('Help now', 'अभी मदद', ['emergency','away','numbers','fraud','location','findcare','blood']) + grp('My health', 'मेरी सेहत', ['health','medicines','readings','records','appointments']) + grp('Family & account', 'परिवार और खाता', ['family','activity','settings']);
  const bottom = [['emergency','alert','SOS','SOS'],['home','home','Home','होम'],['card','card','Card','कार्ड'],['numbers','list','Numbers','नंबर'],['more','menu','More','और']];
  return `<div class="app"><a class="skip" href="#content" onclick="event.preventDefault();document.getElementById('content').focus()">${L('Skip to content','सीधे सामग्री पर जाएँ')}</a>
  <nav class="side no-print" aria-label="${L('Main menu','मुख्य मेनू')}"><div class="logo"><span class="logo-mark">${ic('heart')}</span>${L('Tera Sathi','तेरा साथी')}</div>${nav}
    <div class="side-foot small muted" style="padding:10px">${L('Everything stays on this phone.','सब कुछ इसी फ़ोन पर रहता है।')}</div></nav>
  <div class="main"><header class="top no-print"><span class="top-logo"><span class="logo-mark">${ic('heart')}</span>${L('Tera Sathi','तेरा साथी')}</span><span class="grow hide-phone"></span>
    <button class="icon-btn" aria-label="${L('Language','भाषा')}" onclick="A.lang(S.lang==='hi'?'en':'hi')"><b style="font-size:13px">${S.lang==='hi'?'EN':'हिं'}</b></button>
    <button class="icon-btn" aria-label="${L('Text size','अक्षर का आकार')}" onclick="A.textSize()"><b style="font-size:14px">Aa</b></button>
    <a class="sos-btn" href="${tel('112')}" aria-label="${L('Call 112','112 पर फ़ोन करें')}">${ic('alert')}<span class="lbl">${L('Call 112','112 पर फ़ोन')}</span></a></header>
    ${UI.updated ? `<div class="banner" style="background:var(--primary-soft);color:var(--primary-ink)" role="status">${ic('info')}<span>${L('A new version of Tera Sathi is ready.','तेरा साथी का नया संस्करण तैयार है।')}</span><button class="btn primary sm" style="margin-left:auto" onclick="location.reload()">${L('Reload','फिर से खोलें')}</button></div>` : ''}
    ${saveFailed ? `<div class="banner" style="background:var(--red);color:#fff" role="alert">${ic('alert')}<span>${L('Could not save on this phone. Your last change may be lost — the phone may be full or in private mode. 112 / 108 still work.','इस फ़ोन पर सहेजा नहीं जा सका। आपका आख़िरी बदलाव खो सकता है — फ़ोन भरा हो सकता है या प्राइवेट मोड में हो। 112 / 108 फिर भी चलते हैं।')}</span></div>` : ''}
    <main class="content" id="content" tabindex="-1"><div class="wrap ${["home","numbers","more"].includes(id) ? "" : "narrow"}">${inner}</div></main></div>
  <nav class="bottom-bar no-print" aria-label="${L('Quick menu','जल्दी मेनू')}">${bottom.map(([k,i,en,hi]) => `<button class="${k==='emergency'?'sos':''}" ${id===k||(k==='more'&&!['emergency','home','card','numbers'].includes(id))?'aria-current="page"':''} onclick="go('#/${k}')">${ic(i)}${L(en,hi)}</button>`).join('')}</nav>
  ${UI.sheet ? `<div class="scrim" onclick="A.close()"></div><div class="sheet" role="dialog" aria-modal="true">${UI.sheet}</div>` : ''}
  <div class="toasts" id="toasts"></div></div>`;
}
const head = (title, sub = '', back = true) => `${back ? `<button class="back no-print" onclick="history.length>1?history.back():go('#/home')">${ic('back')} ${L('Back','वापस')}</button>` : ''}<div class="page-head"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div></div>`;

// ───── actions ─────
A.lang = l => { S.lang = l; save(); render(); };
A.textSize = () => { S.text = S.text === 'normal' ? 'large' : S.text === 'large' ? 'xl' : 'normal'; save(); render(); };
A.close = () => { UI.sheet = null; render(); };
A.toggle = k => { S[k] = !S[k]; save(); render(); };

// ───── first run ─────
SCREENS.welcome = () => `<div class="welcome">
  <aside class="hero"><div class="brand"><span class="logo-mark">${ic('heart')}</span>${L('Tera Sathi','तेरा साथी')}</div>
   <div><h1>${S.lang==='hi' ? '<span>आपका परिवार।</span><br><span>आपकी तैयारी।</span><br><span>आपका साथी।</span>' : '<span>Your family.</span><br><span>Ready.</span><br><span>Your sathi.</span>'}</h1>
    <p style="margin-top:14px;color:rgba(255,255,255,.85)">${L('Be ready before anything happens — and know who to call when it does.','कुछ होने से पहले तैयार रहें — और जब हो, तो पता हो किसे फ़ोन करना है।')}</p></div>
   <div class="pts"><div>${ic('card')}<span>${L('An emergency card for every family member, ready to show the ambulance.','परिवार के हर सदस्य के लिए आपातकालीन कार्ड, एम्बुलेंस को दिखाने के लिए तैयार।')}</span></div>
    <div>${ic('list')}<span>${L('The right official number for every problem.','हर समस्या के लिए सही सरकारी नंबर।')}</span></div>
    <div>${ic('heart')}<span>${L('A daily "I\'m OK" for parents who live alone.','अकेले रहने वाले माता-पिता के लिए रोज़ "मैं ठीक हूँ"।')}</span></div>
    <div>${ic('shield')}<span>${L('No account. Everything stays on your phone.','कोई खाता नहीं। सब कुछ आपके फ़ोन पर रहता है।')}</span></div></div>
   <div class="foot">${L('Tera Sathi does not send help by itself and is not a medical service.','तेरा साथी खुद मदद नहीं भेजता और मेडिकल सेवा नहीं है।')}</div></aside>
  <main class="welcome-main"><div class="row" style="width:min(460px,100%);justify-content:flex-end;margin-bottom:14px"><a class="btn soft-red sm" href="${tel('112')}">${ic('alert')} ${L('Emergency? Call 112','आपातकाल? 112 पर फ़ोन')}</a></div>
   <div class="card"><h2 style="font-size:1.6em;color:var(--navy)">${L('Welcome','स्वागत है')}</h2><p class="muted small" style="margin:6px 0 16px">Choose your language / अपनी भाषा चुनें</p>
    <div class="lang-pick"><button aria-pressed="${S.lang==='en'}" onclick="A.lang('en')">English</button><button aria-pressed="${S.lang==='hi'}" onclick="A.lang('hi')">हिंदी</button></div>
    ${S.lang ? `<div class="label" style="margin-top:16px">${L('Who will use this phone?','यह फ़ोन कौन इस्तेमाल करेगा?')}</div><div class="seg" style="margin-top:6px;display:flex">${[[false,'Me','मैं'],[true,'An older person — big buttons','बुज़ुर्ग — बड़े बटन']].map(([v,en,hi]) => `<button style="flex:1" aria-pressed="${S.simple===v}" onclick="S.simple=${v};save();render()">${L(en,hi)}</button>`).join('')}</div>
    <div class="callout info" style="margin-top:16px">${ic('shield')}<div>${L('No account and no sign-up. Everything you write stays on this phone — we have no server and see nothing.','कोई खाता नहीं, कोई साइन-अप नहीं। आप जो लिखते हैं वह इसी फ़ोन पर रहता है — हमारा कोई सर्वर नहीं, हम कुछ नहीं देखते।')}</div></div>
    <div class="callout warn" style="margin-top:10px">${ic('warn')}<div>${L('This app does not send help by itself and is not a medical service. In an emergency, call 112 or 108.','यह ऐप खुद मदद नहीं भेजता और यह मेडिकल सेवा नहीं है। आपातकाल में 112 या 108 पर फ़ोन करें।')}</div></div>
    <button class="btn primary lg block" style="margin-top:16px" onclick="S.started=true;save();go(S.people.length ? '#/home' : '#/first-contact');render()">${L('Start','शुरू करें')}</button>` : ''}
    <div class="sos-row" style="margin-top:14px">${callBtn('112','112','danger')}${callBtn('108','108','soft-red')}</div></div></main></div>`;

// ───── home ─────
const TILES = [
  ['card','card','Emergency card','आपातकालीन कार्ड','What the ambulance needs to know','एम्बुलेंस को क्या जानना है','teal'],
  ['away','plane','Family in another city','दूसरे शहर में परिवार','If something happens there','अगर वहाँ कुछ हो जाए','blue'],
  ['numbers','list','Right number','सही नंबर','Official numbers for every problem','हर समस्या के लिए सरकारी नंबर','violet'],
  ['fraud','shield','Cyber fraud: first hour','साइबर धोखा: पहला घंटा','Cheated online? Act fast','ऑनलाइन धोखा? जल्दी करें','amber'],
  ['location','pin','Share my location','मेरी लोकेशन भेजें','On WhatsApp, in one tap','व्हाट्सऐप पर, एक टैप में','red'],
  ['checkin','heart','Daily "I\'m OK"','रोज़ "मैं ठीक हूँ"','For parents who live alone','अकेले रहने वाले माता-पिता के लिए','green'],
  ['parent','users','Set it up for a parent','माता-पिता के लिए लगाएँ','On their phone, in 7 steps','उनके फ़ोन पर, 7 कदम में','blue'],
];
SCREENS.home = () => {
  const h = new Date().getHours(); const greet = h < 12 ? L('Good morning','सुप्रभात') : h < 17 ? L('Good afternoon','नमस्कार') : L('Good evening','शुभ संध्या');
  const fav = S.people.find(p => p.fav) || S.people[0];
  if (S.simple) return `<h1 style="margin-bottom:16px">${greet}</h1><div class="stack">
    ${callBtn('108', L('Call 108 — ambulance','108 पर फ़ोन — एम्बुलेंस'), 'danger lg block')}${callBtn('112', L('Call 112 — police, fire','112 पर फ़ोन — पुलिस, आग'), 'danger lg block')}
    ${fav ? `<a class="btn outline lg block" href="${tel(fav.phone)}">${ic('phone')} ${fill(L('Call {name}','{name} को फ़ोन करें'), { name: fav.name })}</a>` : `<button class="btn outline lg block" onclick="go('#/people')">${ic('users')} ${L('Add the person I call first','सबसे पहले जिसे फ़ोन करूँ उसे जोड़ें')}</button>`}
    <button class="big-ok" onclick="${S.checkin.to.length ? 'A.ok()' : "go('#/checkin')"}">${ic('check')} ${L('I\'m OK','मैं ठीक हूँ')}</button>
    ${S.checkin.to.length ? `<p class="small" style="text-align:center;color:var(--muted)">${L('WhatsApp opens with the message ready — then press the green Send ➤ arrow. Nothing is sent until you press it.','व्हाट्सऐप संदेश के साथ खुलेगा — फिर हरा भेजें ➤ तीर दबाएँ। जब तक आप नहीं दबाते, कुछ नहीं जाता।')}</p>` : ''}
    <button class="btn outline lg block" onclick="go('#/card')">${ic('card')} ${L('My emergency card','मेरा आपातकालीन कार्ड')}</button>
    <button class="btn ghost" onclick="A.toggle('simple')">${L('Show everything','सब दिखाएँ')}</button></div>`;
  const noCard = !myCard();
  const date = new Date().toLocaleDateString(S.lang === 'hi' ? 'hi-IN' : 'en-IN', { weekday:'long', day:'numeric', month:'long' });
  return `<div class="hello"><div><div class="eyebrow">${esc(date)}</div><h1>${greet}</h1><p class="muted">${L('Be ready before anything happens.','कुछ होने से पहले तैयार रहें।')}</p></div></div>
  <section class="card urgent" style="margin-bottom:16px"><div class="row top"><span class="ico red lg">${ic('alert')}</span><div class="grow"><h2>${L('Need urgent help?','तुरंत मदद चाहिए?')}</h2><p class="small muted" style="margin:4px 0 12px">${L('Works without internet. Your phone calls the number directly.','बिना इंटरनेट के चलता है। आपका फ़ोन सीधे नंबर मिलाता है।')}</p></div></div>
    <div class="sos-row">${callBtn('112', L('Call 112','112 पर फ़ोन'), 'danger lg')}${callBtn('108', L('Call 108','108 पर फ़ोन'), 'soft-red lg')}</div>
    <button class="btn outline block" style="margin-top:10px" onclick="go('#/emergency')">${ic('alert')} ${L('Emergency mode — what to do now','आपातकाल मोड — अभी क्या करें')}</button></section>
  ${noCard ? `<div class="callout info" style="margin-bottom:16px">${ic('card')}<div class="grow"><b>${L('Start here: make your emergency card','यहाँ से शुरू करें: अपना आपातकालीन कार्ड बनाएँ')}</b><br>${L('Two minutes now saves time when it matters.','अभी दो मिनट, ज़रूरत के समय बहुत समय बचाते हैं।')}</div><button class="btn primary sm" onclick="A.newCard(true)">${L('Make it','बनाएँ')}</button></div>` : ''}
  <div class="row between" style="margin:6px 0 10px"><h2>${L('Quick actions','जल्दी के काम')}</h2></div>
  <div class="need-grid">${TILES.map(([k,i,en,hi,sen,shi,c]) => `<button class="need-tile" onclick="go('#/${k}')"><span class="ico ${c}">${ic(i)}</span><span class="grow"><span class="t">${L(en,hi)}</span><br><span class="s">${L(sen,shi)}</span></span>${ic('chev','chev hide-phone')}</button>`).join('')}</div>
  <p class="footer-note">${L('Tera Sathi does not send help by itself and is not a medical service. Everything you write stays on this phone.','तेरा साथी खुद मदद नहीं भेजता और मेडिकल सेवा नहीं है। आप जो लिखते हैं वह इसी फ़ोन पर रहता है।')}</p>`;
};
SCREENS.more = () => `${head(L('Everything','सब कुछ'), '', false)}<div class="stack s">${NAV.filter(n => n[0] !== 'home').map(([k,i,en,hi]) => `<button class="need-tile" style="flex-direction:row;align-items:center" onclick="go('#/${k}')"><span class="ico teal">${ic(i)}</span><span class="t grow">${L(en,hi)}</span>${ic('chev','chev')}</button>`).join('')}</div>`;

// ───── emergency mode ─────
SCREENS.emergency = () => { const who = S.cards.filter(x => !x.self); const c = (UI.emerFor && S.cards.find(x => x.id === UI.emerFor)) || myCard(); return `
  <div class="emer"><h1 style="margin-bottom:14px">${L('Call first. Then everything else.','पहले फ़ोन करें। बाक़ी सब बाद में।')}</h1>
   ${who.length ? `<div class="eyebrow" style="color:rgba(255,255,255,.85);margin-bottom:8px">${L('Who needs help?','किसे मदद चाहिए?')}</div><div class="chips" style="margin-bottom:14px">${[[myCard() ? myCard().id : '', L('Me','मैं')]].concat(who.map(x => [x.id, x.name + (x.who ? ' · ' + x.who : '')])).map(([id, label]) => `<button class="chip emer-chip" aria-pressed="${(c ? c.id : '') === id}" onclick="UI.emerFor='${id}';render()">${esc(label)}</button>`).join('')}</div>` : ''}
   <div class="grid-2">${[['112','National Emergency — police, fire, ambulance','राष्ट्रीय आपातकाल — पुलिस, आग, एम्बुलेंस'],['108','Ambulance — free','एम्बुलेंस — मुफ़्त']].map(([n,en,hi]) => `<a class="big-call" href="${tel(n)}"><span class="ico red lg">${ic('phone')}</span><span><span class="n">${n}</span><br><span class="l">${L(en,hi)}</span></span></a>`).join('')}</div>
   <div class="stack s" style="margin-top:14px">
    <div class="emer-step"><span class="step-no">1</span><div><b>${L('Call 112 or 108.','112 या 108 पर फ़ोन करें।')}</b> ${L('Say the address first, then what happened.','पहले पता बताएँ, फिर क्या हुआ।')}</div></div>
    <div class="emer-step"><span class="step-no">2</span><div><b>${L('Tell your people.','अपने लोगों को बताएँ।')}</b> <button class="btn sm" style="background:#fff;color:#8E1A2A;margin-left:6px" onclick="A.alertStart()">${ic('warn')} ${L('Alert my people','मेरे लोगों को सूचना दें')}</button> <button class="btn sm" style="background:rgba(255,255,255,.15);color:#fff;margin-left:4px" onclick="go('#/location')">${ic('pin')} ${L('Send my location','मेरी लोकेशन भेजें')}</button></div></div>
    <div class="emer-step"><span class="step-no">3</span><div><b>${L('Show the emergency card','आपातकालीन कार्ड दिखाएँ')}</b> ${L('to the ambulance or hospital.','एम्बुलेंस या अस्पताल को।')} ${S.cards.length ? `<button class="btn sm" style="background:#fff;color:#8E1A2A;margin-left:6px" onclick="A.show('${(c||S.cards[0]).id}')">${ic('card')} ${L('Show card','कार्ड दिखाएँ')}</button><button class="btn sm" style="background:rgba(255,255,255,.15);color:#fff;margin-left:4px" onclick="A.qr('${(c||S.cards[0]).id}')">${ic('qr')} QR</button>` : ''}</div></div>
    <div class="emer-step"><span class="step-no">4</span><div><b>${L('Do not move someone hurt in an accident','दुर्घटना में घायल को हिलाएँ नहीं')}</b> ${L('unless they are in danger where they are.','जब तक वहाँ ख़तरा न हो।')}</div></div></div></div>
  ${c && c.address ? `<div class="card" style="margin-top:16px"><h3>${L('Words to read out','पढ़कर सुनाने के शब्द')}</h3><div class="script" style="margin-top:10px">${esc(scriptFor(c))}</div><p class="tiny muted" style="margin-top:6px">${L('From your emergency card. No app can book 108; nothing is booked until someone on the phone says so.','आपके आपातकालीन कार्ड से। कोई ऐप 108 बुक नहीं कर सकता; जब तक फ़ोन पर कोई न कहे, कुछ बुक नहीं होता।')}</p></div>` : `<div class="callout info" style="margin-top:16px">${ic('info')}<div class="grow">${L('Add your home address to your emergency card, and the words to read out on the phone will be ready here.','अपने आपातकालीन कार्ड में घर का पता जोड़ें, तो फ़ोन पर पढ़ने के शब्द यहाँ तैयार रहेंगे।')}</div><button class="btn primary sm" onclick="A.newCard(true)">${L('Add','जोड़ें')}</button></div>`}
  <div class="grid-2" style="margin-top:16px"><button class="need-tile" onclick="go('#/away')"><span class="ico blue">${ic('plane')}</span><span><span class="t">${L('Is the emergency in another city?','क्या आपातकाल दूसरे शहर में है?')}</span><br><span class="s">${L('108 from your phone rings your own city','आपके फ़ोन से 108 आपके अपने शहर में लगता है')}</span></span></button>
   <button class="need-tile" onclick="go('#/numbers')"><span class="ico violet">${ic('list')}</span><span><span class="t">${L('Other numbers','दूसरे नंबर')}</span><br><span class="s">181 · 1098 · 101 · 14416</span></span></button></div>`; };
function scriptFor(c){
  const me = myCard();
  return [fill(c.self ? L('My address is {a}.','मेरा पता है {a}।') : L('The address is {a}.','पता है {a}।'), { a: c.address }), c.landmark ? fill(L('Landmark: {l}.','पहचान: {l}।'), { l: c.landmark }) : '', c.floor ? fill(L('Floor: {f}.','मंज़िल: {f}।'), { f: c.floor }) : '', c.access ? fill(L('Getting in: {g}.','अंदर कैसे आएँ: {g}।'), { g: c.access }) : '', c.name ? fill(L('The patient is {n}{age}.','मरीज़ {n}{age} हैं।'), { n: c.name, age: c.dob ? ', ' + L('born','जन्म') + ' ' + c.dob : '' }) : '', mobilityText(c) ? fill(L('The patient: {m}.','मरीज़: {m}।'), { m: mobilityText(c) }) : '', (me && me.phone) ? fill(L('Call me back on {p}.','मुझे {p} पर वापस फ़ोन करें।'), { p: me.phone }) : ''].filter(Boolean).join('\n').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
}

// ───── emergency cards ─────
const CARD_FIELDS = [
  ['name','Full name','पूरा नाम','text',''], ['dob','Date of birth','जन्म तिथि','date',''], ['group','Blood group (as you know it)','ब्लड ग्रुप (जैसा आप जानते हैं)','group',''],
  ['phone','Their phone number','उनका फ़ोन नंबर','tel',''], ['address','Home address','घर का पता','text',''], ['landmark','Landmark near the home','घर के पास की पहचान की जगह','text','e.g. opposite the park gate'],
  ['conditions','Illnesses or conditions','बीमारियाँ','text','e.g. diabetes, high BP'], ['allergies','Allergies','एलर्जी','text','e.g. penicillin'], ['meds','Medicines taken regularly','नियमित दवाइयाँ','text','as written on the prescription'],
  ['doctor','Doctor and phone','डॉक्टर और फ़ोन','text',''], ['callName','Who to call','किसे फ़ोन करें','text',''], ['callPhone','Their phone','उनका फ़ोन','tel',''],
  ['pref','Preferred hospital','पसंदीदा अस्पताल','text',''], ['insurance','Insurance / Ayushman / CGHS / ESI','बीमा / आयुष्मान / CGHS / ESI','text',''], ['notes','Anything else','और कुछ','text',''],
  ['floor','Floor and lift','मंज़िल और लिफ़्ट','text','e.g. 3rd floor, small lift'], ['access','Getting in','अंदर कैसे आएँ','text','e.g. stretcher fits the stairs, gate code'], ['crewNotes','Notes for the ambulance crew','एम्बुलेंस टीम के लिए नोट','text','e.g. speak slowly, dog in the house'],
  ['nearbyName','Someone nearby who can reach them fast','पास में कोई जो जल्दी पहुँच सके','text','neighbour or relative'], ['nearbyPhone','Their phone','उनका फ़ोन','tel',''],
];
const PICKUP = ['floor','access','crewNotes','nearbyName','nearbyPhone'];
A.newCard = (self) => { if (S.cards.length >= 6) { toast(L('Up to six cards.','ज़्यादा से ज़्यादा छह कार्ड।')); return; } UI.editCard = { id: uid(), self: !!self && !myCard(), who: self && !myCard() ? 'Me' : '' }; go('#/card-edit'); render(); };
A.editCard = id => { UI.editCard = { ...S.cards.find(c => c.id === id) }; go('#/card-edit'); render(); };
A.saveCard = (form) => {
  const c = UI.editCard; if (!c) return false; const fd = new FormData(form);
  CARD_FIELDS.forEach(([k]) => { c[k] = String(fd.get(k) || '').trim().slice(0, 300); });
  c.mobility = fd.getAll('mob').filter(m => MOBILITY.some(x => x[0] === m)); c.shown = Object.fromEntries(SHOWN.map(([k]) => [k, fd.getAll('show').includes(k)]));
  c.who = String(fd.get('who') || c.who || '').trim().slice(0, 40);
  if (!c.name) { toast(L('Write the name first.','पहले नाम लिखें।')); return false; }
  const i = S.cards.findIndex(x => x.id === c.id); if (i >= 0) S.cards[i] = c; else S.cards.push(c);
  logAct('Saved an emergency card','आपातकालीन कार्ड सहेजा', c.name); save(); toast(L('Saved on this phone.','इस फ़ोन पर सहेजा गया।')); UI.editCard = null; go('#/card'); return false;
};
A.deleteCard = id => { if (!confirm(L('Delete this card from this phone?','यह कार्ड इस फ़ोन से हटाएँ?'))) return; S.cards = S.cards.filter(c => c.id !== id); logAct('Deleted an emergency card','आपातकालीन कार्ड हटाया'); save(); render(); };
A.show = id => { if (location.hash !== '#/card') { UI.pendingShow = id; go('#/card'); return; } UI.showCard = id; render(); };
// A card travels as a small file: shared to WhatsApp where the phone allows it, otherwise downloaded.
A.exportCard = async id => {
  const c = S.cards.find(x => x.id === id); if (!c) return;
  const body = JSON.stringify({ app:'tera-sathi-card', v:1, card: Object.fromEntries(Object.entries(c).filter(([k]) => !['id','self'].includes(k))) }, null, 1);
  const name = 'tera-sathi-card-' + (c.name.replace(/[^\w\u0900-\u097F]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'card') + '.json';
  const file = new File([body], name, { type:'application/json' });
  try { if (navigator.canShare && navigator.canShare({ files:[file] })) { await navigator.share({ files:[file], title: L('Emergency card','आपातकालीन कार्ड') }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
  toast(L('Card file saved. Send it on WhatsApp, then on the other phone tap "Import a card".','कार्ड फ़ाइल सहेजी गई। व्हाट्सऐप पर भेजें, फिर दूसरे फ़ोन पर "कार्ड लाएँ" दबाएँ।'));
};
A.importCard = input => {
  const f = input.files && input.files[0]; input.value = ''; if (!f) return;
  if (f.size > 50000) { toast(L('That file is too big to be a card.','यह फ़ाइल कार्ड के लिए बहुत बड़ी है।')); return; }
  f.text().then(t => { const j = JSON.parse(t); if (!j || j.app !== 'tera-sathi-card' || !j.card || typeof j.card !== 'object') throw 0;
    const c = cleanState({ cards:[Object.assign({}, j.card, { self:false })] }).cards[0]; if (!c) throw 0;
    if (S.cards.length >= 6) { toast(L('Up to six cards.','ज़्यादा से ज़्यादा छह कार्ड।')); return; }
    S.cards.push(c); save(); toast(fill(L('Card for {n} added.','{n} का कार्ड जुड़ गया।'), { n: c.name })); render();
  }).catch(() => toast(L('That is not a Tera Sathi card file.','यह तेरा साथी की कार्ड फ़ाइल नहीं है।')));
};
const mobilityText = (c, en) => (c.mobility || []).map(m => { const x = MOBILITY.find(y => y[0] === m); return x ? (en ? x[1] : L(x[1], x[2])) : ''; }).filter(Boolean).join(', ');
const cardText = c => [L('EMERGENCY CARD','आपातकालीन कार्ड') + ' — ' + c.name, ...CARD_FIELDS.slice(1).filter(([k]) => c[k]).map(([k,en,hi]) => `${L(en,hi)}: ${c[k]}`), mobilityText(c) ? L('Mobility','चलना-फिरना') + ': ' + mobilityText(c) : '', L('Written by the family. Not a medical record.','परिवार ने लिखा। मेडिकल रिकॉर्ड नहीं।')].filter(Boolean).join('\n');
// What the QR holds: only the ticked parts, plain text, readable by any phone camera without internet.
const shownOn = (c, k) => c.shown ? c.shown[k] !== false && (c.shown[k] === true || (SHOWN.find(x => x[0] === k) || [])[3]) : (SHOWN.find(x => x[0] === k) || [])[3];
// Labels stay in English (what a crew or doctor reads, and three times shorter than Hindi);
// the family's own words stay as they wrote them.
function qrText(c){
  const rows = ['EMERGENCY CARD (Tera Sathi)', 'Name' + ': ' + c.name];
  const add = (k, label, val) => { if (shownOn(c, k) && val) rows.push(label + ': ' + val); };
  add('dob', 'Born', c.dob); add('group', 'Blood group', c.group || 'not known');
  add('allergies', 'Allergies', c.allergies); add('conditions', 'Illnesses', c.conditions); add('meds', 'Medicines', c.meds);
  if (shownOn(c, 'contacts')) { if (c.callPhone || c.callName) rows.push('Call' + ': ' + [c.callName, c.callPhone].filter(Boolean).join(' ')); if (c.nearbyPhone) rows.push('Nearby' + ': ' + [c.nearbyName, c.nearbyPhone].filter(Boolean).join(' ')); }
  if (shownOn(c, 'address')) { add('address', 'Address', [c.address, c.landmark].filter(Boolean).join(', ')); add('address', 'Floor and lift', c.floor); add('address', 'Getting in', c.access); }
  if (mobilityText(c, true)) rows.push('Mobility' + ': ' + mobilityText(c, true));
  add('insurance', 'Insurance', c.insurance);
  if (c.crewNotes) rows.push('Notes' + ': ' + c.crewNotes);
  rows.push('Written by the family. Not a medical record.');
  let t = rows.join('\n'); while (new TextEncoder().encode(t).length > 1800) t = t.slice(0, -40);
  return t;
}
const READY = [['group','Blood group','ब्लड ग्रुप'],['address','Home address','घर का पता'],['landmark','Landmark','पहचान की जगह'],['floor','Floor and lift','मंज़िल और लिफ़्ट'],['allergies','Allergies','एलर्जी'],['conditions','Illnesses','बीमारियाँ'],['meds','Medicines','दवाइयाँ'],['callPhone','Who to call','किसे फ़ोन करें']];
const readiness = c => { const missing = READY.filter(([k]) => !c[k]); return { done: READY.length - missing.length, total: READY.length, missing }; };
const qrSvg = (c, label) => { try { return QR.svg(qrText(c), { label: label || L('QR code of the emergency card','आपातकालीन कार्ड का QR कोड') }); } catch (e) { return ''; } };
A.qr = id => { const c = S.cards.find(x => x.id === id); if (!c) return;
  UI.sheet = `<div class="sheet-head"><div><span class="eyebrow">${L('Show to the ambulance or the doctor','एम्बुलेंस या डॉक्टर को दिखाएँ')}</span><h2 style="margin-top:4px">${esc(c.name)}</h2><p class="small muted">${L('Blood group','ब्लड ग्रुप')}: ${esc(c.group || L('not known','पता नहीं'))}${c.allergies ? ' · ' + L('allergies','एलर्जी') + ': ' + esc(c.allergies) : ''}</p></div><button class="x" aria-label="${L('Close','बंद करें')}" onclick="A.close()">${ic('x')}</button></div>
   <div class="qr-box" id="qr-box">${qrSvg(c)}</div>
   <p class="small" style="text-align:center;margin-top:10px"><b>${L('Scan with any phone camera — no app or internet needed.','किसी भी फ़ोन के कैमरे से स्कैन करें — कोई ऐप या इंटरनेट नहीं चाहिए।')}</b></p>
   <div class="callout warn" style="margin-top:10px">${ic('warn')}<div>${L('Anyone who scans it can read and keep what it shows. Show it only to the ambulance crew or the doctor treating you. It cannot be switched off after a scan.','जो भी इसे स्कैन करे, वह इसमें दिखी बातें पढ़ और रख सकता है। इसे सिर्फ़ एम्बुलेंस टीम या इलाज करने वाले डॉक्टर को दिखाएँ। स्कैन के बाद इसे बंद नहीं किया जा सकता।')}</div></div>
   <details style="margin-top:10px"><summary class="small" style="cursor:pointer;font-weight:700;color:var(--primary)">${L('What is in this QR code','इस QR कोड में क्या है')}</summary><pre class="script" style="margin-top:8px;white-space:pre-wrap">${esc(qrText(c))}</pre></details>
   <div class="row wrap" style="margin-top:12px"><button class="btn primary" onclick="A.qrPng('${c.id}')">${ic('download')} ${L('Save as picture','तस्वीर के रूप में सहेजें')}</button><button class="btn outline" onclick="A.medId('${c.id}')">${ic('card')} ${L('Medical ID','मेडिकल ID')}</button><button class="btn ghost" onclick="A.close();A.editCard('${c.id}')">${ic('edit')} ${L('Change what it shows','इसमें क्या दिखे, बदलें')}</button></div>`;
  render(); };
// Draws the QR (and, for the Medical ID, the card) on a canvas and saves it as a PNG.
function drawQR(ctx, c, x, y, w){ const q = QR.encode(qrText(c)); const n = q.size + 8, s = Math.floor(w / n); ctx.fillStyle = '#fff'; ctx.fillRect(x, y, n * s, n * s); ctx.fillStyle = '#000';
  q.modules.forEach((row, yy) => row.forEach((on, xx) => { if (on) ctx.fillRect(x + (xx + 4) * s, y + (yy + 4) * s, s, s); })); return n * s; }
function wrapText(ctx, text, x, y, maxW, lh){ const words = String(text).split(/\s+/); let line = ''; for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y); y += lh; line = w; } else line = t; } if (line) { ctx.fillText(line, x, y); y += lh; } return y; }
const savePng = (canvas, name) => { canvas.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); }, 'image/png'); };
const safeName = c => (c.name.replace(/[^\w\u0900-\u097F]+/g, '-').replace(/^-|-$/g, '').slice(0, 30) || 'card');
A.qrPng = id => { const c = S.cards.find(x => x.id === id); if (!c) return; const cv = document.createElement('canvas'); cv.width = 720; cv.height = 860; const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 720, 860); const side = drawQR(ctx, c, 40, 30, 640);
  ctx.fillStyle = '#16324F'; ctx.font = '700 34px "Plus Jakarta Sans", "Nirmala UI", sans-serif'; ctx.fillText(c.name, 40, side + 80);
  ctx.fillStyle = '#46586B'; ctx.font = '24px "Plus Jakarta Sans", "Nirmala UI", sans-serif'; wrapText(ctx, L('Emergency card · scan with any phone camera · written by the family, not a medical record','आपातकालीन कार्ड · किसी भी फ़ोन कैमरे से स्कैन करें · परिवार ने लिखा, मेडिकल रिकॉर्ड नहीं'), 40, side + 120, 640, 32);
  savePng(cv, 'tera-sathi-qr-' + safeName(c) + '.png'); toast(L('Picture saved. Keep it in your gallery or print it.','तस्वीर सहेजी गई। गैलरी में रखें या प्रिंट करें।')); };
// Medical ID: V7's front / back card. Front = health, back = who to call and the QR.
A.medId = id => { const c = S.cards.find(x => x.id === id); if (!c) return; UI.medFlip = false;
  const row = (k, label, val) => shownOn(c, k) && val ? `<div class="mid-row"><span>${label}</span><b>${esc(val)}</b></div>` : '';
  const people = [[c.callName, c.callPhone], [c.nearbyName, c.nearbyPhone]].filter(p => p[1]);
  UI.sheet = `<div class="sheet-head"><div><h2>${L('Medical ID','मेडिकल ID')}</h2><p class="small muted">${L('What responders see first. Tap the card to see the back.','मदद करने वाले सबसे पहले यह देखते हैं। पीछे देखने के लिए कार्ड पर टैप करें।')}</p></div><button class="x" aria-label="${L('Close','बंद करें')}" onclick="A.close()">${ic('x')}</button></div>
   <div class="mid" onclick="this.classList.toggle('flipped')" role="button" tabindex="0" aria-label="${L('Flip the card','कार्ड पलटें')}"><div class="mid-inner">
    <div class="mid-face mid-front"><div class="mid-top"><span>${ic('card')} ${L('MEDICAL ID','मेडिकल ID')}</span><span class="mid-grp">${L('BLOOD','ब्लड')}<b>${esc(shownOn(c, 'group') ? (c.group || '?') : '—')}</b></span></div><div class="mid-name">${esc(c.name)}</div>
     <div class="mid-body">${row('dob', L('Born','जन्म'), c.dob)}${row('allergies', L('Allergies','एलर्जी'), c.allergies)}${row('conditions', L('Illnesses','बीमारियाँ'), c.conditions)}${row('meds', L('Medicines','दवाइयाँ'), c.meds)}${mobilityText(c) ? `<div class="mid-row"><span>${L('Mobility','चलना-फिरना')}</span><b>${esc(mobilityText(c))}</b></div>` : ''}</div>
     <div class="mid-foot">${L('Written by the family · not a medical record','परिवार ने लिखा · मेडिकल रिकॉर्ड नहीं')}</div></div>
    <div class="mid-face mid-back"><div class="mid-top mid-top-red"><span>${ic('phone')} ${L('IN AN EMERGENCY, CALL','आपातकाल में फ़ोन करें')}</span></div>
     <div class="mid-body">${shownOn(c, 'contacts') && people.length ? people.map(p => `<div class="mid-row"><b>${esc(p[0] || '')}</b><span>${esc(p[1])}</span></div>`).join('') : `<p class="small muted">${L('No one added yet.','अभी कोई नहीं जोड़ा।')}</p>`}<div class="mid-row"><b>112 · 108</b><span>${L('Emergency · Ambulance','आपातकाल · एम्बुलेंस')}</span></div></div>
     <div class="mid-qr">${qrSvg(c)}</div></div></div></div>
   <div class="row wrap" style="margin-top:14px;justify-content:center"><button class="btn primary" onclick="A.medIdPng('${c.id}')">${ic('download')} ${L('Download','डाउनलोड')}</button><button class="btn outline" onclick="A.shareText('${c.id}')">${ic('chat')} ${L('Share','शेयर')}</button><button class="btn outline" onclick="A.copyCard('${c.id}')">${ic('list')} ${L('Copy details','जानकारी कॉपी करें')}</button><button class="btn ghost" onclick="document.querySelector('.mid').classList.toggle('flipped')">${L('Show the other side','दूसरी तरफ़ दिखाएँ')}</button></div>
   <p class="tiny muted" style="margin-top:10px;text-align:center">${L('To show it on the lock screen, see "Card on the lock screen".','लॉक स्क्रीन पर दिखाने के लिए "लॉक स्क्रीन पर कार्ड" देखें।')}</p>`;
  render(); };
A.medIdPng = id => { const c = S.cards.find(x => x.id === id); if (!c) return; const W = 1080, cv = document.createElement('canvas'); cv.width = W; cv.height = 1500; const ctx = cv.getContext('2d');
  const F = w => `${w} "Plus Jakarta Sans", "Nirmala UI", sans-serif`;
  ctx.fillStyle = '#EEF5FC'; ctx.fillRect(0, 0, W, 1500);
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#16324F'); g.addColorStop(1, '#1769AA'); ctx.fillStyle = g; ctx.fillRect(40, 40, W - 80, 170);
  ctx.fillStyle = '#fff'; ctx.font = F('700 30px'); ctx.fillText(L('MEDICAL ID','मेडिकल ID'), 80, 100); ctx.font = F('800 52px'); ctx.fillText(c.name.slice(0, 28), 80, 170);
  ctx.fillStyle = '#C23847'; ctx.fillRect(W - 250, 70, 170, 110); ctx.fillStyle = '#fff'; ctx.font = F('700 24px'); ctx.fillText(L('BLOOD','ब्लड'), W - 225, 105); ctx.font = F('800 52px'); ctx.fillText(shownOn(c, 'group') ? (c.group || '?') : '—', W - 225, 165);
  ctx.fillStyle = '#fff'; ctx.fillRect(40, 210, W - 80, 640); let y = 270;
  const line = (label, val) => { if (!val) return; ctx.fillStyle = '#46586B'; ctx.font = F('600 26px'); ctx.fillText(label, 80, y); ctx.fillStyle = '#16324F'; ctx.font = F('700 32px'); y = wrapText(ctx, val, 330, y, W - 410, 42) + 14; };
  if (shownOn(c, 'dob')) line(L('Born','जन्म'), c.dob); if (shownOn(c, 'allergies')) line(L('Allergies','एलर्जी'), c.allergies); if (shownOn(c, 'conditions')) line(L('Illnesses','बीमारियाँ'), c.conditions); if (shownOn(c, 'meds')) line(L('Medicines','दवाइयाँ'), c.meds); line(L('Mobility','चलना-फिरना'), mobilityText(c));
  ctx.fillStyle = '#C23847'; ctx.fillRect(40, 880, W - 80, 70); ctx.fillStyle = '#fff'; ctx.font = F('800 30px'); ctx.fillText(L('IN AN EMERGENCY, CALL','आपातकाल में फ़ोन करें'), 80, 927);
  ctx.fillStyle = '#fff'; ctx.fillRect(40, 950, W - 80, 510); y = 1010;
  if (shownOn(c, 'contacts')) [[c.callName, c.callPhone], [c.nearbyName, c.nearbyPhone]].filter(p => p[1]).forEach(p => { ctx.fillStyle = '#16324F'; ctx.font = F('700 32px'); ctx.fillText(((p[0] || '') + '  ' + p[1]).slice(0, 32), 80, y); y += 54; });
  ctx.fillStyle = '#16324F'; ctx.font = F('700 32px'); ctx.fillText('112 · 108', 80, y); y += 60;
  ctx.fillStyle = '#46586B'; ctx.font = F('24px'); wrapText(ctx, L('Written by the family. Not a medical record. Scan the QR for the full card.','परिवार ने लिखा। मेडिकल रिकॉर्ड नहीं। पूरे कार्ड के लिए QR स्कैन करें।'), 80, Math.max(y, 1300), 560, 32);
  drawQR(ctx, c, W - 440, 990, 380);
  savePng(cv, 'tera-sathi-medical-id-' + safeName(c) + '.png'); toast(L('Medical ID saved as a picture.','मेडिकल ID तस्वीर के रूप में सहेजी गई।')); };
A.shareText = async id => { const c = S.cards.find(x => x.id === id); if (!c) return; const text = qrText(c);
  try { if (navigator.share) { await navigator.share({ title: L('Medical ID','मेडिकल ID'), text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  A.openUrl(waLink('', text)); };
SCREENS.card = () => {
  const sc = UI.showCard && S.cards.find(c => c.id === UI.showCard);
  return `${head(L('Emergency cards','आपातकालीन कार्ड'), L('What an ambulance or hospital needs to know, written by you. Kept on this phone only.','एम्बुलेंस या अस्पताल को जो जानना ज़रूरी है, आपके शब्दों में। सिर्फ़ इसी फ़ोन पर।'))}
  <div class="row wrap no-print" style="margin-bottom:14px">${!myCard() ? `<button class="btn primary" onclick="A.newCard(true)">${ic('plus')} ${L('My own card','मेरा अपना कार्ड')}</button>` : ''}<button class="btn ${myCard()?'primary':'outline'}" onclick="A.newCard(false)">${ic('plus')} ${L('Card for a family member','परिवार के सदस्य का कार्ड')}</button><label class="btn outline" style="cursor:pointer">${ic('download')} ${L('Import a card','कार्ड लाएँ')}<input type="file" accept="application/json,.json" style="display:none" onchange="A.importCard(this)"></label><button class="btn ghost" onclick="go('#/lockscreen')">${ic('shield')} ${L('Show it without unlocking','बिना अनलॉक किए दिखाएँ')}</button></div>
  ${S.cards.length ? `<div class="stack">${S.cards.map(c => `<div class="stack s print-card"><div class="idcard"><div class="grp">${esc(c.group || '?')}</div><div class="lbl">${esc(c.self ? L('Me','मैं') : (c.who || L('Family','परिवार')))}</div><h2 style="color:#fff;margin:2px 0 12px">${esc(c.name)}</h2>
     <div class="grid-2m" style="gap:10px">${[['dob','Born','जन्म'],['allergies','Allergies','एलर्जी'],['conditions','Conditions','बीमारियाँ'],['callName','Call','फ़ोन करें']].map(([k,en,hi]) => `<div><div class="lbl">${L(en,hi)}</div><div class="val">${esc((k==='callName' ? [c.callName, c.callPhone].filter(Boolean).join(' · ') : c[k]) || '—')}</div></div>`).join('')}</div></div>
    ${(r => `<div class="card tight no-print"><div class="row between"><b class="small">${fill(L('Ready for an emergency: {d} of {t}','आपातकाल के लिए तैयार: {t} में से {d}'), { d: r.done, t: r.total })}</b>${r.missing.length ? `<button class="btn ghost sm" onclick="A.editCard('${c.id}')">${ic('plus')} ${L('Add','जोड़ें')}</button>` : `<span class="badge b-green">${ic('check')}${L('Complete','पूरा')}</span>`}</div><div class="progress" style="margin-top:8px"><i style="width:${r.done / r.total * 100}%;background:${r.done === r.total ? 'var(--green)' : 'var(--primary)'}"></i></div>${r.missing.length ? `<p class="tiny muted" style="margin-top:6px">${L('Missing','बाक़ी')}: ${r.missing.map(m => L(m[1], m[2])).join(', ')}</p>` : ''}</div>`)(readiness(c))}
    <div class="row wrap no-print"><button class="btn danger sm" onclick="A.show('${c.id}')">${ic('card')} ${L('Show to the ambulance','एम्बुलेंस को दिखाएँ')}</button><button class="btn primary sm" onclick="A.qr('${c.id}')">${ic('qr')} ${L('QR code','QR कोड')}</button><button class="btn outline sm" onclick="A.medId('${c.id}')">${ic('card')} ${L('Medical ID','मेडिकल ID')}</button><a class="btn outline sm" href="${waLink('', cardText(c))}" target="_blank" rel="noopener">${ic('chat')} WhatsApp</a><button class="btn outline sm" onclick="A.exportCard('${c.id}')">${ic('upload')} ${L('Send to another phone','दूसरे फ़ोन पर भेजें')}</button><button class="btn outline sm" onclick="A.editCard('${c.id}')">${ic('edit')} ${L('Edit','बदलें')}</button><button class="btn ghost sm" onclick="window.print()">${ic('print')} ${L('Print','प्रिंट')}</button><button class="btn ghost sm" aria-label="${L('Delete','हटाएँ')} ${esc(c.name)}" onclick="A.deleteCard('${c.id}')">${ic('trash')}</button></div></div>`).join('')}</div>`
   : `<div class="card"><div class="empty"><div class="ico teal">${ic('card')}</div><h3>${L('No card yet','अभी कोई कार्ड नहीं')}</h3><p class="small">${L('Make one for yourself first, then for your parents.','पहले अपने लिए बनाएँ, फिर माता-पिता के लिए।')}</p></div></div>`}
  <p class="tiny muted" style="margin-top:12px">${L('Only what you write. Not checked by a doctor. WhatsApp opens with the card ready; the app sends nothing itself.','सिर्फ़ जो आप लिखें। डॉक्टर ने नहीं जाँचा। व्हाट्सऐप कार्ड के साथ खुलता है; ऐप खुद कुछ नहीं भेजता।')}</p>
  ${sc ? `<div class="full-dark" role="dialog" aria-label="${L('Emergency card','आपातकालीन कार्ड')}"><div class="row between"><span class="eyebrow" style="color:#ff9aa3">${L('Emergency card · written by the family · not checked by a doctor','आपातकालीन कार्ड · परिवार ने लिखा · डॉक्टर ने नहीं जाँचा')}</span><button class="x" style="background:#1d302a;color:#fff" aria-label="${L('Close','बंद करें')}" onclick="UI.showCard=null;render()">${ic('x')}</button></div>
    <h1 style="font-size:2.2em;margin:14px 0 4px">${esc(sc.name)}</h1><p style="opacity:.8">${sc.dob ? L('Born','जन्म') + ' ' + esc(sc.dob) + ' · ' : ''}${L('Blood group','ब्लड ग्रुप')}: ${esc(sc.group || L('not known','पता नहीं'))}</p>
    <div class="stack" style="margin-top:20px;font-size:1.15em">${CARD_FIELDS.slice(3).filter(([k]) => sc[k]).map(([k,en,hi]) => `<div><div class="tiny" style="opacity:.6;text-transform:uppercase;letter-spacing:.08em;font-weight:700">${L(en,hi)}</div><div style="font-weight:700">${esc(sc[k])}</div></div>`).join('')}</div>
    ${mobilityText(sc) ? `<div style="margin-top:14px;font-size:1.15em"><div class="tiny" style="opacity:.6;text-transform:uppercase;letter-spacing:.08em;font-weight:700">${L('Mobility','चलना-फिरना')}</div><div style="font-weight:700">${esc(mobilityText(sc))}</div></div>` : ''}
    <div class="row wrap" style="margin-top:22px">${callBtn('108','108','danger lg')}${callBtn('112','112','danger lg')}${sc.callPhone ? callBtn(sc.callPhone, sc.callName || L('Family','परिवार'), 'outline lg') : ''}</div>
    <div class="row wrap" style="margin-top:20px;gap:14px;align-items:center"><div class="qr-box" style="width:min(230px,62vw);padding:8px;margin:0">${qrSvg(sc)}</div><p class="small" style="opacity:.8;max-width:260px">${L('Scan with any phone camera to read this card. No internet needed.','यह कार्ड पढ़ने के लिए किसी भी फ़ोन कैमरे से स्कैन करें। इंटरनेट नहीं चाहिए।')}</p></div></div>` : ''}`;
};
SCREENS['card-edit'] = () => {
  const c = UI.editCard; if (!c) { setTimeout(() => go('#/card'), 0); return ''; }
  return `${head(S.cards.some(x => x.id === c.id) ? L('Edit card','कार्ड बदलें') : L('New emergency card','नया आपातकालीन कार्ड'), L('Write only what you know. Leave anything blank.','सिर्फ़ वही लिखें जो पता हो। बाक़ी ख़ाली छोड़ दें।'))}
  <form class="card stack" onsubmit="event.preventDefault();return A.saveCard(this)">
   ${c.self ? '' : `<div class="field"><label for="f-who">${L('Who is this? (e.g. Mother)','यह कौन है? (जैसे माँ)')}</label><input class="input" id="f-who" name="who" maxlength="40" value="${esc(c.who)}"></div>`}
   ${CARD_FIELDS.filter(f => ESSENTIAL.includes(f[0])).map(cardField(c)).join('')}
   <details class="card soft flat" ${PICKUP.some(k => c[k]) || (c.mobility || []).length ? 'open' : ''}><summary style="cursor:pointer;font-weight:700;color:var(--primary)">${L('For the ambulance crew — floor, getting in, mobility, someone nearby','एम्बुलेंस टीम के लिए — मंज़िल, अंदर कैसे आएँ, चलना-फिरना, पास में कोई')}</summary><div class="stack" style="margin-top:12px">
     <div class="field"><span class="label">${L('Mobility and care needs','चलना-फिरना और देखभाल')}</span><div class="chips">${MOBILITY.map(([k,en,hi]) => `<label class="chip" style="cursor:pointer"><input type="checkbox" name="mob" value="${k}" ${(c.mobility || []).includes(k) ? 'checked' : ''} style="accent-color:var(--primary)"> ${L(en,hi)}</label>`).join('')}</div></div>
     ${CARD_FIELDS.filter(f => PICKUP.includes(f[0])).map(cardField(c)).join('')}</div></details>
   <details class="card soft flat" ${CARD_FIELDS.some(([k]) => !ESSENTIAL.includes(k) && !PICKUP.includes(k) && c[k]) ? 'open' : ''}><summary style="cursor:pointer;font-weight:700;color:var(--primary)">${L('More details — date of birth, medicines, doctor, hospital, insurance','और जानकारी — जन्म तिथि, दवाइयाँ, डॉक्टर, अस्पताल, बीमा')}</summary><div class="stack" style="margin-top:12px">${CARD_FIELDS.filter(f => !ESSENTIAL.includes(f[0]) && !PICKUP.includes(f[0])).map(cardField(c)).join('')}</div></details>
   <details class="card soft flat"><summary style="cursor:pointer;font-weight:700;color:var(--primary)">${L('What the QR code and Medical ID show','QR कोड और मेडिकल ID में क्या दिखे')}</summary><div class="stack s" style="margin-top:12px">${SHOWN.map(([k,en,hi,d]) => `<label class="check"><input type="checkbox" name="show" value="${k}" ${(c.shown ? c.shown[k] : d) ? 'checked' : ''}> ${L(en,hi)}</label>`).join('')}<p class="tiny muted">${L('Anyone who scans the QR can read what is ticked here.','जो भी QR स्कैन करे, वह यहाँ चुनी गई बातें पढ़ सकता है।')}</p></div></details>
   <div class="row"><button type="button" class="btn outline lg" onclick="UI.editCard=null;go('#/card')">${L('Cancel','रद्द करें')}</button><button class="btn primary lg" style="flex:1">${L('Save','सहेजें')}</button></div></form>`;
};
const ESSENTIAL = ['name','group','phone','address','landmark','conditions','allergies','callName','callPhone'];
const cardField = c => ([k,en,hi,type,ph]) => type === 'group' ? `<div class="field"><label for="f-${k}">${L(en,hi)}</label><select class="input select" id="f-${k}" name="${k}">${['', 'A+','A-','B+','B-','AB+','AB-','O+','O-'].map(g => `<option value="${g}" ${c[k]===g?'selected':''}>${g || L('Not known','पता नहीं')}</option>`).join('')}</select><span class="hint">${L('Only if you know it. We never guess a group.','सिर्फ़ तभी जब पता हो। हम कभी ग्रुप का अंदाज़ा नहीं लगाते।')}</span></div>`
     : `<div class="field"><label for="f-${k}">${L(en,hi)}${k==='phone'&&c.self?' '+L('(yours — read out to 108)','(आपका — 108 को बताने के लिए)'):''}</label><input class="input" id="f-${k}" name="${k}" type="${type}" ${type==='tel'?'inputmode="tel"':''} maxlength="300" value="${esc(c[k] || '')}" placeholder="${esc(ph)}"></div>`;

// ───── family in another city ─────
SCREENS.away = () => {
  const cards = S.cards.filter(c => !c.self && c.address); const sel = cards.find(c => c.id === UI.away.card) || cards[0]; const k = UI.away.kind; const num = { medical:'108', fire:'101', police:'112' }[k];
  const me = myCard();
  const script = sel ? [L('The emergency is in another city.','आपातकाल दूसरे शहर में है।'), fill(L('Address: {a}.','पता: {a}।'), { a: sel.address }), sel.landmark ? fill(L('Landmark: {l}.','पहचान: {l}।'), { l: sel.landmark }) : '', fill(L('Inside: {n}.','अंदर: {n}।'), { n: sel.name }), me && me.phone ? fill(L('My number: {p}.','मेरा नंबर: {p}।'), { p: me.phone }) : ''].filter(Boolean).join('\n').replace(/&amp;/g,'&').replace(/&#39;/g,"'") : '';
  return `${head(L('Family in another city','दूसरे शहर में परिवार'), L('Calling 108 from your phone rings your own city. Do these, in order.','आपके फ़ोन से 108 आपके अपने शहर में लगता है। इसी क्रम में करें।'))}
  <div class="seg" style="margin-bottom:14px">${[['medical','Medical','मेडिकल'],['fire','Fire','आग'],['police','Police / danger','पुलिस / ख़तरा']].map(([v,en,hi]) => `<button aria-pressed="${k===v}" onclick="UI.away.kind='${v}';render()">${L(en,hi)}</button>`).join('')}</div>
  ${cards.length > 1 ? `<div class="field" style="margin-bottom:14px"><label for="away-card">${L('Where is it?','कहाँ है?')}</label><select class="input select" id="away-card" onchange="UI.away.card=this.value;render()">${cards.map(c => `<option value="${c.id}" ${sel&&sel.id===c.id?'selected':''}>${esc(c.name)} — ${esc(c.address)}</option>`).join('')}</select></div>` : ''}
  <ol class="howto">
   <li><div><b>${L('Phone someone who is there now.','जो अभी वहाँ है उसे फ़ोन करें।')}</b><div class="row wrap" style="margin-top:8px">${S.people.length ? S.people.slice(0,4).map(p => `<a class="btn outline sm" href="${tel(p.phone)}">${ic('phone')} ${esc(p.name)}${p.area ? ' · ' + esc(p.area) : ''}</a>`).join('') : `<button class="btn outline sm" onclick="go('#/people')">${ic('users')} ${L('Add your people first','पहले अपने लोग जोड़ें')}</button>`}</div></div></li>
   <li><div><b>${fill(L('Ask them to dial {n} themselves.','उनसे खुद {n} मिलाने को कहें।'), { n: num })}</b><div class="small muted">${L('The call is answered in the city where it is made.','फ़ोन उसी शहर में उठता है जहाँ से किया जाए।')}</div></div></li>
   <li><div><b>${L('If nobody answers, call 112','कोई न उठाए तो 112 पर फ़ोन करें')}</b><div class="small muted">${L('Say "the emergency is in another city" and give the address. It may not be passed on — keep trying step 1.','कहें "आपातकाल दूसरे शहर में है" और पता दें। हो सकता है बात आगे न पहुँचे — पहला कदम दोहराते रहें।')}</div>
     ${sel ? `<div class="script" style="margin-top:8px">${esc(script)}</div>` : `<div class="callout info" style="margin-top:8px">${ic('card')}<div class="grow">${L('Make an emergency card with your parents\' home address, and the words to read out will be ready here.','माता-पिता के घर के पते के साथ आपातकालीन कार्ड बनाएँ, तो पढ़ने के शब्द यहाँ तैयार रहेंगे।')}</div><button class="btn primary sm" onclick="A.newCard(false)">${L('Make it','बनाएँ')}</button></div>`}
     <div style="margin-top:8px">${callBtn('112', L('Call 112','112 पर फ़ोन'), 'danger')}</div></div></li>
   <li><div><b>${L('Tell the rest of the family.','बाक़ी परिवार को बताएँ।')}</b><div style="margin-top:8px"><a class="btn outline sm" href="${waLink('', script || L('Emergency at home. Please call me.','घर पर आपातकाल। कृपया मुझे फ़ोन करें।'))}" target="_blank" rel="noopener">${ic('chat')} WhatsApp</a></div></div></li></ol>`;
};

// ───── right number ─────
SCREENS.numbers = () => {
  const q = UI.q.toLowerCase();
  const match = (n, en, hi) => !q || (n + ' ' + en + ' ' + hi).toLowerCase().includes(q);
  return `${head(L('The right number for every problem','हर समस्या के लिए सही नंबर'), L('Official government numbers. Free to call. They answer where you are calling from.','सरकारी नंबर। फ़ोन मुफ़्त। जहाँ से फ़ोन करें वहीं जवाब मिलता है।'))}
  <label class="input-group" style="margin-bottom:14px"><span>${ic('search')}</span><input placeholder="${L('Search — e.g. fraud, women, ambulance','खोजें — जैसे धोखा, महिला, एम्बुलेंस')}" value="${esc(UI.q)}" oninput="UI.q=this.value;A.redrawNumbers()" aria-label="${L('Search numbers','नंबर खोजें')}"></label>
  <div id="num-list">${NUMBERS.map(([gen, ghi, rows]) => { const r = rows.filter(([n,en,hi]) => match(n,en,hi)); return r.length ? `<div class="eyebrow" style="margin:14px 0 8px">${L(gen,ghi)}</div><div class="card tight"><div class="list">${r.map(([n,en,hi]) => `<div class="li"><span class="ico red">${ic('phone')}</span><div class="grow"><div class="t">${esc(n)}</div><div class="s">${L(en,hi)}</div></div>${callBtn(n, L('Call','फ़ोन'), 'danger sm')}</div>`).join('')}</div></div>` : ''; }).join('') || `<p class="muted">${L('No number matches. Try another word, or call 112.','कोई नंबर नहीं मिला। दूसरा शब्द आज़माएँ, या 112 पर फ़ोन करें।')}</p>`}</div>
  <div class="eyebrow" style="margin:18px 0 8px">${L('Official websites','सरकारी वेबसाइटें')}</div>
  <div class="card tight"><div class="list">${LINKS.map(([host, url, en, hi]) => `<a class="li clickable" style="text-decoration:none;color:inherit" href="${url}" target="_blank" rel="noopener"><span class="ico blue">${ic('link')}</span><div class="grow"><div class="t">${L(en,hi)}</div><div class="s">${host}</div></div></a>`).join('')}</div></div>
  <p class="tiny muted" style="margin-top:10px">${L('These numbers and websites are published by the government. Their content is not ours. Numbers checked against official sources on 1 Dec 2026.','ये नंबर और वेबसाइटें सरकार की हैं। उनकी सामग्री हमारी नहीं। नंबर 1 दिसंबर 2026 को सरकारी स्रोतों से मिलाए गए।')}</p>`;
};
A.redrawNumbers = () => { const holder = document.createElement('div'); holder.innerHTML = SCREENS.numbers(); const fresh = holder.querySelector('#num-list'); const now = document.getElementById('num-list'); if (fresh && now) now.innerHTML = fresh.innerHTML; };

// ───── cyber fraud: first hour ─────
const FRAUD = [
  ['call','Call 1930 now','अभी 1930 पर फ़ोन करें','The national cyber fraud helpline. The sooner you call, the better the chance the money is stopped.','राष्ट्रीय साइबर धोखाधड़ी हेल्पलाइन। जितनी जल्दी फ़ोन करें, पैसा रुकने की संभावना उतनी ज़्यादा।', 'tel:1930'],
  ['bank','Call your bank — the number on the back of your card','अपने बैंक को फ़ोन करें — कार्ड के पीछे वाला नंबर','Ask them to block the card or UPI and to freeze the transaction. Never use a "customer care" number from a search result or a message.','कार्ड या UPI ब्लॉक करने और लेन-देन रोकने को कहें। सर्च या मैसेज में मिले "कस्टमर केयर" नंबर का कभी इस्तेमाल न करें।', ''],
  ['report','Report it on cybercrime.gov.in','cybercrime.gov.in पर रिपोर्ट करें','Choose "Report cyber crime" → financial fraud. Note the complaint number.','"Report cyber crime" → वित्तीय धोखाधड़ी चुनें। शिकायत नंबर लिख लें।', 'https://cybercrime.gov.in'],
  ['keep','Keep every proof','हर सबूत रखें','Screenshots of messages, the caller\'s number, transaction IDs, the UPI ID or account they used. Do not delete the chat.','मैसेज के स्क्रीनशॉट, फ़ोन करने वाले का नंबर, लेन-देन ID, उनका UPI ID या खाता। चैट न मिटाएँ।', ''],
  ['stop','Stop all contact with them','उनसे हर संपर्क बंद करें','Do not share any OTP, PIN or screen. Do not install any app they ask you to. Nobody genuine will ask for these.','कोई OTP, PIN या स्क्रीन शेयर न करें। उनके कहने पर कोई ऐप इंस्टॉल न करें। असली व्यक्ति कभी ये नहीं माँगेगा।', ''],
  ['change','Change your passwords and UPI PIN','अपने पासवर्ड और UPI PIN बदलें','Start with email and banking. If they had your phone screen, check for unknown apps.','ईमेल और बैंकिंग से शुरू करें। अगर उन्होंने आपकी स्क्रीन देखी थी, तो अनजान ऐप जाँचें।', ''],
  ['police','Visit the police station if money was lost','पैसा गया हो तो पुलिस थाने जाएँ','Take the complaint number and your proofs. A written complaint helps with the bank.','शिकायत नंबर और सबूत ले जाएँ। लिखित शिकायत बैंक के साथ मदद करती है।', ''],
];
SCREENS.fraud = () => { const done = FRAUD.filter(f => S.fraud[f[0]]).length; return `
  ${head(L('Cheated online? The first hour','ऑनलाइन धोखा? पहला घंटा'), L('Money sent by mistake or stolen through UPI, a card or a fake call. Act fast — minutes matter.','UPI, कार्ड या नकली कॉल से गया पैसा। जल्दी करें — मिनट मायने रखते हैं।'))}
  <a class="big-ok" style="background:var(--red);text-decoration:none;min-height:96px;margin-bottom:16px" href="tel:1930">${ic('phone')} ${L('Call 1930 now','अभी 1930 पर फ़ोन करें')}</a>
  <div class="row" style="margin-bottom:10px"><div class="progress" style="flex:1"><i style="width:${done / FRAUD.length * 100}%"></i></div><span class="small muted">${fill(L('{d} of {t} done','{t} में से {d} पूरे'), { d: done, t: FRAUD.length })}</span></div>
  <div class="stack s">${FRAUD.map(([k,en,hi,den,dhi,link]) => `<div class="card tight" style="${S.fraud[k]?'opacity:.6':''}"><label class="check" style="font-size:1em"><input type="checkbox" ${S.fraud[k]?'checked':''} onchange="S.fraud['${k}']=this.checked;save();render()"><span><b>${L(en,hi)}</b><br><span class="small muted">${L(den,dhi)}</span></span></label>${link ? `<div style="margin:8px 0 0 30px">${link.startsWith('tel:') ? callBtn('1930', L('Call 1930','1930 पर फ़ोन'), 'danger sm') : `<a class="btn outline sm" href="${link}" target="_blank" rel="noopener">${ic('link')} cybercrime.gov.in</a>`}</div>` : ''}</div>`).join('')}</div>
  <div class="card" style="margin-top:14px"><h3>${L('Write the numbers down here','नंबर यहाँ लिख लें')}</h3><div class="grid-2m" style="margin-top:10px">
   <div class="field"><label for="fr-c">${L('Complaint number (1930 / cybercrime.gov.in)','शिकायत नंबर (1930 / cybercrime.gov.in)')}</label><input class="input" id="fr-c" maxlength="60" value="${esc(S.fraudNotes.complaint)}" onchange="S.fraudNotes.complaint=this.value.trim().slice(0,60);save()"></div>
   <div class="field"><label for="fr-b">${L('Bank reference number','बैंक रेफ़रेंस नंबर')}</label><input class="input" id="fr-b" maxlength="60" value="${esc(S.fraudNotes.bank)}" onchange="S.fraudNotes.bank=this.value.trim().slice(0,60);save()"></div></div>
   <p class="tiny muted">${L('Kept on this phone only. The police and the bank will ask for these.','सिर्फ़ इसी फ़ोन पर। पुलिस और बैंक ये माँगेंगे।')}</p></div>
  <div class="row" style="margin-top:12px"><button class="btn ghost sm" onclick="S.fraud={};S.fraudNotes={complaint:'',bank:''};save();render()">${L('Clear the ticks','निशान हटाएँ')}</button><a class="btn outline sm" href="${waLink('', L('Cheated online? Call 1930 at once, call your bank, and report on cybercrime.gov.in. Keep every screenshot.','ऑनलाइन धोखा? तुरंत 1930 पर फ़ोन करें, बैंक को फ़ोन करें, और cybercrime.gov.in पर रिपोर्ट करें। हर स्क्रीनशॉट रखें।'))}" target="_blank" rel="noopener">${ic('chat')} ${L('Share these steps','ये कदम शेयर करें')}</a></div>
  <p class="tiny muted" style="margin-top:10px">${L('General information from official sources, not legal advice. Ticks are kept on this phone only.','सरकारी स्रोतों से सामान्य जानकारी, क़ानूनी सलाह नहीं। निशान सिर्फ़ इसी फ़ोन पर रहते हैं।')}</p>`; };

// ───── share my location ─────
A.locate = () => {
  const out = document.getElementById('loc-out');
  if (!navigator.geolocation) { out.innerHTML = `<div class="callout danger">${ic('alert')}<div>${L('This phone cannot share its location from the browser. Open WhatsApp → attach → Location instead.','यह फ़ोन ब्राउज़र से लोकेशन नहीं दे सकता। इसके बदले व्हाट्सऐप → अटैच → लोकेशन खोलें।')}</div></div>`; return; }
  out.innerHTML = `<p class="muted">${L('Asking the phone for your location…','फ़ोन से आपकी लोकेशन माँग रहे हैं…')}</p>`;
  navigator.geolocation.getCurrentPosition(pos => {
    const { latitude:la, longitude:lo, accuracy } = pos.coords; const url = `https://maps.google.com/?q=${la.toFixed(6)},${lo.toFixed(6)}`;
    const text = fill(L('I need help. I am here: {u} (accurate to about {m} m). Please call me.','मुझे मदद चाहिए। मैं यहाँ हूँ: {u} (लगभग {m} मीटर तक सही)। कृपया मुझे फ़ोन करें।'), { u: url, m: Math.round(accuracy) }).replace(/&amp;/g,'&');
    out.innerHTML = `<div class="card"><div class="small muted">${L('Your location','आपकी लोकेशन')}: <a href="${url}" target="_blank" rel="noopener">${la.toFixed(5)}, ${lo.toFixed(5)}</a> · ±${Math.round(accuracy)} m</div>
      <div class="stack s" style="margin-top:12px">${S.people.map(p => `<a class="btn primary block" href="${waLink(p.phone, text)}" target="_blank" rel="noopener">${ic('chat')} ${fill(L('Send to {n}','{n} को भेजें'), { n: p.name })}</a>`).join('')}<a class="btn outline block" href="${waLink('', text)}" target="_blank" rel="noopener">${ic('chat')} ${L('Choose who on WhatsApp','व्हाट्सऐप पर चुनें किसे')}</a></div>
      <p class="tiny muted" style="margin-top:8px">${L('This is where you are now, once. WhatsApp\'s own "live location" keeps updating — use that if you are moving.','यह अभी की जगह है, एक बार। व्हाट्सऐप की "लाइव लोकेशन" लगातार अपडेट होती है — चल रहे हों तो वह इस्तेमाल करें।')}</p></div>`;
  }, err => { out.innerHTML = `<div class="callout danger">${ic('alert')}<div>${err.code === 1 ? L('Location permission was refused. Allow it in the browser settings, or use WhatsApp → attach → Location.','लोकेशन की अनुमति नहीं मिली। ब्राउज़र सेटिंग में अनुमति दें, या व्हाट्सऐप → अटैच → लोकेशन इस्तेमाल करें।') : L('The phone could not find your location. Try outside, or use WhatsApp → attach → Location.','फ़ोन आपकी लोकेशन नहीं ढूँढ सका। बाहर आज़माएँ, या व्हाट्सऐप → अटैच → लोकेशन इस्तेमाल करें।')}</div></div>`; }, { enableHighAccuracy:true, timeout:15000, maximumAge:30000 });
};
SCREENS.location = () => `${head(L('Share my location','मेरी लोकेशन भेजें'), L('Send where you are to your people on WhatsApp. The app sends nothing itself and keeps no record of where you were.','अपनी जगह व्हाट्सऐप पर अपने लोगों को भेजें। ऐप खुद कुछ नहीं भेजता और आपकी जगह का कोई रिकॉर्ड नहीं रखता।'))}
  <button class="big-ok" style="background:#1769AA" onclick="A.locate()">${ic('pin')} ${L('Find my location','मेरी लोकेशन ढूँढें')}</button>
  <div id="loc-out" style="margin-top:14px"></div>
  ${S.people.length ? '' : `<div class="callout info" style="margin-top:14px">${ic('users')}<div class="grow">${L('Add your people, and a button for each of them will appear here.','अपने लोग जोड़ें, तो हर एक के लिए यहाँ बटन आ जाएगा।')}</div><button class="btn primary sm" onclick="go('#/people')">${L('Add','जोड़ें')}</button></div>`}
  <div class="card" style="margin-top:16px"><h3>${L('In danger right now?','अभी ख़तरे में?')}</h3><div class="row wrap" style="margin-top:10px">${callBtn('112', L('Call 112','112 पर फ़ोन'), 'danger')}${callBtn('181', L('Women helpline 181','महिला हेल्पलाइन 181'), 'soft-red')}${callBtn('1098', L('Child in danger 1098','ख़तरे में बच्चा 1098'), 'outline')}</div></div>`;

// ───── daily "I'm OK" ─────
A.ok = () => {
  const to = S.people.filter(p => S.checkin.to.includes(p.id));
  const d = today(); const yesterday = dayAdd(-1);
  if (S.checkin.last !== d) { S.checkin.streak = S.checkin.last === yesterday ? (S.checkin.streak || 0) + 1 : 1; S.checkin.last = d; logAct('Opened today\'s "I\'m OK" message','आज का "मैं ठीक हूँ" संदेश खोला'); save(); }
  render();
  if (!to.length) { toast(L('Choose who gets your "I\'m OK" below.','नीचे चुनें कि आपका "मैं ठीक हूँ" किसे जाए।')); return; }
  const text = S.checkin.msg || L('I\'m OK today. 🙂','मैं आज ठीक हूँ। 🙂');
  window.open(waLink(to[0].phone, text), '_blank', 'noopener');
  toast(L('Now press the green Send ➤ arrow in WhatsApp.','अब व्हाट्सऐप में हरा भेजें ➤ तीर दबाएँ।'));
};
A.ics = () => {
  const [hh, mm] = (S.checkin.time || '09:00').split(':'); const d = today().replace(/-/g, '');
  const body = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Tera Sathi//v1p//EN','BEGIN:VEVENT','UID:tera-sathi-checkin@device','DTSTAMP:' + d + 'T000000','DTSTART:' + d + 'T' + hh + mm + '00','RRULE:FREQ=DAILY','SUMMARY:' + L('Tera Sathi: tap "I\'m OK"','तेरा साथी: "मैं ठीक हूँ" दबाएँ'),'DESCRIPTION:' + L('Open Tera Sathi and tap I\'m OK so your family knows.','तेरा साथी खोलें और मैं ठीक हूँ दबाएँ ताकि परिवार को पता चले।'),'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:' + L('Tap I\'m OK','मैं ठीक हूँ दबाएँ'),'END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type:'text/calendar' })); a.download = 'tera-sathi-daily-ok.ics'; a.click();
  toast(L('Open the file to add a daily reminder to your phone\'s calendar.','फ़ोन के कैलेंडर में रोज़ का रिमाइंडर जोड़ने के लिए फ़ाइल खोलें।'));
};
SCREENS.checkin = () => { const c = S.checkin; const done = c.last === today(); return `
  ${head(L('Daily "I\'m OK"','रोज़ "मैं ठीक हूँ"'), L('For a parent who lives alone: one tap a day tells the family all is well. If the message does not come, they know to call.','अकेले रहने वाले माता-पिता के लिए: रोज़ एक टैप से परिवार को पता चलता है कि सब ठीक है। संदेश न आए, तो वे जानते हैं कि फ़ोन करना है।'))}
  <button class="big-ok" onclick="A.ok()">${ic('check')} ${done ? L('Sent today — send again','आज भेजा — फिर भेजें') : L('I\'m OK','मैं ठीक हूँ')}</button>
  <div class="callout info" style="margin-top:10px" id="send-hint">${ic('chat')}<div>${L('WhatsApp opens with the message ready — then press the green Send ➤ arrow. Nothing is sent until you press it.','व्हाट्सऐप संदेश के साथ खुलेगा — फिर हरा भेजें ➤ तीर दबाएँ। जब तक आप नहीं दबाते, कुछ नहीं जाता।')}</div></div>
  <button class="btn ghost sm" style="margin-top:6px" onclick="go('#/parent')">${ic('users')} ${L('Setting this up for your mother or father?','माँ या पिता के लिए लगा रहे हैं?')}</button>
  <div class="grid-2m" style="margin-top:14px"><div class="kpi"><div class="streak">${c.streak || 0}</div><div class="k">${L('days in a row','लगातार दिन')}</div></div><div class="kpi"><div class="v" style="font-size:1.1em">${done ? L('Done today','आज हो गया') : L('Not yet today','आज अभी नहीं')}</div><div class="k">${c.last ? L('Last','पिछली बार') + ': ' + esc(c.last) : '—'}</div></div></div>
  <div class="card" style="margin-top:16px"><h3>${L('Who gets it','किसे जाए')}</h3>
   ${S.people.length ? `<div class="list">${S.people.map(p => `<label class="li" style="cursor:pointer"><input type="checkbox" style="width:22px;height:22px;accent-color:var(--primary)" ${c.to.includes(p.id)?'checked':''} onchange="A.checkTo('${p.id}',this.checked)"><div class="grow"><div class="t">${esc(p.name)}</div><div class="s">${esc(p.phone)}</div></div></label>`).join('')}</div>
     <p class="tiny muted">${L('WhatsApp opens with the message for the first person ticked. The app sends nothing by itself.','व्हाट्सऐप पहले चुने व्यक्ति के लिए संदेश के साथ खुलता है। ऐप खुद कुछ नहीं भेजता।')}</p>`
   : `<div class="callout info">${ic('users')}<div class="grow">${L('Add your son or daughter in My people first.','पहले मेरे लोग में अपने बेटे या बेटी को जोड़ें।')}</div><button class="btn primary sm" onclick="go('#/people')">${L('Add','जोड़ें')}</button></div>`}
   <div class="field" style="margin-top:12px"><label for="ci-msg">${L('Message','संदेश')}</label><input class="input" id="ci-msg" maxlength="160" value="${esc(c.msg)}" placeholder="${esc(L('I\'m OK today. 🙂','मैं आज ठीक हूँ। 🙂'))}" onchange="S.checkin.msg=this.value.trim();save()"></div></div>
  <div class="card" style="margin-top:14px"><h3>${L('A reminder every day','रोज़ एक रिमाइंडर')}</h3><p class="small muted" style="margin:4px 0 10px">${L('Your phone\'s calendar reminds you, even when this app is closed.','ऐप बंद होने पर भी आपके फ़ोन का कैलेंडर याद दिलाता है।')}</p>
   <div class="row wrap"><label class="sr" for="ci-time">${L('Time','समय')}</label><input class="input" id="ci-time" type="time" style="max-width:140px" value="${esc(c.time)}" onchange="S.checkin.time=this.value;save()"><button class="btn outline" onclick="A.ics()">${ic('calendar')} ${L('Add to my calendar','मेरे कैलेंडर में जोड़ें')}</button></div>
   <p class="small muted" style="margin-top:10px">${L('On Android, open the downloaded file and choose Calendar. Simpler and always works: in the Clock app, add a daily alarm named "Tera Sathi — I\'m OK".','एंड्रॉयड पर, डाउनलोड हुई फ़ाइल खोलें और कैलेंडर चुनें। आसान और हमेशा चलने वाला: घड़ी ऐप में रोज़ का अलार्म लगाएँ, नाम "तेरा साथी — मैं ठीक हूँ"।')}</p></div>
  <div class="callout warn" style="margin-top:14px">${ic('alert')}<div>${L('Not feeling well? Do not just tap OK — call your family, or 108.','तबीयत ठीक नहीं? सिर्फ़ ठीक न दबाएँ — परिवार को या 108 पर फ़ोन करें।')}</div></div>`; };
A.checkTo = (id, on) => { const s = new Set(S.checkin.to); on ? s.add(id) : s.delete(id); S.checkin.to = [...s]; save(); };

// ───── alert my people (V7 "Alert my contacts"): 5 seconds to cancel, then the phone's own
// messages app opens with every person and the message filled in. The app sends nothing itself.
A.openUrl = u => { location.href = u; };
const smsLink = (nums, body) => /iPhone|iPad|iPod/.test(navigator.userAgent) ? `sms:/open?addresses=${nums.join(',')}&body=${encodeURIComponent(body)}` : `sms:${nums.join(',')}?body=${encodeURIComponent(body)}`;
const alertPeople = () => S.people.filter(p => p.alert !== false).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0));
function alertMessage(test){
  const me = myCard(); const name = (me && me.name) || L('me','मैं');
  const parts = [test ? L('TEST — no emergency. ','टेस्ट — कोई आपातकाल नहीं। ') : '', fill(L('EMERGENCY from {n} (sent with Tera Sathi). I need help.','{n} की ओर से आपातकाल (तेरा साथी से भेजा)। मुझे मदद चाहिए।'), { n: name })];
  if (UI.alert && UI.alert.loc) parts.push(fill(L(' My location: {u}','मेरी लोकेशन: {u}'), { u: UI.alert.loc }));
  if (S.alert.medical && me) { const bits = [me.group ? L('Blood group','ब्लड ग्रुप') + ' ' + me.group : '', me.allergies ? L('Allergies','एलर्जी') + ': ' + me.allergies : ''].filter(Boolean); if (bits.length) parts.push(' ' + bits.join('. ') + '.'); }
  parts.push(L(' Please call me, or call 112.',' कृपया मुझे फ़ोन करें, या 112 पर फ़ोन करें।'));
  return parts.join('').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
}
const nums = list => list.map(p => '+' + waNum(p.phone));
function alertSheet(){ const a = UI.alert; return `<div class="sheet-head"><h2>${L('Alerting your people','आपके लोगों को सूचना')}</h2></div>
  <div style="text-align:center"><div class="streak" style="font-size:4em;color:var(--red)">${a.left}</div><p class="muted">${L('Your messages app opens in a moment with the message ready.','कुछ ही पल में आपका मैसेज ऐप संदेश के साथ खुलेगा।')}</p></div>
  <p class="small" style="margin-top:10px"><b>${L('To','किसे')}:</b> ${alertPeople().map(p => esc(p.name)).join(', ')}</p>
  <div class="script" style="margin-top:8px">${esc(alertMessage(false))}</div>
  <button class="btn outline lg block" style="margin-top:14px" onclick="A.alertCancel()">${ic('x')} ${L('Cancel — do not send','रद्द करें — न भेजें')}</button>`; }
A.alertStart = () => {
  if (!S.people.length) { toast(L('Add your people first.','पहले अपने लोग जोड़ें।')); go('#/people'); return; }
  if (!alertPeople().length) { toast(L('Nobody is set to get your alert. Tick "Gets my emergency alert" for someone.','किसी को आपकी सूचना नहीं जाएगी। किसी के लिए "मेरी आपातकालीन सूचना पाएँ" चुनें।')); go('#/people'); return; }
  clearInterval(UI.alertTimer); UI.alert = { left: 5, loc: null };
  if (S.alert.location && navigator.geolocation) navigator.geolocation.getCurrentPosition(p => { if (UI.alert) { UI.alert.loc = `https://maps.google.com/?q=${p.coords.latitude.toFixed(5)},${p.coords.longitude.toFixed(5)}`; UI.sheet = alertSheet(); render(); } }, () => {}, { enableHighAccuracy:true, timeout:5000, maximumAge:60000 });
  UI.sheet = alertSheet(); render();
  UI.alertTimer = setInterval(() => { if (!UI.alert) return clearInterval(UI.alertTimer); UI.alert.left--; if (UI.alert.left <= 0) { clearInterval(UI.alertTimer); A.alertSend(); } else { UI.sheet = alertSheet(); render(); } }, 1000);
};
A.alertCancel = () => { clearInterval(UI.alertTimer); UI.alert = null; UI.sheet = null; logAct('Cancelled an emergency alert before sending','भेजने से पहले आपातकालीन सूचना रद्द की'); save(); render(); toast(L('Cancelled. Nothing was sent.','रद्द किया। कुछ नहीं भेजा गया।')); };
A.alertSend = () => { const body = alertMessage(false); const list = alertPeople(); UI.alert = null; logAct('Opened the emergency alert in Messages','मैसेज में आपातकालीन सूचना खोली', list.map(p => p.name).join(', ')); save();
  UI.sheet = `<div class="sheet-head"><h2>${L('Press Send in your messages app','अपने मैसेज ऐप में भेजें दबाएँ')}</h2><button class="x" aria-label="${L('Close','बंद करें')}" onclick="A.close()">${ic('x')}</button></div>
   <p class="small muted">${L('The message is ready for everyone. If it did not open, send it on WhatsApp instead:','संदेश सबके लिए तैयार है। अगर नहीं खुला, तो व्हाट्सऐप पर भेजें:')}</p>
   <div class="stack s" style="margin-top:10px">${list.map(p => `<a class="btn outline block" href="${waLink(p.phone, body)}" target="_blank" rel="noopener">${ic('chat')} ${esc(p.name)}</a>`).join('')}</div>
   <div style="margin-top:12px">${callBtn('112', L('Call 112','112 पर फ़ोन'), 'danger lg block')}</div>`;
  render(); A.openUrl(smsLink(nums(list), body)); };
A.alertTest = () => { const p = alertPeople()[0]; if (!p) { toast(L('Add your people first.','पहले अपने लोग जोड़ें।')); return; } UI.alert = null; A.openUrl(smsLink(nums([p]), alertMessage(true))); toast(fill(L('Test message ready for {n}. It never calls 112.','{n} के लिए टेस्ट संदेश तैयार। यह कभी 112 नहीं मिलाता।'), { n: p.name })); };

// ───── first contact, right after the welcome (V7 sign-up step 5) ─────
A.firstContact = form => { const fd = new FormData(form); const p = { id: uid(), name: String(fd.get('name') || '').trim().slice(0, 60), phone: String(fd.get('phone') || '').trim().slice(0, 20), rel: String(fd.get('rel') || '').trim().slice(0, 30), area: '', fav: true };
  if (!p.name || !phoneOk(p.phone)) { toast(L('Write a name and a full phone number.','नाम और पूरा फ़ोन नंबर लिखें।')); return false; }
  S.people.forEach(x => x.fav = false); S.people.push(p); save(); toast(L('Saved on this phone.','इस फ़ोन पर सहेजा गया।')); go('#/home'); return false; };
SCREENS['first-contact'] = () => `${head(L('Who should we call first?','सबसे पहले किसे फ़ोन करें?'), L('This person is the big "call" button, gets your "I\'m OK", and your alert in an emergency. They are not told anything now.','यह व्यक्ति बड़ा "फ़ोन" बटन बनेगा, आपका "मैं ठीक हूँ" पाएगा, और आपातकाल में आपकी सूचना। उन्हें अभी कुछ नहीं बताया जाता।'), false)}
  <form class="card stack" onsubmit="event.preventDefault();return A.firstContact(this)">
   <div class="field"><label for="fc-name">${L('Name','नाम')}</label><input class="input" id="fc-name" name="name" maxlength="60" required></div>
   <div class="field"><label for="fc-phone">${L('Mobile number','मोबाइल नंबर')}</label><input class="input" id="fc-phone" name="phone" inputmode="tel" maxlength="20" required></div>
   <div class="field"><span class="label">${L('Who are they?','वे कौन हैं?')}</span><div class="chips">${[['Parent','माता-पिता'],['Son or daughter','बेटा या बेटी'],['Spouse','पति / पत्नी'],['Brother or sister','भाई या बहन'],['Friend','दोस्त'],['Neighbour','पड़ोसी']].map(([en,hi], i) => `<label class="chip" style="cursor:pointer"><input type="radio" name="rel" value="${en}" ${i===0?'checked':''} style="accent-color:var(--primary)"> ${L(en,hi)}</label>`).join('')}</div></div>
   <button class="btn primary lg block">${L('Save and continue','सहेजें और आगे बढ़ें')}</button>
   <button type="button" class="btn ghost" onclick="go('#/home')">${L('Skip for now','अभी छोड़ें')}</button></form>`;

// ───── the card on the lock screen ─────
A.copyCard = () => { const c = myCard() || S.cards[0]; if (!c) return; const text = cardText(c);
  const done = () => toast(L('Copied. Now paste it in the phone\'s emergency information.','कॉपी हो गया। अब फ़ोन की आपातकालीन जानकारी में पेस्ट करें।'));
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => { UI.copyText = text; render(); }); else { UI.copyText = text; render(); } };
SCREENS.lockscreen = () => { const c = myCard() || S.cards[0]; return `${head(L('Show your card without unlocking','बिना अनलॉक किए कार्ड दिखाएँ'), L('In an emergency the phone is often locked. Your phone has its own place for emergency information that anyone can open from the lock screen. Copy your card there.','आपातकाल में फ़ोन अक्सर लॉक होता है। आपके फ़ोन में आपातकालीन जानकारी की अपनी जगह है जिसे कोई भी लॉक स्क्रीन से खोल सकता है। अपना कार्ड वहाँ कॉपी करें।'))}
  ${c ? `<button class="btn primary lg block" onclick="A.copyCard()">${ic('card')} ${fill(L('Copy {n}\'s card','{n} का कार्ड कॉपी करें'), { n: c.name })}</button>
   ${UI.copyText ? `<div class="field" style="margin-top:10px"><label for="copy-box">${L('Select all and copy','सब चुनें और कॉपी करें')}</label><textarea class="input" id="copy-box" readonly rows="8">${esc(UI.copyText)}</textarea></div>` : ''}`
   : `<div class="callout info">${ic('card')}<div class="grow">${L('Make your emergency card first.','पहले अपना आपातकालीन कार्ड बनाएँ।')}</div><button class="btn primary sm" onclick="A.newCard(true)">${L('Make it','बनाएँ')}</button></div>`}
  <div class="card" style="margin-top:16px"><h3>Android</h3><ol class="howto" style="margin-top:10px">
   <li><div>${L('Open Settings and search for "Emergency" or "Medical information".','सेटिंग्स खोलें और "Emergency" या "Medical information" खोजें।')}</div></li>
   <li><div>${L('Paste your card into "Medical information", and add your people as emergency contacts.','"Medical information" में अपना कार्ड पेस्ट करें, और अपने लोगों को आपातकालीन संपर्क में जोड़ें।')}</div></li>
   <li><div>${L('Check: lock the phone, tap "Emergency" on the lock screen — your information should show.','जाँचें: फ़ोन लॉक करें, लॉक स्क्रीन पर "Emergency" दबाएँ — आपकी जानकारी दिखनी चाहिए।')}</div></li></ol>
   <p class="tiny muted" style="margin-top:8px">${L('The names differ between phone makers (Samsung, Xiaomi, Vivo…).','फ़ोन कंपनियों (Samsung, Xiaomi, Vivo…) में नाम अलग होते हैं।')}</p></div>
  <div class="card" style="margin-top:14px"><h3>iPhone</h3><ol class="howto" style="margin-top:10px">
   <li><div>${L('Open the Health app → your picture → Medical ID → Edit.','Health ऐप खोलें → अपनी तस्वीर → Medical ID → Edit।')}</div></li>
   <li><div>${L('Paste your card into "Medical Notes" and add emergency contacts.','"Medical Notes" में अपना कार्ड पेस्ट करें और आपातकालीन संपर्क जोड़ें।')}</div></li>
   <li><div>${L('Turn on "Show When Locked".','"Show When Locked" चालू करें।')}</div></li></ol></div>
  <p class="tiny muted" style="margin-top:10px">${L('This uses your phone\'s own feature. Tera Sathi cannot put anything on the lock screen by itself.','यह आपके फ़ोन की अपनी सुविधा है। तेरा साथी खुद लॉक स्क्रीन पर कुछ नहीं रख सकता।')}</p>`; };

// ───── set it up on a parent's phone ─────
const shareText = () => L('Tera Sathi — an emergency card for the family, the right number for every problem, and a daily "I\'m OK". Free, no account, works offline: ','तेरा साथी — परिवार का आपातकालीन कार्ड, हर समस्या का सही नंबर, और रोज़ "मैं ठीक हूँ"। मुफ़्त, कोई खाता नहीं, बिना इंटरनेट: ') + location.origin + location.pathname.replace(/index\.html$/, '');
SCREENS.parent = () => `${head(L('Set it up on your parent\'s phone','माता-पिता के फ़ोन पर लगाएँ'), L('"I\'m OK" works from their phone to yours. Do this once, in person or on a video call.','"मैं ठीक हूँ" उनके फ़ोन से आपके फ़ोन तक जाता है। यह एक बार करें, साथ बैठकर या वीडियो कॉल पर।'))}
  <ol class="howto">
   <li><div><b>${L('Send them the link','उन्हें लिंक भेजें')}</b><div style="margin-top:8px"><a class="btn primary sm" href="${waLink('', shareText())}" target="_blank" rel="noopener">${ic('chat')} ${L('Send on WhatsApp','व्हाट्सऐप पर भेजें')}</a></div></div></li>
   <li><div><b>${L('On their phone: open it, choose their language, and choose "An older person — big buttons".','उनके फ़ोन पर: खोलें, उनकी भाषा चुनें, और "बुज़ुर्ग — बड़े बटन" चुनें।')}</b></div></li>
   <li><div><b>${L('Put it on their home screen','उनकी होम स्क्रीन पर रखें')}</b><div class="small muted">${L('Chrome menu ⋮ → "Add to Home screen". On iPhone: Share → "Add to Home Screen".','Chrome मेनू ⋮ → "Add to Home screen"। iPhone पर: Share → "Add to Home Screen"।')}</div></div></li>
   <li><div><b>${L('In My people, add yourself and tick "the person I call first".','मेरे लोग में खुद को जोड़ें और "सबसे पहले जिसे फ़ोन करूँ" चुनें।')}</b></div></li>
   <li><div><b>${L('In "I\'m OK", tick your name.','"मैं ठीक हूँ" में अपना नाम चुनें।')}</b></div></li>
   <li><div><b>${L('Set a daily alarm in their Clock app, and practise once: tap "I\'m OK", then the green Send arrow in WhatsApp.','उनके घड़ी ऐप में रोज़ का अलार्म लगाएँ, और एक बार अभ्यास करें: "मैं ठीक हूँ" दबाएँ, फिर व्हाट्सऐप में हरा भेजें तीर।')}</b></div></li>
   <li><div><b>${L('Make their emergency card on their phone too, so they can show it to an ambulance.','उनके फ़ोन पर भी उनका आपातकालीन कार्ड बनाएँ, ताकि वे एम्बुलेंस को दिखा सकें।')}</b></div></li></ol>
  <div class="callout warn" style="margin-top:14px">${ic('warn')}<div>${L('If the message does not come one morning, call them. The app cannot tell you when they did not tap.','अगर किसी सुबह संदेश न आए, तो उन्हें फ़ोन करें। ऐप यह नहीं बता सकता कि उन्होंने नहीं दबाया।')}</div></div>`;

// ───── my people ─────
A.savePerson = form => {
  const fd = new FormData(form); const p = { id: UI.editPerson || uid(), name: String(fd.get('name') || '').trim().slice(0, 60), phone: String(fd.get('phone') || '').trim().slice(0, 20), rel: String(fd.get('rel') || '').trim().slice(0, 30), area: String(fd.get('area') || '').trim().slice(0, 60), fav: fd.get('fav') === 'on', alert: fd.get('alert') === 'on' };
  if (!p.name || !phoneOk(p.phone)) { toast(L('Write a name and a full phone number.','नाम और पूरा फ़ोन नंबर लिखें।')); return false; }
  if (p.fav) S.people.forEach(x => x.fav = false);
  const i = S.people.findIndex(x => x.id === p.id); if (i >= 0) S.people[i] = p; else S.people.push(p);
  save(); UI.sheet = null; UI.editPerson = null; toast(L('Saved on this phone.','इस फ़ोन पर सहेजा गया।')); render(); return false;
};
A.personSheet = id => { UI.editPerson = id || null; const p = S.people.find(x => x.id === id) || {};
  UI.sheet = `<div class="sheet-head"><h2>${id ? L('Edit person','व्यक्ति बदलें') : L('Add a person','व्यक्ति जोड़ें')}</h2><button class="x" aria-label="${L('Close','बंद करें')}" onclick="A.close()">${ic('x')}</button></div>
  <form class="stack" onsubmit="event.preventDefault();return A.savePerson(this)">
   <div class="field"><label for="p-name">${L('Name','नाम')}</label><input class="input" id="p-name" name="name" maxlength="60" value="${esc(p.name)}" required></div>
   <div class="field"><label for="p-phone">${L('Phone','फ़ोन')}</label><input class="input" id="p-phone" name="phone" inputmode="tel" maxlength="20" value="${esc(p.phone)}" required></div>
   <div class="field"><label for="p-rel">${L('Who are they? (e.g. son, neighbour)','वे कौन हैं? (जैसे बेटा, पड़ोसी)')}</label><input class="input" id="p-rel" name="rel" maxlength="30" value="${esc(p.rel)}"></div>
   <div class="field"><label for="p-area">${L('Where they live (city or area)','वे कहाँ रहते हैं (शहर या इलाक़ा)')}</label><input class="input" id="p-area" name="area" maxlength="60" value="${esc(p.area)}"></div>
   <label class="check"><input type="checkbox" name="alert" ${p.alert !== false ? 'checked' : ''}> ${L('Gets my emergency alert','मेरी आपातकालीन सूचना पाएँ')}</label>
   <label class="check"><input type="checkbox" name="fav" ${p.fav?'checked':''}> ${L('The person I call first (a big button in simple mode)','सबसे पहले जिसे फ़ोन करूँ (आसान मोड में बड़ा बटन)')}</label>
   <button class="btn primary lg block">${L('Save','सहेजें')}</button></form>`; render(); };
A.deletePerson = id => { if (!confirm(L('Remove this person from this phone?','इस व्यक्ति को इस फ़ोन से हटाएँ?'))) return; S.people = S.people.filter(p => p.id !== id); S.checkin.to = S.checkin.to.filter(x => x !== id); save(); render(); };
SCREENS.people = () => `${head(L('My people','मेरे लोग'), L('The people you would call. Kept on this phone only.','वे लोग जिन्हें आप फ़ोन करेंगे। सिर्फ़ इसी फ़ोन पर।'))}
  <button class="btn primary" style="margin-bottom:14px" onclick="A.personSheet()">${ic('plus')} ${L('Add a person','व्यक्ति जोड़ें')}</button>
  ${S.people.length ? `<div class="card" style="margin-bottom:14px"><h3>${L('When you tap "Alert my people"','जब आप "मेरे लोगों को सूचना दें" दबाएँ')}</h3><p class="small muted" style="margin:4px 0 10px">${L('You get 5 seconds to cancel. Then your messages app opens with the message for everyone — you press Send.','रद्द करने के लिए 5 सेकंड मिलते हैं। फिर आपका मैसेज ऐप सबके लिए संदेश के साथ खुलता है — भेजें आप दबाते हैं।')}</p>
   <label class="check"><input type="checkbox" ${S.alert.location ? 'checked' : ''} onchange="S.alert.location=this.checked;save()"> ${L('Include my location','मेरी लोकेशन जोड़ें')}</label>
   <label class="check" style="margin-top:6px"><input type="checkbox" ${S.alert.medical ? 'checked' : ''} onchange="S.alert.medical=this.checked;save();render()"> ${L('Include my blood group and allergies (off by default: SMS is not private)','मेरा ब्लड ग्रुप और एलर्जी जोड़ें (आमतौर पर बंद: SMS निजी नहीं होता)')}</label>
   <div class="script" style="margin-top:10px">${esc(alertMessage(false))}</div>
   <button class="btn outline sm" style="margin-top:10px" onclick="A.alertTest()">${ic('chat')} ${alertPeople().length ? fill(L('Send a test to {n}','{n} को टेस्ट भेजें'), { n: alertPeople()[0].name }) : L('Send a test','टेस्ट भेजें')}</button></div>` : ''}
  ${S.people.length ? `<div class="card"><div class="list">${S.people.map(p => `<div class="li"><span class="avatar">${esc(p.name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase())}</span><div class="grow"><div class="t">${esc(p.name)}${p.fav ? ` <span class="badge b-teal">${ic('star')}${L('First to call','सबसे पहले')}</span>` : ''}</div><div class="s">${esc([p.rel, p.area, p.phone].filter(Boolean).join(' · '))}</div>${p.alert === false ? `<div class="tiny muted">${L('Does not get your emergency alert','आपकी आपातकालीन सूचना नहीं पाते')}</div>` : ''}</div>
    <a class="icon-btn" href="${tel(p.phone)}" aria-label="${fill(L('Call {n}','{n} को फ़ोन करें'), { n: p.name })}">${ic('phone')}</a><a class="icon-btn" href="${waLink(p.phone, '')}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(p.name)}">${ic('chat')}</a><button class="icon-btn" aria-label="${L('Edit','बदलें')} ${esc(p.name)}" onclick="A.personSheet('${p.id}')">${ic('edit')}</button><button class="icon-btn" aria-label="${L('Delete','हटाएँ')} ${esc(p.name)}" onclick="A.deletePerson('${p.id}')">${ic('trash')}</button></div>`).join('')}</div></div>`
  : `<div class="card"><div class="empty"><div class="ico teal">${ic('users')}</div><h3>${L('Nobody yet','अभी कोई नहीं')}</h3><p class="small">${L('Add family, a neighbour and your doctor. They are used for calls, "I\'m OK" and sharing your location.','परिवार, पड़ोसी और डॉक्टर को जोड़ें। फ़ोन, "मैं ठीक हूँ" और लोकेशन भेजने के लिए।')}</p></div></div>`}`;

// ───── settings and privacy ─────
A.backup = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app:'tera-sathi-v1p', saved:new Date().toISOString(), data:S }, null, 2)], { type:'application/json' })); a.download = 'tera-sathi-backup-' + today() + '.json'; a.click(); S.lastBackup = new Date().toISOString(); logAct('Downloaded a backup','बैकअप डाउनलोड किया'); save(); render(); toast(L('Backup downloaded. Keep it somewhere safe — it has your cards.','बैकअप डाउनलोड हुआ। सुरक्षित रखें — इसमें आपके कार्ड हैं।')); };
A.restore = input => { const f = input.files && input.files[0]; if (!f) return; if (f.size > 2500000) { toast(L('That file is too big to be a backup.','यह फ़ाइल बैकअप के लिए बहुत बड़ी है।')); return; }
  f.text().then(t => { const j = JSON.parse(t); if (!j || j.app !== 'tera-sathi-v1p' || !j.data) throw 0; const d = j.data;
    const lang = S.lang; S = cleanState(Object.assign({}, typeof d === 'object' && d ? d : {}, { started: true })); if (!S.lang) S.lang = lang || 'en';
    save(); toast(L('Restored from the backup.','बैकअप से वापस लाया गया।')); render(); }).catch(() => toast(L('That is not a Tera Sathi backup file.','यह तेरा साथी की बैकअप फ़ाइल नहीं है।'))); };
A.erase = () => { if (!confirm(L('Erase every card, person and setting from this phone? This cannot be undone. Download a backup first if you may need them.','इस फ़ोन से हर कार्ड, व्यक्ति और सेटिंग मिटाएँ? यह वापस नहीं होगा। ज़रूरत पड़ सकती है तो पहले बैकअप डाउनलोड करें।'))) return; localStorage.removeItem(KEY); S = fresh(); go('#/welcome'); render(); };
SCREENS.settings = () => `${head(L('Settings','सेटिंग्स'))}
  <div class="stack">
  <div class="card"><div class="list">
   <div class="li"><div class="grow"><div class="t">${L('Language','भाषा')}</div></div><div class="seg">${[['en','English'],['hi','हिंदी']].map(([v,l]) => `<button aria-pressed="${S.lang===v}" onclick="A.lang('${v}')">${l}</button>`).join('')}</div></div>
   <div class="li"><div class="grow"><div class="t">${L('Simple mode for older people','बुज़ुर्गों के लिए आसान मोड')}</div><div class="s">${L('Big buttons: 108, 112, the person you call first, "I\'m OK", the card','बड़े बटन: 108, 112, सबसे पहले जिसे फ़ोन करें, "मैं ठीक हूँ", कार्ड')}</div></div><label class="switch"><input type="checkbox" ${S.simple?'checked':''} onchange="A.toggle('simple')" aria-label="${L('Simple mode','आसान मोड')}"><i></i></label></div>
   <div class="li"><div class="grow"><div class="t">${L('Text size','अक्षर का आकार')}</div></div><div class="seg">${[['normal','A'],['large','A+'],['xl','A++']].map(([v,l]) => `<button aria-pressed="${S.text===v}" onclick="S.text='${v}';save();render()">${l}</button>`).join('')}</div></div>
   <div class="li"><div class="grow"><div class="t">${L('Dark theme','गहरी थीम')}</div></div><label class="switch"><input type="checkbox" ${S.theme==='dark'?'checked':''} onchange="S.theme=this.checked?'dark':'light';save();render()" aria-label="${L('Dark theme','गहरी थीम')}"><i></i></label></div></div></div>
  <div class="card"><h3>${L('Your data','आपका डेटा')}</h3><p class="small muted" style="margin:6px 0 12px">${L('Everything is stored only in this phone\'s browser. If you clear the browser or lose the phone, it is gone — keep a backup.','सब कुछ सिर्फ़ इस फ़ोन के ब्राउज़र में रहता है। ब्राउज़र साफ़ करने या फ़ोन खोने पर सब चला जाएगा — बैकअप रखें।')}</p>
   <div class="row wrap"><button class="btn outline" onclick="A.backup()">${ic('download')} ${L('Download a backup','बैकअप डाउनलोड करें')}</button><label class="btn outline" style="cursor:pointer">${ic('upload')} ${L('Restore a backup','बैकअप वापस लाएँ')}<input type="file" accept="application/json,.json" style="display:none" onchange="A.restore(this)"></label><button class="btn soft-red" onclick="A.erase()">${ic('trash')} ${L('Erase everything','सब मिटाएँ')}</button></div>
   <div class="callout warn" style="margin-top:12px">${ic('warn')}<div>${L('The backup can hold cards, medicines, records and phone numbers. Keep it private: do not post it in a group.','बैकअप में कार्ड, दवाइयाँ, रिकॉर्ड और फ़ोन नंबर हो सकते हैं। इसे निजी रखें: किसी ग्रुप में न डालें।')}</div></div></div>
  <div class="card"><h3>${L('Put Tera Sathi on the home screen','तेरा साथी को होम स्क्रीन पर रखें')}</h3>
   ${UI.installEvt ? `<button class="btn primary" style="margin-top:10px" onclick="A.install()">${ic('download')} ${L('Install the app','ऐप इंस्टॉल करें')}</button>` : ''}
   <ul class="small" style="padding-left:18px;margin:10px 0 0;line-height:1.8"><li><b>Android (Chrome):</b> ${L('menu ⋮ → "Add to Home screen" or "Install app".','मेनू ⋮ → "Add to Home screen" या "Install app"।')}</li><li><b>iPhone (Safari):</b> ${L('Share button → "Add to Home Screen".','शेयर बटन → "Add to Home Screen"।')}</li></ul>
   <p class="small muted" style="margin-top:6px">${L('After that it opens like an app and works without internet.','इसके बाद यह ऐप की तरह खुलता है और बिना इंटरनेट के चलता है।')}</p></div>
  <div class="card"><h3>${L('Tell someone about Tera Sathi','किसी को तेरा साथी के बारे में बताएँ')}</h3><p class="small muted" style="margin:4px 0 10px">${L('Free, no account, nothing leaves the phone.','मुफ़्त, कोई खाता नहीं, फ़ोन से कुछ बाहर नहीं जाता।')}</p><a class="btn outline" href="${waLink('', shareText())}" target="_blank" rel="noopener">${ic('chat')} ${L('Share on WhatsApp','व्हाट्सऐप पर शेयर करें')}</a></div>
  <div class="card"><h3>${L('What Tera Sathi is — and is not','तेरा साथी क्या है — और क्या नहीं')}</h3><ul class="small" style="padding-left:18px;margin:8px 0 0;line-height:1.8">
   <li>${L('It helps you get ready and call the right number. It does not send help, book an ambulance or contact anyone by itself.','यह तैयार रहने और सही नंबर पर फ़ोन करने में मदद करता है। यह खुद मदद नहीं भेजता, एम्बुलेंस बुक नहीं करता, किसी से संपर्क नहीं करता।')}</li>
   <li>${L('It is not a medical service and gives no medical advice. Cards hold only what your family writes.','यह मेडिकल सेवा नहीं है और कोई मेडिकल सलाह नहीं देता। कार्ड में सिर्फ़ वही है जो परिवार लिखे।')}</li>
   <li>${L('No account, no server, no ads, no tracking. We cannot see anything you write.','कोई खाता नहीं, कोई सर्वर नहीं, कोई विज्ञापन नहीं, कोई ट्रैकिंग नहीं। आप जो लिखते हैं वह हम नहीं देख सकते।')}</li>
   <li>${L('Free. Tera Sathi never asks for money or an OTP.','मुफ़्त। तेरा साथी कभी पैसे या OTP नहीं माँगता।')}</li></ul></div>
  <p class="footer-note">${L('Tera Sathi','तेरा साथी')} · ${VERSION} · ${L('Soft launch','सॉफ़्ट लॉन्च')}</p></div>`;

// ───── router ─────
function render(){
  const root = document.documentElement; root.dataset.theme = S.theme; root.dataset.text = S.simple && S.text === 'normal' ? 'large' : S.text; root.dataset.simple = S.simple ? '1' : ''; root.lang = S.lang === 'hi' ? 'hi' : 'en';
  let id = location.hash.replace(/^#\/?/, '') || 'home';
  if (!S.started || !S.lang) id = 'welcome';
  const scr = SCREENS[id] || SCREENS.home;
  const titles = Object.fromEntries(NAV.map(([k,,en,hi]) => [k, L(en,hi)]));
  document.title = (titles[id] ? titles[id] + ' · ' : '') + L('Tera Sathi','तेरा साथी');
  document.getElementById('app').innerHTML = id === 'welcome' ? scr() : shell(id, scr());
  drawToasts();
}
window.addEventListener('hashchange', () => { UI.sheet = null; UI.showCard = UI.pendingShow || null; UI.pendingShow = null; render(); const c = document.getElementById('content'); if (c) c.scrollTop = 0; });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (UI.sheet) A.close(); else if (UI.showCard) { UI.showCard = null; render(); } } });
window.addEventListener('error', () => { const b = document.getElementById('crash'); if (b) b.hidden = false; });
render();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); UI.installEvt = e; });
A.install = () => { const e = UI.installEvt; if (!e) return; e.prompt(); e.userChoice.finally(() => { UI.installEvt = null; render(); }); };
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController) { UI.updated = true; render(); } });
  navigator.serviceWorker.register('sw.js').then(reg => { setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); });
}
