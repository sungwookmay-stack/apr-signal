'use strict';
(() => {
  const c=n=>document.getElementById(n);
  const form=c('report-value-form');
  if(!form)return;
  const eps=c('report-eps'), per=c('report-per'), price=c('report-price');
  const value=c('report-result'), diff=c('report-diff');
  const won=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0});
  const pct=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:1,minimumFractionDigits:1,signDisplay:'exceptZero'});
  function read(input){
    if(!input.validity.valid||input.value.trim()==='')return null;
    const n=Number(input.value);
    return Number.isFinite(n)&&n>0?n:null;
  }
  function matrix(e,p){
    const tb=c('report-matrix').tBodies[0];
    tb.replaceChildren();
    if(e===null||p===null)return;
    for(const m of [.9,1,1.1]){
      const tr=tb.insertRow(), th=document.createElement('th');
      th.scope='row';th.textContent=won.format(e*m)+'원';tr.append(th);
      for(const d of [-3,0,3])tr.insertCell().textContent=p+d>0?won.format(e*m*(p+d))+'원':'—';
    }
  }
  function render(){
    const e=read(eps),p=read(per),q=read(price);
    const calc=e!==null&&p!==null?e*p:null;
    value.textContent=calc!==null?won.format(calc)+'원':'—';
    diff.textContent=calc!==null&&q!==null?pct.format(100*(calc/q-1))+'%':'—';
    matrix(e,p);
  }
  form.addEventListener('input',render);
  form.addEventListener('submit',event=>{event.preventDefault();render()});
  render();
})();
