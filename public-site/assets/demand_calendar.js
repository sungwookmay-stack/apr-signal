(function(){
'use strict';
const root=document.getElementById('demand-events');if(!root)return;
const $=id=>document.getElementById(id);
const countries={US:'미국',GB:'영국',DE:'독일',FR:'프랑스',IT:'이탈리아',ES:'스페인',CA:'캐나다',JP:'일본',AE:'UAE',SA:'사우디',EG:'이집트',QA:'카타르',KW:'쿠웨이트',BR:'브라질',AR:'아르헨티나',CL:'칠레'};
const states={confirmed:'공식 행사 일정',anchor:'공휴일·시즌 기준일',pending:'정확한 날짜 미발표'};
const controls=['demand-event-country','demand-event-year','demand-event-status','demand-event-med'];
let rows=[],limit=10;
for(const [id,name] of Object.entries(countries)){const op=document.createElement('option');op.value=id;op.textContent=name;$(controls[0]).append(op);}
const node=(tag,text,cls)=>{const x=document.createElement(tag);if(text)x.textContent=text;if(cls)x.className=cls;return x;};
function render(){
 const [cc,year,status]=controls.map(x=>$(x).value);
 const direct=$(controls[3]).checked;
 const selected=rows.filter(e=>(!cc||e.countries.includes(cc))&&(!year||(e.year===+year||e.end?.startsWith(year)||e.start?.startsWith(year)))&&(!status||e.status===status)&&(!direct||e.note.startsWith('메디큐브 확인:')));
 const today=new Date(Date.now()+9*3600000).toISOString().slice(0,10);
 const priority=e=>e.start?(e.end>=today?0:2):1;
 selected.sort((a,b)=>priority(a)-priority(b)||a.year-b.year||(a.start||'').localeCompare(b.start||'')||a.title.localeCompare(b.title,'ko'));
 $('demand-event-count').textContent=selected.length+'건';
 const list=$('demand-event-list');list.replaceChildren();
 for(const e of selected.slice(0,limit)){
  const card=node('article',null,'demand-event-card');
  const top=node('div',null,'demand-event-top');
  top.append(node('strong',e.title),node('span',states[e.status],'demand-event-tag demand-event-'+e.status));card.append(top);
  const when=e.start?(e.start===e.end?e.start:e.start+' ~ '+e.end):e.year+'년 · 일자 미확정';
  card.append(node('div',when+' · '+e.countries.map(x=>countries[x]).join(', '),'demand-event-meta'));
  if(e.note)card.append(node('p',e.note,'demand-event-note'));
  try{const u=new URL(e.source);if(u.protocol==='https:'){const a=node('a',e.source_label+' 원문');a.href=u.href;a.target='_blank';a.rel='noopener noreferrer';card.append(a);}}catch{}
  list.append(card);
 }
 if(!selected.length)list.append(node('p','선택한 조건에 해당하는 일정이 없습니다.','subtle'));
 $('demand-event-more').hidden=selected.length<=limit;
}
for(const id of controls)$(id).addEventListener('change',()=>{limit=10;render();});
$('demand-event-more').addEventListener('click',()=>{limit+=14;render();});
fetch('./data/demand_calendar.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(d=>{
 if(!Array.isArray(d.events))throw Error();rows=d.events;$('demand-event-review').textContent='최근 확인 '+d.reviewed_at;render();
}).catch(()=>{$('demand-event-list').textContent='행사 일정을 불러오지 못했습니다. 새로고침해 주세요.';});
})();
