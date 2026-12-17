/* ---------- PKT clock ---------- */
function tickClock(){const now=new Date();
  $("pktTime").textContent=now.toLocaleTimeString("en-GB",{timeZone:"Asia/Karachi",hour12:false})+" PKT";
  $("pktDate").textContent=now.toLocaleDateString(lang==="ur"?"en-GB":"en-US",{timeZone:"Asia/Karachi",weekday:"long",day:"numeric",month:"long",year:"numeric"});}
setInterval(tickClock,1000);tickClock();

/* ---------- Live prices ---------- */
let lastGold=null,firstGold=null;window.MKT={gold:null,dxy:null,y10:null};
async function loadGold(){try{const r=await fetch("https://api.gold-api.com/price/XAU");const j=await r.json();
  const p=j.price;if(!p)throw 0;
  const arrow=lastGold===null?"":p>lastGold?' <span class="up">▲</span>':p<lastGold?' <span class="down">▼</span>':"";
  $("goldPrice").innerHTML=fmt$(p)+arrow;if(firstGold===null)firstGold=p;lastGold=p;MKT.gold={v:p,dir:p>firstGold?1:p<firstGold?-1:0};renderMarket();
  $("goldSub").textContent=t("goldSub")+" · "+new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Karachi",hour12:false})+" PKT";
 }catch(e){if(lastGold===null)$("goldPrice").textContent=t("loadFail");}}
loadGold();setInterval(loadGold,2000);

const livePx={};
function showPx(sym,price,src){livePx[sym]=price;const el=$(sym==="BTC"?"btcPrice":sym==="ETH"?"ethPrice":"solPrice");el.textContent=fmt$(price);
  $(sym==="BTC"?"btcSub":sym==="ETH"?"ethSub":"solSub").textContent=src+" · "+new Date().toLocaleTimeString("en-GB",{timeZone:"Asia/Karachi",hour12:false})+" PKT";}
function krakenWS(){try{const ws=new WebSocket("wss://ws.kraken.com");
  ws.onopen=()=>ws.send(JSON.stringify({event:"subscribe",pair:["XBT/USD","ETH/USD","SOL/USD"],subscription:{name:"ticker"}}));
  ws.onmessage=m=>{try{const d=JSON.parse(m.data);if(Array.isArray(d)&&d[1]&&d[1].c){const pair=d[3];
    if(pair==="XBT/USD")showPx("BTC",parseFloat(d[1].c[0]),"Kraken live");
    if(pair==="ETH/USD")showPx("ETH",parseFloat(d[1].c[0]),"Kraken live");
    if(pair==="SOL/USD")showPx("SOL",parseFloat(d[1].c[0]),"Kraken live");}}catch(e){}};
  ws.onclose=()=>setTimeout(krakenWS,8000);ws.onerror=()=>{try{ws.close()}catch(e){}};
 }catch(e){}}
krakenWS();
async function cgFallback(){try{const r=await fetch("https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,solana&vs_currencies=usd");const j=await r.json();
  if(j.bitcoin&&!livePx.BTC)showPx("BTC",j.bitcoin.usd,"CoinGecko");
  if(j.ethereum&&!livePx.ETH)showPx("ETH",j.ethereum.usd,"CoinGecko");
  if(j.solana&&!livePx.SOL)showPx("SOL",j.solana.usd,"CoinGecko");}catch(e){}}
cgFallback();setInterval(cgFallback,30000);

async function loadDXY(){try{const txt=await fetchTextFallback("https://stooq.com/q/l/?s=dx.f&f=sd2t2ohlcv&h&e=csv");
  const rows=txt.trim().split("\n");if(rows.length<2)throw 0;const cols=rows[1].split(",");const close=parseFloat(cols[6]),open=parseFloat(cols[3]);
  if(!close)throw 0;$("dxyPrice").textContent=close.toFixed(2);$("dxySub").textContent="Stooq · DX futures";
  MKT.dxy={v:close,dir:open?Math.sign(close-open):0};renderMarket();
 }catch(e){$("dxyPrice").textContent="—";$("dxySub").textContent=t("loadFail");}}
loadDXY();setInterval(loadDXY,300000);

async function loadFNG(){try{const r=await fetch("https://api.alternative.me/fng/?limit=1");const j=await r.json();const d=j.data[0];
  $("fngVal").textContent=d.value+" / 100";$("fngSub").textContent=d.value_classification;
 }catch(e){$("fngVal").textContent="—";$("fngSub").textContent=t("loadFail");}}
loadFNG();


/* ---------- Market status panel ---------- */
function tzParts(tz){const f=new Intl.DateTimeFormat("en-GB",{timeZone:tz,weekday:"short",hour:"2-digit",minute:"2-digit",hour12:false});
  const parts={};f.formatToParts(new Date()).forEach(p=>parts[p.type]=p.value);
  return {day:parts.weekday,mins:(+parts.hour%24)*60+(+parts.minute)};}
function sessionState(tz,openM,closeM){const {day,mins}=tzParts(tz);
  const weekend=(day==="Sat"||day==="Sun");
  if(!weekend&&mins>=openM&&mins<closeM)return{open:true,left:closeM-mins};
  let wait;
  if(weekend){const add=day==="Sat"?2:1;wait=add*1440-mins+openM;}
  else if(mins<openM)wait=openM-mins;
  else{const add=(day==="Fri")?3:1;wait=add*1440-mins+openM;}
  return{open:false,left:wait};}
function durTxt(m){if(m>=1440)return Math.floor(m/1440)+"d "+Math.floor(m%1440/60)+"h";
  if(m>=60)return Math.floor(m/60)+"h "+(m%60)+"m";return m+"m";}
function pktClock(tz,openM){/* session open time converted to PKT today approx via offset diff */
  const now=new Date();
  const off=z=>{const d=new Date(now.toLocaleString("en-US",{timeZone:z}));return (d-now)/60000;};
  let pkt=openM+(off("Asia/Karachi")-off(tz));pkt=((pkt%1440)+1440)%1440;
  return String(Math.floor(pkt/60)).padStart(2,"0")+":"+String(Math.round(pkt%60)).padStart(2,"0")+" PKT";}
function arrowHtml(d){if(!d)return '<span style="color:var(--muted)">●</span>';
  return d.dir>0?'<span class="up">▲</span>':d.dir<0?'<span class="down">▼</span>':'<span style="color:var(--muted)">●</span>';}
function renderMarket(){const el=$("mktRow");if(!el)return;
  const lon=sessionState("Europe/London",8*60,16*60+30);
  const ny=sessionState("America/New_York",8*60,17*60);
  const pktDay=tzParts("Asia/Karachi").day;
  const weekend=(pktDay==="Sat"||pktDay==="Sun");
  const vol=weekend?["LOW","vol-low"]:(lon.open&&ny.open)?["HIGH","vol-high"]:(lon.open||ny.open)?["MEDIUM","vol-med"]:["LOW","vol-low"];
  const sess=(name,st,tz,openM)=>`<div class="cell"><small>${name} SESSION · opens ${pktClock(tz,openM)}</small>
    <div class="big ${st.open?"open":"closed"}">${st.open?"● OPEN":"● CLOSED"}</div>
    <div class="sub2">${st.open?"closes in "+durTxt(st.left):"opens in "+durTxt(st.left)}</div></div>`;
  el.innerHTML=
   (weekend?`<div class="cell"><small>WEEKEND</small><div class="big closed">MARKET CLOSED</div><div class="sub2">Gold market Monday ko khulega</div></div>`:"")
   +sess("LONDON",lon,"Europe/London",8*60)
   +sess("NEW YORK",ny,"America/New_York",8*60)
   +`<div class="cell"><small>VOLATILITY</small><div class="big ${vol[1]}">${vol[0]}</div>
     <div class="sub2">${lon.open&&ny.open?"London + New York overlap":weekend?"Weekend — market band":"Session ke hisaab se"}</div></div>`
   +`<div class="cell"><small>DIRECTION</small>
     <div class="sub2" style="font-size:14px;color:var(--text)">Gold ${arrowHtml(MKT.gold)} ${MKT.gold?fmt$(MKT.gold.v):"—"}<br>
     DXY ${arrowHtml(MKT.dxy)} ${MKT.dxy?MKT.dxy.v.toFixed(2):"load nahi hua"}<br>
     US 10Y Yield ${arrowHtml(MKT.y10)} ${MKT.y10?MKT.y10.v.toFixed(2)+"%":"load nahi hua"}</div></div>`;}
async function load10Y(){try{const txt=await fetchTextFallback("https://stooq.com/q/l/?s=10usy.b&f=sd2t2ohlcv&h&e=csv");
  const rows=txt.trim().split("\n");if(rows.length<2)throw 0;const cols=rows[1].split(",");
  const close=parseFloat(cols[6]),open=parseFloat(cols[3]);if(!close)throw 0;
  MKT.y10={v:close,dir:open?Math.sign(close-open):0};renderMarket();
 }catch(e){renderMarket();}}
renderMarket();setInterval(renderMarket,30000);
load10Y();setInterval(load10Y,300000);

