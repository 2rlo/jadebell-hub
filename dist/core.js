'use strict';
const paths={
 home:'M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z',
 weekly:'M5 2h10l4 4v16H5z M14 2v5h5 M9 11h6 M9 15h5 M9 19h3',
 schedule:'M3 6h18 M3 12h18 M3 18h18 M6 4h6v4H6z M11 10h8v4h-8z M4 16h5v4H4z',
 people:'M3 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2 M5.5 7a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0 M16 4a3.5 3.5 0 0 1 0 7 M18 14q4 1 3 6',
 feature:'M4 4h11v7 M4 4v16h7 M8 9h3 M8 13h2 M14 17l2 2 6-7',
 qa:'M8 3h8 M10 3v6l-6 10q-1 2 2 2h12q3 0 2-2L14 9V3 M8 14h8',
 meetings:'M3 4h18v13H9l-5 4v-4H3z M7 9h10 M7 13h6',
 versions:'M3 3h9l10 10-9 9L3 12z M7 7a1.2 1.2 0 1 0 2.4 0a1.2 1.2 0 1 0-2.4 0',
 logs:'M12 4H4v16h16v-8 M9 15l1-4 9-9 3 3-9 9z',
 inbox:'M2 14l4-10h12l4 10v6H2z M2 14h6l2 3h4l2-3h6',
 saved:'M6 3h12v19l-6-5-6 5z',find:'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0 M15 15l6 6',
 reset:'M3 4v6h6 M3 10a9 9 0 1 1 2 8',help:'M2 12a10 10 0 1 0 20 0a10 10 0 1 0-20 0 M9 9a3 3 0 1 1 4 3q-1 0-1 2 M12 17h.1',
 x:'M5 5l14 14 M19 5L5 19', menu:'M3 6h18 M3 12h18 M3 18h18',check:'M4 12l5 5L20 6',
 git:'M6 8v8 M3 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M3 19a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M15 6a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M18 9q0 9-9 9',
 link:'M9 8l3-3a5 5 0 0 1 7 7l-3 3 M15 16l-3 3a5 5 0 0 1-7-7l3-3 M8 16l8-8',
 plus:'M4 12h16 M12 4v16', clock:'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M12 7v6l4 2',
 warn:'M12 3L2 21h20Z M12 10v4 M12 17h.1', lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
 chevron:'M6 9l6 6 6-6',arrow:'M4 12h16 M14 6l6 6-6 6', more:'M4 12h1 M12 12h1 M20 12h1',calendar:'M3 5h18v16H3z M3 10h18 M8 3v4 M16 3v4',
 spark:'M10 3q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9z M19 2v6 M16 5h6'
};
function ico(name,n=18){return `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]||paths.more}"/></svg>`}
function btn(action,title,cls='',ic='',extra=''){return `<button type="button" class="btn ${cls}" data-do="${esc(action)}" ${extra}>${ic?ico(ic,16):''}${title}</button>`}
function ib(action,title,ic){return btn(action,'','icon',ic,`title="${title}" aria-label="${title}"`)}
function badge(k,text){return `<span class="badge ${k}">${esc(text||label[k]||k)}</span>`}

Object.assign(paths,{
 admin:'M10 2h4l1 3 3-1 2.5 3-1.4 3 2.9 2v3l-3 1 1 3-3 2-3-1-1 2H9l-1-3-3 1-2-3 1-3-2-1V9l3-1-1-3 3-2 2 1z M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0',
 chat:'M5 4h14q2 0 2 2v9q0 2-2 2h-8l-6 4v-4q-2 0-2-2V6q0-2 2-2z M8 9h8 M8 13h5',
 docs:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 user:'M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2 M8 7a4 4 0 1 0 8 0 4 4 0 0 0-8 0',
 money:'M3 5h18v14H3z M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0 M5 12h.1M19 12h.1',pulse:'M1 12h6l3-9 4 18 3-9h6'
});
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=v=>structuredClone(v);
const fmt=n=>n==null||n===''?'—':dayIso(n).slice(5).replace('-','.');
const dow=n=>'일월화수목금토'[new Date(dayIso(n)+'T00:00:00Z').getUTCDay()];
const dates=(a,b)=>fmt(a)+' – '+fmt(b);
const period=p=>dates(p.start,p.end);
const label={ready:'정상',paused:'중지',pending:'대기',hold:'보류',running:'처리 중',done:'완료',doing:'진행 중',todo:'예정',blocked:'막힘',late:'지연',pass:'통과',fail:'실패',ok:'충족',miss:'불일치',partial:'일부 구현',unknown:'확인 필요',wait:'검토 대기',yes:'승인',no:'반려',dirty:'재분석 필요',other:'미추적',park:'보관',live:'추적 중'};
const tabs={home:'개발 운영 현황',weekly:'주간 요약',people:'개발자별 현황',schedule:'일정 조망',feature:'기능 검증',qa:'테스트 기록',meetings:'회의록',versions:'버전 기록',logs:'업무일지 검토',inbox:'AI 기록 검토',saved:'확정 기록',chat:'AI 채팅',find:'업무 검색',docs:'업무 문서',admin:'관리자 설정'};
const groups=[['프로젝트',['home','weekly','people','schedule']],['품질 관리',['feature','qa']],['기록',['meetings','versions','logs','inbox','saved']],['도구',['chat','docs']]];
const boxHead=(title,right='',hint='')=>`<div class="boxhead"><div><h2>${title}</h2>${hint?`<p class="sub">${hint}</p>`:''}</div>${right}</div>`;
const section=(title,body,right='',hint='',cls='',attrs='')=>`<section class="panel ${cls}" ${attrs}>${boxHead(title,right,hint)}${body}</section>`;
const heading=(title,sub='',right='')=>`<div class="heading"><div><h1>${esc(title)}</h1><p>${sub}</p></div>${right}</div>`;
const note=(s,t='')=>`<div class="note ${t}">${ico(t==='caution'?'warn':'help',17)}<div>${s}</div></div>`;
const empty=(s='조건에 맞는 항목이 없습니다.')=>`<p class="empty">${s}</p>`;
const meta=s=>`<small>${esc(s)}</small>`;
const pad=(s,c='')=>`<div class="pad ${c}">${s}</div>`;
const rich=x=>esc(x).split('\n').map(l=>l.startsWith('# ')?`<h3>${l.slice(2)}</h3>`:l.startsWith('## ')?`<h4>${l.slice(3)}</h4>`:l.startsWith('### ')?`<h5>${l.slice(4)}</h5>`:`<p>${l||'<br>'}</p>`).join('');
const row=(...items)=>`<div class="row">${items.filter(Boolean).join('')}</div>`;
const split=(left,right,cls='')=>`<div class="split ${cls}"><div>${left}</div><div>${right}</div></div>`;
const grid=(items,cls='grid')=>`<div class="${cls}">${items.join('')}</div>`;
const stack=(...items)=>grid(items.filter(Boolean),'vstack');
const bar=(...items)=>`<div class="toolbar">${items.filter(Boolean).join('')}</div>`;
const pair=(a,b)=>grid([a,b],'pair');
const opts=(arr,v)=>arr.map(z=>{let [k,t]=Array.isArray(z)?z:[z,z];return `<option value="${esc(k)}" ${String(k)===String(v)?'selected':''}>${esc(t)}</option>`}).join('');
const sel=(k,t,arr,v,watch='',attrs='')=>`<select aria-label="${esc(t)}" name="${k}" data-pick="${k}" ${watch?'data-watch="'+esc(watch)+'"':''} ${attrs}>${opts(arr,v)}</select>`;
const field=(k,t,v='',type='text',attrs='')=>`<label>${esc(t)}${type==='area'?`<textarea name="${k}" ${attrs}>${esc(v)}</textarea>`:`<input name="${k}" type="${type}" value="${esc(v)}" ${attrs}>`}</label>`;
const combo=(k,t,arr,v,watch='',attrs='')=>`<label>${esc(t)}${sel(k,t,arr,v,watch,attrs)}</label>`;
const check=(k,t,v=false,attrs='')=>`<label class="check"><input type="checkbox" name="${esc(k)}" ${v?'checked':''} ${attrs}><span>${esc(t)}</span></label>`;
const firstDate='2025-01-01',lastDate='2028-12-31';
const withinDates=d=>Number.isInteger(d)&&d>=dayNum(firstDate)&&d<=dayNum(lastDate);
function validDateInput(value){
 const d=dayNum(value);
 return withinDates(d)&&dayIso(d)===value
}
const dateBox=(k,t,d,attrs='required')=>field(k,t,d==null?'':dayIso(d),'date','min="'+firstDate+'" max="'+lastDate+'" placeholder="YYYY-MM-DD" '+attrs);
const actionName=(item,verb)=>'aria-label="'+esc(item+' '+verb)+'"';
const mainBtn=(a,t,ic='',extra='')=>btn(a,t,'primary',ic,extra);
const soft=(a,t,ic='',extra='')=>btn(a,t,'soft',ic,extra);
const link=(a,t,ic='',extra='')=>btn(a,t,'text',ic,extra);
const cancel=()=>soft('close',inEnglish('취소','Cancel'));
const submitBtn=(text,value='save',cls='primary',extra='')=>`<button class="btn ${cls}" type="submit" value="${value}" ${extra}>${text}</button>`;
const form=(id,body,action='',extras='',attrs='')=>`<form class="form" id="${id}" ${attrs}>${body}${action?row(extras,submitBtn(action)):''}</form>`;
const seg=(list,key)=>`<div class="seg">${list.map(([a,t])=>btn(a,t,a===key?'active':'','',`aria-pressed="${a===key}"`)).join('')}</div>`;
const tile=(action,title,hint='',tail='',active,attrs='')=>`<button type="button" class="tile ${active?'selected':''}" data-do="${esc(action)}" ${typeof active==='boolean'?`aria-pressed="${active}"`:''} ${attrs}><span><b>${esc(title)}</b>${hint?meta(hint):''}</span>${tail}</button>`;
const table=(headers,rows,cls='')=>`<div class="dataWrap ${cls}" tabindex="0"><table><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(rr=>`<tr>${rr.map(v=>`<td>${v??'—'}</td>`).join('')}</tr>`).join('')}</tbody></table>${!rows.length?empty():''}</div>`;
const metric=(t,v,h='',a='')=>`<${a?'button data-do="'+esc(a)+'"':'div'} class="metric"><span>${esc(t)}</span><strong>${esc(v)}</strong>${h?meta(h):''}</${a?'button':'div'}>`;
const kpis=(...items)=>grid(items.filter(Boolean),'kpis');
const unique=arr=>[...new Set(arr)];
const sum=(xs,f)=>xs.reduce((n,x)=>n+Number(f(x)||0),0);
const fold=(title,html,open=false)=>`<details class="fold" ${open?'open':''}><summary>${esc(title)}</summary><div class="foldBody">${html}</div></details>`;
const meter=n=>`<div class="meter"><div style="width:${Math.max(0,Math.min(100,+n||0))}%"></div></div>`;
const fits=(hay,term)=>norm(hay).includes(norm(term));
const norm=t=>String(t??'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const yes=(ok,msg)=>{if(!ok)throw Error(msg)};
const num=v=>Number.isFinite(+v)?+v:0;
const by=(xs,i)=>xs.find(t=>String(t.id)===String(i));
const uid=()=>++db.serial;
const dbKey='jadebell:workspace:07';
let db,s={},view='home',q={},savedOk=true;
const actions={},submits={},watches={},pages={},guards={},previews={},initializers=[],pendingTimers=new Map();
const panel=$('#panel'),user=()=>by(db.members,db.who),personName=i=>by(db.members,i)?.name||'미연결';
const dateStamp=()=>dayIso(db.bizDay)+' '+String((db.hour+Math.floor(db.tick/60))%24).padStart(2,'0')+':'+String(db.tick%60).padStart(2,'0');
function record(what,info='',type='일반',actor=db.who){
 db.tick++;db.audit.unshift({id:uid(),who:actor,name:personName(actor),time:dateStamp(),what,info:String(info),type});
}
function persist(){
 try{sessionStorage.setItem(dbKey,JSON.stringify(db));savedOk=true}catch{savedOk=false}
}
function fresh(){
 db=seedBase();
 for(const init of initializers)init();
 record('가상 업무 공간 시작','각 방문자의 탭에 따로 보관합니다.','인증');
 persist()
}
function restore(){
 try{const v=JSON.parse(sessionStorage.getItem(dbKey));if(v?.schema===7&&v.members&&v.registry){restoreIncidents(v);restoreAssessments(v);db=v;return}}catch{}
 fresh()
}
function allowed(m,key){
 if(!m||!m.active||m.pending)return false;
 if(key.startsWith('knowledge')&&m.role!=='developer')return false;
 if(key.startsWith('admin')&&key!=='admin0'&&allowed(m,'admin0'))return true;
 return m.overrides[key]!==undefined?m.overrides[key]===1:(templates[m.role]||[]).includes(key)
}
const can=k=>allowed(user(),k);
const permit=(...keys)=>keys.every(can);
const need=(...keys)=>yes(permit(...keys),'현재 가상 계정에 이 작업을 수행할 권한이 없습니다.');
const adminTabs=[['members','팀원 및 권한','people','admin1'],['cost','API 비용','money','admin2'],['projects','프로젝트','schedule','admin3'],['ops','운영 상태','pulse','admin4']];
const accessible=k=>Object.hasOwn(tabs,k)&&(k==='admin'?adminTabs.some(a=>can(a[3])):can(k+'0'));
const landing=()=>Object.keys(tabs).find(k=>accessible(k))||'empty';
const salesOnly=()=>user()?.role==='sales'&&!can('schedule1')&&!can('schedule2');
const activePeople=()=>db.members.filter(m=>m.active&&!m.pending);
const roster=()=>activePeople().map(m=>[m.id,m.name]);
const live=()=>db.registry.filter(p=>p.mode==='live');
const registry=code=>db.registry.find(p=>p.code===code);
const pname=c=>registry(c)?.name||c||'기타';
const projectOpts=(all=false)=>[...all?[['','전체 프로젝트']]:[],...live().map(x=>[x.code,x.name])];
const proj=c=>`<span class="project p${(registry(c)?.id??0)%3}">${esc(pname(c))}</span>`;
const av=i=>`<span aria-hidden="true" class="avatar a${(+i||0)%3}">${esc(personName(i).slice(0,1))}</span>`;
const route=(key,params={})=>{
 let query=new URLSearchParams();for(let [k,v] of Object.entries(params))if(v!==undefined&&v!==null&&v!=='')query.set(k,String(v));
 return '#'+key+(query.size?'?'+query:'')
};
function urlFor(key,p={}){return location.href.split('#')[0]+route(key,p)}
// A rerender replaces the focused node. Keep the user's place for in-page actions.
function focusTarget(el,scroll=true){
 if(typeof el==='string')el=$(el);
 if(!el||!el.isConnected||el.disabled||!el.getClientRects().length)return false;
 if(!el.matches('button,input,textarea,select,a[href],summary,[tabindex]'))el.tabIndex=-1;
 el.focus({preventScroll:true});
 if(scroll)el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
 return document.activeElement===el
}
function keepFocusVisible(el){
 if(el===document.body||!el.isConnected||!el.closest('main, #panel')||el.id==='main')return;
 const modal=panel.contains(el),scroll=modal?panel:window;
 const head=modal?panel.querySelector('.modalHead'):$('.top');
 if(head?.contains(el))return;
 const box=el.getBoundingClientRect(),pad=6;
 const grid=el.parentElement?.closest('.dataWrap,.gantt,.plotWrap');
 if(grid&&box.width+2*pad<grid.clientWidth&&grid.scrollWidth>grid.clientWidth){
  const left=grid.getBoundingClientRect().left+grid.clientLeft+pad,right=left+grid.clientWidth-2*pad;
  if(box.left<left||box.right>right)grid.scrollBy({left:box.left<left?Math.floor(box.left-left):Math.ceil(box.right-right),behavior:'instant'})
 }
 let top=(head?.getBoundingClientRect().bottom||0)+pad;
 let bottom=(modal?panel.getBoundingClientRect().bottom:$('.mobile')?.getBoundingClientRect().top||innerHeight)-pad;
 const fixed=modal?$('#applyProposals>.row'):$('.saveRow');
 if(fixed&&!fixed.contains(el)&&getComputedStyle(fixed).position!=='static'){
  const f=fixed.getBoundingClientRect();
  if(f.left<box.right&&f.right>box.left&&f.bottom>box.top)bottom=Math.min(bottom,f.top-pad)
 }
 if(bottom<=top||box.height>bottom-top)return;
 const dy=box.top<top?Math.floor(box.top-top):box.bottom>bottom?Math.ceil(box.bottom-bottom):0;
 if(dy)scroll.scrollBy({top:dy,behavior:'instant'});
 if(!modal)placeNotice(el)
}
document.addEventListener('focusin',e=>{
 const el=e.target;keepFocusVisible(el);
 requestAnimationFrame(()=>{if(document.activeElement===el)keepFocusVisible(el)})
});
function focusBookmark(){
 const el=document.activeElement;
 if(!el||!el.closest('#app')||el.id==='main')return null;
 const scope=el.closest('nav.mobile')?'.mobile':el.closest('nav.rail')?'.rail':el.closest('header.top')?'.top':'#main';
 const selector=el.dataset.do?'[data-do="'+CSS.escape(el.dataset.do)+'"]':
 el.name?'[name="'+CSS.escape(el.name)+'"]'+(el.type==='checkbox'?'[value="'+CSS.escape(el.value)+'"]':''):
 el.type==='submit'&&el.form?.id?'#'+CSS.escape(el.form.id)+' [type=submit][value="'+CSS.escape(el.value)+'"]':'';
 return selector?scope+' '+selector:null
}
function labelRegions(root){
 for(const box of root.querySelectorAll('.dataWrap,.gantt,.plotWrap')){
  box.setAttribute('role','region');
  if(!box.hasAttribute('aria-label')){
   const wrap=box.closest('.proposal,.panel,details,.modalBody,main');
   const title=wrap?.querySelector('.check>span,h2,summary')?.textContent||'';
   const name=box.matches('.gantt')?inEnglish('계획과 실제 진행 타임라인','Plan and actual timeline'):
    box.matches('.boards')?'프로젝트별 일정표':box.matches('.fixedTable')?inEnglish('공식 일정표','Plans table'):
    title||Array.from(box.querySelectorAll('th')).slice(0,3).map(x=>x.textContent).join(', ');
   box.setAttribute('aria-label',name||inEnglish('데이터 표','Data table'))
  }
 }
}
function sizeRegions(){
 const mobile=$('.mobile');
 const nav=mobile?.offsetHeight||0;
 document.documentElement.style.setProperty('--nav-space',nav+'px');
 for(const box of $$('.dataWrap,.plotWrap,.gantt')){
  const x=box.scrollWidth>box.clientWidth+1;box.classList.toggle('scrollingGrid',x);
  if(x||box.scrollHeight>box.clientHeight+1)box.tabIndex=0;else box.removeAttribute('tabindex')
 }
}
let gridObserver;
function watchRegions(){
 gridObserver?.disconnect();
 if('ResizeObserver' in window){
  gridObserver??=new ResizeObserver(sizeRegions);
  for(const el of $$('.mobile,.plotWrap,.dataWrap,.gantt'))gridObserver.observe(el)
 }
 sizeRegions()
}
function guardExit(resume){
 if(typeof saveQADraft==='function'&&$('#qaWriter'))saveQADraft();
 if(s.guard?.()){
  const edit=$('#reviewLogForm'),back=edit?.contains(document.activeElement)?document.activeElement:edit?.elements.title;
  modal('저장하지 않은 변경 사항이 있습니다',stack(
   '<p>이동하면 지금 수정한 내용이 사라집니다.</p>',
   row(btn('close','계속 편집','soft','','autofocus'),mainBtn('agree','버리고 이동'))));
  s.onExit=()=>{s.agree=null;dismiss();if(back)focusTarget(back);return false};
  s.agree=()=>{s.guard=null;s.memberDraft=null;s.order=null;dismiss();resume()};
  return false
 }
 s.guard=null;s.memberDraft=null;s.order=null;return true
}
let flashTimer,lastViewer;
// Keep a live status message out of the way of the focused control.
function placeNotice(el){
 const n=$('#notice.on');
 if(!n||panel.open||!el?.closest('main')||el.id==='main')return;
 const r=el.getBoundingClientRect(),t=n.getBoundingClientRect();
 if(r.right<t.left||r.left>t.right)return;
 const header=($('.top')?.getBoundingClientRect().bottom||0)+12;
 const nav=$('.mobile')?.getBoundingClientRect().top;
 const base=(nav?nav-12:innerHeight-25)-n.offsetHeight;
 const above=r.bottom>base-6&&r.top>header+n.offsetHeight+6;
 n.classList.toggle('nearHeader',above)
}
function clearNotice(){clearTimeout(flashTimer);const n=$('#notice');n.classList.remove('on','nearHeader');n.textContent=''}
function flash(msg){
 const n=$('#notice');n.textContent=msg;n.classList.remove('nearHeader');n.classList.add('on');
 placeNotice(document.activeElement);clearTimeout(flashTimer);flashTimer=setTimeout(clearNotice,3300)
}
function dismiss(){if(panel.open)panel.close();panel.innerHTML='';panel.className='';panel.removeAttribute('aria-describedby');s.onExit=null}
function closeModal(){if(s.onExit&&!s.onExit())return;dismiss()}
function modal(title,body,wide=false){
 panel.className=wide?'wideDialog':'';
 panel.innerHTML=`<div class="modalHead"><h2 id="modal-title">${esc(title)}</h2>${ib('close',inEnglish('닫기','Close'),'x')}</div><div class="modalBody">${body}</div>`;
 s.onExit=null;panel.removeAttribute('aria-describedby');
 const alerts=[...panel.querySelectorAll('.modalBody .note.caution')];
 if(alerts.length&&panel.querySelector('[data-do="agree"]')){
  alerts.forEach((el,i)=>{el.id='modal-warning-'+i});
  panel.setAttribute('aria-describedby',alerts.map(el=>el.id).join(' '))
 }
 labelRegions(panel);
 if(!panel.open)panel.showModal();
 panel.scrollTop=0;watchRegions();
 const first=panel.querySelector('[autofocus]')||panel.querySelector('.modalHead button');
 first?.focus({preventScroll:true});
}
function ask(title,body,done,txt='확인',wide=false){s.agree=done;modal(title,body+row(cancel(),mainBtn('agree',txt)),wide)}
function errorMsg(e){
 const m=e?.message||String(e);if(!panel.open){flash(m);return}
 if(e?.planField&&showPlanError(e.planField,m))return;
 const actionBar=$('#applyProposals>.row');
 if(actionBar){
  let message=actionBar.querySelector('.error');
  if(!message){message=document.createElement('span');message.className='error';message.setAttribute('role','alert');actionBar.prepend(message)}
  message.textContent=m;return
 }
 let d=panel.querySelector('.error');if(!d){d=document.createElement('div');d.className='error';d.setAttribute('role','alert');panel.querySelector('.modalBody').append(d)}d.textContent=m;d.scrollIntoView({block:'nearest'})
}
function stamp(what,info='',type=tabs[view]){record(what,info,type);persist()}
function commit(what,info='',msg=what){stamp(what,info);render();if(msg)flash(msg)}
function replaceRoute(){history.replaceState(null,'',route(view,q))}
function go(k,params={},replace=false,move=true,force=false){
 if(k==='chat'&&can('chat0'))return showChat(params.id);
 if(!force&&!guardExit(()=>go(k,params,replace,move,true)))return false;
 if(!accessible(k)){flash('이 계정에 열람 권한이 없습니다.');return false}
 if(s.dock?.open&&k!==view)hideChat(false);
 view=k;q=Object.fromEntries(Object.entries(params).filter(([a,v])=>v!=null&&v!=='').map(([k,v])=>[k,String(v)]));
 const loc=route(k,q);if(location.hash!==loc)history[replace?'replaceState':'pushState'](null,'',loc);
 render(move);return true
}
function patch(obj,move=false,replace=true){return go(view,{...q,...obj},replace,move)}
function locate(){
 const requested=location.hash;
 if(!guardExit(()=>{history.replaceState(null,'',requested);locate()})){replaceRoute();return}
 const [k,query]=location.hash.slice(1).split('?');
 if(k==='qa'&&(!user()||user().pending||!user().active))s.returnQA=Object.fromEntries(new URLSearchParams(query));
 if(k==='sales'){const m=db.members.find(t=>t.role==='sales'&&t.active&&!t.pending);if(m)db.who=m.id;persist()}
 const openDock=k==='chat'&&can('chat0');
 if(s.dock?.open)hideChat(false);
 const desired=k==='sales'?'schedule':openDock?landing():k;
 if(user()?.active&&!user().pending){
   let ok=accessible(desired);view=ok?desired:landing();q=ok&&!openDock?Object.fromEntries(new URLSearchParams(query)):{};
   if(!ok&&k){replaceRoute();flash('해당 화면을 사용할 수 없어 기본 화면을 열었습니다.')}
 }else{view='login';q={}}
 render(true);if(openDock)showChat(new URLSearchParams(query).get('id')??undefined,false)
}
function render(top=false){
 dismiss();const bookmark=!top&&focusBookmark();s.guard=null;
 if(!user()?.active||user().pending)view='login';
 else if(!accessible(view)){view=landing();q={};replaceRoute()}
 const viewer=db.who+'|'+(uiEnglish()?'en':'ko');if(lastViewer&&lastViewer!==viewer)clearNotice();lastViewer=viewer;
 const prevScroll=$('.rail')?.scrollTop||0;const main=shell();$('#app').innerHTML=main;if($('.rail'))$('.rail').scrollTop=prevScroll;document.title=(uiEnglish()?navEn[view]:tabs[view]||'가상 계정')+' | Jadebell Hub';
 labelRegions($('#app'));watchRegions();
 if(top){window.scrollTo(0,0);$('#main')?.focus({preventScroll:true});$('.rail .navitem[aria-current]')?.scrollIntoView({block:'nearest'})}
 else if(bookmark&&!panel.open)focusTarget(bookmark,false);
 if(previews[view])previews[view]();refreshDock();
}
function fdata(f){
 let out=Object.create(null);for(const [k,v] of new FormData(f))out[k]=typeof v==='string'?v.trim():v;
 for(const el of f.querySelectorAll('[required]'))if(!el.disabled&&!el.value.trim()){
  if(f.id==='planForm')requirePlan(false,el.name,el.name==='title'?'계획 이름을 입력하세요.':'필수 항목을 입력하세요.');
  el.focus();throw Error('필수 항목을 확인하세요.')
 }
 return out
}
function download(name,body,mime='text/plain;charset=utf-8'){
 const a=document.createElement('a');const url=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type:mime}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function historyBox(rows,emptyText='아직 기록이 없습니다.'){
 return rows.length?rows.map(h=>`<article class="history"><b>${esc(h.what)}</b>${meta([h.time,h.name,h.type].filter(Boolean).join(' · '))}<p class="pre">${esc(h.info)}</p></article>`).join(''):empty(emptyText)
}
function insertTool(k,insert){
 const el=$('[name="'+k+'"]');if(!el)return;const p=el.selectionStart||0,at=el.value.lastIndexOf('\n',Math.max(0,p-1))+1;
 const before=el.value.slice(0,at);el.value=before+insert+el.value.slice(at).replace(/^#{1,3} /,'');el.focus();el.setSelectionRange(p+insert.length,p+insert.length);el.dispatchEvent(new Event('input',{bubbles:true}))
}
function richField(k,title,v='',attrs='required'){
 return `<div class="richField"><div class="row">${['본문','제목 1','제목 2','제목 3'].map((x,i)=>soft('markup:'+k+':'+i,x)).join('')}${link('previewText:'+k,'미리보기')}</div>${field(k,title,v,'area',attrs)}<div class="docText" id="preview-${k}" hidden></div></div>`
}
Object.assign(actions,{close:closeModal,agree:()=>{const fn=s.agree;s.agree=null;try{return fn?.()}catch(e){s.agree=fn;throw e}},go:k=>go(k),markup:(k,n)=>insertTool(k,n==='0'?'':'#'.repeat(+n)+' '),previewText:k=>{const el=$('#preview-'+k);el.innerHTML=rich($('[name="'+k+'"]').value);el.hidden=!el.hidden}});

function inferredProject(text){
 const candidates=live().filter(p=>unique([p.code,p.name,...(p.labels||[])]).some(k=>k&&fits(text,k)));
 if(candidates.length)return candidates.length===1?candidates[0].code:'';
 const phrases={Atlas:/점검|부서|내보내|내려받|12건|18건|inspection|export/i,Canopy:/거래처|고객사|주문|내부 메모|client|orders?/i,Harbor:/문서|색인|본문|indexing|document/i};
 const hits=live().filter(p=>Object.hasOwn(phrases,p.code)&&phrases[p.code].test(text));
 return hits.length===1?hits[0].code:''
}
