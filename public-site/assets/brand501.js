'use strict';
(() => {
const byId=id=>document.getElementById('brand501-'+id);
const countries={US:'미국',GB:'영국',KR:'한국',GL:'글로벌',CA:'캐나다',DE:'독일',FR:'프랑스',IT:'이탈리아',ES:'스페인',JP:'일본',AE:'UAE',SA:'사우디',EG:'이집트',BR:'브라질'};
const statusLabel={listed:'온라인·상품 확인',physical:'오프라인 입점 근거',report:'발표·보도',measured:'관측값'};
const el=(tag,value,cls)=>{const n=document.createElement(tag);if(value!=null)n.textContent=value;if(cls)n.className=cls;return n};
const link=(name,url)=>{const a=el('a',name);try{const u=new URL(url);if(u.protocol==='https:'){a.href=u.href;a.rel='noopener noreferrer';a.target='_blank';}}catch{}return a};
const nfmt=new Intl.NumberFormat('ko-KR');
const value=r=>Number.isFinite(r.value)?nfmt.format(r.value)+(r.unit?' '+r.unit:''):'';
function evidence(r){
  const a=el('div',null,'retailer'); a.append(el('small',[countries[r.market],r.date,statusLabel[r.status]].filter(Boolean).join(' · ')),el('b',r.label));
  if(value(r))a.append(el('p',value(r)));
  a.append(el('p',r.note),link('출처 보기',r.url));return a;
}
function setEvidence(id,rs){
  byId(id).replaceChildren(...(rs.length?rs.map(evidence):[el('p','선택 국가에서 확인한 기록이 없습니다.','subtle')]));
}
function table(target,rs,head,withSource){
  const wrap=el('div',null,'table-wrap readable-table'), t=el('table'), tr=t.createTHead().insertRow();
  wrap.tabIndex=0;wrap.setAttribute('role','region');wrap.setAttribute('aria-label',head+' 일자별 이력');
  for(const h of ['관측일',head,...(withSource?['근거']:[])]){const th=el('th',h);th.scope='col';tr.append(th);}
  const tb=t.createTBody(); for(const r of rs){const row=tb.insertRow();row.insertCell().textContent=r.date;row.insertCell().textContent=nfmt.format(r.value);if(withSource)row.insertCell().append(link('표본',r.url));}
  wrap.append(t);target.replaceChildren(rs.length?wrap:el('p','확인한 기록이 없습니다.','subtle'));
}
const newest=(a,b)=>b.date.localeCompare(a.date);
let data=null, pending=false, ctx=null, trendGroups=new Map();
function renderTrend(){
  const selected=trendGroups.get(byId('trend-series').value)||[];
  const row=selected[0], date=byId('trend-date');
  date.textContent=row?'마지막 관측 '+row.date:'관측 미확인';
  byId('trend-note').textContent=row?row.note+' 0은 검색 없음이 아니라 Google의 지수 표시이며, 국가·조회 구간별로 다시 정규화됩니다.':'선택 국가에서 검증한 검색지수 이력이 없습니다.';
  byId('trend-link').replaceChildren(...(row?[link('Google Trends 원문',row.url)]:[]));
  table(byId('trend-history'),selected,'상대지수',false);
  const rs=selected.slice().reverse();
  ctx.chart('chart-brand501-trend',rs.map(x=>x.date),rs.length?[{label:row.label,values:rs.map(x=>x.value),color:ctx.C.teal}]:[],{yOptions:{min:0,max:100},legend:true});
}
function render(){
  const market=byId('region').value;
  const rows=data.rows.filter(r=>r.market===market).sort(newest);
  byId('status').textContent=rows.length?'국가별 확인 기록 '+rows.length+'건':'검증된 기록 없음';
  const top=rows.filter(r=>r.channel==='amazon'&&r.series==='decodo-beauty-top50');
  byId('top-date').textContent=top[0]?.date||'—';
  byId('top-count').textContent=top.length?nfmt.format(top[0].value)+'개':'—';
  const chronological=top.slice().reverse();
  ctx.chart('chart-brand501-top50',chronological.map(r=>r.date),top.length?[{label:'닥터멜락신 확인 품목',values:chronological.map(r=>r.value),color:ctx.C.teal}]:[],{yOptions:{beginAtZero:true,suggestedMax:3,ticks:{precision:0}},datasetOverrides:{pointRadius:3}});
  table(byId('top-history'),top,'확인 품목 수',true);
  setEvidence('amazon',data.rows.filter(r=>r.channel==='amazon'&&(r.market===market||r.market==='GL')&&r.series!=='decodo-beauty-top50').sort(newest));
  setEvidence('offline',rows.filter(r=>r.channel==='offline'));
  trendGroups=new Map();
  for(const r of rows.filter(r=>r.channel==='trends')){if(!trendGroups.has(r.series))trendGroups.set(r.series,[]);trendGroups.get(r.series).push(r);}
  const opts=[...trendGroups].map(([key,rs])=>{const opt=el('option',rs[0].label+' · '+rs.at(-1).date+'~'+rs[0].date);opt.value=key;return opt});
  byId('trend-series').replaceChildren(...(opts.length?opts:[el('option','검증 자료 없음')]));
  byId('trend-series').disabled=!opts.length;
  renderTrend();
}
function load(){
  if(data){render();return;}
  if(pending)return;pending=true;
  fetch('./data/brand501.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(payload=>{
    if(!Array.isArray(payload.rows))throw Error('missing observations');
    const select=byId('region'); select.replaceChildren(...Object.keys(countries).filter(c=>c!=='GL'&&payload.rows.some(r=>r.market===c)).map(c=>{const o=el('option',countries[c]);o.value=c;return o;}));
    select.disabled=false;data=payload;if(!document.getElementById('demand-brand501').hidden)render();
  }).catch(()=>{data=null;byId('status').textContent='기록을 불러오지 못했습니다. 새로고침 후 다시 확인해 주세요.';}).finally(()=>{pending=false;});
}
const selection={demand:'apr',financials:'apr'};
const audited=[["2024년 연간", 800.48713372, 25.95892011], ["2025년 연간", 2336.64208456, 111.90751539]];
function financeChart(){
  ctx.chart('chart-brand501-fin',audited.map(r=>r[0]),[
    {label:'매출 (억원)',values:audited.map(r=>r[1]),color:ctx.C.teal,background:ctx.C.teal},
    {label:'순이익 (억원)',values:audited.map(r=>r[2]),color:ctx.C.navy,background:ctx.C.navy}
  ],{type:'bar',legend:true,decimals:2,yOptions:{beginAtZero:true}});
}
function choose(page,brand){
  selection[page]=brand;
  for(const name of ['apr','brand501']){
    document.getElementById(page+'-'+name).hidden=name!==brand;
    const button=document.querySelector('[data-company-page="'+page+'"][data-company="'+name+'"]');
    button.setAttribute('aria-pressed',String(name===brand));
  }
  document.getElementById(page).dispatchEvent(new Event('apr-company-changed'));
  if(page==='demand'&&brand==='brand501'&&ctx)load();
  if(page==='financials'&&brand==='brand501'&&ctx)financeChart();
}
for(const button of document.querySelectorAll('[data-company-page]'))button.addEventListener('click',()=>choose(button.dataset.companyPage,button.dataset.company));
byId('region').addEventListener('change',()=>{if(data)render()});
byId('trend-series').addEventListener('change',()=>{if(data)renderTrend()});
window.APR_BRAND501={
  page(page,context,legacy=false){ctx=context;if(legacy&&page==='demand')choose(page,'brand501');else if(page==='demand'&&selection.demand==='brand501')load();if(page==='financials'&&selection.financials==='brand501')financeChart();}
};
})();
