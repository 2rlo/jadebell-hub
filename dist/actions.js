'use strict';
function invoke(fn,...args){
 if(typeof fn!=='function'){errorMsg(Error('이 기능을 찾을 수 없습니다.'));return}
 try{let result=fn(...args);if(result&&typeof result.then==='function')result.catch(errorMsg)}
 catch(e){errorMsg(e)}
}
function dispatch(map,key,el=null){
 const [verb,...args]=key.split(':');
 if(!Object.hasOwn(map,verb)){errorMsg(Error('이 작업을 찾을 수 없습니다.'));return}
 if(el)invoke(map[verb],el,...args);else invoke(map[verb],...args)
}
let workTimer;
function saveQADraft(){
 if($('#qaWriter')&&currentWork()){qaPull();persist()}
}
function changed(el){
 const formEl=el.form;
 if(el.matches('[data-label]')){
  const p=by(s.order,el.dataset.label);if(p)p.name=el.value;
  $('#unsaved').textContent=s.guard?.()?'저장하지 않은 변경이 있습니다.':'';return
 }
 if(el.matches('[data-code]'))updateCode();
 if(el.matches('[data-list]')){
  let list=document.getElementById(el.dataset.list);
  if(list)for(const x of list.children)x.hidden=!fits(x.textContent,el.value)
 }
 if(el.matches('[data-people],[data-pick-plan]')){
  let list=formEl.elements[el.matches('[data-people]')?'person':'plan'],visible=[...list.options].filter(x=>{
   x.hidden=!fits(x.textContent,el.value);x.disabled=x.hidden;return !x.hidden
  });
  if(!visible.some(x=>x.selected)){list.value=visible[0]?.value||'';list.dispatchEvent(new Event('change',{bubbles:true}))}
 }
 if(formEl?.id==='reviewLogForm'||formEl?.id==='candidateForm')s.guard=()=>true;
 if(formEl?.id==='qaWriter'){
  const w=currentWork();
  if(el.dataset.caption)by(w.report.media,el.dataset.caption).caption=el.value;
  if(el.dataset.size){
   by(w.report.media,el.dataset.size).width=+el.value;
   el.closest('.mediaEdit').querySelector('.proofImg').style.width=el.value+'%'
  }
  clearTimeout(workTimer);workTimer=setTimeout(saveQADraft,170)
 }
 if(formEl?.id==='candidateForm'&&el.name==='body')watches.recDraft();
 if(panel.open&&formEl&&['docWriter','planForm','weeklyForm','qaRunForm','qaTranslation','prepareSpec'].includes(formEl.id))s.onExit=()=>window.confirm('입력한 내용을 저장하지 않고 닫을까요?')
}
document.addEventListener('input',e=>invoke(changed,e.target));
document.addEventListener('change',e=>{
 if(e.target.dataset.watch)dispatch(watches,e.target.dataset.watch,e.target)
});
document.addEventListener('submit',e=>{
 e.preventDefault();let el=e.target,what=e.submitter?.value??'save';
 if(!Object.hasOwn(submits,el.id))return errorMsg(Error('양식을 다시 여세요.'));
 invoke(()=>invoke(submits[el.id],e.submitter?.formNoValidate?Object.fromEntries(new FormData(el)):fdata(el),what,el))
});
document.addEventListener('click',e=>{
 let node=e.target.closest('[data-do]');
 if(e.target.closest('.skip')){e.preventDefault();$('#main')?.focus();return}
 if(!node){if(e.target===panel){let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}return}
 if(node.disabled||node.getAttribute('aria-disabled')==='true')return;
 if(['toggleChat','go:chat'].includes(node.dataset.do)&&!s.dock?.open)clearNotice();
 if(node.closest('.top,.rail,.mobile')&&$('#qaWriter'))saveQADraft();
 if(node.dataset.do.startsWith('go:')&&node.dataset.do.slice(3)===view&&uiEnglish()){go(view,{lang:'en'});return}
 dispatch(actions,node.dataset.do)
});
panel.addEventListener('cancel',e=>{e.preventDefault();closeModal()});
window.addEventListener('hashchange',()=>{saveQADraft();locate()});
window.addEventListener('pagehide',saveQADraft);
window.addEventListener('beforeunload',e=>{
 if(s.guard?.()){e.preventDefault();e.returnValue=true}
});
if (!document.querySelector('#startup[data-failed]')) {
 shade.addEventListener('click',()=>hideChat());
 restore();
 locate();
 tickOps();
 resumePeople();
 resumeMeetings();
 firstVisitGuide();
}
