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
 en:{home:"Home",news:"News",calendar:"Calendar",prices:"Prices",profile:"Profile",
 goldSub:"Live gold price, updated every 5 seconds",topImpact:"Top Impact Stories",
 topImpactNote:"High-impact news only — light stories are filtered out. Every story carries a Gold and Crypto score.",
 loadingNews:"Loading news…",newsTitle:"High-Impact News",
 newsNote:"World news that can move gold and Bitcoin — Fed, CPI, Japan (BOJ), ECB, China, war, ETF flows.",
 sortImpact:"Highest impact first",savedOnly:"Saved",refresh:"Refresh",
 calTitle:"Economic Calendar — High Impact",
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
 searchPh:"Search news…",dirNote:"Expected direction from keywords — not a guarantee.",srcName:"Source",minsAgo:"min ago",hrsAgo:"h ago",daysAgo:"d ago",justNow:"just now"},
 ur:{home:"Home",news:"Khabrein",calendar:"Calendar",prices:"Prices",profile:"Profile",
 goldSub:"Live gold price, har 5 second update",topImpact:"Sab Se Zyada Asar Wali Khabrein",
 topImpactNote:"Sirf high-impact news — halki khabrein filter ho jati hain. Har khabar par Gold aur Crypto score hai.",
 loadingNews:"Khabrein load ho rahi hain…",newsTitle:"High-Impact Khabrein",
 newsNote:"Duniya bhar ki woh khabrein jo gold aur Bitcoin ko hila sakti hain — Fed, CPI, Japan (BOJ), ECB, China, war, ETF flows.",
 sortImpact:"Zyada asar pehle",savedOnly:"Saved",refresh:"Refresh",
 calTitle:"Economic Calendar — High Impact",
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
 searchPh:"Khabar search karein…",dirNote:"Keyword se expected direction hai — guarantee nahi.",srcName:"Source",minsAgo:"min pehle",hrsAgo:"ghante pehle",daysAgo:"din pehle",justNow:"abhi"}
};
let lang=localStorage.getItem("cgl_lang")||"ur";
const t=k=>(I18N[lang]&&I18N[lang][k])||I18N.en[k]||k;
const PAGES=[["home","⌂"],["news","▤"],["calendar","▦"],["prices","◈"],["profile","◉"]];
let curPage="home";
function buildNav(){
  $("topNav").innerHTML=PAGES.map(([p])=>`<button data-page="${p}" class="${p===curPage?"on":""}" onclick="go('${p}')">${t(p)}</button>`).join("");
  $("bottomNav").innerHTML=PAGES.map(([p,ic])=>`<button data-page="${p}" class="${p===curPage?"on":""}" onclick="go('${p}')"><b>${ic}</b>${t(p)}</button>`).join("");
}
function go(p){curPage=p;document.querySelectorAll(".page").forEach(s=>s.classList.toggle("on",s.id==="page-"+p));buildNav();window.scrollTo({top:0,behavior:"smooth"});if(p==="profile")renderSaved();if(p==="prices")loadPrices();}
function setLang(l){lang=l;localStorage.setItem("cgl_lang",l);
  $("langEn").classList.toggle("on",l==="en");$("langUr").classList.toggle("on",l==="ur");
  document.querySelectorAll("[data-i18n]").forEach(el=>el.textContent=t(el.dataset.i18n));
  $("search").placeholder=t("searchPh");buildNav();buildCats();renderNews();renderSaved();renderCalendar();updateNewsStatus();renderMarket();}

/* ---------- Calendar ---------- */
let calEvents=null,calFailed=false;
function eventScore(title){const low=title.toLowerCase();
  if(/fomc|federal funds rate|fed.*rate|interest rate decision/.test(low)&&/usd|fomc|federal/.test(low))return 98;
  if(/cpi/.test(low))return 96;
  if(/rate decision|official bank rate|policy rate|interest rate/.test(low))return 94;
  if(/nonfarm|non-farm|employment change|unemployment claims|jobless/.test(low))return 92;
  if(/gdp/.test(low))return 85;
  if(/retail sales|pmi|ism/.test(low))return 80;
  if(/powell|press conference|monetary policy/.test(low))return 90;
  return 78;}
/* Calendar snapshot 2026-12-12: Forex Factory this-week high-impact events.
   Live source browser se CORS ki wajah se aksar block hota hai; ye snapshot
   sirf tab dikhta hai jab live aur saved calendar dono na milen. */
const CAL_SNAPSHOT=[{"title": "ECB President-Designate Hernandez de Cos Speaks", "country": "EUR", "date": "2026-12-07T08:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Cash Rate", "country": "AUD", "date": "2026-12-07T22:30:00-05:00", "impact": "High", "forecast": "4.85%", "previous": "4.85%"}, {"title": "RBA Rate Statement", "country": "AUD", "date": "2026-12-07T22:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBA Press Conference", "country": "AUD", "date": "2026-12-07T23:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Official Cash Rate", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "3.00%", "previous": "2.75%"}, {"title": "RBNZ Monetary Policy Statement", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBNZ Rate Statement", "country": "NZD", "date": "2026-12-08T20:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "RBNZ Press Conference", "country": "NZD", "date": "2026-12-08T21:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "BOC Rate Statement", "country": "CAD", "date": "2026-12-09T09:45:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Overnight Rate", "country": "CAD", "date": "2026-12-09T09:45:00-05:00", "impact": "High", "forecast": "2.75%", "previous": "2.50%"}, {"title": "BOC Press Conference", "country": "CAD", "date": "2026-12-09T10:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Federal Funds Rate", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "4.25%", "previous": "4.00%"}, {"title": "FOMC Economic Projections", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "FOMC Statement", "country": "USD", "date": "2026-12-09T14:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "FOMC Press Conference", "country": "USD", "date": "2026-12-09T14:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "SNB Monetary Policy Assessment", "country": "CHF", "date": "2026-12-10T03:30:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "SNB Policy Rate", "country": "CHF", "date": "2026-12-10T03:30:00-05:00", "impact": "High", "forecast": "0.00%", "previous": "0.00%"}, {"title": "SNB Press Conference", "country": "CHF", "date": "2026-12-10T04:00:00-05:00", "impact": "High", "forecast": "", "previous": ""}, {"title": "Core CPI m/m", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "0.2%", "previous": "0.3%"}, {"title": "Core CPI y/y", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "2.9%", "previous": "2.6%"}, {"title": "CPI m/m", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "-0.1%", "previous": "0.4%"}, {"title": "CPI y/y", "country": "USD", "date": "2026-12-10T08:30:00-05:00", "impact": "High", "forecast": "3.7%", "previous": "3.7%"}, {"title": "GDP m/m", "country": "GBP", "date": "2026-12-11T02:00:00-05:00", "impact": "High", "forecast": "0.1%", "previous": "0.2%"}];
async function loadCalendar(manual){
  if(manual){calFailed=false;$("calUpcoming").innerHTML=`<div class="empty">${t("loadingCal")}</div>`;}
  try{const txt=await fetchTextFallback("https://nfs.faireconomy.media/ff_calendar_thisweek.json");
    const j=JSON.parse(txt);
    if(!Array.isArray(j))throw 0;
    calEvents=j.filter(e=>String(e.impact).toLowerCase()==="high");
    calFailed=false;
    try{localStorage.setItem("cgl_calendar",JSON.stringify(calEvents));}catch(e){}
    const cs=$("calStatus");if(cs)cs.textContent="";
  }catch(e){
    /* Live na mile to aakhri saved calendar dikhao, wajah saaf likho */
    try{const cached=JSON.parse(localStorage.getItem("cgl_calendar")||"null");
      if(Array.isArray(cached)&&cached.length){calEvents=cached;calFailed=false;
        const cs=$("calStatus");if(cs)cs.textContent=t("calCached");}
      else{calEvents=CAL_SNAPSHOT;calFailed=false;
        const cs=$("calStatus");if(cs)cs.textContent=t("calCached");}
    }catch(e2){calEvents=CAL_SNAPSHOT;calFailed=false;
      const cs=$("calStatus");if(cs)cs.textContent=t("calCached");}
  }renderCalendar();}
function evCard(e){const d=new Date(e.date);const sc=eventScore(e.title+" "+(e.country||""));
  const when=d.toLocaleString("en-GB",{timeZone:"Asia/Karachi",weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false})+" PKT";
  return `<div class="ev"><div class="when">${when}<br><span class="tag">${esc(e.country||"")}</span></div>
   <div><h3>${esc(e.title)}</h3>
   <div class="vals"><span>${t("actual")}: <b>${esc(e.actual||"—")}</b></span>
   <span>${t("forecast")}: <b>${esc(e.forecast||"—")}</b></span>
   <span>${t("previousV")}: <b>${esc(e.previous||"—")}</b></span></div>
   <div class="score" style="max-width:420px"><span>${t("impact")} ${sc}</span><span class="bar"><i style="width:${sc}%"></i></span><span>${sc}</span></div>
   </div></div>`;}
function renderCalendar(){if(calFailed){$("calUpcoming").innerHTML=`<div class="empty">${t("calFail")}<br><br><button class="chip on" onclick="loadCalendar(true)">${t("retry")}</button></div>`;$("calPrevious").innerHTML="";return;}
  if(!calEvents)return;
  const now=Date.now();
  const up=calEvents.filter(e=>new Date(e.date).getTime()>=now).sort((a,b)=>new Date(a.date)-new Date(b.date));
  const prev=calEvents.filter(e=>new Date(e.date).getTime()<now).sort((a,b)=>new Date(b.date)-new Date(a.date));
  $("calUpcoming").innerHTML=up.length?up.map(evCard).join(""):`<div class="empty">${t("noUpcoming")}</div>`;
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

