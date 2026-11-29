import {buildTrendConfirmation} from './trend-confirmation.mjs';
// Same within-series detection thresholds as upstream trend-v1.
// History uses one normalized dataset per country/keyword; partial points never participate.
const trendDay=86400000;
const trendDate=/^\d{4}-\d{2}-\d{2}$/;
const trendToday=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const trendPair=(cc,term)=>JSON.stringify([cc,term]);
const trendMean=a=>a.reduce((s,v)=>s+v,0)/a.length;
const trendRound=x=>Math.round(x*10)/10;
function trendCandidates(demand,today=trendToday()){
 const names=new Map((demand.countries||[]).map(x=>[x.code,x.name])), series=new Map();
 for(const x of demand.trends||[]){
  const {country,term,date,index}=x||{};
  if(x?.partial||!country||!term||!trendDate.test(date)||date<'2025-01-01'||date>today||!Number.isFinite(index)||index<0||index>100)continue;
  const key=trendPair(country,term), dataset=x.dataset||x.source||'unknown';
  if(!series.has(key))series.set(key,new Map());
  const datasets=series.get(key);if(!datasets.has(dataset))datasets.set(dataset,new Map());
  datasets.get(dataset).set(date,index);
 }
 const pairs=[];
 for(const [key,datasets] of series){
  const [country,keyword]=JSON.parse(key);
  const choices=[...datasets].map(([id,points])=>[id,[...points].sort(([a],[b])=>a.localeCompare(b))]);
  choices.sort(([,a],[,b])=>b.at(-1)[0].localeCompare(a.at(-1)[0])||b.length-a.length);
  const [dataset,points]=choices[0];if(points.length<12)continue;
  const dates=points.map(x=>x[0]), values=points.map(x=>x[1]), times=dates.map(x=>Date.parse(x)/trendDay);
  const entries=[];
  for(let i=11;i<points.length;i++){
   const gaps=times.slice(Math.max(0,i-10),i).map((v,j,a)=>times[i-a.length+j+1]-v).sort((a,b)=>a-b);
   const mid=Math.floor(gaps.length/2), step=(gaps[mid]+gaps[Math.floor((gaps.length-1)/2)])/2;
   const [n,m,granularity]=step<=3?[7,28,'일간']:step<=12?[4,8,'주간']:[2,6,'월간'];
   const start=Math.max(0,i+1-n-m), split=i+1-n;
   if(split-start<Math.min(6,m))continue;
   const base=values.slice(start,split), recent=values.slice(split,i+1);
   const ref=trendMean(base), cur=trendMean(recent), delta=cur-ref;
   if(ref<10||Math.abs(delta)<8)continue;
   const z=delta/Math.max(4,Math.sqrt(trendMean(base.map(v=>(v-ref)**2))));
   const change=delta/ref*100;
   if(Math.abs(z)<1.15)continue;
   const up=change>=35-1e-10&&cur>=15, down=change<=-30+1e-10&&ref>=15;
   if(!up&&!down)continue;
   const persistence=recent.filter(v=>up?v>ref:v<ref).length;
   if(persistence<Math.max(2,n-1))continue;
   entries.push({country,country_name:names.get(country)||country,keyword,asof:dates[i],direction:up?'관심도 상승':'관심도 하락',
    recent_start:dates[split],baseline_start:dates[start],baseline_end:dates[split-1],recent_points:n,baseline_points:base.length,
    granularity,baseline_avg:trendRound(ref),recent_avg:trendRound(cur),delta_index:trendRound(delta),change_pct:trendRound(change),
    strength:trendRound(Math.abs(delta)*Math.min(Math.abs(z),3)),dataset});
  }
  pairs.push({key,through:dates.at(-1),entries});
 }
 return pairs;
}
function trendMerge(prior,pairs,source){
 const cursor={...prior.cursor}, rows=[...prior.rows];
 let changed=false;
 for(const p of pairs){
  const previous=cursor[p.key];if(previous&&p.through<=previous)continue;
  for(const row of p.entries){
   if(previous&&row.asof<=previous)continue;
   rows.push({...row,record_type:row.asof===p.through?'observed':'backfill',source_commit:source||null});
  }
  cursor[p.key]=p.through;changed=true;
 }
 return {changed,data:{schema_version:1,cursor,rows}};
}
export function publicTrendHistory(data,source){
 const pairs=trendCandidates(data);
 const {rows}=trendMerge({rows:[],cursor:{}},pairs,source).data;
 rows.sort((a,b)=>b.asof.localeCompare(a.asof)||b.strength-a.strength||a.country.localeCompare(b.country)||a.keyword.localeCompare(b.keyword));
 return {schema_version:1,rows,confirmation:buildTrendConfirmation(data,trendToday()),evaluated_pairs:pairs.length,latest_date:pairs.map(x=>x.through).sort().at(-1)||null};
}
