(function(g){
'use strict';
const $=id=>document.getElementById(id), num=x=>typeof x==='number'&&Number.isFinite(x);
const nf=new Intl.NumberFormat('ko-KR'),fmt=x=>num(x)?nf.format(x):'—',sgn=x=>(x>0?'+':'')+fmt(x);
const shifted=(s,n)=>new Date(Date.parse(s+'T00:00:00Z')+864e5*n).toISOString().slice(0,10);
const onlyDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const today=()=>new Date(Date.now()+9*36e5).toISOString().slice(0,10);
const daysOld=s=>onlyDate(s)?(Date.parse(today())-Date.parse(s))/864e5:null;
const create=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
const link=(label,url,external)=>{const e=create('a',label);e.href=url;if(external){e.target='_blank';e.rel='noopener noreferrer';}return e;};
const diff=(xs,last,days,key)=>{const past=xs.find(x=>x.date===shifted(last.date,-days));return num(last[key])&&num(past?.[key])?last[key]-past[key]:null;};
const pct=r=>num(r.five_count)&&r.ratings>0?100*r.five_count/r.ratings:r.five_pct;
const five=r=>num(r.five_count)?fmt(r.five_count)+'건'+(num(pct(r))?' ('+pct(r).toFixed(1)+'%)':''):num(r.five_pct)?fmt(r.five_pct)+'% · 건수 비공개':'미확인';
const deltaLine=(xs,r,days)=>{
 const d=diff(xs,r,days,'reviews'),f=diff(xs,r,days,'five_count');
 const past=xs.find(x=>x.date===shifted(r.date,-days)), p=past&&num(pct(past))&&num(pct(r))?Math.round((pct(r)-pct(past))*10)/10:null;
 return days+'일: '+(d===null?'리뷰 비교 대기':'리뷰 '+sgn(d)+'건')+(f===null?'':' · 5점 '+sgn(f)+'건')+(p===null?'':' · 5점 비중 '+sgn(p)+'%p');
};
let reviews=null, state=null, limit=12;
function rows(p){return reviews?.observations.filter(x=>x.id===p.id).slice().sort((a,b)=>b.date.localeCompare(a.date))||[];}
function card(title,main,notes,href,label,external){
 const c=create('article',null,'review-card');c.append(create('h3',title),create('b',main));
 for(const note of notes.filter(Boolean))c.append(create('p',note,'review-data'));
 if(href)c.append(create('p'));
 if(href)c.lastElementChild.append(link(label,href,external));
 return c;
}
function demandLink(c){
 const a=c.querySelector('a');if(!a)return;
 a.addEventListener('click',()=>setTimeout(()=>$('retail-reviews')?.scrollIntoView(),80));
}
function renderTop(){
 const dst=$('apr-decision-cards');if(!dst)return;
 const t=state?.trendHistory?.confirmation?.rows?.find(x=>x.country==='US'&&x.keyword?.toLowerCase()==='medicube');
 const td=t?.direction===-1?'하락':'상승';
 const tt=t?({confirmed:'2주 '+td+' 확인',detected:'1주 '+td+' 감지',hold:'판단 보류',quiet:'뚜렷한 변화 없음'}[t.status]||'미확인'):'자료 미확인';
 const tw=t&&num(t.baseline)&&t.weeks?.length===2&&t.weeks.every(num)?[t.baseline,...t.weeks].map(x=>x.toFixed(1)).join(' → '):'';
 const ranks=(state?.top50?.snapshots||[]).filter(x=>x.country==='US'&&x.category==='beauty'&&x.response_complete&&x.brands?.medicube).slice().sort((a,b)=>b.observed_at_utc.localeCompare(a.observed_at_utc));
 const r=ranks[0],rb=r?.brands.medicube;
 let rd=null;if(r){const d=new Date(r.observed_at_utc);if(Number.isFinite(+d))rd=new Date(+d+9*36e5).toISOString().slice(0,10);}
 const p=reviews?.products.find(x=>x.id==='ulta-pdrn'), xs=p?rows(p):[],latest=xs[0];
 const qs=(state?.financials?.quarterly||[]).filter(x=>/^20\d\dQ[1-4]$/.test(x.period)&&num(x.sales)&&num(x.op)&&onlyDate(x.available_from)&&x.available_from<=today()).slice().sort((a,b)=>b.period.localeCompare(a.period));
 const q=qs[0];
 const cards=[
 card('검색 관심 · 미국 메디큐브',tt,[t?.asof?'확정 기준 '+t.asof:null,tw?'28일 기준 → 앞 7일 → 최근 7일: '+tw:t?.reason,'검색량 상대지수 · 판매량 아님'],'#demand','검색 관심 상세'),
 card('판매순위 · 미국 Amazon Beauty',rb?'확인 '+fmt(rb.verified_count)+'개 · 후보 '+fmt(rb.candidate_count)+'개':'완전 관측 없음',[rd?'관측 '+rd+(daysOld(rd)>7?' · 7일 넘은 기록':''):null,'Top50 목록 내 수로, 판매량·판매점유율과 다름'],'#demand','판매순위 상세'),
 card('소비자 반응 · Ulta PDRN 세럼',latest?'리뷰 '+fmt(latest.reviews)+'건 · 5점 '+five(latest):'리뷰 자료 확인 중',[latest?latest.date+' · '+deltaLine(xs,latest,7):null,'동일 판매처 상품의 온라인 누적 수치'],'#demand','판매처별 리뷰·이력'),
 card('실제 실적 · 분기 연결',q?q.period.replace('Q','년 ')+'분기 매출 '+fmt(Math.round(q.sales))+'억원':'공시 수치 미확인',[q&&num(q.op_margin_pct)?'영업이익률 '+fmt(q.op_margin_pct)+'%'+(num(q.op_yoy_pct)?' · 영업이익 전년 대비 '+sgn(q.op_yoy_pct)+'%':''):null,q?'공시 기준 '+q.available_from:null],'#financials','연결 재무 상세')
 ];
 demandLink(cards[2]);dst.replaceChildren(...cards);
}
function renderHistory(){
 const host=$('apr-review-history'),p=reviews?.products.find(x=>x.id===$('apr-review-product').value);
 if(!host||!p)return;
 const xs=rows(p), ledger=create('div',null,'review-ledger');
 for(const r of xs.slice(0,limit)){
  const el=create('div',null,'review-ledger-row'), d=create('time',r.date);d.dateTime=r.date;
  el.append(d,create('span','리뷰 '+fmt(r.reviews)),create('span','별점 평가 '+fmt(r.ratings)),create('span','5점 '+five(r)),create('span','평균 '+fmt(r.average)));ledger.append(el);
 }
 host.replaceChildren(xs.length?ledger:create('p','확인된 기록 없음','subtle'));$('apr-review-more').hidden=xs.length<=limit;
}
function renderReviews(){
 const host=$('apr-review-cards');if(!host)return;
 host.replaceChildren(...reviews.products.map(p=>{
  const xs=rows(p),r=xs[0];return card(p.retailer+' · '+p.label,
   r?'리뷰 '+fmt(r.reviews)+'건':'관측 없음',
   r?['별점 평가 '+fmt(r.ratings)+' · 평균 '+fmt(r.average)+'/5','5점 '+five(r),deltaLine(xs,r,7)+' / '+deltaLine(xs,r,28),r.date+(daysOld(r.date)>8?' · 최근 재확인 안 됨':'')+' · '+p.scope]:[p.scope],
   p.source_url,'공식 상품 후기',true);
 }));
 const sel=$('apr-review-product');
 sel.replaceChildren(...reviews.products.map(p=>{const o=create('option',p.retailer+' · '+p.label);o.value=p.id;return o;}));
 renderHistory();sel.addEventListener('change',()=>{limit=12;renderHistory();});
 $('apr-review-more').addEventListener('click',()=>{limit+=12;renderHistory();});
}
g.APR_REVIEW_METRICS={market(s){state=s;renderTop();}};
(async()=>{try{
 const response=await fetch('./data/review_metrics.json',{cache:'no-store'});if(!response.ok)throw Error('review');
 reviews=await response.json();g.APR_CAUTION?.setReviews(reviews);renderReviews();renderTop();
}catch{$('apr-review-cards')?.replaceChildren(create('p','리뷰 이력을 불러오지 못했어요. 새로고침 후 다시 확인해 주세요.','subtle'));}})();
})(window);
