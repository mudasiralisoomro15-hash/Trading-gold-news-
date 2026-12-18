"use strict";
const $=id=>document.getElementById(id);
/* Fetch helpers: har source ke multiple raste, ek fail ho to doosra.
   Test 2026-12-12: allorigins /raw timeout, codetabs 521, corsproxy 401,
   rss2json sab feeds par OK (CORS bhi deta hai) — is liye news ka pehla
   rasta rss2json hai, baaki fallback. */
function fetchT(url,ms){const c=new AbortController();const id=setTimeout(()=>c.abort(),ms||12000);
  return fetch(url,{signal:c.signal}).finally(()=>clearTimeout(id));}
async function fetchTextFallback(url){
  const tries=[
    async()=>{const r=await fetchT("https://api.allorigins.win/get?url="+encodeURIComponent(url),15000);
      if(!r.ok)throw 0;const j=await r.json();if(!j||typeof j.contents!=="string"||!j.contents)throw 0;return j.contents;},
    async()=>{const r=await fetchT("https://api.allorigins.win/raw?url="+encodeURIComponent(url),15000);
      if(!r.ok)throw 0;const tx=await r.text();if(!tx||tx.length<20)throw 0;return tx;},
    async()=>{const r=await fetchT("https://api.codetabs.com/v1/proxy?quest="+encodeURIComponent(url),12000);
      if(!r.ok)throw 0;const tx=await r.text();if(!tx||tx.length<20)throw 0;return tx;},
    async()=>{const r=await fetchT(url,12000);if(!r.ok)throw 0;return r.text();}
  ];
  let lastErr=null;
  for(const fn of tries){try{return await fn();}catch(e){lastErr=e;}}
  throw lastErr||new Error("all fetch routes failed");
}
const fmt$=n=>"$"+Number(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- i18n ---------- */
const I18N={
 en:{home:"Home",news:"News",trump:"Trump",calendar:"Calendar",prices:"Prices",profile:"Profile",trumpTitle:"Trump High-Impact News",trumpNote:"Trump news that can move crypto and gold — crypto, tariffs, the Fed and the dollar. Updates every minute.",loadingTrump:"Loading Trump news…",trumpAll:"All Trump News",trumpTruth:"Trump on Truth Social",noTrump:"No high-impact Trump news loaded yet. Tap Refresh.",
 goldSub:"Live gold price, updated every 5 seconds",topImpact:"Top Impact Stories",
 topImpactNote:"High-impact news only — light stories are filtered out. Every story carries a Gold and Crypto score.",
 loadingNews:"Loading news…",newsTitle:"High-Impact News",
 newsNote:"World news that can move gold and Bitcoin — Fed, CPI, Japan (BOJ), ECB, China, war, ETF flows.",
 sortImpact:"Highest impact first",savedOnly:"Saved",refresh:"Refresh",
 calTitle:"US Economic Calendar",
 calNote:"CPI, FOMC, jobs and central-bank rate decisions. If the source has no actual value it shows “—”, never a guess.",
 upcoming:"Upcoming Events",previous:"Previous Results",pricesTitle:"Top Crypto Prices",
 loadingCal:"Loading calendar…",loadingPrices:"Loading prices…",
 profileNote:"High-impact gold and crypto news, first.",savedNews:"Saved News",sources:"Sources",
 disclaimer:"This site is for news and information only, not trading signals. Markets carry risk — make your own decisions.",
 all:"All",world:"World",read:"Read full news",back:"← Back",sourceLink:"Source",detailNote:"Full detail from the news feed is shown here, inside this website.",save:"Save",saved:"Saved ✓",noNews:"No high-impact news loaded yet. Check your connection and tap Refresh.",
 noSaved:"No saved news yet. Tap Save on any story.",loadFail:"Could not load — try Refresh.",
 retry:"Retry",newsAllFail:"News could not load — all news sources failed to respond. Check your internet and tap Retry.",
 newsPartial:"sources loaded",calFail:"Calendar could not load — the calendar source did not respond through any route. Tap Retry.",
 calCached:"Showing last saved calendar (live source not responding right now).",
 noUpcoming:"No upcoming high-impact events in this week's calendar.",noPrevious:"No previous high-impact events this week.",
 forecast:"Forecast",previousV:"Previous",actual:"Actual",impact:"Impact",goldScore:"Gold Score",cryptoScore:"Crypto Score",
 today:"Today",tomorrow:"Tomorrow",thisWeek:"This Week",nextWeek:"Next Week",noEventsTab:"No high-impact events in this period.",nextNotPublished:"Next week calendar source ne abhi publish nahi kiya — jaise hi publish hoga, yahan aa jayega.",searchPh:"Search news…",dirNote:"Expected direction from keywords — not a guarantee.",srcName:"Source",minsAgo:"min ago",hrsAgo:"h ago",daysAgo:"d ago",justNow:"just now"},
 ur:{home:"Home",news:"Khabrein",trump:"Trump",calendar:"Calendar",prices:"Prices",profile:"Profile",trumpTitle:"Trump High-Impact Khabrein",trumpNote:"Trump ki woh khabrein jo crypto aur gold ko hila sakti hain — crypto, tariff, Fed aur dollar par bayan. Har minute update hoti hain.",loadingTrump:"Trump khabrein load ho rahi hain…",trumpAll:"Saari Trump Khabrein",trumpTruth:"Truth Social par Trump",noTrump:"Abhi high-impact Trump khabar load nahi hui. Refresh dabayein.",
 goldSub:"Live gold price, har 5 second update",topImpact:"Sab Se Zyada Asar Wali Khabrein",
 topImpactNote:"Sirf high-impact news — halki khabrein filter ho jati hain. Har khabar par Gold aur Crypto score hai.",
 loadingNews:"Khabrein load ho rahi hain…",newsTitle:"High-Impact Khabrein",
 newsNote:"Duniya bhar ki woh khabrein jo gold aur Bitcoin ko hila sakti hain — Fed, CPI, Japan (BOJ), ECB, China, war, ETF flows.",
 sortImpact:"Zyada asar pehle",savedOnly:"Saved",refresh:"Refresh",
 calTitle:"US Economic Calendar",
 calNote:"CPI, FOMC, jobs aur central bank rate decisions. Actual value source na de to “—” dikhega, andaza kabhi nahi.",
 upcoming:"Aane Wale Events",previous:"Previous Results",pricesTitle:"Top Crypto Prices",
 loadingCal:"Calendar load ho raha hai…",loadingPrices:"Prices load ho rahi hain…",
 profileNote:"High-impact gold aur crypto news, sab se pehle.",savedNews:"Saved Khabrein",sources:"Sources",
 disclaimer:"Ye website sirf news aur information ke liye hai, trading signal nahi. Market mein risk hota hai — apna faisla khud karein.",
 all:"Sab",world:"Duniya",read:"Poori khabar parhein",back:"← Wapis",sourceLink:"Source",detailNote:"Feed se mili poori detail yahin, isi website ke andar dikhai ja rahi hai.",save:"Save",saved:"Saved ✓",noNews:"Abhi high-impact khabrein load nahi huin. Connection check karke Refresh dabayein.",
 noSaved:"Abhi koi saved khabar nahi. Kisi khabar par Save dabayein.",loadFail:"Load nahi hua — Refresh try karein.",
 retry:"Dobara try karein",newsAllFail:"Khabrein load nahi huin — saare news sources jawab nahi de rahe. Internet check karke Dobara try karein.",
 newsPartial:"sources load ho gaye",calFail:"Calendar load nahi hua — calendar source kisi raste se jawab nahi de raha. Dobara try karein.",
 calCached:"Aakhri saved calendar dikha rahe hain (live source abhi jawab nahi de raha).",
 noUpcoming:"Is haftay ke calendar mein aane wala high-impact event nahi hai.",noPrevious:"Is haftay guzra hua high-impact event nahi hai.",
 forecast:"Forecast",previousV:"Previous",actual:"Actual",impact:"Impact",goldScore:"Gold Score",cryptoScore:"Crypto Score",
 today:"Today",tomorrow:"Tomorrow",thisWeek:"This Week",nextWeek:"Next Week",noEventsTab:"Is period mein high-impact event nahi hai.",nextNotPublished:"Agla hafta calendar source ne abhi publish nahi kiya — jaise hi publish hoga, yahan aa jayega.",searchPh:"Khabar search karein…",dirNote:"Keyword se expected direction hai — guarantee nahi.",srcName:"Source",minsAgo:"min pehle",hrsAgo:"ghante pehle",daysAgo:"din pehle",justNow:"abhi"}
};
let lang=localStorage.getItem("cgl_lang")||"ur";
const t=k=>(I18N[lang]&&I18N[lang][k])||I18N.en[k]||k;
const PAGES=[["home","⌂"],["news","▤"],["trump","★"],["calendar","▦"],["prices","◈"],["profile","◉"]];
let curPage="home";
function buildNav(){
  $("topNav").innerHTML=PAGES.map(([p])=>`<button data-page="${p}" class="${p===curPage?"on":""}" onclick="go('${p}')">${t(p)}</button>`).join("");
  $("bottomNav").innerHTML=PAGES.map(([p,ic])=>`<button data-page="${p}" class="${p===curPage?"on":""}" onclick="go('${p}')"><b>${ic}</b>${t(p)}</button>`).join("");
}
function go(p){curPage=p;document.querySelectorAll(".page").forEach(s=>s.classList.toggle("on",s.id==="page-"+p));buildNav();window.scrollTo({top:0,behavior:"smooth"});if(p==="profile")renderSaved();if(p==="prices")loadPrices();if(p==="trump")loadTrump();}
function setLang(l){lang=l;localStorage.setItem("cgl_lang",l);
  $("langEn").classList.toggle("on",l==="en");$("langUr").classList.toggle("on",l==="ur");
  document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
  $("search").placeholder=t("searchPh");buildNav();buildCats();renderNews();renderTrump();renderSaved();renderCalendar();updateNewsStatus();renderMarket();}

/* ---------- Calendar ---------- */
let calEvents=null,calFailed=false;
function eventScore(title){const low=title.toLowerCase();
  if(/fomc|federal funds rate|fed.*rate|interest rate decision/.test(low)&&/usd|fomc|federal/.test(low))return 98;
  if(/cpi/.test(low))return 96;
  if(/rate decision|official bank rate|policy rate|interest rate/.test(low))return 94;
  if(/nonfarm|non-farm|employment change|unemployment claims|jobless/.test(low))return 92;
  if(/gdp/.test(low))return 85;
  if(/pce|personal income/.test(low))return 90;
  if(/ppi|producer price/.test(low))return 88;
  if(/unemployment claims|jobless claims/.test(low))return 86;
  if(/retail sales/.test(low))return 84;
  if(/pmi|ism/.test(low))return 80;
  if(/crude oil inventories/.test(low))return 75;
  if(/consumer sentiment/.test(low))return 72;
  if(/powell|press conference|monetary policy/.test(low))return 90;
  return 78;}
/* Calendar snapshot 2026-12-12: Forex Factory this-week high-impact events.
   Live source browser se CORS ki wajah se aksar block hota hai; ye snapshot
   sirf tab dikhta hai jab live aur saved calendar dono na milen. */
const CAL_SNAPSHOT=[{"title": "ECB President-Designate Hernandez de Cos Speaks", "country": "EUR", "date": "2026-12-07T08:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Cash Rate", "country": "AUD", "date": "2026-12-07T22:30:00-05:00", "impact": "High", "forecast": "4.85%", "previous": "4.85%"}, {"title": "RBA Rate Statement", "country": "AUD", "date": "2026-12-07T22:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBA Press Conference", "country": "AUD", "date": "2026-12-07T23:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Official Cash Rate", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "3.00%", "previous": "2.75%"}, {"title": "RBNZ Monetary Policy Statement", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBNZ Rate Statement", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBNZ Press Conference", "country": "NZD", "date": "2026-12-08T21:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "BOC Rate Statement", "country": "CAD", "date": "2026-12-09T09:45:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Overnight Rate", "country": "CAD", "date": "2026-12-09T09:45:00-05:00", "impact": "High", "forecast": "2.75%", "previous": "2.50%"}, {"title": "BOC Press Conference", "country": "CAD", "date": "2026-12-09T10:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Federal Funds Rate", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "4.25%", "previous": "4.00%"}, {"title": "FOMC Economic Projections", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "FOMC Statement", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "FOMC Press Conference", "country": "USD", "date": "2026-12-09T14:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "SNB Monetary Policy Assessment", "country": "CHF", "date": "2026-12-10T03:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "SNB Policy Rate", "country": "CHF", "date": "2026-12-10T03:30:00-05:00", "impact": "High", "forecast": "0.00%", "previous": "0.00%"}, {"title": "SNB Press Conference", "country": "CHF", "date": "2026-12-10T04:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Core CPI m/m", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "0.2%", "previous": "0.3%"}, {"title": "Core CPI y/y", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "2.9%", "previous": "2.6%"}, {"title": "CPI m/m", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "-0.1%", "previous": "0.4%"}, {"title": "CPI y/y", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "3.7%", "previous": "3.7%"}, {"title": "GDP m/m", "country": "GBP", "date": "2026-12-11T02:00:00-05:00", "impact": "High", "forecast": "0.1%", "previous": "0.2%"}];
/* Next-week snapshot 2026-12-12: Forex Factory nextweek file abhi 404 hai
   (publish nahi hua). Ye events Investing.com calendar (user screenshot) aur
   Briefing/FXStreet week-ahead se confirm kiye gaye asal events hain.
   Jaise hi live nextweek file publish hogi, live data in par tarjeeh lega
   (dedupe: same date+title wala snapshot event hat jata hai). */
const CAL_NEXT_SNAPSHOT=[
 {"title":"CPI m/m","country":"CAD","date":"2026-12-14T08:30:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Claimant Count Change","country":"GBP","date":"2026-12-15T02:00:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"PPI m/m","country":"USD","date":"2026-12-15T08:30:00-05:00","impact":"High","forecast":"-0.1%","previous":"0.3%"},
 {"title":"Core PPI m/m","country":"USD","date":"2026-12-15T08:30:00-05:00","impact":"High","forecast":"0.2%","previous":"0.3%"},
 {"title":"CPI y/y","country":"GBP","date":"2026-12-16T02:00:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Retail Sales m/m","country":"USD","date":"2026-12-16T08:30:00-05:00","impact":"High","forecast":"0.1%","previous":"0.2%"},
 {"title":"Core Retail Sales m/m","country":"USD","date":"2026-12-16T08:30:00-05:00","impact":"High","forecast":"0.4%","previous":"0.6%"},
 {"title":"S&P Global Manufacturing PMI","country":"USD","date":"2026-12-16T09:45:00-05:00","impact":"High","forecast":"","previous":"53.8"},
 {"title":"S&P Global Services PMI","country":"USD","date":"2026-12-16T09:45:00-05:00","impact":"High","forecast":"","previous":"53.8"},
 {"title":"Crude Oil Inventories","country":"USD","date":"2026-12-16T10:30:00-05:00","impact":"High","forecast":"","previous":"2.360M"},
 {"title":"GDP q/q","country":"NZD","date":"2026-12-16T16:45:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Employment Change","country":"AUD","date":"2026-12-16T19:30:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Official Bank Rate","country":"GBP","date":"2026-12-17T07:00:00-05:00","impact":"High","forecast":"4.25%","previous":"4.00%"},
 {"title":"Main Refinancing Rate","country":"EUR","date":"2026-12-17T08:15:00-05:00","impact":"High","forecast":"2.75%","previous":"2.50%"},
 {"title":"ECB Press Conference","country":"EUR","date":"2026-12-17T08:45:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Unemployment Claims","country":"USD","date":"2026-12-17T08:30:00-05:00","impact":"High","forecast":"","previous":"193K"},
 {"title":"National Core CPI y/y","country":"JPY","date":"2026-12-17T18:30:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"BOJ Policy Rate","country":"JPY","date":"2026-12-17T22:00:00-05:00","impact":"High","forecast":"1.50%","previous":"1.25%"},
 {"title":"Core PCE Price Index m/m","country":"USD","date":"2026-12-18T08:30:00-05:00","impact":"High","forecast":"","previous":""},
 {"title":"Revised UoM Consumer Sentiment","country":"USD","date":"2026-12-18T10:00:00-05:00","impact":"High","forecast":"","previous":"55.7"}
];
let calNextLive=false;
function mergeCal(live){
  live=live.filter(e=>String(e.country||"").toUpperCase()==="USD");
  const key=e=>String(e.date).slice(0,10)+"|"+String(e.title).toLowerCase().replace(/[^a-z0-9]/g,"");
  const seen=new Set(live.map(key));
  const extra=CAL_NEXT_SNAPSHOT.filter(e=>String(e.country||"").toUpperCase()==="USD"&&!seen.has(key(e))&&new Date(e.date).getTime()>Date.now()-864e5);
  return live.concat(extra).sort((a,b)=>new Date(a.date)-new Date(b.date));
}
async function fetchCalWeek(file){
  /* Short timeout: pehle allorigins/get (8s), phir raw (6s). Loading kabhi atke nahi. */
  const url="https://nfs.faireconomy.media/"+file;
  const tries=[
    async()=>{const r=await fetchT("https://api.allorigins.win/get?url="+encodeURIComponent(url),8000);
      if(!r.ok)throw 0;const j=await r.json();return j&&j.contents;},
    async()=>{const r=await fetchT("https://api.allorigins.win/raw?url="+encodeURIComponent(url),6000);
      if(!r.ok)throw 0;return r.text();}
  ];
  for(const fn of tries){try{const txt=await fn();const j=JSON.parse(txt);
    if(Array.isArray(j))return j.filter(e=>String(e.impact).toLowerCase()==="high");}catch(e){}}
  throw new Error("calendar fetch failed");
}
let calLoading=false;
async function loadCalendar(manual){
  /* 1) Foran saved/snapshot data dikhao — loading screen par kabhi mat atko */
  if(!calEvents||manual){
    let base=CAL_SNAPSHOT;
    try{const cached=JSON.parse(localStorage.getItem("cgl_calendar")||"null");
      if(Array.isArray(cached)&&cached.length)base=cached;}catch(e){}
    calEvents=mergeCal(base);calFailed=false;renderCalendar();
    const cs=$("calStatus");if(cs)cs.textContent=t("calCached");
  }
  if(calLoading)return;calLoading=true;
  /* 2) Live fetch background mein, dono files parallel, kul max ~14 second */
  try{
    const [tw,nx]=await Promise.allSettled([fetchCalWeek("ff_calendar_thisweek.json"),fetchCalWeek("ff_calendar_nextweek.json")]);
    let live=[];
    if(tw.status==="fulfilled")live=live.concat(tw.value);
    if(nx.status==="fulfilled"&&nx.value.length){calNextLive=true;live=live.concat(nx.value);}
    if(live.length){
      calEvents=mergeCal(live);calFailed=false;
      try{localStorage.setItem("cgl_calendar",JSON.stringify(calEvents));}catch(e){}
      const cs=$("calStatus");if(cs)cs.textContent="";
      renderCalendar();
    }
    /* live fail ho to snapshot pehle se dikh raha hai, wajah status mein hai */
  }catch(e){/* snapshot already shown */}
  calLoading=false;
}
function evCard(e){const d=new Date(e.date);const sc=eventScore(e.title+" "+(e.country||""));
  const s10=(sc/10).toFixed(1);
  const time=d.toLocaleString("en-GB",{timeZone:"Asia/Karachi",hour:"2-digit",minute:"2-digit",hour12:false});
  const day=d.toLocaleString("en-GB",{timeZone:"Asia/Karachi",weekday:"short",day:"numeric",month:"short"});
  return `<div class="ev"><div class="when"><span class="timebadge">${time} PKT</span><br>${day}<br><span class="tag">${esc(e.country||"")}</span></div>
   <div><h3>${esc(e.title)}</h3>
   <div class="vals"><span>${t("actual")}: <b>${esc(e.actual||"—")}</b></span>
   <span>${t("forecast")}: <b>${esc(e.forecast||"—")}</b></span>
   <span>${t("previousV")}: <b>${esc(e.previous||"—")}</b></span></div>
   <div class="score10"><span>${t("impact")} Score</span><span class="bar"><i style="width:${sc}%"></i></span><span class="num">${s10}/10</span></div>
   </div></div>`;}
let calTab="thisweek";
function setCalTab(tab){calTab=tab;renderCalendar();}
function pktParts(ms){
  const parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Karachi",year:"numeric",month:"2-digit",day:"2-digit",weekday:"short"}).formatToParts(new Date(ms));
  const o={};parts.forEach(x=>o[x.type]=x.value);return o;
}
function pktDayStart(offsetDays){
  const o=pktParts(Date.now());
  /* PKT midnight ka asal UTC instant = Date.UTC(y,m,d) - 5 ghante */
  return Date.UTC(+o.year,+o.month-1,+o.day)-5*3600*1000+(offsetDays||0)*864e5;
}
function calRange(tab){
  const today=pktDayStart(0),day=864e5;
  const dow=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].indexOf(pktParts(Date.now()).weekday);
  const monday=today-((dow+6)%7)*day;
  if(tab==="today")return[today,today+day];
  if(tab==="tomorrow")return[today+day,today+2*day];
  if(tab==="nextweek")return[monday+7*day,monday+14*day];
  return[monday,monday+7*day];
}
function renderCalendar(){
  document.querySelectorAll("#calTabs [data-cal]").forEach(b=>b.classList.toggle("on",b.dataset.cal===calTab));
  if(calFailed){$("calUpcoming").innerHTML=`<div class="empty">${t("calFail")}<br><br><button class="chip on" onclick="loadCalendar(true)">${t("retry")}</button></div>`;$("calPrevious").innerHTML="";return;}
  if(!calEvents)return;
  const [from,to]=calRange(calTab);
  const list=calEvents.filter(e=>{const ms=new Date(e.date).getTime();return ms>=from&&ms<to;})
    .sort((a,b)=>new Date(a.date)-new Date(b.date));
  if(!list.length){
    $("calUpcoming").innerHTML=`<div class="empty">${calTab==="nextweek"&&!calNextLive?t("nextNotPublished"):t("noEventsTab")}</div>`;
  }else{
    let html="",lastDay="";
    for(const e of list){
      const day=new Date(e.date).toLocaleDateString("en-GB",{timeZone:"Asia/Karachi",weekday:"long",day:"numeric",month:"long",year:"numeric"});
      if(day!==lastDay){html+=`<div class="calday">${day}</div>`;lastDay=day;}
      html+=evCard(e);
    }
    $("calUpcoming").innerHTML=html;
  }
  const now=Date.now();
  const prev=calEvents.filter(e=>new Date(e.date).getTime()<now).sort((a,b)=>new Date(b.date)-new Date(a.date));
  $("calPrevious").innerHTML=prev.length?prev.map(evCard).join(""):`<div class="empty">${t("noPrevious")}</div>`;}

/* ---------- Prices page ---------- */
let pricesLoaded=false;
async function loadPrices(){if(pricesLoaded)return;
  try{const r=await fetchT("https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=20&page=1&price_change_percentage=24h",15000);
    const j=await r.json();if(!Array.isArray(j))throw 0;pricesLoaded=true;
    $("pricesWrap").innerHTML=`<div style="overflow-x:auto"><table><tr><th>#</th><th>Coin</th><th>Price</th><th>24h</th><th>Market Cap</th></tr>`+
     j.map(c=>{const ch=c.price_change_percentage_24h||0;
      return `<tr><td>${c.market_cap_rank||"—"}</td><td><b>${esc(c.name)}</b> <span style="color:var(--muted)">${esc((c.symbol||"").toUpperCase())}</span></td>
      <td>${fmt$(c.current_price)}</td><td class="${ch>=0?"up":"down"}">${ch>=0?"▲":"▼"} ${Math.abs(ch).toFixed(2)}%</td>
      <td>$${Number(c.market_cap).toLocaleString("en-US")}</td></tr>`;}).join("")+"</table></div>";
  }catch(e){$("pricesWrap").innerHTML=`<div class="empty">${t("loadFail")}<br><br><button class="chip on" onclick="loadPrices()">${t("retry")}</button></div>`;}}

