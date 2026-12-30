'use strict';
const recordTypes=['결정','이슈','요구사항','일정 변경','위험','할 일'];
const recFields={'결정':'결정 근거','이슈':'영향 범위','요구사항':'완료 조건','일정 변경':'변경 이유','위험':'대응 방안','할 일':'담당자'};
const recLabel=r=>r.type==='결정'&&r.title?r.title:r.body;
const eligibleKB=()=>can('knowledge0')&&user().role==='developer';
const recSource=(x,raw,actor=db.who)=>({id:uid(),actor,origin:'가상 기록',source:'직접 입력',sourceId:'src'+db.serial,raw:raw||x.body,time:dateStamp(),status:'wait',closed:false,reason:'',title:'',rev:1,history:[],priority:x.type==='위험'?'high':'normal',extra:'',person:null,...x});
function newCandidate(x){let r=recSource(x,x.raw,x.actor);db.records.unshift(r);return r}
initializers.push(()=>{
 db.records=db.records.map(r=>{
  const m=by(db.meetings,r.meeting);
  return recSource({...r,origin:'회의록',meeting:m.id,source:m.title,project:m.project,revision:m.rev,sourceId:'meeting-'+m.id,person:r.type==='할 일'?1:null,extra:['조회 화면과 같은 기준 적용','','담당자에게 검수 전 알리기','고객사 계정에서 노출되지 않음'][r.id],title:r.id===0?'점검 파일의 표시 기준':'',time:dayIso(m.day)+' 16:20'},m.body)
 });
 let item=newCandidate({type:'이슈',project:'Atlas',source:'파일 결과 검수',origin:'테스트 기록',sourceId:'qa-0',raw:'목록 12건, 내려받은 파일 18건. 부서 필터를 확인합니다.',body:'부서별 목록 수와 파일 건수가 다릅니다.',extra:'점검 결과 파일',priority:'high',status:'yes',test:0});item.title='부서별 건수 불일치';
 newCandidate({type:'결정',project:'Atlas',source:'점검 방식 논의',origin:'Teams',sourceId:'team-1',raw:'파일에 표시되는 항목은 전체 목록을 기준으로 정합시다.',body:'파일에 표시되는 항목은 전체 목록을 기준으로 정합니다.',extra:'검수 기준 재확인',priority:'high'});
 db.kb=[['용어','점검 결과','현장에서 확인한 항목의 상태와 담당자를 모은 기록입니다.'],['절차','검수 자료 대조','담당 부서를 선택하고 파일과 화면의 건수를 대조합니다.']].map(([type,title,body],i)=>recSource({type,title,body,knowledge:true,project:'Atlas',source:'업무 용어 정리',origin:'기존 지식 후보',sourceId:'kb-'+i,extra:'가상 용어집'},body))
});
const approvedRecords=()=>db.records.filter(r=>r.status==='yes');
const getCandidate=i=>by(db.records,i)||(eligibleKB()?by(db.kb,i):null);
const recKey=x=>norm(x.body).replace(/[\s.。!?]/g,'');
function similarText(a,b){
 let chunks=x=>new Set(Array.from({length:Math.max(0,x.length-1)},(_,i)=>x.slice(i,i+2)));
 let x=chunks(a),y=chunks(b),n=[...x].filter(z=>y.has(z)).length;
 return 2*n/Math.max(1,x.size+y.size)
}
function recConflicts(v){
 return (v.knowledge?db.kb:db.records).filter(x=>x.id!==v.id&&x.status==='yes'&&v.project===x.project&&x.type===v.type).map(x=>{
  const same=recKey(x)===recKey(v),similarity=similarText(recKey(x),recKey(v)),neg=/않|제외|금지|불가|전체|모든/;
  let status=same?'동일':neg.test(x.body)!==neg.test(v.body)?'충돌 가능':/\d/.test(x.body+v.body)&&x.body.match(/\d+/g)?.join()!==v.body.match(/\d+/g)?.join()?'수치 변경':'유사';
  return {x,same,similarity,status}
 }).filter(k=>k.same||k.similarity>.32).sort((a,b)=>b.similarity-a.similarity)
}
function recConflictHtml(rows){
 if(!rows.length)return meta('같은 프로젝트와 유형에 일치하는 확정 기록이 없습니다.');
 return note(stack(...rows.map(({x,status,same})=>row(badge(same?'no':'hold',status),esc(x.body))),rows.some(x=>x.same)?'같은 프로젝트와 유형의 동일한 확정 기록은 중복 승인할 수 없습니다.':'서로 다른 사안인지 확인한 뒤 승인하세요.'),'caution')
}
function recOrigin(x){
 let m=by(db.meetings,x.meeting),allow=!m||can('meetings0');
 return fold('출처 · '+x.origin+' / '+x.source,stack(meta((x.revision?'원문 v'+x.revision+' · ':'')+x.time),allow?rich(x.raw):meta('원문 열람 권한이 없습니다.'),allow&&m&&!m.removed?link('openMeeting:'+m.id,'회의록 열기','arrow'):'',x.test!=null&&can('qa0')?link('qaCase:'+x.test,'테스트 열기','arrow'):''),true)
}
function extraField(type,x){
 return type==='할 일'?combo('person','담당자',[['','담당자 선택'],...roster()],x.person):field('extra',recFields[type]||'설명',x.type===type?x.extra:'','text','maxlength="350"')
}
function candidatePanel(x){
 let allow=x.knowledge?can('knowledge1'):can('inbox1'),edit=x.status==='wait'&&allow;
 s.candidate={id:x.id,rev:x.rev};
 return section(esc(x.type)+' 검토',pad(stack(row(proj(x.project||'미지정'),badge(x.priority==='high'?'no':'ready',x.priority==='high'?'높은 위험':'일반'),badge(x.status)),meta('승인 후 저장 위치 · '+(x.knowledge?'사내 지식 검색':'확정 기록 / '+x.type)),recOrigin(x),
 edit?form('candidateForm',stack(pair(combo('type','분류',x.knowledge?['용어','절차','규칙']:recordTypes,x.type,'recType'),combo('project','프로젝트',[['','미지정'],...projectOpts()],x.project,'recDraft')),
 field('title',x.knowledge?'지식 제목':'결정 제목 · 비워 두면 본문 표시',x.title||'','text','maxlength="120"'),field('body','내용',x.body,'area','maxlength="2600" data-watch="recDraft"'),
 `<div id="recExtra">${extraField(x.type,x)}</div><div id="recCheck">${recConflictHtml(recConflicts(x))}</div>`,
 row(submitBtn('수정 저장','edit','soft'),soft('rejectRec:'+x.id,'반려'),submitBtn('검토 후 승인','yes')))):
 stack('<h3>'+esc(x.title||x.type)+'</h3>',rich(x.body),meta(x.extra||''),x.reason?note('반려 사유 · '+esc(x.reason)):'',x.status==='yes'&&can('saved0')&&!x.knowledge?link('savedItem:'+x.id,'확정 기록으로 이동','arrow'):''),
 fold('처리 이력',historyBox(x.history)))),badge('park','v'+x.rev))
}
pages.inbox=()=>{
 let kb=q.kind==='kb'&&eligibleKB(),src=kb?db.kb:db.records;
 let items=src.filter(x=>(!q.project||x.project===q.project)&&(!q.high||x.priority==='high')&&(q.state==='all'||x.status===(q.state||'wait'))&&(!q.type||x.type===q.type));
 let r=by(items,q.id)||items[0];
 const groups=unique(items.map(x=>x.sourceId)).map(k=>{
  const same=items.filter(x=>x.sourceId===k);
  return `<div class="sourceGroup">${pad(row(meta(same[0].origin+' · '+same[0].source),badge('park',same.length+'건')))}${same.map(x=>tile('candidate:'+x.id,recLabel(x),pname(x.project)+' · '+x.type,x.priority==='high'&&x.status==='wait'?badge('no','고위험'):badge(x.status),x===r)).join('')}</div>`
 });
 return stack(heading('AI 기록 검토','같은 근거에서 나온 제안을 모아 검토합니다. 승인해야 정식 기록으로 남습니다.',eligibleKB()?seg([['recKind:work','업무 후보'],['recKind:kb','지식 후보']],'recKind:'+(kb?'kb':'work')):''),
 kb?note('개발 운영 역할에만 공개된 기존 지식 후보입니다. 승인한 지식만 업무 검색에 포함합니다.'):'',
 `<div class="panel filterPanel">${form('recFilter',bar(row(sel('project','프로젝트',projectOpts(true),q.project),sel('type','유형',[['','전체 유형'],...kb?['용어','절차','규칙']:recordTypes],q.type),sel('state','상태',[['wait','대기'],['yes','승인'],['no','반려'],['all','전체']],q.state),check('high','고위험만',!!q.high)),submitBtn('조회')))}</div>`,
 split(section('후보 '+items.length+'건',groups.join('')||empty()),r?candidatePanel(r):empty('검토할 후보가 없습니다.')))
};
function recordEditAccess(id,rev){
 need('inbox0');let x=getCandidate(id);yes(x&&x.status==='wait'&&x.rev===rev,'다른 사람이 처리했거나 수정한 기록입니다.');
 need(x.knowledge?'knowledge1':'inbox1');return x
}
function candidateData(a,x){return {...x,body:a.body,title:a.title,project:a.project,type:a.type,extra:a.extra||'',person:a.person?Number(a.person):null}}
function recordSave(x,n,what,reason=''){
 x.history.unshift({name:personName(db.who),time:dateStamp(),what,info:(n.body!==x.body?x.body+' → ':'')+n.body+(reason?'\n'+reason:'')});
 Object.assign(x,n,{rev:x.rev+1,reason,processed:dateStamp(),by:db.who});commit(what,x.type+' · '+x.body)
}
watches.recType=el=>{
 let x=getCandidate(s.candidate.id);$('#recExtra').innerHTML=extraField(el.value,x);watches.recDraft()
};
watches.recDraft=()=>{let x=getCandidate(s.candidate.id);$('#recCheck').innerHTML=recConflictHtml(recConflicts(candidateData(fdata($('#candidateForm')),x)))};
submits.recFilter=a=>go('inbox',{...a,kind:q.kind});
submits.candidateForm=(a,what)=>{
 const {id,rev}=s.candidate,x=recordEditAccess(id,rev),n=candidateData(a,x);
 yes(n.body,'제안 내용을 입력하세요.');yes(!x.knowledge||n.title,'지식 제목을 입력하세요.');
 if(what==='edit'){recordSave(x,n,'후보 수정');return}
 yes(n.type==='할 일'?n.person!=null:!!n.extra,(recFields[n.type]||'설명')+' 항목을 입력하세요.');
 const rows=recConflicts(n);if(rows.some(o=>o.same)){watches.recDraft();throw Error('같은 프로젝트와 유형의 동일한 기록이 이미 있습니다.')}
 ask(rows.length?'다른 사안으로 별도 승인할까요?':'이 기록을 승인할까요?',stack(row(proj(n.project),badge('park',n.type)),rich(n.body),recConflictHtml(rows),rows.length?check('distinct','서로 다른 사안임을 확인했습니다.'):''),
 ()=>{
  let x=recordEditAccess(id,rev);let now=recConflicts(n);yes(!now.some(k=>k.same),'그 사이 동일한 기록이 승인되었습니다.');
  yes(!now.length||$('#panel [name=distinct]')?.checked,'별도 사안임을 확인하세요.');n.status='yes';recordSave(x,n,rows.length?'별도 승인':'검토 승인')
 },'승인')
};
Object.assign(actions,{
 openMeeting:id=>go('meetings',{id}),
 recKind:kind=>go('inbox',{kind}),candidate:id=>patch({id},false,false),
 openCandidate:id=>{let x=getCandidate(id);yes(x,'볼 수 없는 후보입니다.');go('inbox',{state:x.status,id,kind:x.knowledge?'kb':''})},
 rejectRec:id=>{recordEditAccess(id,s.candidate.rev);modal('후보 반려',form('rejectCandidate',field('reason','반려 사유','','area','required maxlength="600"'),'반려',cancel()))}
});
submits.rejectCandidate=a=>{let x=recordEditAccess(s.candidate.id,s.candidate.rev);recordSave(x,{status:'no',body:x.body},'후보 반려',a.reason)};

pages.saved=()=>{
 let xs=approvedRecords().filter(x=>(!q.project||x.project===q.project)&&(!q.type||x.type===q.type)&&(!q.term||fits([x.title,x.body,x.extra].join(' '),q.term))&&(!q.closed||q.closed===(x.closed?'yes':'no')));
 let x=by(xs,q.id)||xs[0],p=by(db.plans,x?.plan);
 const buttons=x?row(can('saved1')&&(!x.closed||x.type==='이슈')?soft('closeRec:'+x.id,x.closed?'다시 열기':'종결'):'',
 p?canSeePlan(p)?link('plan:'+p.id,'연결한 계획 보기','arrow'):meta('이미 계획으로 전환한 할 일입니다.'):x.type==='할 일'&&!x.closed&&permit('schedule1','saved1','schedule0')?mainBtn('toPlan:'+x.id,'계획으로 전환','schedule'):''):'';
 const body=x?section(esc(x.title||x.type),pad(stack(row(proj(x.project),badge('park',x.type),badge(x.closed?'park':'ok',x.closed?'종결':'진행')),rich(x.body),x.type==='할 일'?meta('담당자 · '+personName(x.person)):meta((recFields[x.type]||'참고')+' · '+x.extra),x.closed?note('종결 사유 · '+esc(x.closeReason)):'',buttons,recOrigin(x),fold('상태와 검토 이력',historyBox(x.history),true)))):empty();
 return stack(heading('확정 기록','검토를 거친 결정과 이슈, 요구사항, 위험, 할 일을 확인합니다.'),
 `<div class="panel filterPanel">${form('savedFilter',bar(row(sel('project','프로젝트',projectOpts(true),q.project),sel('type','유형',[['','전체'],...recordTypes],q.type),sel('closed','상태',[['','전체 상태'],['no','진행'],['yes','종결']],q.closed),field('term','검색',q.term,'search')),submitBtn('조회')))}</div>`,
 split(section('승인된 기록 '+xs.length+'건',xs.map(y=>tile('showSaved:'+y.id,recLabel(y),pname(y.project)+' · '+y.type,badge(y.closed?'park':'ok',y.closed?'종결':'진행'),x===y)).join('')||empty()),body))
};
submits.savedFilter=a=>go('saved',a);
function validSaved(ctx){need('saved0','saved1');const r=by(approvedRecords(),ctx.id);yes(r&&r.rev===ctx.rev,'상태가 이미 바뀌었습니다. 최신 내용을 확인하세요.');return r}
Object.assign(actions,{
 savedItem:id=>go('saved',{id}),showSaved:id=>patch({id},false,false),
 closeRec:id=>{let x=by(approvedRecords(),id);s.changeRec={id,rev:x.rev};validSaved(s.changeRec);yes(!x.closed||x.type==='이슈','이슈만 다시 열 수 있습니다.');
 modal(x.closed?'종료한 이슈 다시 열기':'확정 기록 종결',form('closeRecord',stack(rich(x.body),field('reason',x.closed?'다시 여는 이유':'종결 사유','','area','required maxlength="450"')),x.closed?'다시 열기':'종결',cancel()))},
 toPlan:id=>{
  need('schedule0','schedule1');let r=by(approvedRecords(),id);s.changeRec={id,rev:r.rev};validSaved(s.changeRec);
  yes(r.type==='할 일'&&r.plan==null&&!r.closed,'이미 전환했거나 닫힌 할 일입니다.');
  modal('할 일에서 공식 계획 만들기',form('recordToPlan',stack(field('title','계획 제목',r.body,'text','required maxlength="150"'),pair(combo('project','프로젝트',projectOpts(),r.project),combo('person','담당자',roster(),r.person)),pair(dateBox('start','시작일',db.bizDay),dateBox('end','종료일',db.bizDay+3)),note('선택한 프로젝트의 빈 계획 코드를 배정하고 원본과 연결합니다. 영업팀에는 표시하지 않습니다.')),'공식 계획 등록',cancel()))
 }
});
submits.closeRecord=a=>{
 let r=validSaved(s.changeRec),what=r.closed?'이슈 다시 열기':'기록 종결';r.closed=!r.closed;r.rev++;r.closeReason=r.closed?a.reason:'';
 r.history.unshift({what,name:personName(db.who),time:dateStamp(),info:a.reason});commit(what,a.reason)
};
submits.recordToPlan=a=>{
 need('schedule0','schedule1');const r=validSaved(s.changeRec);yes(r.plan==null&&r.type==='할 일'&&!r.closed,'이미 만든 계획이 있습니다.');
 const p=makePlan(a.project,{title:a.title,en:mockEnglish(a.title),person:+a.person,start:dayNum(a.start),end:dayNum(a.end),fromRecord:r.id,memo:'확정한 할 일에서 시작'});validatePlan(p,null);let item=writePlan(null,p);r.plan=item.id;r.rev++;
 r.history.unshift({what:'계획 등록',name:personName(db.who),time:dateStamp(),info:item.code+' · '+p.title});commit('공식 계획을 연결했습니다.',item.code);planDetail(item.id)
};
