// Two disjoint full calendar weeks, both compared with the same preceding four.
const CONF_DAY=86400000;
const confISO=n=>new Date(n*CONF_DAY).toISOString().slice(0,10);
const confMean=a=>a.reduce((s,x)=>s+x,0)/a.length;
const confRound=x=>Math.round(x*10)/10;
const confEvents=[{country:'US',from:'2026-11-19',to:'2026-11-30',label:'미국 아마존 블랙프라이데이·사이버먼데이와 겹침',url:'https://www.aboutamazon.com/news/retail/amazon-black-friday-cyber-monday-deals-2026'}];
function evaluateTrendWeekPair(points,end){
 const obs=Array.from({length:42},(_,i)=>points.get(end-41+i));
 if(obs.some(x=>x===undefined))return {status:'hold',reason:'42일 연속 확정 일간 자료 부족'};
 const baseline=obs.slice(0,28), b=confMean(baseline), w1=confMean(obs.slice(28,35)), w2=confMean(obs.slice(35));
 const detail={baseline:confRound(b),weeks:[confRound(w1),confRound(w2)],baseline_start:confISO(end-41),baseline_end:confISO(end-14),week1_start:confISO(end-13),week1_end:confISO(end-7),week2_start:confISO(end-6)};
 if(b<15||baseline.filter(x=>x===0).length>=7)return {...detail,status:'hold',reason:'기준 관심도가 낮거나 0이 많음'};
 const noise=Math.max(4,Math.sqrt(confMean(baseline.map(v=>(v-b)**2))));
 const signal=value=>{
  const d=value-b;
  return Math.abs(d)>=8-1e-10 && Math.abs(d/b)>=.3-1e-10 && Math.abs(d/noise)>=1.15-1e-10 ? Math.sign(d):0;
 };
 const first=signal(w1), last=signal(w2);
 return {...detail,changes:[w1,w2].map(x=>confRound((x-b)/b*100)),status:last?(first===last?'confirmed':'detected'):'quiet',direction:last,previous_direction:first};
}
function buildTrendConfirmation(demand,today){
 const dayNow=Date.parse(today)/CONF_DAY, countryNames=new Map((demand.countries||[]).map(x=>[x.code,x.name]));
 const pairs=new Map();
 for(const x of demand.trends||[]){
  if(x?.partial||!x?.country||!x?.term||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Number.isFinite(x.index)||x.index<0||x.index>100)continue;
  const day=Date.parse(x.date)/CONF_DAY;
  if(!Number.isFinite(day)||day>dayNow||day<Date.UTC(2025,0,1)/CONF_DAY||confISO(day)!==x.date)continue;
  const key=JSON.stringify([x.country,x.term]), id=x.dataset||x.source||'unknown';
  if(!pairs.has(key))pairs.set(key,new Map());
  const datasets=pairs.get(key);
  if(!datasets.has(id))datasets.set(id,{end:day,points:new Map()});
  const g=datasets.get(id);g.end=Math.max(g.end,day);g.points.set(day,x.index);
 }
 const rows=[];
 for(const [key,datasets] of pairs){
  const [country,keyword]=JSON.parse(key);
  const {end,points}=[...datasets.values()].sort((a,b)=>b.end-a.end||b.points.size-a.points.size)[0];
  const current=evaluateTrendWeekPair(points,end), asof=confISO(end);
  const row={country,country_name:countryNames.get(country)||country,keyword,asof,...current};
  if(dayNow-end>3){row.status='hold';row.reason='최근 3일 내 확정 관측 없음';}
  if(row.status==='confirmed'){
   let first=end;
   // Group contiguous daily endpoints for this direction; they aren't independent confirmations.
   while(first>0&&points.has(first-42)){
    const prev=evaluateTrendWeekPair(points,first-1);
    if(prev.status!=='confirmed'||prev.direction!==row.direction)break;
    first--;
   }
   row.confirmed_since=confISO(first);
   row.confirmed_days=end-first+1;
  }
  if(row.status==='confirmed'||row.status==='detected'){
   row.events=confEvents.filter(x=>x.country===country&&x.from<=asof&&x.to>=(row.confirmed_since?confISO(Date.parse(row.confirmed_since)/CONF_DAY-13):row.week1_start));
  }
  rows.push(row);
 }
 const rank={confirmed:0,detected:1,quiet:2,hold:3};
 rows.sort((a,b)=>rank[a.status]-rank[b.status]||b.asof.localeCompare(a.asof)||Math.abs(b.changes?.[1]??0)-Math.abs(a.changes?.[1]??0)||a.country.localeCompare(b.country)||a.keyword.localeCompare(b.keyword));
 return {rules:'daily-2x7-v1',rows};
}
export {buildTrendConfirmation,evaluateTrendWeekPair};
