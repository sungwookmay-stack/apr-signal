document.addEventListener('DOMContentLoaded', () => {
 const key='apr-signal:public:browser-note:1';
 const box=document.getElementById('browser-note'), status=document.getElementById('browser-note-status');
 try{box.value=localStorage.getItem(key)||'';}catch{status.textContent='이 브라우저의 저장 공간에 접근할 수 없어요.';}
 document.getElementById('browser-note-save').addEventListener('click',()=>{
  try{localStorage.setItem(key,box.value);status.textContent='이 브라우저에 저장했어요.';}
  catch{status.textContent='저장하지 못했어요. 브라우저 설정을 확인해 주세요.';}
 });
});
