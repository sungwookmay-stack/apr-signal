/* Presentation-only enhancement. Does not alter observations, dates or calculations. */
(function () {
  'use strict';
  const copy = {
    overview: ['시장·환율', '주가와 환율의 흐름을 비교합니다. 기준일은 각 지표에서 확인하세요.'],
    technical: ['기술적 분석', '가격·추세·거래량을 함께 봅니다. 기술적 신호는 참고용이며 자동 주문은 하지 않습니다.'],
    flows: ['수급·공매도', '투자자 수급, 공매도 거래, 대차를 구분해 봅니다. 각 자료의 최신일을 그대로 표시합니다.'],
    financials: ['재무·밸류에이션', '공시 실적과 EPS·BPS를 비교합니다. 잠정치와 추정치는 따로 표시합니다.'],
    reports: ['리포트·적정가', '증권사 원문과 목표가 산식을 비교하고, 예상 EPS와 PER로 별도의 적정가를 계산합니다.'],
    demand: ['수요·유통', '검색·Amazon 순위·판매처 반응을 추적합니다. 온라인 반응과 오프라인 매출은 다릅니다.'],
    kbty: ['KBTY ETF', '가격·자산규모·APR 편입비중을 구분합니다. 미공개 값은 비워둡니다.'],
    business: ['신사업·뉴스', '임상·제품 출시·현지 뉴스를 확인합니다. 연구 등록과 판매 허가는 다릅니다.'],
    logistics: ['물류·운임', '시장 운임과 지역별 매출을 비교합니다. 시장 운임은 APR의 실제 계약 운임과 다릅니다.'],
    sensitivity: ['실적 민감도', '공시 실적에 사용자 가정을 적용하는 계산입니다. 미래 실적 예측이 아닙니다.'],
    theses: ['주의 지표', '시나리오 근거와 위험 요인의 변화를 봅니다. 확인된 사실과 가설은 구분합니다.']
  };
  function fold(node, title) {
    if (!node || node.closest('details') || node.querySelector('canvas,input,select,button')) return null;
    const details = document.createElement('details'); details.className = 'readability-details';
    const summary = document.createElement('summary'); summary.textContent = title;
    node.parentNode.insertBefore(details, node); details.append(summary, node);
    return details;
  }
  function init() {
    if (document.documentElement.dataset.readabilityReady) return;
    document.documentElement.dataset.readabilityReady = 'true';
    const pages = Array.from(document.querySelectorAll('.page[data-page]'));
    document.querySelectorAll('.rail-nav [data-nav]').forEach(link => { const item=copy[link.dataset.nav]; if(!item)return; const bullet=link.querySelector('.bullet'); link.textContent=item[0]; if(bullet)link.prepend(bullet); });
    pages.forEach(page => {
      const config = copy[page.id]; if (!config) return;
      const heading = page.querySelector('.intro h1'); if (heading) heading.textContent = config[0];
      const lead = page.querySelector('.intro .lead'); if (lead) lead.textContent = config[1];
      // Only pre-existing static long notes: live statuses and validation warnings stay visible.
      page.querySelectorAll('.notice-line:not([id]), .fineprint:not([id])').forEach(note => {
        if (page.id === 'flows' || note.textContent.trim().length < 90) return;
        fold(note, page.id === 'sensitivity' ? '계산 가정·한계' : '해석 기준·주의사항');
      });
      const headings = Array.from(page.querySelectorAll('.section-title h2'));
      if (headings.length >= 3) {
        const nav = document.createElement('label'); nav.className = 'section-jump';
        const text = document.createElement('span'); text.textContent = '이 탭에서';
        const select = document.createElement('select'); select.className = 'input'; select.setAttribute('aria-label', config[0] + ' 항목으로 이동');
        const option = document.createElement('option'); option.value = ''; option.textContent = '항목 바로가기'; select.append(option);
        headings.forEach((h, i) => { const opt = document.createElement('option'); opt.value = String(i); opt.textContent = h.textContent.trim(); select.append(opt); });
        select.addEventListener('change', () => { if (select.value === '') return; const h = headings[Number(select.value)]; h.setAttribute('tabindex', '-1'); h.scrollIntoView({block: 'start', behavior: 'auto'}); h.focus({preventScroll: true}); });
        const refreshOptions = () => {
          headings.forEach((h, i) => {
            const hidden = Boolean(h.closest('[hidden]'));
            select.options[i+1].hidden = hidden;
            select.options[i+1].disabled = hidden;
          });
          select.value = '';
          nav.hidden = headings.every(h => h.closest('[hidden]'));
        };
        page.addEventListener('apr-company-changed', refreshOptions);
        refreshOptions();
        nav.append(text, select); const intro = page.querySelector('.intro'); if (intro) intro.after(nav);
      }
    });
    // Detailed audits stay available without dominating the main financial view.
    const audit = document.getElementById('fin-anchor-detail');
    if (audit) fold(audit.parentElement, '재무 산식·입력값 검수표');
    const sources = document.getElementById('demand-sources');
    if (sources) { const prev = sources.previousElementSibling; if (prev?.classList.contains('section-title')) prev.hidden = true; fold(sources, '수요 데이터 출처·수집 상태'); }
    const diagnostic = document.getElementById('diagnostic-errors'); if (diagnostic) fold(diagnostic.closest('.panel'), '데이터 수집 상세 상태');
    const mobile = document.querySelector('.mobile-nav');
    if (mobile) {
      const label = document.createElement('label'); label.className = 'all-tabs';
      const name = document.createElement('span'); name.textContent = '전체 메뉴';
      const select = document.createElement('select'); select.className = 'input'; select.setAttribute('aria-label', '전체 탭 선택');
      // Use existing navigation order: sensitivity remains immediately before theses.
      document.querySelectorAll('.rail-nav [data-nav]').forEach(link => { const id=link.dataset.nav; if (!copy[id]) return; const o=document.createElement('option'); o.value=id; o.textContent=copy[id][0]; select.append(o); });
      select.addEventListener('change', () => { location.hash = select.value; });
      const sync = () => { const requested = location.hash.slice(1).split('?')[0]; const id = requested === 'brand501' ? 'demand' : requested; select.value = copy[id] ? id : 'overview'; document.querySelectorAll('[data-nav],[data-mnav]').forEach(link => { const active=(link.dataset.nav||link.dataset.mnav)===select.value; if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current'); }); };
      label.append(name, select); mobile.before(label); sync(); window.addEventListener('hashchange', sync);
    }
    // Avoid a meaningless empty axis for ETF fields with an explicit unavailable message.
    ['etf-price-empty', 'etf-aum-empty'].forEach(id => {
      const note=document.getElementById(id); if(!note)return;
      const graph=note.previousElementSibling; if(!graph?.classList.contains('graph'))return;
      const sync=()=>{graph.hidden=!!note.textContent.trim();}; sync();
      if(window.MutationObserver)new MutationObserver(sync).observe(note,{childList:true,subtree:true,characterData:true});
    });
    // Preserve full table contents; make scrolling explicit and keyboard-accessible.
    document.querySelectorAll('.tablebox,.table-wrap,.fin-table-scroll').forEach(box => {
      if (!box.querySelector('table')) return;
      box.tabIndex = 0; box.setAttribute('role','region');
      const title=box.querySelector('table')?.getAttribute('aria-label') || '데이터 표'; box.setAttribute('aria-label', title+' · 가로 스크롤 가능');
      box.classList.add('readable-table');
      const check=()=>box.classList.toggle('table-overflows',box.scrollWidth>box.clientWidth+2);
      check(); if(window.ResizeObserver)new ResizeObserver(check).observe(box); else window.addEventListener('resize',check);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
  window.APR_READABILITY={init};
})();
