/* ---------- Impact scoring ---------- */
const GOLD_KW=[["fomc",45],["federal reserve",40],["fed rate",42],["rate cut",40],["rate hike",40],["interest rate",32],["cpi",40],["inflation",34],["powell",36],["jobs report",34],["nonfarm",36],["unemployment",28],["gold",30],["xauusd",34],["dollar index",26],["dxy",24],["treasury yield",28],["boj",34],["bank of japan",34],["yen",22],["ecb",30],["bank of england",28],["pboc",28],["central bank",28],["war",30],["missile",28],["tariff",26],["trump",22],["shutdown",26],["recession",26],["gdp",24],["safe haven",28],["bullion",30],["silver",18]];
const CRYPTO_KW=[["bitcoin",34],["btc",30],["ethereum",30],["eth ",24],["crypto",28],["etf",34],["sec ",26],["regulation",24],["liquidation",32],["hack",30],["exchange",18],["binance",24],["coinbase",22],["stablecoin",24],["halving",26],["whale",20],["fomc",30],["federal reserve",28],["rate cut",28],["cpi",26],["inflation",24],["powell",24],["trump",20],["tariff",20],["war",20],["boj",22],["yen carry",30],["carry trade",28]];
function score(text,kws,base){let s=base;const low=" "+text.toLowerCase()+" ";
  for(const [k,w] of kws)if(low.includes(k))s+=w;return Math.max(0,Math.min(100,Math.round(s)));}
function categorize(text){const low=text.toLowerCase();
  if(/fomc|federal reserve|powell|fed rate|rate cut|rate hike/.test(low))return"Fed";
  if(/cpi|inflation|jobs|unemployment|gdp|recession|tariff|shutdown|economy/.test(low))return"Economy";
  if(/gold|xauusd|bullion|silver|safe haven/.test(low))return"Gold";
  if(/bitcoin|btc|ethereum|crypto|etf|binance|coinbase|stablecoin/.test(low))return"Crypto";
  return"Duniya";}

/* ---------- News ---------- */
const GN=q=>"https://news.google.com/rss/search?q="+encodeURIComponent(q)+"&hl=en-US&gl=US&ceid=US:en";
const FEEDS=[
 ["CoinDesk","https://www.coindesk.com/arc/outboundfeeds/rss/"],
 ["CoinTelegraph","https://cointelegraph.com/rss"],
 ["Decrypt","https://decrypt.co/feed"],
 ["Federal Reserve","https://www.federalreserve.gov/feeds/press_all.xml"],
 ["BBC Business","https://feeds.bbci.co.uk/news/business/rss.xml"],
 ["MarketWatch","https://feeds.content.dowjones.io/public/rss/mw_topstories"],
 ["The Block","https://www.theblock.co/rss.xml"],
 ["Bitcoin Magazine","https://bitcoinmagazine.com/.rss/full/"],
 ["FXStreet","https://www.fxstreet.com/rss/news"],
 ["Investing.com","https://www.investing.com/rss/news_25.rss"],
 ["Reuters",GN("site:reuters.com gold OR bitcoin OR Federal Reserve")],
 ["Bloomberg",GN("site:bloomberg.com gold OR bitcoin OR Fed")],
 ["World Wires",GN("BOJ OR \"Bank of Japan\" OR yen rate decision")],
 ["World Wires",GN("ECB OR \"Bank of England\" OR PBOC rate decision")],
 ["World Wires",GN("Federal Reserve FOMC CPI inflation gold price")],
 ["World Wires",GN("Bitcoin ETF SEC crypto regulation liquidation")]
];
let stories=[],cat="Sab",sortImpact=false,savedOnly=false;
let newsLoading=false,newsFailed=false,newsOkCount=0,newsTotalCount=0;
let bookmarks=JSON.parse(localStorage.getItem("cgl_bookmarks")||"[]");
const CATS=["Sab","Crypto","Gold","Fed","Economy","Duniya"];
function buildCats(){$("catBar").innerHTML=CATS.map(c=>`<button class="chip ${c===cat?"on":""}" onclick="setCat('${c}')">${c==="Sab"?t("all"):c==="Duniya"?t("world"):c}</button>`).join("");}
function setCat(c){cat=c;buildCats();renderNews();}
function toggleSort(){sortImpact=!sortImpact;$("sortBtn").classList.toggle("on",sortImpact);renderNews();}
function toggleSaved(){savedOnly=!savedOnly;$("savedBtn").classList.toggle("on",savedOnly);renderNews();}
function ago(ts){const m=Math.max(0,Math.round((Date.now()-ts)/60000));
  if(m<1)return t("justNow");if(m<60)return m+" "+t("minsAgo");
  const h=Math.round(m/60);if(h<24)return h+" "+t("hrsAgo");return Math.round(h/24)+" "+t("daysAgo");}
const GOLD_BULL=["rate cut","dovish","safe haven","dollar falls","dollar weak","dollar drops","yields fall","yields drop","war","recession","shutdown","tariff","uncertainty","gold rises","gold surges","gold jumps","gold record","record high","central bank buying","easing","stimulus","crisis","attack","missile","inflation hedge"];
const GOLD_BEAR=["rate hike","hawkish","dollar rises","dollar strong","dollar surges","yields rise","yields jump","peace deal","ceasefire","gold falls","gold drops","gold slides","risk-on","strong jobs","hot inflation","higher for longer","tightening"];
const CRY_BULL=["etf inflow","inflows","approval","approved","adoption","rate cut","dovish","bitcoin rises","bitcoin surges","bitcoin jumps","record high","institutional buying","buys bitcoin","bought bitcoin","clarity","halving","bullish","rally","all-time high","reserve"];
const CRY_BEAR=["hack","hacked","ban","crackdown","liquidation","liquidated","selloff","sell-off","etf outflow","outflows","rate hike","hawkish","bitcoin falls","bitcoin drops","crash","collapse","lawsuit","fraud","bearish","plunge","dump"];
function direction(text,bull,bear){const low=text.toLowerCase();let b=0,r=0;
  bull.forEach(k=>{if(low.includes(k))b++});bear.forEach(k=>{if(low.includes(k))r++});
  if(b>r)return"BULLISH";if(r>b)return"BEARISH";return"NEUTRAL";}
function dirBadge(label,d){const cls=d==="BULLISH"?"bull":d==="BEARISH"?"bear":"neu";
  const arrow=d==="BULLISH"?"▲":d==="BEARISH"?"▼":"●";
  return `<span class="dir ${cls}">${label}: ${arrow} ${d}</span>`;}
function dirRow(s){const text=s.title+" "+(s.desc||"");
  return `<div class="dirrow">${dirBadge("Gold",direction(text,GOLD_BULL,GOLD_BEAR))}${dirBadge("Crypto",direction(text,CRY_BULL,CRY_BEAR))}</div>`;}
function realSource(title,source){const m=title.match(/\s[-–—]\s([^-–—]{2,40})$/);
  if(m&&(source==="World Wires"||source==="Reuters"||source==="Bloomberg"))return m[1].trim();
  return source;}
function cleanTitle(title,source){if(source==="World Wires"||source==="Reuters"||source==="Bloomberg")
  return title.replace(/\s[-–—]\s[^-–—]{2,40}$/,"").trim();return title;}
function timeBadge(ts){const when=new Date(ts).toLocaleString("en-GB",{timeZone:"Asia/Karachi",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false})+" PKT";
  return `<span class="timebadge">🕐 ${ago(ts)} · ${when}</span>`;}
function parseFeed(xml,source){const doc=new DOMParser().parseFromString(xml,"text/xml");const out=[];
  doc.querySelectorAll("item").forEach(it=>{const g=s=>{const e=it.querySelector(s);return e?e.textContent.trim():"";};
    const title=g("title"),link=g("link");if(!title||!link)return;
    const encEl=it.getElementsByTagName("content:encoded")[0];
    const rawFull=(encEl?encEl.textContent:"")||g("description");
    let desc=g("description").replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
    let full=rawFull.replace(/<\/(p|div|li|h[1-6])>/gi,"\n\n").replace(/<br\s*\/?>/gi,"\n").replace(/<[^>]*>/g," ").replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim();
    if(full.length<desc.length)full=desc;
    let img="";const mc=it.getElementsByTagName("media:content")[0]||it.getElementsByTagName("media:thumbnail")[0];
    if(mc)img=mc.getAttribute("url")||"";
    if(!img){const enc=it.querySelector("enclosure");if(enc&&/image/.test(enc.getAttribute("type")||""))img=enc.getAttribute("url")||"";}
    if(!img){const m=(g("description")||"").match(/<img[^>]+src=["']([^"']+)["']/i);if(m)img=m[1];}
    const ts=Date.parse(g("pubDate"))||Date.now();
    const text=title+" "+desc;
    const gold=score(text,GOLD_KW,4),crypto=score(text,CRYPTO_KW,4);
    out.push({id:link,title:cleanTitle(title,source),link,desc:desc.slice(0,240),full:full.slice(0,6000),img,source:realSource(title,source),ts,gold,crypto,cat:categorize(text)});
  });return out;}
function stripHtml(html,keepBreaks){let s=String(html||"");
  if(keepBreaks)s=s.replace(/<\/(p|div|li|h[1-6])>/gi,"\n\n").replace(/<br\s*\/?>/gi,"\n");
  const ta=document.createElement("textarea");ta.innerHTML=s.replace(/<[^>]*>/g," ");
  return ta.value.replace(/[ \t]+/g," ").replace(/\n{3,}/g,"\n\n").trim();}
function parseRss2Json(j,source){if(!j||j.status!=="ok"||!Array.isArray(j.items))throw 0;
  return j.items.map(it=>{
    const title=stripHtml(it.title);const link=it.link||it.guid||"";if(!title||!link)return null;
    let desc=stripHtml(it.description).replace(/\s+/g," ").trim();
    let full=stripHtml(it.content||it.description,true);
    if(full.length<desc.length)full=desc;
    let img=it.thumbnail||(it.enclosure&&it.enclosure.link)||"";
    if(!img){const m=String(it.description||it.content||"").match(/<img[^>]+src=["']([^"']+)["']/i);if(m)img=m[1];}
    let ts=Date.parse(String(it.pubDate||"").replace(" ","T")+"Z");
    if(isNaN(ts))ts=Date.parse(it.pubDate)||Date.now();
    const text=title+" "+desc;
    return {id:link,title:cleanTitle(title,source),link,desc:desc.slice(0,240),full:full.slice(0,6000),img,source:realSource(title,source),ts,
      gold:score(text,GOLD_KW,4),crypto:score(text,CRYPTO_KW,4),cat:categorize(text)};
  }).filter(Boolean);}
async function fetchFeed(src,url){
  /* Pehla rasta: rss2json (test mein sab feeds par chala, CORS bhi hai) */
  try{const r=await fetchT("https://api.rss2json.com/v1/api.json?count=20&rss_url="+encodeURIComponent(url),15000);
    if(!r.ok)throw 0;const items=parseRss2Json(await r.json(),src);
    if(items.length)return items;throw 0;
  }catch(e){/* fallback: proxy se asal RSS XML */}
  const xml=await fetchTextFallback(url);
  const items=parseFeed(xml,src);
  if(!items.length)throw 0;
  return items;}
async function loadNews(manual){
  if(newsLoading)return;newsLoading=true;newsFailed=false;
  newsOkCount=0;newsTotalCount=FEEDS.length;
  if(!stories.length)renderNews();updateNewsStatus();
  const seen=new Set(stories.map(s=>s.id));let fresh=[];
  /* Har feed alag: jo pehle aa jaye wo foran dikha do, ek fail ho to baaki chalte rahen */
  await Promise.allSettled(FEEDS.map(async([src,url])=>{
    const items=await fetchFeed(src,url);
    newsOkCount++;updateNewsStatus();
    items.forEach(s=>{if(!seen.has(s.id)){seen.add(s.id);fresh.push(s);}});
    mergeStories(fresh);
  }));
  newsLoading=false;
  if(newsOkCount===0&&!stories.length)newsFailed=true;
  updateNewsStatus();renderNews();}
function mergeStories(fresh){
  const byId=new Map(stories.map(s=>[s.id,s]));
  fresh.forEach(s=>{if(!byId.has(s.id))byId.set(s.id,s);});
  let all=[...byId.values()].filter(s=>!(s.gold<20&&s.crypto<20));
  all.sort((a,b)=>b.ts-a.ts);
  stories=all.slice(0,120);
  renderNews();}
function updateNewsStatus(){const el=$("newsStatus");if(!el)return;
  el.textContent=newsLoading?t("loadingNews")+" ("+newsOkCount+"/"+newsTotalCount+" "+t("newsPartial")+")"
    :(newsOkCount?newsOkCount+"/"+newsTotalCount+" "+t("newsPartial"):"");}
function storyCard(s){const saved=bookmarks.some(b=>b.id===s.id);
  const top=Math.max(s.gold,s.crypto)>=80;
  const fresh=Date.now()-s.ts<30*60000;
  return `<article class="story" onclick="openArticle('${encodeURIComponent(s.id)}')">
   ${s.img?`<img src="${esc(s.img)}" alt="" loading="lazy" onerror="this.remove()">`:""}
   <div class="body">
    <div class="meta"><span class="tag">${esc(s.cat==="Duniya"?t("world"):s.cat)}</span>
    ${top?`<span class="tag top">★ TOP IMPACT</span>`:""}${fresh?`<span class="tag break">BREAKING</span>`:""}
    <span>${esc(s.source)}</span>${timeBadge(s.ts)}</div>
    <h3>${esc(s.title)}</h3>${dirRow(s)}${s.desc?`<p>${esc(s.desc)}</p>`:""}
    <div class="scores">
      <div class="score"><span>${t("goldScore")}</span><span class="bar"><i style="width:${s.gold}%"></i></span><span>${s.gold}</span></div>
      <div class="score"><span>${t("cryptoScore")}</span><span class="bar crypto"><i style="width:${s.crypto}%"></i></span><span>${s.crypto}</span></div>
    </div>
    <div class="actions"><button onclick="event.stopPropagation();openArticle('${encodeURIComponent(s.id)}')">${t("read")}</button>
    <button class="${saved?"saved":""}" onclick="event.stopPropagation();toggleBookmark('${encodeURIComponent(s.id)}')">${saved?t("saved"):t("save")}</button></div>
   </div></article>`;}
function renderNews(){const q=($("search").value||"").toLowerCase();
  let list=stories.filter(s=>(cat==="Sab"||s.cat===cat)&&(!q||(s.title+" "+s.desc).toLowerCase().includes(q)));
  if(savedOnly)list=list.filter(s=>bookmarks.some(b=>b.id===s.id));
  if(sortImpact)list=[...list].sort((a,b)=>Math.max(b.gold,b.crypto)-Math.max(a.gold,a.crypto));
  const emptyHtml=newsFailed
    ?`<div class="empty">${t("newsAllFail")}<br><br><button class="chip on" onclick="loadNews(true)">${t("retry")}</button></div>`
    :newsLoading&&!stories.length
    ?`<div class="empty">${t("loadingNews")}</div>`
    :`<div class="empty">${t("noNews")}</div>`;
  $("newsList").innerHTML=list.length?list.map(storyCard).join(""):emptyHtml;
  const top=[...stories].sort((a,b)=>Math.max(b.gold,b.crypto)-Math.max(a.gold,a.crypto)).slice(0,6);
  $("homeNews").innerHTML=top.length?top.map(storyCard).join(""):emptyHtml;}
function toggleBookmark(encId){const id=decodeURIComponent(encId);
  if(bookmarks.some(b=>b.id===id))bookmarks=bookmarks.filter(b=>b.id!==id);
  else{const s=stories.find(x=>x.id===id);if(s)bookmarks.unshift(s);}
  localStorage.setItem("cgl_bookmarks",JSON.stringify(bookmarks));renderNews();renderSaved();}
function openArticle(encId){const id=decodeURIComponent(encId);
  const s=stories.find(x=>x.id===id)||bookmarks.find(x=>x.id===id);if(!s)return;
  const saved=bookmarks.some(b=>b.id===s.id);
  const top=Math.max(s.gold,s.crypto)>=80;
  const when=new Date(s.ts).toLocaleString("en-GB",{timeZone:"Asia/Karachi",weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false})+" PKT";
  $("articleSheet").innerHTML=`<button class="backbtn" onclick="closeArticle()">${t("back")}</button>
   ${s.img?`<img class="heroimg" src="${esc(s.img)}" alt="" onerror="this.remove()">`:""}
   <div class="mbody">
    <div class="meta"><span class="tag">${esc(s.cat==="Duniya"?t("world"):s.cat)}</span>
    ${top?`<span class="tag top">★ TOP IMPACT</span>`:""}
    <span>${esc(s.source)}</span>${timeBadge(s.ts)}</div>
    <h2>${esc(s.title)}</h2>${dirRow(s)}<p class="note">${t("dirNote")}</p>
    <div class="scores">
      <div class="score"><span>${t("goldScore")}</span><span class="bar"><i style="width:${s.gold}%"></i></span><span>${s.gold}</span></div>
      <div class="score"><span>${t("cryptoScore")}</span><span class="bar crypto"><i style="width:${s.crypto}%"></i></span><span>${s.crypto}</span></div>
    </div>
    <div class="fulltext">${esc(s.full||s.desc||"")}</div>
    <p class="note">${t("detailNote")}</p>
    <div class="actions"><button class="${saved?"saved":""}" onclick="toggleBookmark('${encodeURIComponent(s.id)}');openArticle('${encodeURIComponent(s.id)}')">${saved?t("saved"):t("save")}</button></div>
    <p class="note">${t("srcName")}: ${esc(s.source)}</p>
   </div>`;
  $("articleModal").classList.add("on");$("articleModal").scrollTop=0;document.body.style.overflow="hidden";}
function closeArticle(){$("articleModal").classList.remove("on");document.body.style.overflow="";}
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeArticle();});
function renderSaved(){$("savedList").innerHTML=bookmarks.length?bookmarks.map(storyCard).join(""):`<div class="empty">${t("noSaved")}</div>`;}

