(function(g){
'use strict';
const $=id=>document.getElementById(id);
const nf=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:2}), num=Number.isFinite;
const fmt=x=>nf.format(x), signed=x=>(x>0?'+':'')+fmt(x);
const day=864e5, date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'));
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const age=(a,b)=>date(a)&&date(b)?(Date.parse(b)-Date.parse(a))/day:null;
const recent=(a,b,limit)=>age(a,b)!==null&&age(a,b)>=0&&age(a,b)<=limit;
const qt=s=>Number(s.slice(0,4))*4+Number(s.slice(-1));
const urls={finance:'#financials',demand:'#demand'};
const make=(group,title,kind,value,basis,next,link,source)=>({group,title,kind,value,basis,next,link,source});
const hold=(group,title,value,basis,next,link)=>make(group,title,'hold',value,basis,next,link);
const round=x=>Math.round(x*100)/100;
function assess(s={},reviews,at=today()){
 const fin=(s?.financials?.quarterly||[]).filter(q=>/^20\d{2}Q[1-4]$/.test(q.period)&&date(q.available_from)&&q.available_from<=at&&num(q.sales)&&q.sales>0&&/확정/.test(q.status||'')).slice().sort((a,b)=>qt(b.period)-qt(a.period));
 const [q,p]=fin;const consecutive=Boolean(p&&qt(q.period)-qt(p.period)===1);
 const sameBasis=consecutive&&q.income_accounting_basis&&q.income_accounting_basis===p.income_accounting_basis;
 const current=recent(q?.available_from,at,135);
 const ref=q?q.period+' · 공시 '+q.available_from:'공시일 미확인';
 const audit=q?.cash_flow_audit;
 const source=q?.source_url||audit?.source_url;
 const yf=(x)=>num(x?.op_yoy_pct)&&/동일기준/.test(x.growth_comparison?.yoy?.status||'');
 const m=sameBasis&&num(q.op_margin_pct)&&num(p.op_margin_pct)?round(q.op_margin_pct-p.op_margin_pct):null;
 const gr=sameBasis&&yf(q)&&yf(p)?round(q.op_yoy_pct-p.op_yoy_pct):null;
 const items=[
 current&&m!==null?make('공시','영업이익률',m<=-2?'down':'ok',fmt(p.op_margin_pct)+'% → '+fmt(q.op_margin_pct)+'% ('+signed(m)+'%p)',ref,'다음 분기 마진이 회복되는지, 광고비·판매수수료·운반비 비율로 원인을 구분.',urls.finance,source):
  hold('공시','영업이익률','같은 기준 비교 대기',ref,'연속 분기·동일 회계 기준이 확인되면 비교.',urls.finance),
 current&&yf(q)&&(gr!==null||q.op_yoy_pct<0)?make('공시','영업이익 성장 속도',q.op_yoy_pct<0||gr<=-20?'down':'ok',(gr!==null?signed(p.op_yoy_pct)+'% → ':'')+signed(q.op_yoy_pct)+'%'+(gr===null?'':' ('+signed(gr)+'%p)'),ref+' · 각 분기 전년 대비','성장률 둔화와 실제 역성장은 구분. 다음 분기 매출과 마진을 같이 확인.',urls.finance,q.growth_comparison.yoy.source_url||source):
  hold('공시','영업이익 성장 속도','같은 기준 비교 대기',ref,'전년 비교가 재작성됐는지와 다음 분기의 성장률 확인.',urls.finance),
 current&&num(q.cfo)&&audit?.basis==='original_filing_CFS_YTD_differenced'?make('공시','영업현금흐름',q.cfo<0?'down':'ok',(consecutive&&num(p.cfo)&&audit.accounting_basis&&audit.accounting_basis===p.cash_flow_audit?.accounting_basis?signed(p.cfo)+'억 → ':'')+signed(q.cfo)+'억원',ref+' · 분기 누계 차감','다음 공시에서 재고·매출채권·매입채무와 현금흐름 회복 여부 확인.',urls.finance,audit.source_url):
  hold('공시','영업현금흐름','공시 근거 확인 대기',ref,'분기와 누계를 구분해 확인.',urls.finance)
 ];
 const t=s?.trendHistory?.confirmation?.rows?.find(x=>x.country==='US'&&String(x.keyword).toLowerCase()==='medicube');
 const trendBasis=t?.asof?'확정 기준 '+t.asof:'확정 관측일 미확인';
 const values=num(t?.baseline)&&t?.weeks?.length===2&&t.weeks.every(num)?[t.baseline,...t.weeks].map(x=>fmt(x)).join(' → ')+' · 기준 28일/앞 7일/최근 7일':'';
 items.push(!recent(t?.asof,at,3)||!['confirmed','detected','quiet'].includes(t.status)?
  hold('수요 참고','미국 메디큐브 검색','최근 확정 자료 확인 대기',trendBasis,t?.reason||'확정 데이터로 2주 연속 하락 여부 확인.',urls.demand):
  make('수요 참고','미국 메디큐브 검색',t.direction===-1&&t.status==='confirmed'?'down':t.direction===-1?'hold':'ok',
   t.direction===-1?(t.status==='confirmed'?'2주 하락 확인':'1주 하락 · 추가 확인'):t.direction===1?(t.status==='confirmed'?'2주 상승 확인':'1주 상승 감지'):'기준을 넘는 하락 없음',
   [trendBasis,values].filter(Boolean).join(' · '),'검색 관심은 판매량 아님. 같은 기간 판매순위·후기나 유통사 실측과 대조.',urls.demand));
 const rank=(s?.top50?.snapshots||[]).filter(x=>x.country==='US'&&x.category==='beauty'&&x.response_complete===true&&x.brands?.medicube&&Number.isFinite(Date.parse(x.observed_at_utc))).slice().sort((a,b)=>Date.parse(b.observed_at_utc)-Date.parse(a.observed_at_utc))[0];
 const rd=rank?new Date(Date.parse(rank.observed_at_utc)+9*36e5).toISOString().slice(0,10):null;
 const brand=rank?.brands.medicube, rb=recent(rd,at,7)&&num(brand?.verified_count)&&brand.verified_count>0;
 const counts=brand&&num(brand.verified_count)&&num(brand.candidate_count)?' · 브랜드 확인 '+fmt(brand.verified_count)+'개 / 상품명 후보 '+fmt(brand.candidate_count)+'개':'';
 items.push(make('자료 점검','미국 아마존 Beauty Top50',rb?'ok':'hold',rb?'검증 목록 확보':!recent(rd,at,7)?'최신 목록 확인 대기':'브랜드 확인 근거 부족',
  (rd?'완전 응답 '+rd:'완전 관측 없음')+counts,'상품명 후보·미확인이 판매 부진을 뜻하지 않음. 순위는 매출이 아님.',urls.demand));
 const hasRows=Array.isArray(reviews?.products)&&Array.isArray(reviews?.observations);
 const all=hasRows?reviews.products.map(product=>{
  const rr=reviews.observations.filter(x=>x.id===product.id&&date(x.date)&&x.date<=at).sort((a,b)=>b.date.localeCompare(a.date));
  const a=rr[0],b=rr.find(x=>age(x.date,a?.date)===28);
  const ratio=x=>num(x?.five_count)&&x.ratings>0?100*x.five_count/x.ratings:num(x?.five_pct)?x.five_pct:null;
  const sameMethod=Boolean(b&&(num(a.five_count)&&num(b.five_count)||num(a.five_pct)&&num(b.five_pct)));
  const av=ratio(a),bv=ratio(b);
  if(!recent(a?.date,at,8)||!sameMethod||!num(av)||!num(bv)||!(a.ratings>=30&&b.ratings>=30&&a.ratings-b.ratings>=20))return null;
  return {product,a,b,delta:round(av-bv)};
 }).filter(Boolean):[];
 const weak=all.filter(x=>x.delta<=-5).sort((a,b)=>a.delta-b.delta), first=weak[0];
 items.push(first?make('수요 참고','메디큐브 5점 비중','down',first.product.retailer+' '+first.product.label+' '+signed(first.delta)+'%p',first.b.date+' → '+first.a.date+' · 악화 '+weak.length+'건 / 비교 '+all.length+'건','판촉·리뷰 유입 경로, 낮은 별점 사유와 판매순위 변화를 함께 확인.',urls.demand):
 all.length?make('수요 참고','메디큐브 5점 비중','ok','5%p 이상 하락 없음','비교 가능 '+all.length+' / '+reviews.products.length+'건','비교 가능한 상품만 해당. 충분히 쌓이면 나머지 상품도 평가.',urls.demand):
 hold('수요 참고','메디큐브 5점 비중','28일 비교 대기',hasRows?reviews.products.length+'개 판매처·상품 조합 추적':'리뷰 이력 미확인','같은 상품·판매처·집계 방식, 28일 양쪽 평가 30건 이상 및 평가 20건 순증부터 비교.',urls.demand));
 const level={down:0,hold:1,ok:2};return items.sort((a,b)=>level[a.kind]-level[b.kind]);
}
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
let currentState,reviews,filterBound=false;
function render(){
 const dst=$('caution-cards'), filter=$('caution-filter'), count=$('caution-count');if(!dst||!filter||!count||!currentState)return;
 const rows=assess(currentState,reviews);const stat=k=>rows.filter(x=>x.kind===k).length;
 count.textContent='악화 '+stat('down')+' · 확인 대기 '+stat('hold')+' · 기준 내 '+stat('ok');
 if(!filterBound){filterBound=true;filter.addEventListener('change',render);}
 const picked=rows.filter(x=>!filter.value||x.kind===filter.value);
 dst.replaceChildren(...picked.map(x=>{
  const block=el('article',null,'review-card'), badge=el('span',({down:'악화',hold:'확인 대기',ok:'기준 내'})[x.kind]+' · '+x.group,'caution-pill');badge.dataset.kind=x.kind;
  block.append(badge,el('h3',x.title),el('b',x.value),el('p',x.basis),el('p','다음 확인: '+x.next));
  const a=el('a','상세 지표');a.href=x.link;block.append(a);
  if(typeof x.source==='string'&&/^https:\/\/(dart\.fss\.or\.kr\/|apr-in\.aprd\.io\/)/.test(x.source)){
   const src=el('a','공시·IR 원문');src.href=x.source;src.target='_blank';src.rel='noopener noreferrer';block.append(el('span',' · '),src);
  }
  return block;
 }));
 if(!picked.length)dst.append(el('p','선택한 분류에 해당하는 지표가 없습니다.','subtle'));
}
g.APR_CAUTION={setMarket(s){currentState=s;render();},setReviews(r){reviews=r;render();},assess};
})(window);
