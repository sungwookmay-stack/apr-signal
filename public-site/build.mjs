import {cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicTrendHistory} from './trend-history.mjs';

const site = fileURLToPath(new URL('.', import.meta.url));
const source = resolve(process.argv[2] || '.');
const out = resolve(process.argv[3] || '_site');
const sha = process.argv[4] || null;
if (existsSync(out)) throw new Error('Use a new output directory');
const allowed = [
 'market','technical','kbty','news','demand','status','top50','reference_signals',
 'kbty_sec','financials','trend_signals','apr_theses','scenario_monitor',
 'dart_ownership','dart_financials','dart_capital','kita_rates','clinical_trials','customs_monthly',
];
const seeds = ['offline_history','demand_calendar','review_metrics','brand501','trend_history'];
const parse = p => JSON.parse(readFileSync(p, 'utf8'));
const values = Object.fromEntries(allowed.map(n => [n, parse(join(source,'data',n+'.json'))]));
const {market,technical,status} = values;
if (!market.series?.length || !technical.series?.length || market.series.at(-1).date!==technical.series.at(-1).date
  || (status.price_last && status.price_last!==market.series.at(-1).date)) throw new Error('Market and technical dates do not agree');
delete values.news.korean_digest;
delete values.reference_signals.recovery_provenance;
delete values.demand.api_credits_used_this_month;
delete values.demand.api_mode;
for (const period of values.dart_financials.filings || []) for (const cell of Object.values(period.accounts || {})) if (cell && typeof cell==="object") delete cell.account_id;
const seedData = Object.fromEntries(seeds.map(n => [n,parse(join(site,'seed',n+'.json'))]));
// Seeded public observations plus the source's public top50 counts (if that exact brand is verified).
const brand = seedData.brand501.rows;
for (const sn of values.top50.snapshots || []) {
  const b = sn.brands?.brand501 || sn.brands?.drmelaxin;
  if (sn.response_complete !== true || !Number.isInteger(b?.verified_count) || !sn.observed_at_utc || !sn.country) continue;
  const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul'}).format(new Date(sn.observed_at_utc));
  if (brand.some(r => r.channel==='amazon' && r.date===date && r.market===sn.country && r.series==='decodo-beauty-top50')) continue;
  brand.push({channel:'amazon',market:sn.country,date,series:'decodo-beauty-top50',label:'닥터멜락신 Beauty Top50',status:'measured',value:b.verified_count,unit:'개',note:'완전 응답에서 확인된 품목 수. 판매량 아님.',url:'https://github.com/sungwookmay-stack/apr-signal/blob/'+(sha||'main')+'/data/top50.json'});
}
const trend = publicTrendHistory(values.demand,sha);
const oldTrend = seedData.trend_history.rows;
const trendKey = r => [r.country,r.keyword,r.asof,r.direction].join("|");
trend.rows = [...new Map([...trend.rows,...oldTrend].map(r=>[trendKey(r),r])).values()].sort((a,b)=>b.asof.localeCompare(a.asof)||b.strength-a.strength);
const data={...values,...seedData,trend_history:trend};
const forbiddenKey = /^(api[_-]?key|access[_-]?token|refresh[_-]?token|secret|password|cookie|authorization|account[_-]?(id|number|no)|device[_-]?id|user[_-]?id|memo[_-]?text|ip[_-]?address|registered[_-]?ip|private[_-]?key)$/i;
const forbiddenText = /(?:apr-signal-private\.|\/api\/(?:memo|kiwoom|sync)\b|(?:appgprj_|appgdep_|github_pat_|ghp_|sk-proj-)[a-z0-9_]{8,}|[?&](?:serviceKey|apiKey|access_token)=[^&\s]+|BEGIN (?:RSA |EC )?PRIVATE KEY)/i;
function guard(d,n) {
 if (Array.isArray(d)) return d.forEach(v=>guard(v,n));
 if (d && typeof d==='object') for(const [k,v] of Object.entries(d)){
  if(forbiddenKey.test(k)) throw new Error('Nonpublic key in '+n);
  guard(v,n);
 }
 if (typeof d==='string' && forbiddenText.test(d)) throw new Error('Nonpublic string in '+n);
}
for (const [n,d] of Object.entries(data)) guard(d,n);
const html=readFileSync(join(site,'index.html'),'utf8');
guard(html,'index.html');
const assets=readdirSync(join(site,'assets')).sort();
for(const f of assets){
 if(!/^[a-z0-9_.-]+\.(js|css)$/.test(f)||/kiwoom|flows/i.test(f)) throw new Error('Unexpected asset '+f);
 guard(readFileSync(join(site,'assets',f),'utf8'),f);
}
for(const [,name] of html.matchAll(/(?:src|href)="\.\/assets\/([^"?]+)[^"]*"/g)) if(!assets.includes(name)) throw new Error('Missing local asset '+name);
mkdirSync(join(out,'data'), {recursive:true});
cpSync(join(site,'index.html'),join(out,'index.html'));
cpSync(join(site,'assets'),join(out,'assets'),{recursive:true});
for(const [n,d] of Object.entries(data)) writeFileSync(join(out,'data',n+'.json'),JSON.stringify(d));
writeFileSync(join(out,'data','public-build.json'),JSON.stringify({source_commit:sha,market_as_of:market.series.at(-1).date,technical_as_of:technical.series.at(-1).date}));
writeFileSync(join(out,'.nojekyll'),'');
console.log('APR public snapshot:',market.series.at(-1).date,'|',Object.keys(data).length,'data files |',assets.length,'assets');
