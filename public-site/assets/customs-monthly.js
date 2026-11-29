(() => {
'use strict';
const charts = {}, nodes = {}, fmt = new Intl.NumberFormat('ko-KR', {maximumFractionDigits:0});
const statusLabels = {success:'공식 응답 확인',partial:'일부 기간 확인',api_error:'최근 API 확인 실패',missing_secret:'인증 연결 대기',pending:'공식 자료 확인 대기'};
function monthly(series) {
 const map = new Map();
 for (const r of series.observations || []) {
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month) ) {
   if(map.has(r.month)) throw Error('duplicate month');
   map.set(r.month,typeof r.value==='number'&&Number.isFinite(r.value)&&r.value>=0?r.value:null);
  }
 }
 const keys=[...map.keys()].sort(); if(!keys.length)return [];
 const [year,month]=keys.at(-1).split('-').map(Number), end=year*12+month-1;
 const first=Number(keys[0].slice(0,4))*12+Number(keys[0].slice(5))-1;
 const out=[];
 for(let i=Math.max(first,end-23);i<=end;i++) {
  const m=`${Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`, prior=`${Math.floor(i/12)-1}-${String(i%12+1).padStart(2,'0')}`;
  const value=map.get(m)??null, base=map.get(prior)??null;
  out.push({month:m,value,yoy:series.aggregate?(series.aggregate_yoy?.[m]?.value??null):(value!==null&&base!==null&&base>0?(value/base-1)*100:null)});
 }
 return out;
}
function trackedTotal(series,kind){
 const countries=['US','GB','DE','FR','IT','ES','CA','JP','AE','SA','EG','QA','KW','BR','AR','CL','CN'],hs=kind==='device'?'8543702020':'3304',maps={},months=new Set();
 for(const c of countries){const candidates=series.filter(s=>s.geography===c&&s.hs_code===hs&&s.unit==='USD'&&s.unit_verified===true),map=new Map();if(candidates.length===1){for(const r of candidates[0].observations||[]){if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month))continue;months.add(r.month);if(map.has(r.month))map.set(r.month,null);else map.set(r.month,typeof r.value==='number'&&Number.isFinite(r.value)&&r.value>=0?r.value:null);}}maps[c]=map;}
 const coverage={},counts={},yoys={},observations=[...months].sort().map(month=>{const missing=countries.filter(c=>maps[c].get(month)==null),present=countries.filter(c=>maps[c].get(month)!=null);coverage[month]=missing;counts[month]=present.length;const prior=(Number(month.slice(0,4))-1)+month.slice(4),common=present.filter(c=>maps[c].get(prior)!=null),den=common.reduce((sum,c)=>sum+maps[c].get(prior),0),num=common.reduce((sum,c)=>sum+maps[c].get(month),0);yoys[month]={value:common.length&&den>0?(num/den-1)*100:null,countries:common,count:common.length};return {month,value:present.length?present.reduce((sum,c)=>sum+maps[c].get(month),0):null};});
 return {id:'tracked17_'+hs,label:'추적 17개국 월별 부분합 · 전세계 아님',geography:'추적 17개국 월별 확보국 부분합 (전세계 아님)',hs_code:hs,unit:'USD',unit_verified:true,status:Object.values(counts).some(n=>n<17)?'partial':'success',latest_month:observations.at(-1)?.month,source_url:series[0]?.source_url,observations,aggregate_coverage:coverage,aggregate_counts:counts,aggregate_yoy:yoys,aggregate:true};
}
function text(id,value){const n=document.getElementById(id);if(n)n.textContent=value;}
function sourceLink(kind,s){const a=document.getElementById(`customs-${kind}-source`);try{const u=new URL(s.source_url);if(u.protocol==='https:'&&u.hostname==='www.data.go.kr')a.href=u.href;}catch{}}
function render(kind,series) {
 const prefix=`customs-${kind}`, select=nodes[kind], s=series.find(x=>x.id===select.value)||series[0];
 if(charts[kind]){charts[kind].destroy();delete charts[kind];}
 const canvas=document.getElementById(prefix+'-chart'), empty=document.getElementById(prefix+'-empty'), table=document.getElementById(prefix+'-rows');table.replaceChildren();canvas.parentElement.hidden=true;empty.hidden=false;
 if(!s){empty.textContent='공식 월별 자료를 아직 받지 못했습니다. 미수집을 0으로 표시하지 않습니다.';return;}
 sourceLink(kind,s);
 text(prefix+'-status',(statusLabels[s.status]||'확인 상태 미상')+(s.latest_month?` · 최근 관측 ${s.latest_month}`:''));
 text(prefix+'-basis',`HS ${s.hs_code||'미확인'} · ${s.geography||s.label||''} · ${kind==='regional'?'수출신고 제조장소 우편번호 기준'+(s.id==='hwaseong_330499'?' · API 화성시 단일계열, 행정개편 경계 동일성 미검증':''):s.aggregate?'한국의 추적 17개국 대상 수출 합계 · 전세계 총계 아님 · APR 개별 수출 아님':'한국의 해당 국가 대상 수출'}`);
 const relative=kind==='regional'&&(s.unit_verified!==true||s.unit!=='USD');
 if(relative&&!(s.source_url==='https://www.data.go.kr/data/15134343/openapi.do'&&s.hs_code==='330499'&&(s.relative_comparable===true||(((s.geography==='서울특별시 금천구'&&s.id==='geumcheon_330499')||(s.geography==='경기도 화성시'&&s.id==='hwaseong_330499'))&&Array.isArray(s.verified_windows)&&s.verified_windows.length>=5&&(s.observations||[]).length>=58)))){empty.textContent=s.id==='hwaseong_330499'?'화성은 핵심 제조연관 후보입니다. 현재 수집기는 서울만 조회해 화성 원자료가 없으며, 경기도·화성 행정구역과 기간 연속성을 검증한 뒤 연결합니다. 금천 보조지표를 선택하면 상대 추이를 볼 수 있습니다.':'금액 단위뿐 아니라 기간 전체의 단위·행정구역 연속성을 확인 중입니다. 확인되면 금액 대신 기준월=100 상대지수와 전년동월비를 표시합니다. 미확인을 0으로 채우지 않습니다.';return;}
 if(!relative&&(s.unit_verified!==true||s.unit!=='USD')){empty.textContent='금액 단위 검증 전으로 금액 차트를 보류합니다.';return;}
 let rows;try{rows=monthly(s);if(s.id==='hwaseong_330499'||kind==='device')rows=rows.filter(r=>r.month>='2025-06');}catch{empty.textContent='중복 월이 발견되어 차트 반영을 보류했습니다.';return;}
 if(!rows.length){empty.textContent='검증된 월별 관측이 없습니다. 승인·수집 상태와 공식 기준월을 확인합니다.';return;}
 const base=rows.find(r=>r.value!==null&&r.value>0);if(relative&&!base){empty.textContent='양수 기준월이 없어 상대지수를 계산할 수 없습니다.';return;}
 const index=v=>v===null?null:v/base.value*100;
 for(const r of [...rows].reverse()) {
  const tr=document.createElement('tr');for(const v of [r.month,r.value===null?'미확인 (확보국 없음)':relative?index(r.value).toFixed(1):fmt.format(r.value)+(r.value===0?' (원천값 0)':'')+(s.aggregate?' · '+s.aggregate_counts[r.month]+'/17개국 부분합 · '+(s.aggregate_coverage[r.month].length?'누락 '+s.aggregate_coverage[r.month].join(', '):'누락 없음'):''),(r.yoy===null?'계산 불가':`${r.yoy>=0?'+':''}${r.yoy.toFixed(1)}%`)+(s.aggregate?' · 동일 '+(s.aggregate_yoy[r.month]?.count??0)+'/17개국 ('+(s.aggregate_yoy[r.month]?.countries||[]).join(', ')+')':'')]){const td=document.createElement('td');td.textContent=v;tr.append(td);}table.append(tr);
 }
 text(prefix+'-coverage',`${rows[0].month} ~ ${rows.at(-1).month} · 최근 최대 24개월 표시 · ${relative?'상대지수 '+base.month+'=100 (동일 API 원시값 · 단위 일정 가정의 조건부 참고지표, 공식 단위 보증 아님)':'금액 USD(FOB)'} · 빈 달은 미확인, 전년 같은 달이 없거나 0이면 증감률 계산 불가${s.aggregate?' · 확보된 국가만 월별 부분합(N/17), 빠진 국가는 0이 아닙니다. 월마다 구성국이 달라 단순 월간 비교에 주의하세요. YoY는 당월·전년동월 동일국가 교집합만 비교(N/17), 비교집합도 월마다 달라질 수 있습니다. 전세계 총계가 아닙니다.':''}`);
 if(typeof Chart!=='function'){empty.textContent='차트를 불러오지 못했습니다. 아래 월별 표에서 검증된 값을 확인하세요.';return;}
 empty.hidden=true;canvas.parentElement.hidden=false;
 charts[kind]=new Chart(canvas,{type:'bar',data:{labels:rows.map(r=>r.month),datasets:[{type:'bar',label:relative?'수출 상대지수 ('+base.month+'=100)':s.aggregate?'확보국 월별 부분합 (백만 USD)':'월 수출금액 (백만 USD)',data:rows.map(r=>r.value===null?null:relative?index(r.value):r.value/1e6),backgroundColor:kind==='country'?'#3d7d70':'#657f9c',borderRadius:3,yAxisID:'amount',order:2},{type:'line',label:'전년동월 대비 (%)',data:rows.map(r=>r.yoy),borderColor:'#d57b42',backgroundColor:'#d57b42',pointRadius:2,borderWidth:2,tension:0,spanGaps:false,yAxisID:'yoy',order:1}]},options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{position:'bottom',labels:{boxWidth:12,padding:16,font:{size:12}}},tooltip:{callbacks:{label(c){if(typeof c.raw!=='number'||!Number.isFinite(c.raw)){if(c.dataset.yAxisID==='yoy')return '전년동월 대비: 계산 불가 (기준값 미확인·0)';const missing=s.aggregate_coverage?.[c.label]||[];return s.aggregate?'합계 미산출'+(missing.length?' · 누락 '+missing.join(', '):' · 자료 미확인'):'수출금액: 미확인 (0 아님)';}return c.dataset.yAxisID==='yoy'?`전년동월 대비: ${c.raw.toFixed(1)}%${s.aggregate?' · 동일 '+(s.aggregate_yoy[c.label]?.count??0)+'/17개국':''}`:relative?`상대지수: ${c.raw.toFixed(1)}`:`수출금액: ${fmt.format(c.raw*1e6)} USD${c.raw===0?' (확인된 원천값 0)':''}${s.aggregate?' · '+(s.aggregate_counts[c.label]??0)+'/17개국 부분합 · 누락 '+((s.aggregate_coverage[c.label]||[]).join(', ')||'없음'):''}`;}}}},scales:{x:{ticks:{maxRotation:45,minRotation:0,maxTicksLimit:12,font:{size:11}},grid:{display:false}},amount:{beginAtZero:true,title:{display:true,text:relative?'기준월=100':'백만 USD'},ticks:{maxTicksLimit:6}},yoy:{position:'right',title:{display:true,text:'전년동월비 %'},grid:{drawOnChartArea:false},ticks:{maxTicksLimit:6}}}}});
}
function bindTracks(){
 for(const name of ['cosmetics','devices']){
  const button=document.getElementById(`customs-tab-${name}`);
  if(!button)continue;
  button.addEventListener('click',()=>{
   for(const other of ['cosmetics','devices']){
    const panel=document.getElementById(`customs-track-${other}`),tab=document.getElementById(`customs-tab-${other}`);
    if(panel)panel.hidden=other!==name;
    if(tab)tab.setAttribute('aria-pressed',String(other===name));
   }
   setTimeout(()=>Object.values(charts).forEach(c=>c.resize()),30);
  });
 }
}
async function init(){
 if(!document.getElementById('customs-monthly'))return;
 bindTracks();
 try{
  const response=await fetch('./data/customs_monthly.json',{cache:'no-store'});if(!response.ok)throw Error('unavailable');
  const data=await response.json();if(data.schema_version!==1||!Array.isArray(data.series))throw Error('schema');
  text('customs-checked',data.checked_at?`마지막 확인: ${data.checked_at} · 기준월과 수집 성공은 별개입니다.`:'마지막 확인 시점 미확인');
  for(const kind of ['country','regional','device']){
   let series=data.series.filter(s=>kind==='country'?s.kind==='country'&&s.hs_code==='3304':kind==='device'?s.kind==='country'&&s.hs_code==='8543702020'&&s.product_category==='beauty_device_industry':s.kind==='regional');if(kind!=='regional'&&series.length)series.unshift(trackedTotal(series,kind));if(kind==='regional'){series=series.filter(s=>s.id!=='songpa_330499');if(!series.some(s=>s.id==='hwaseong_330499'))series.unshift({id:'hwaseong_330499',kind:'regional',label:'화성 · 핵심후보 (수집·행정구역 확인 대기)',geography:'화성',hs_code:'330499',observations:[],status:'pending'});series.sort((a,b)=>(a.id==='hwaseong_330499'?-1:b.id==='hwaseong_330499'?1:0));}const select=document.getElementById(`customs-${kind}-select`);nodes[kind]=select;select.replaceChildren();
   for(const s of series){const option=document.createElement('option');option.value=s.id;option.textContent=s.label||s.id;select.append(option);}
   if(kind==='regional'&&!(series.find(x=>x.id==='hwaseong_330499')?.observations||[]).length&&series.some(x=>x.id==='geumcheon_330499'))select.value='geumcheon_330499';
   select.disabled=!series.length;select.addEventListener('change',()=>render(kind,series));render(kind,series);
  }
 }catch{
  text('customs-checked','월별 통관 자료를 불러오지 못했습니다. 기존 다른 지표와 구별하여 미확인 상태로 표시합니다.');
  for(const kind of ['country','regional','device']){text(`customs-${kind}-status`,'자료 연결 확인 필요');text(`customs-${kind}-empty`,'공식 API 승인·수집 또는 사이트 반영이 완료되지 않았습니다. 숫자를 임의로 채우지 않습니다.');}
 }
}
if(typeof window!=='undefined'){window.APR_CUSTOMS_MONTHLY={monthly,trackedTotal};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();window.addEventListener('hashchange',()=>{if(location.hash==='#demand')setTimeout(()=>Object.values(charts).forEach(c=>c.resize()),30);});}
})();
