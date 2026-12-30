'use strict';
const planEn={blocked:'Blocked',doing:'In progress',todo:'Planned',done:'Complete',late:'Overdue',program:'Planning',develop:'Development',test:'Testing',release:'Release'};
const planKo={...label,program:'기획',develop:'개발',test:'테스트',release:'배포'};
const stages=['program','develop','test','release'],planStates=['todo','doing','blocked','done'];
const planText=k=>inEnglish(planKo[k],planEn[k])||k;
const canSeePlan=p=>!!p&&!p.deleted&&can('schedule0')&&(!salesOnly()||p.shared);
const latePlan=p=>p.end!=null&&p.end<db.bizDay&&p.status!=='done';
const priorityPlan=p=>p.status==='blocked'?0:latePlan(p)?1:p.status==='doing'?2:p.status==='todo'?3:4;
const planBadge=p=>row(badge(p.status,planText(p.status)),latePlan(p)?badge('late',planText('late')):'');
const planTitle=p=>uiEnglish()?p.en||p.title:p.title;
const actualPeriod=p=>p.actualStart==null&&p.actualEnd==null?'—':
 p.actualEnd==null?inEnglish(fmt(p.actualStart)+' 시작','Started '+fmt(p.actualStart)):
 p.actualStart==null?inEnglish(fmt(p.actualEnd)+' 종료','Ended '+fmt(p.actualEnd)):dates(p.actualStart,p.actualEnd);
const salesScope=()=>inEnglish('영업팀은 공개된 일정의 담당자, 실제 진행, 설명과 막힌 이유를 볼 수 있습니다. 변경 메모와 Git 근거는 영업팀에 표시하지 않습니다.','Sales can see the assignee, actual progress, description and blockers. Change notes and Git evidence are hidden.');
const planDesc=p=>uiEnglish()?p.noteEn||p.note:p.note;
const currentPlans=()=>db.plans.filter(canSeePlan);
const proposedPlans=()=>db.proposals.filter(t=>t.status==='wait');
const planCode=(project,others=[])=>{
 const stem=project.slice(0,3).toUpperCase()+'-';let i=1;
 while(db.plans.concat(others).some(x=>x.project===project&&norm(x.code)===norm(stem+String(i).padStart(3,'0'))))i++;
 return stem+String(i).padStart(3,'0')
};
function makePlan(project=live()[0]?.code,values={}){
 return {id:null,project,person:db.who,code:planCode(project),status:'todo',stage:'develop',start:db.bizDay,end:db.bizDay+3,actualStart:null,actualEnd:null,progress:0,rank:null,shared:false,title:'',en:'',note:'',noteEn:'',blocker:'',blockerEn:'',memo:'',rev:0,...values}
}
function addProposal(before,after,origin,opts={}){
 const id=uid(),x={id,kind:before?'update':'create',plan:before?.id??null,rev:before?.rev??null,before:copy(before),after:copy(after),origin,actor:db.who,status:'wait',time:dateStamp(),...opts};
 db.proposals.unshift(x);return x
}
initializers.push(()=>{
 const desc=['Recheck the file count for the selected department.','Verified what each customer can read.','Title search is complete. Full text is under review.','Verified manager and standard accounts.','Reviewing included documents.','Walkthrough for the customer team.','Review inspection results with Sales.'];
 db.plans.forEach((p,i)=>Object.assign(p,{code:p.project.slice(0,3).toUpperCase()+'-'+String(i+1).padStart(3,'0'),stage:['test','release','develop','test','test','release','test'][i],rank:[1,1,1,2,2,null,3][i],noteEn:desc[i],blocker:i?'':'목록 12건 · 파일 18건',blockerEn:i?'':'12 rows on screen, 18 in the file',memo:''}));
 for(let [p,title,en,day,person,shared] of [['Atlas','점검 결과 표기 확인','Check result labels',16,1,false],['Atlas','인수 안내 작성','Write the handover guide',18,1,false],['Harbor','본문 색인 확인','Check text indexing',21,3,true],['Canopy','거래처 사용 교육','Client training',22,2,true]]){
 db.plans.push(makePlan(p,{id:uid(),title,en,start:day,end:day+2,person,shared}))
 }
 db.planLinks=[{before:0,after:6},{before:1,after:5}];
 db.milestones=[{plan:0,deadline:15,name:'현장 검수 준비 완료'},{plan:2,deadline:17,name:'검색 시연 준비 완료'}];
 for(let [id,end,why] of [[0,16,'부서 조건 확인 후 재시험'],[2,18,'본문 색인 점검 시간 반영']]){
  const p=by(db.plans,id);addProposal(p,{...p,end,memo:why},'회의 검토')
 }
 addProposal(null,makePlan('Canopy',{title:'고객사 안내문 정리',en:'Prepare customer guide',person:2,start:21,end:22,memo:'교육 전 문구 확인'}),'담당자 제안')
});
const scheduleList=k=>String(q[k]||'').split(',').filter(Boolean);
function manyFilter(k,title,items){
 const set=scheduleList(k),count=items.filter(([v])=>set.includes(String(v))).length;
 return `<details class="multi" data-group="${k}"><summary><span>${esc(title)}</span><strong>${count?' · '+count:''}</strong>${ico('chevron',16)}</summary><div>${k==='assignee'?field('filterPeople',inEnglish('담당자 찾기','Find assignee'),'','search','data-list="assignees"'):''}<label class="check multiAll"><input type="checkbox" data-all="${k}" ${count&&count===items.length?'checked':''}><span>${inEnglish('전체 선택','Select all')}</span></label><div id="${k==='assignee'?'assignees':k+'-items'}">${items.map(([key,t])=>check(k,t,set.includes(String(key)),'value="'+esc(key)+'"')).join('')}</div>${link('unselect:'+k,inEnglish('선택 해제','Clear selection'))}</div></details>`
}
function syncMulti(group,value){
 if(!group)return;
 const inputs=[...group.querySelectorAll('input[type="checkbox"][name]')],master=group.querySelector('[data-all]');
 if(value!=null)inputs.forEach(x=>x.checked=value);
 const count=inputs.filter(x=>x.checked).length;
 master.indeterminate=!!count&&count<inputs.length;master.checked=!!count&&count===inputs.length;master.disabled=inputs.length===0;
 group.querySelector('summary strong').textContent=count?' · '+count:''
}
document.addEventListener('change',e=>{
 if(!e.target.matches('.multi input[type=checkbox]'))return;
 syncMulti(e.target.closest('.multi'),e.target.hasAttribute('data-all')?e.target.checked:null)
});
document.addEventListener('click',e=>{
 for(let f of $$('.multi[open]'))if(!f.contains(e.target))f.open=false
});
document.addEventListener('keydown',e=>{
 const f=e.target.closest('.multi[open]');if(e.key==='Escape'&&f){f.open=false;f.querySelector('summary').focus()}
});
document.addEventListener('toggle',e=>{
 if(e.target.open&&e.target.matches('.multi'))syncMulti(e.target)
},true);
function planProjectTabs(pairs){
 const active=scheduleList('project'),all=inEnglish('전체 프로젝트','All projects');
 return `<div class="projectNav" role="group" aria-label="${all}">${[['',all],...pairs].map(([code,title])=>{
 const selected=code?active.includes(code):!active.length;
 return btn('trackProject'+(code?':'+registry(code).id:''),esc(title),selected?'selected':'','',`aria-pressed="${selected}"`)
 }).join('')}</div>`
}
function scheduleMatch(p){
 let pr=scheduleList('project'),st=scheduleList('states'),people=scheduleList('assignee');
 return (!pr.length||pr.includes(p.project))&&(!st.length||st.includes(p.status)||st.includes('late')&&latePlan(p))&&(!people.length||people.includes(String(p.person??'unassigned')))&&(!q.text||fits([p.code,pname(p.project),p.title,p.en,p.note,p.noteEn,personName(p.person),personLabel(p.person),p.blocker].join(' '),q.text))
}
function spanChoice(){
 return ['14','1m','3m','6m','all'].includes(q.span)?q.span:['56','84'].includes(q.span)?'3m':'1m'
}
function monthShift(day,amount){
 const d=new Date(dayIso(day)+'T00:00:00Z'),date=d.getUTCDate();
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+amount);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 d.setUTCDate(Math.min(date,last));return dayNum(d.toISOString().slice(0,10))
}
const clampDate=n=>Math.max(dayNum('2025-01-01'),Math.min(dayNum('2028-12-31'),n));
function scheduleRange(list){
 const n=Number(q.anchor),a=Number.isInteger(n)&&clampDate(n)===n?n:7,k=spanChoice();
 if(k==='all'){
  const ticks=list.flatMap(p=>[p.start,p.end,p.actualStart,p.actualEnd]).filter(Number.isFinite);
  return {start:Math.min(db.bizDay,...ticks),end:Math.max(db.bizDay,...ticks)}
 }
 return {start:a,end:clampDate(k==='14'?a+13:monthShift(a,parseInt(k,10))-1)}
}
function inRange(p,r){
 const starts=[p.start,p.actualStart].filter(Number.isFinite),ends=[p.end,p.actualEnd,p.actualStart!=null&&p.actualEnd==null?db.bizDay:null].filter(Number.isFinite);
 return (!starts.length||Math.min(...starts)<=r.end)&&(!ends.length||Math.max(...ends)>=r.start)
}
function periodBars(p,r){
 const t=inEnglish,days=r.end-r.start+1;
 function rect(a,b,cls,ct){
  if(a==null||b==null||b<r.start||a>r.end)return '';
  let start=Math.max(a,r.start),end=Math.min(b,r.end);
  return `<span class="duration ${cls}" style="left:${100*(start-r.start)/days}%;width:${(end-start+1)*100/days}%" title="${ct} · ${dates(a,b)}"><span class="sr">${ct} ${dates(a,b)}</span></span>`
 }
 return rect(p.start,p.end,'target',t('계획','Plan'))+rect(p.actualStart,p.actualEnd??db.bizDay,'actual '+p.status,t('실제','Actual'))
}
function scheduleTimeline(xs,r){
 const t=inEnglish,days=r.end-r.start+1,step=days<=30?1:days<95?3:Math.ceil(days/21),width=Math.max(550,Math.ceil(days/step)*41);
 const top=Array.from({length:Math.ceil(days/step)},(_,i)=>`<span>${fmt(r.start+i*step)}</span>`).join('');
 let now=(db.bizDay-r.start+.5)/days;
 return pad(stack(row(`<span class="timelineKey"><i></i>${t('계획','Plan')}<i></i>${t('실제 진행','Actual')}</span>`,badge('blocked',t('막힘','Blocked')),meta(t('실제 시작일이 없으면 진행 막대가 비어 있습니다.','No actual bar until a start is recorded.'))),
 `<div class="gantt" tabindex="0"><div style="--dw:${width}px;--step:${step/days*100}%;--now:${now<0||now>1?-5:now*100}%"><div class="lane"><b>${t('계획 이름','Plan')}</b><div class="axis">${top}</div></div>${xs.map(p=>`<button class="lane" data-do="plan:${p.id}"><span>${esc(planTitle(p))}${meta(pname(p.project)+' · '+p.progress+'%')}</span><span class="track">${periodBars(p,r)}</span></button>`).join('')}</div></div>`,
 '<div class="mobileTimeline">'+fold(t('목록으로 펼쳐 보기 · ','Expand as list · ')+xs.length,xs.map(p=>tile('plan:'+p.id,planTitle(p),pname(p.project)+' · '+period(p)+' · '+p.progress+'%',planBadge(p))).join(''))+'</div>'))
}
function scheduleGrid(list){
 let t=inEnglish;
 return table([t('프로젝트','Project'),t('코드','Code'),t('계획 이름','Plan'),t('순위','Rank'),t('상태','Status'),t('단계','Phase'),t('담당자','Assignee'),t('계획일','Planned'),t('실제 진행','Actual'),t('진행률','Progress'),...salesOnly()?[]:[t('영업팀','Sales')],...can('schedule1')?[t('편집','Edit')]:[]],list.map(p=>[
 proj(p.project),esc(p.code),link('plan:'+p.id,esc(planTitle(p))),p.rank??'—',planBadge(p),planText(p.stage),p.person==null?t('담당 미정','Unassigned'):esc(personLabel(p.person)),period(p),actualPeriod(p),p.progress+'%'+meter(p.progress),...salesOnly()?[]:[p.shared?t('표시','Visible'):t('비공개','Hidden')],...can('schedule1')?[soft('editPlan:'+p.id,t('수정','Edit'))]:[]
 ]),'fixedTable')
}
const planCompare=(x,y)=>live().findIndex(t=>t.code===x.project)-live().findIndex(t=>t.code===y.project)||(x.rank??Infinity)-(y.rank??Infinity)||x.start-y.start||x.id-y.id;
pages.schedule=()=>{
 const t=inEnglish,all=currentPlans(),list=all.filter(scheduleMatch).sort(planCompare),r=scheduleRange(list),chosen=list.filter(x=>inRange(x,r)),isAll=q.span==='all',line=q.type==='time';
 let problems=chosen.filter(p=>p.status==='blocked'||latePlan(p)),selPr=projectOpts().filter(([c])=>!salesOnly()||all.some(p=>p.project===c));
 const names=activePeople().filter(m=>!salesOnly()||all.some(p=>p.person===m.id)).map(m=>[m.id,personLabel(m.id)]);
 if(all.some(p=>p.person==null))names.push(['unassigned',t('담당 미정','Unassigned')]);
 const filters=form('scheduleFilter',bar(row(manyFilter('project',t('프로젝트','Project'),selPr),manyFilter('states',t('상태','Status'),[...planStates,'late'].map(x=>[x,planText(x)])),manyFilter('assignee',t('담당자','Assignee'),names),`<input type="search" name="term" aria-label="${t('일정 검색','Search plans')}" placeholder="${t('일정 검색','Search plans')}" value="${esc(q.text)}" maxlength="100">`),row(soft('clearSchedule',t('필터 초기화','Clear filters')),submitBtn(t('적용','Apply')))));
 let has=can('schedule1')||can('schedule2');
 const listTools=bar(seg([['scheduleMode:list',t('일정표','Table')],['scheduleMode:time',t('타임라인','Timeline')]],line?'scheduleMode:time':'scheduleMode:list'),
 row(sel('span',t('조회 기간','Period'),[['all',t('전체 기간','All dates')],['6m',t('6개월','6 months')],['3m',t('3개월','3 months')],['1m',t('1개월','1 month')],['14',t('2주','2 weeks')]],spanChoice(),'timeSpan'),!isAll?row(soft('shift:-1','‹','','aria-label="'+t('이전 기간','Previous period')+'"'),dateBox('anchor',t('시작','From'),r.start,'data-watch="timeFrom"'),soft('shift:1','›','','aria-label="'+t('다음 기간','Next period')+'"')):'',meta(period(r))));
 const byProj=unique(chosen.map(p=>p.project)).map(code=>{
  let xs=chosen.filter(p=>p.project===code);
  return `<div>${proj(code)}<b>${xs.filter(x=>x.status==='done').length} / ${xs.length} ${t('완료','complete')}</b>${meta(t('지연 ','Overdue ')+xs.filter(latePlan).length+' · '+t('막힘 ','Blocked ')+xs.filter(x=>x.status==='blocked').length)}${meter(100*xs.filter(x=>x.status==='done').length/xs.length)}</div>`
 });
 return stack(heading(t('일정 조망','Schedule'),salesOnly()?t('영업팀에 공개된 일정만 읽을 수 있습니다. ','Read-only access to plans marked for Sales. ')+salesScope():has?t('계획한 기간과 실제 진행을 비교합니다.','Compare planned dates with actual work.'):t('읽기 전용 일정입니다.','Read-only access.'),row(langBar(),can('schedule2')?soft('proposalPage',t('변경안 ','Proposals ')+proposedPlans().length):'',can('schedule1')?mainBtn('editPlan',t('계획 추가','Add plan'),'plus'):'')),
 `<section class="panel filterPanel">${planProjectTabs(selPr)}${filters}${listTools}</section>`,
 byProj.length?grid(byProj,'projectStats'):'',
 problems.length?fold(t('지연·막힘 알림 ','Overdue or blocked · ')+problems.length,problems.map(p=>tile('plan:'+p.id,planTitle(p),planDesc(p),planBadge(p))).join(''),true):'',
 section(t('공식 일정','Plans')+' · '+chosen.length,chosen.length?(line?scheduleTimeline(chosen,r):scheduleGrid(chosen)):empty(t('이 조건에 맞는 일정이 없습니다.','No matching plans.')),meta(t('순위가 높은 계획부터 표시','Ordered by priority'))),
 can('schedule2')?fold(t('적용 및 폐기 이력','Proposal history'),historyBox(db.planHistory)):'')
};
submits.scheduleFilter=(_,v,form)=>{let f=new FormData(form);patch({project:f.getAll('project').join(','),states:f.getAll('states').join(','),assignee:f.getAll('assignee').join(','),text:f.get('term').trim()})};
Object.assign(watches,{timeSpan:el=>patch({span:el.value}),timeFrom:el=>{if(el.value)patch({anchor:dayNum(el.value)})}});
Object.assign(actions,{
 clearSchedule:()=>go('schedule',{type:q.type,lang:q.lang},true,false),
 unselect:k=>syncMulti($$('.multi').find(el=>el.dataset.group===k),false),
 trackProject:id=>patch({project:by(live(),id)?.code||''}),
 shift:k=>{const r=scheduleRange([]),span=spanChoice();patch({anchor:clampDate(span==='14'?r.start+14*num(k):monthShift(r.start,parseInt(span,10)*num(k)))})},scheduleMode:k=>patch({type:k})
});

function detailList(fields){
 return `<dl class="factsList">${fields.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${v??'—'}</dd></div>`).join('')}</dl>`
}
function scheduleImpact(v,batch=[]){
 if(!v||v.id==null||salesOnly())return '';
 const planned=id=>batch.find(p=>p.id===id)||by(db.plans,id);
 const dependencies=(db.planLinks||[]).filter(d=>d.before===v.id||d.after===v.id);
 const notes=[];
 for(const d of dependencies){
  const a=d.before===v.id?v:planned(d.before),b=d.after===v.id?v:planned(d.after);
  if(!canSeePlan(a)||!canSeePlan(b)||a.end==null||b.start==null)continue;
  if(a.end>=b.start)notes.push('뒤따르는 일정과 기간이 겹칩니다. '+a.title+' 종료 '+fmt(a.end)+' · '+b.title+' 시작 '+fmt(b.start))
 }
 for(const m of db.milestones||[])if(m.plan===v.id&&v.end!=null&&v.end>m.deadline)notes.push('주요 기한을 넘깁니다. '+m.name+' '+fmt(m.deadline)+' · 계획 종료일 '+fmt(v.end));
 return notes.length?note('<b>일정 영향 확인</b>'+notes.map(t=>'<p>'+esc(t)+'</p>').join(''),'caution'):''
}
function planRelationships(v){
 const edges=(db.planLinks||[]).filter(d=>d.before===v.id||d.after===v.id),due=(db.milestones||[]).filter(m=>m.plan===v.id);
 const labels=edges.map(d=>{const prev=d.after===v.id,p=by(db.plans,prev?d.before:d.after);return canSeePlan(p)?tile('plan:'+p.id,(prev?'먼저 · ':'이후 · ')+p.title,period(p),planBadge(p)):''}).filter(Boolean);
 const summary=due.map(m=>row(badge('park','주요 기한 '+fmt(m.deadline)),esc(m.name)));
 return labels.length||summary.length?stack(...summary,...labels,scheduleImpact(v)):''
}
function removePlanLinks(p){
 db.planLinks=(db.planLinks||[]).filter(d=>d.before!==p.id&&d.after!==p.id);
 db.milestones=(db.milestones||[]).filter(m=>m.plan!==p.id);
 db.planHistory=db.planHistory.filter(h=>h.plan!==p.id);
 db.proposals=db.proposals.filter(v=>v.plan!==p.id&&v.appliedId!==p.id);
 for(const x of db.records)if(x.plan===p.id){x.plan=null;x.rev++}
 for(const x of db.features)if(x.plan===p.id)x.plan=null;
 p.person=null;p.blocker='';p.blockerEn=''
}
function planDetail(id){
 need('schedule0');let p=by(db.plans,id);yes(canSeePlan(p),inEnglish('조회할 수 없는 일정입니다.','Plan unavailable.'));
 const t=inEnglish,en=uiEnglish(),prop=db.planHistory.filter(h=>h.plan===p.id&&h.action!=='discard'),feature=db.features.find(f=>f.plan===p.id);
 modal(planTitle(p),stack(row(proj(p.project),badge('park',p.code),planBadge(p)),
 salesOnly()?note(t('영업팀은 읽기 전용입니다. ','Sales has read-only access. ')+salesScope()):'',
 detailList([[t('담당자','Assignee'),p.person==null?t('담당 미정','Unassigned'):esc(personLabel(p.person))],[t('단계','Phase'),planText(p.stage)],[t('계획 기간','Planned'),period(p)],[t('실제 진행','Actual'),actualPeriod(p)],[t('진행률','Progress'),p.progress+'%'+meter(p.progress)],[t('순위','Rank'),p.rank??'—'],[t('설명','Details'),esc(planDesc(p))||'—'],[t('막힌 이유','Blocker'),esc(en?p.blockerEn||p.blocker:p.blocker)||'—']]),
 latePlan(p)?note(t('계획 종료일이 지났지만 아직 완료되지 않았습니다.','The planned end date has passed. This item is unfinished.'),'caution'):'',
 !salesOnly()?stack(planRelationships(p),meta(t(p.shared?'영업팀에 표시':'영업팀에 비공개',p.shared?'Visible to Sales':'Hidden from Sales')),feature&&can('feature0')?link('toFeature:'+feature.id,t('기능 검증','Feature review'),'arrow'):'',
 prop.length?fold(t('변경 이력 · ','Edit history · ')+prop.length,prop.map(h=>tile('planHistory:'+h.id,h.what,h.time+' · '+h.name,ico('clock'))).join('')):'',row(can('schedule3')?soft('deletePlan:'+id,t('삭제','Delete')):'',can('schedule2')?soft('suggestPlan:'+id,t('수정안 작성','Propose update')):'',can('schedule1')?mainBtn('editPlan:'+id,t('계획 수정','Edit plan')):'')):''))
}
const compareKeys={project:'프로젝트',code:'계획 코드',title:'계획 이름',en:'영어 이름',stage:'단계',person:'담당자',rank:'순위',start:'계획 시작',end:'계획 종료',actualStart:'실제 시작',actualEnd:'실제 종료',status:'상태',progress:'진행률',blocker:'막힌 이유',blockerEn:'영어 사유',note:'설명',noteEn:'영어 설명',shared:'영업팀 표시',memo:'변경 메모'};
function planDiff(a,b){
 const val=(x,k)=>x==null||x[k]==null?'—':k==='person'?personName(x.person):['start','end','actualStart','actualEnd'].includes(k)?fmt(x[k]):['status','stage'].includes(k)?planText(x[k]):k==='shared'?x[k]?'표시':'비공개':x[k];
 if(!a&&b){
  const keys=Object.keys(compareKeys).filter(k=>b[k]!=null&&String(b[k]).trim()!=='');
  return table(['항목','계획 내용'],keys.map(k=>[compareKeys[k],esc(val(b,k))]))
 }
 return table(['항목','변경 전','변경 후'],Object.keys(compareKeys).filter(k=>a?.[k]!==b?.[k]).map(k=>[compareKeys[k],esc(val(a,k)),esc(val(b,k))]))
}
function planEdit(id,mode='direct',proposal=null){
 need('schedule0',mode==='direct'?'schedule1':'schedule2');
 let before=by(db.plans,id);yes(id==null||canSeePlan(before),'계획이 삭제되었습니다.');
 yes(live().length,'먼저 프로젝트를 등록하세요.');
 const p=proposal?.after||before||makePlan(live().find(p=>p.code===q.project)?.code||live()[0].code);
 s.plan={before:copy(before||null),mode,proposal:proposal?.id};
 const t=inEnglish;
 modal(proposal?'제안 값 조정':mode==='propose'?'일정 변경안 작성':before?'계획 수정':'계획 추가',
 form('planForm',stack(proposal?fold('원본과 제안 비교',planDiff(before,p),true):'',
 before?stack(row(proj(before.project),badge('park',before.code)),meta('등록된 프로젝트와 계획 코드는 고정됩니다.')):pair(combo('project','프로젝트',projectOpts(),p.project,'planProject'),`<div>${field('code','계획 코드',p.code,'text','required maxlength="30" data-code pattern="[A-Za-z0-9_\\-]+"')}${row(link('recommendCode','코드 추천'),'<small id="codeCheck" role="status"></small>')}</div>`),
 pair(field('title','계획 이름',p.title,'text','required maxlength="90"'),field('en','영어 이름 · 선택',p.en,'text','maxlength="100"')),
 pair(combo('stage','단계',stages.map(x=>[x,planKo[x]]),p.stage),field('rank','순위 · 1순위부터 표시',p.rank??'','number','min="1" max="9999"')),
 pair(field('whoFilter','담당자 찾기','','search','data-people placeholder="이름 검색"'),combo('person','담당자',[['','담당 미정'],...roster()],p.person??'')),
 pair(dateBox('start','계획 시작',p.start,''),dateBox('end','계획 종료',p.end,'')),pair(dateBox('actualStart','실제 시작',p.actualStart,''),dateBox('actualEnd','실제 종료',p.actualEnd,'')),
 pair(combo('status','상태',planStates.map(x=>[x,planKo[x]]),p.status,'planState'),field('progress','진행률 (%)',p.progress,'number','required min="0" max="100"')),
 field('blocker','막힌 이유',p.blocker,'text','maxlength="300"'),field('note','설명',p.note,'area','maxlength="1000"'),fold('영문 상세 · 비워 두면 가상 용어집으로 변환',stack(field('noteEn','영어 설명',p.noteEn,'area'),field('blockerEn','영어 사유',p.blockerEn))),
 field('memo','변경 메모',p.memo,'text','maxlength="250"'),check('shared','영업팀에 표시 · 읽기 전용',p.shared),
 meta(salesScope()),before?'':note('같은 프로젝트에서 이미 쓰고 있는 코드는 저장할 수 없습니다. 새 계획은 영업팀에 비공개로 시작합니다.')),
 mode==='direct'?'계획 저장':mode==='propose'?'변경안 등록':'제안 값 저장',cancel()),true);
 wirePlanErrors($('#planForm'));updateCode()
}
function updateCode(fresh=false){
 const el=$('#planForm');if(!el?.elements.code)return;
 const x=el.elements.project.value;if(fresh){clearPlanError(el);el.elements.code.value=planCode(x)}
 const val=el.elements.code.value.trim(),clash=codeTaken(x,val,s.plan.before?.id);
 $('#codeCheck').textContent=!val?'코드 필요':clash?'이미 사용 중 · 새 코드를 추천받으세요.':'사용 가능';
 $('#codeCheck').className=clash?'warnText':''
}
const codeTaken=(project,code,skip)=>db.plans.some(x=>!x.deleted&&x.project===project&&x.id!==skip&&norm(x.code)===norm(code));
// Keep validation beside the offending control, including browser constraint errors.
function clearPlanError(form){
 if(!form)return;
 for(const el of form.querySelectorAll('[aria-invalid="true"]')){
  el.removeAttribute('aria-invalid');
  if(el.getAttribute('aria-describedby')==='plan-issue')el.removeAttribute('aria-describedby')
 }
 form.querySelector('#plan-issue')?.remove();
 panel.querySelector('.modalBody > .error')?.remove();
 const code=form.querySelector('#codeCheck');if(code)code.hidden=false
}
function showPlanError(key,message){
 const form=$('#planForm'),el=form?.elements.namedItem(key);
 if(!el||!el.closest('label'))return false;
 clearPlanError(form);
 const label=el.closest('label');
 if(!label.parentElement.matches('.planField')){
  const wrap=document.createElement('div');wrap.className='planField';
  label.before(wrap);wrap.append(label)
 }
 const info=document.createElement('p');info.className='error planIssue';info.id='plan-issue';info.setAttribute('role','alert');
 label.after(info);info.textContent=message;
 el.setAttribute('aria-invalid','true');el.setAttribute('aria-describedby',info.id);
 if(key==='code')form.querySelector('#codeCheck').hidden=true;
 focusTarget(el);label.parentElement.scrollIntoView({block:'nearest',behavior:'instant'});return true
}
const planDateLabels={start:'계획 시작일',end:'계획 종료일',actualStart:'실제 시작일',actualEnd:'실제 종료일'};
const planDateMessage=key=>planDateLabels[key]+'은 2026-09-14처럼 입력하세요. 2025~2028년의 날짜만 사용할 수 있습니다.';
function wirePlanErrors(form){
 form.addEventListener('input',()=>clearPlanError(form));
 form.addEventListener('change',()=>clearPlanError(form));
 form.addEventListener('submit',()=>clearPlanError(form));
 form.addEventListener('invalid',e=>{
  e.preventDefault();
  const el=e.target;
  if(el!==form.querySelector(':invalid'))return;
  const msg={title:'계획 이름을 입력하세요.',code:el.validity.valueMissing?'계획 코드를 입력하세요.':'계획 코드에는 영문, 숫자, 밑줄과 하이픈만 사용할 수 있습니다.',progress:'진행률은 0에서 100 사이의 정수로 입력하세요.',rank:'순위는 1에서 9999 사이의 정수로 입력하세요.'};
  showPlanError(el.name,planDateLabels[el.name]?planDateMessage(el.name):msg[el.name]||el.validationMessage)
 },true)
}
function requirePlan(ok,key,message){
 if(!ok)throw Object.assign(new Error(message),{planField:key})
}
function validatePlan(p,before){
 yes(live().some(t=>t.code===p.project),'보관한 프로젝트입니다.');
 requirePlan(p.code,'code','계획 코드를 입력하세요.');
 requirePlan(!codeTaken(p.project,p.code,before?.id),'code','이미 사용 중인 코드입니다. 다른 코드를 입력하거나 코드 추천을 누르세요.');
 requirePlan(p.title,'title','계획 이름을 입력하세요.');
 requirePlan(p.start==null||p.end==null||p.end>=p.start,'end','계획 종료일이 시작일보다 빠릅니다. 시작일과 같거나 이후인 날짜를 선택하세요.');
 requirePlan(p.actualEnd==null||p.actualStart!=null,'actualStart','실제 종료일을 입력했다면 실제 시작일도 선택하세요.');
 requirePlan(p.actualEnd==null||p.actualEnd>=p.actualStart,'actualEnd','실제 종료일이 실제 시작일보다 빠릅니다.');
 requirePlan(p.progress>=0&&p.progress<=100,'progress','진행률은 0에서 100 사이로 입력하세요.');
 requirePlan(p.status!=='done'||p.progress===100,'progress','완료한 계획의 진행률은 100%여야 합니다.');
 requirePlan(p.person==null||activePeople().some(m=>m.id===p.person),'person','활성 담당자를 선택하세요.');
 if(before){let current=by(db.plans,before.id);yes(current&&!current.deleted&&current.rev===before.rev,'원본이 변경되었습니다. 최신 계획과 비교한 뒤 다시 시도하세요.')}
}
function planLog(before,p,title,memo,action='edit'){
 const item={id:uid(),name:personName(db.who),time:dateStamp(),plan:p?.id??before.id,before:copy(before),after:copy(p),info:memo||p?.title||before?.title,what:title,type:'일정',action,rev:p?.rev};
 db.planHistory.unshift(item);record(title,item.info,'일정');return item
}
function writePlan(before,next,title='계획 수정',action='edit'){
 const current=before?by(db.plans,before.id):null,after={...copy(next),id:current?.id??uid(),rev:(current?.rev||0)+1};
 if(current)Object.assign(current,after);else db.plans.push(after);
 const change=planLog(before,after,before?title:'새 계획 등록',after.title+(after.memo?' · '+after.memo:''),before?action:'new');change.fromProposal=title==='변경안 적용';return after
}
const translatorPairs=[['고객사','client'],['점검','inspection'],['결과','result'],['내보내기','export'],['작업','work'],['이력','history'],['열람','access'],['주문','order'],['검증','verification'],['부서','department'],['기능','feature'],['파일','file'],['기간','period'],['확인','check'],['본문','body'],['제목','title'],['준비','preparation'],['자료','data'],['공유','share'],['화면','view'],['교육','training'],['담당자','owner'],['수정','update'],['일정','plan'],['계획','plan'],['검색','search'],['완료','completed'],['지연','delayed'],['대기','pending'],['진행 중','in progress'],['개발','development'],['디자인','design'],['배포','release'],['테스트','test'],['새로운','new'],['신규','new'],['등록','registration'],['문서','document'],['오류','error'],['확정','confirmed'],['목록','list'],['버튼','button'],['보고서','report'],['작성','writing'],['표시','display'],['비교','comparison'],['가능','available'],['안내','guide'],['권한','access'],['인수','handover'],['필요','needed'],['리뷰','review'],['재검토','review again']];
function mockEnglish(v){
 let out=v||'';for(let [ko,en] of translatorPairs)out=out.replaceAll(ko,' '+en+' ');
 return out.trim().replace(/\s+/g,' ')
}
function enField(a,prev,key,en){
 if(a[key]!==prev?.[key]&&a[en]===prev?.[en])return mockEnglish(a[key]);
 return a[en]||mockEnglish(a[key])
}
submits.planForm=a=>{
 const {before,mode,proposal}=s.plan;need('schedule0',mode==='direct'?'schedule1':'schedule2');
 const pending=by(db.proposals,proposal),prev=pending?.after||before;
 // Some browser engines expose date controls as plain text.
 for(const key of Object.keys(planDateLabels))if(a[key])requirePlan(validDateInput(a[key]),key,planDateMessage(key));
 const p={...prev,code:before?.code??a.code,project:before?.project??a.project,title:a.title,en:enField(a,prev,'title','en'),stage:a.stage,status:a.status,person:a.person?+a.person:null,rank:a.rank?+a.rank:null,start:a.start?dayNum(a.start):null,end:a.end?dayNum(a.end):null,actualStart:a.actualStart?dayNum(a.actualStart):null,actualEnd:a.actualEnd?dayNum(a.actualEnd):null,progress:+a.progress,note:a.note,noteEn:enField(a,prev,'note','noteEn'),blocker:a.blocker,blockerEn:enField(a,prev,'blocker','blockerEn'),shared:!!a.shared,memo:a.memo};
 validatePlan(p,before);
 if(before)yes(Object.keys(compareKeys).some(k=>before[k]!==p[k]),'변경된 항목이 없습니다.');
 if(mode==='propose'){addProposal(before,p,'계획 상세');commit('변경안 등록',p.title);actions.proposalPage();return}
 if(pending){yes(pending.status==='wait','이미 처리한 제안입니다.');Object.assign(pending,{before,rev:before?.rev??null,after:p});commit('제안 값 저장',p.title);actions.proposalPage();return}
 let saved=writePlan(before,p);persist();render();planDetail(saved.id)
};
Object.assign(watches,{
 planProject:()=>updateCode(true),planState:el=>{if(el.value==='done')el.form.elements.progress.value='100'}
});
Object.assign(actions,{
 plan:planDetail,editPlan:id=>planEdit(id),recommendCode:()=>updateCode(true),suggestPlan:id=>planEdit(id,'propose'),
 deletePlan:id=>{
  need('schedule0','schedule3');let x=copy(by(db.plans,id));yes(canSeePlan(x),'없는 계획입니다.');
  ask('공식 계획 삭제',stack(`<h3>${esc(x.title)}</h3>`,note('연결된 담당자, 선후 관계, 변경안과 수정 이력도 지워집니다. 삭제 사실은 감사 기록에 남으며 되돌릴 수 없습니다.','caution')),()=>{
   let p=by(db.plans,id);yes(!p.deleted&&p.rev===x.rev,'최신 계획과 일치하지 않습니다.');p.deleted=true;p.rev++;removePlanLinks(p);record('계획 삭제',p.code+' · '+p.title,'일정');persist();render();flash('계획을 삭제했습니다.')
  },'삭제')
 },
 planHistory:id=>{
  need('schedule0');let h=by(db.planHistory,id),p=by(db.plans,h.plan);yes(!salesOnly()&&canSeePlan(p),'이력을 열 수 없습니다.');
  const undo=can(h.fromProposal?'schedule2':'schedule1')&&h.action==='edit'&&p.rev===h.rev;
  modal(h.what,stack(meta(h.time+' · '+h.name),planDiff(h.before,h.after),h.after?.memo?note('변경 메모 · '+esc(h.after.memo)):'',undo?soft('undoPlan:'+h.id,'이 수정 되돌리기','reset'):meta('권한이 있는 최신 수정만 되돌릴 수 있습니다.')),true)
 },
 undoPlan:id=>{
  const h=by(db.planHistory,id);yes(h,'수정 이력이 없습니다.');need('schedule0',h.fromProposal?'schedule2':'schedule1');const p=by(db.plans,h.plan);yes(h.action==='edit'&&p.rev===h.rev&&!p.deleted,'더 최근 변경이 있습니다.');
  validatePlan(h.before,h.after);
  ask('수정 되돌리기',planDiff(h.after,h.before),()=>{validatePlan(h.before,h.after);writePlan(h.after,h.before,'수정 되돌림','undo');persist();render();planDetail(p.id)},'되돌리기')
 }
});

function proposalList(){
 need('schedule0','schedule2');
 const xs=proposedPlans();
 const rows=xs.map(p=>{
  let current=p.before&&by(db.plans,p.plan),clash=p.before&&(!current||current.deleted||p.rev!==current.rev);
  const subject=pname(p.after.project)+' '+p.after.title,adjust=clash?'최신 원본과 조정':'값 조정';
  return `<article class="proposal">${bar(row(check('proposal',p.after.title,false,'value="'+p.id+'"'),badge(p.kind==='create'?'ok':'doing',p.kind==='create'?'신규':'수정'),proj(p.after.project)),row(soft('adjustProp:'+p.id,adjust,'',actionName(subject,adjust)),link('discardProp:'+p.id,'폐기','',actionName(subject,'폐기'))))}${meta(p.time+' · '+personName(p.actor)+' · '+p.origin)}${clash?note('공식 계획이 바뀌었습니다. 조정 전에는 선택 전체가 반영되지 않습니다.','caution'):''}${scheduleImpact(p.after)}${planDiff(p.before,p.after)}${current&&clash&&!current.deleted?fold('현재 원본과 비교',planDiff(current,p.after)):''}</article>`
 });
 modal('일정 변경안 '+xs.length+'건',xs.length?form('applyProposals',stack(note('선택한 변경안의 코드가 중복되거나 원본이 바뀌었으면 한 건도 적용하지 않습니다.'),row(link('chooseProps','전체 선택 / 해제'),soft('newSuggest','신규 계획 제안')),rows.join('')),'선택한 변경안 적용',cancel()):stack(empty('대기 중인 변경안이 없습니다.'),soft('newSuggest','신규 계획 제안')),true)
}
document.addEventListener('change',e=>{
 if(e.target.matches('#applyProposals [name=proposal]'))$('#applyProposals .error')?.remove()
});
function checkProposals(ids){
 need('schedule0','schedule2');
 let seen=new Set(),codes=new Set();
 let list=ids.map(id=>by(db.proposals,id));
 yes(list.length,'변경안을 먼저 선택하세요.');
 for(let v of list){
  yes(v?.status==='wait','이미 처리한 변경안입니다.');validatePlan(v.after,v.before);
  if(v.before){yes(!seen.has(v.before.id),'같은 계획을 여러 번 수정할 수 없습니다.');seen.add(v.before.id)}
  const key=norm(v.after.project+'|'+v.after.code);yes(!codes.has(key),'선택한 변경안에 중복 코드가 있습니다.');codes.add(key)
 }
 return list
}
submits.applyProposals=(a,k,el)=>{
 let ids=new FormData(el).getAll('proposal');const xs=checkProposals(ids);
 ask('변경안 '+xs.length+'건 적용',stack(...xs.map(p=>stack(row(proj(p.after.project),esc(p.after.title),meta(period(p.after))),scheduleImpact(p.after,xs.map(x=>x.after))))),()=>{
  for(let p of checkProposals(ids)){
   let newPlan=writePlan(p.before,p.after,'변경안 적용');p.status='yes';p.appliedId=newPlan.id;
   if(p.record!=null){let r=by(db.records,p.record);if(r)r.plan=newPlan.id}
  }
  const left=proposedPlans().length;
  commit('일정 변경안 적용',ids.join(', '),'변경안 '+xs.length+'건을 적용했습니다. 남은 변경안 '+left+'건.');
  const trigger=(!dock.hidden&&dock.querySelector('[data-do="proposalPage"]'))||$('main [data-do="proposalPage"]');
  if(trigger)focusTarget(trigger);else focusTarget('#main h1')
 },'확인하고 적용')
};
Object.assign(actions,{
 proposalPage:proposalList,newSuggest:()=>planEdit(undefined,'propose'),
 chooseProps:()=>{let els=$$('#applyProposals [name=proposal]'),on=!els.every(x=>x.checked);els.forEach(x=>x.checked=on);$('#applyProposals .error')?.remove()},
 adjustProp:id=>{need('schedule2');let v=by(db.proposals,id);yes(v?.status==='wait','대기 중인 변경안이 아닙니다.');planEdit(v.plan,'proposal',v)},
 discardProp:id=>{
  need('schedule2');let v=by(db.proposals,id);yes(v.status==='wait','이미 처리한 변경안입니다.');
  ask('변경안 폐기',planDiff(v.before,v.after),()=>{v.status='no';planLog(v.before,v.after,'변경안 폐기',v.after.title,'discard');persist();render();proposalList()},'폐기')
 }
});
