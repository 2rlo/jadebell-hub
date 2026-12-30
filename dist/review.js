'use strict';
const fCurrent=()=>by(db.features,q.id)||db.features.find(f=>!q.p||f.project===q.p)||db.features[0];
const ruleIndex=f=>Number.isInteger(+q.r)&&+q.r>=0&&+q.r<f.rules.length?+q.r:f.id===0&&f.rules.length>1?1:0;
const rCurrent=()=>fCurrent().rules[ruleIndex(fCurrent())];
const linkedTests=(f,k)=>db.tests.filter(t=>!t.removed&&!reportFor(t.report)?.removed&&t.feature===f.id&&t.rule===k);
const fState=r=>r.dirty?'dirty':r.snapshot?.status||'unknown';
const fFocus=f=>f.rules.map(fState).sort((a,b)=>['dirty','miss','partial','unknown','ok'].indexOf(a)-['dirty','miss','partial','unknown','ok'].indexOf(b))[0];
function ruleDecision(f,r){
 const hits=r.links.filter(i=>r.pass.includes(i)),diff=r.links.filter(i=>r.miss.includes(i)),partial=r.links.filter(i=>r.some.includes(i));
 const status=diff.length?'miss':hits.length?'ok':partial.length?'partial':'unknown';
 const detail=status==='miss'?'파일을 만들 때 선택한 기간만 적용하고 부서 조건을 빠뜨렸습니다. 그래서 다른 부서의 자료도 파일에 담깁니다.':
 status==='ok'?hits.map(i=>by(db.changed,i).detail).join(' '):status==='partial'?'파일에 시작일을 적용했습니다. 종료일과 부서는 다른 변경 기록에서 확인하세요.':'연결한 기록에는 이 조건을 적용했는지 확인할 내용이 없습니다.';
 return {id:uid(),status,detail,time:dateStamp(),stamp:r.version,text:r.text,source:f.source,refs:copy(r.refs),proof:copy(r.links.map(i=>by(db.changed,i))),who:db.who}
}
const allBranches=c=>c.pr===76?['main','release/checks']:[c.branch||'main'];
initializers.push(()=>{
 db.changed.push({id:uid(),person:1,author:'fiction/dohyun',day:10,pr:74,title:'set a start date for report rows',plain:'내보내는 파일에 조회 시작일을 적용했습니다.',detail:'시작일은 확인되지만 종료일과 부서 조건은 이 변경에서 확인할 수 없습니다.',project:'Atlas',sha:'d6a4612',file:'report/query · setStart',feature:0,en:['Applied the start date to the export.','No end date or department evidence in this change.']});
 for(let f of db.features){
  f.description=f.rules.map(r=>r.text).join('\n');
  for(let [i,r] of f.rules.entries()){
   r.version=1;r.refs=[];r.events=[];r.some=[];
   if(f.id===0&&i===1){let partialId=db.changed.find(x=>x.pr===74).id;r.some=[partialId];r.suggest=[1,partialId,8]}

   r.refs.push({kind:'plan',id:f.plan,text:by(db.plans,f.plan).title,version:'초기본'});
   if(f.id===0&&i===1)r.refs.push({kind:'record',id:0,text:by(db.records,0).body,version:'결정 v1'});
   for(let test of linkedTests(f,i))r.refs.push({kind:'test',id:test.id,text:test.expected,version:'기대 결과 v1'});
   if(r.links.length){r.snapshot=ruleDecision(f,r);r.history.push(copy(r.snapshot))}
  }
 }
});
function evidenceLabel(kind){return ({plan:'일정',record:'확정 기록',test:'테스트'})[kind]||'근거'}
function fRefTypes(f){
 const refs=[];
 if(can('schedule0'))for(const p of currentPlans())refs.push({kind:'plan',id:p.id,text:p.title+' · '+p.note,version:'수정 '+p.rev,project:p.project});
 if(can('qa0'))for(let t of db.tests.filter(t=>!t.removed&&!reportFor(t.report)?.removed))refs.push({kind:'test',id:t.id,text:t.name+' · '+t.expected,version:'수정 '+(t.rev||0),project:reportFor(t.report)?.project});
 if(can('saved0'))for(let r of db.records.filter(r=>r.status==='yes'))refs.push({kind:'record',id:r.id,text:r.type+' · '+r.body,version:r.time||'확정본',project:r.project});
 return refs.sort((a,b)=>Number(b.project===f.project)-Number(a.project===f.project))
}
const refVisible=ref=>ref.kind==='plan'?can('schedule0')&&(!salesOnly()||canSeePlan(by(db.plans,ref.id))):ref.kind==='test'?can('qa0'):can('saved0');
const refLine=(ref,edit=false)=>!refVisible(ref)?meta('열람 권한이 없는 관련 기록'):row(badge('park',evidenceLabel(ref.kind)),esc(ref.text),meta(ref.version),edit?link('unbind:'+ref.kind+':'+ref.id,'해제'):'');
function decisionPanel(x){
 return stack(row(badge(x.status),meta(x.time+' · 기준 v'+x.stamp)),`<h3>${esc(x.text)}</h3><p>${esc(x.detail)}</p>`,meta(x.source),...x.refs.map(z=>refLine(z)),...x.proof.map(c=>fold('PR #'+c.pr+' · '+c.plain,changeDetails(c,true))))
}
function changeCandidate(c,r){
 const included=r.links.includes(c.id),denied=r.denied.includes(c.id);
 return `<article class="candidate"><div class="spread row">${row(proj(c.project||'미분류'),meta('PR #'+c.pr+' · '+fmt(c.day)))}${included?badge('ok','연결됨'):denied?badge('no','거절함'):badge('park',r.suggest.includes(c.id)?'추천':'검색 결과')}</div><b>${esc(c.plain)}</b><p>${esc(c.detail)}</p>${fold('변경 근거 · '+c.sha,stack(meta(c.title),meta((registry(c.project)?.repo||'demo/common')+' · '+allBranches(c).join(', ')),meta(c.file)))}${can('feature1')?row(included?soft('linkProof:'+c.id+':undo','연결 해제','',actionName('PR #'+c.pr,'연결 해제')):mainBtn('linkProof:'+c.id+':add',denied?'다시 연결':'근거 연결','link',actionName('PR #'+c.pr,denied?'다시 연결':'근거 연결')),!included&&!denied?link('linkProof:'+c.id+':deny','후보 거절','',actionName('PR #'+c.pr,'후보 거절')):''):''}</article>`
}
function outcomeSection(f,r){
 const editable=can('feature1'),active=!!r.links.length&&r.dirty,st=fState(r);
 const reason=!r.links.length?'근거를 한 건 이상 연결하면 재분석할 수 있습니다.':'근거나 요청 조건을 바꾸면 다시 분석할 수 있습니다.';
 const pending=editable?'이 조건과 관련된 코드 변경을 고르세요.':'이 조건에 연결한 코드 변경이 없습니다.';
 const changed=editable?'근거나 요청 조건이 바뀌었습니다. 재분석을 눌러 결과를 확인하세요.':'근거나 요청 조건이 바뀌어 재분석을 기다리고 있습니다.';
 const message=st==='dirty'?changed:r.snapshot?.detail||pending;
 return `<div class="assessment ${st}">${bar(row(badge(st),meta('연결한 Git 변경 '+r.links.length+'건')),editable?btn('analyze','재분석','primary','spark',active?'':'disabled aria-describedby="why-disabled"'):'')}<p id="analysis-result" tabindex="-1">${esc(message)}</p>${editable&&!active?' <small id="why-disabled">'+reason+'</small>':''}${editable&&!r.links.length?soft('focusEvidence','연결할 변경 보기','arrow'):''}${st==='miss'&&can('qa0')&&by(db.tests,0)&&!by(db.tests,0).removed?link('qaCase:0','실제 테스트 비교하기','arrow'):''}</div>`
}
function fDetail(f){
 const r=rCurrent(),index=ruleIndex(f),candidates=unique([...r.links,...r.suggest]).map(i=>by(db.changed,i)).filter(c=>c&&!r.denied.includes(c.id)),editable=can('feature1');
 let tests=can('qa0')?db.tests.filter(t=>!t.removed&&!reportFor(t.report)?.removed&&r.refs.some(ref=>ref.kind==='test'&&ref.id===t.id)):[];
 return stack(section(esc(f.name),pad(stack(row(proj(f.project),meta(personName(f.person)+' · '+f.source)),`<div class="ruleList">${f.rules.map((k,i)=>tile('rule:'+i,'R'+(i+1)+'   '+k.text,'',badge(fState(k)),r===k)).join('')}</div>`,
 `<div class="criteria">${meta('선택한 요구사항 · v'+r.version)}<h3>${esc(r.text)}</h3>${outcomeSection(f,r)}</div>`,
 f.draft?note('검토 전 기준이 있습니다. 확정하기 전까지 기존 기준을 유지합니다.'+link('specReview','검토 열기')):'')),editable?soft(f.draft?'specReview':'specDraft',f.draft?'기준 검토':'기준 준비','weekly'):''),
 section('Git 변경 근거',pad(stack(editable&&f.id===0&&index===1&&r.version===1&&!r.links.length&&!r.denied.includes(1)?note('변경 <b>#76</b>에서 근거 연결을 누른 뒤 재분석해 보세요.'):'',...candidates.map(c=>changeCandidate(c,r)),!candidates.length?empty('추천된 변경이 없습니다. 다른 변경을 찾아보세요.'):'',r.denied.length?fold('거절한 후보 '+r.denied.length+'건',r.denied.map(i=>changeCandidate(by(db.changed,i),r)).join('')):'')),
 soft('gitFind','변경 찾기','find'),'연결한 변경 기록만 판정에 사용합니다.'),
 section('명세 출처와 관련 기록',pad(stack(...r.refs.map(z=>refLine(z,editable)),...tests.map(x=>tile('qaCase:'+x.id,x.name,latestRun(x)?.actual||'아직 시험하지 않았습니다.',badge(latestRun(x)?.status||'hold'))),meta('일정과 테스트 기록은 요청한 조건과 결과를 비교할 때 참고하세요.'))),editable?soft('findRef','자료 연결','link'):''),
 fold('이전 판정과 근거 · '+r.history.length+'회',r.history.length?r.history.map(z=>fold(z.time+' · '+label[z.status]+' · 기준 v'+z.stamp,decisionPanel(z))).join(''):empty('분석 이력이 없습니다.')),
 fold('검토 이력',historyBox([...r.events,...db.reviewHistory.filter(x=>x.feature===f.id)])))
}
pages.feature=()=>{
 let f=fCurrent(),xs=db.features.filter(x=>!q.p||x.project===q.p);
 return stack(heading('기능 검증','요청한 조건을 하나씩 골라 코드 변경 기록과 테스트 결과를 비교하세요.',soft('unclassified','미분류 변경','git')),
 split(stack('<div class="chooseFeature">'+sel('mp','프로젝트',projectOpts(true),q.p,'featureP')+sel('mf','기능',xs.map(x=>[x.id,x.name]),f.id,'featureSelect')+'</div>',section('기능 목록',pad(sel('p','프로젝트',projectOpts(true),q.p,'featureP'))+(xs.map(x=>tile('toFeature:'+x.id,x.name,pname(x.project)+' · 요구사항 '+x.rules.length+'개',badge(fFocus(x)),x.id===f.id)).join('')||empty())),
 note('가상 팀의 개발 기록으로 AI 판정 과정을 체험합니다.')),xs.includes(f)?fDetail(f):empty('다른 프로젝트를 선택하세요.')))
};
watches.featureSelect=el=>actions.toFeature(el.value);
watches.featureP=el=>patch({p:el.value,id:null,r:null});
const featureEdit=()=>{need('feature0','feature1');yes(view==='feature','기능 검증으로 이동하세요.')};
function reviewStamp(what,info,r=rCurrent()){
 const f=fCurrent();r.events.unshift({name:personName(db.who),time:dateStamp(),what,info});commit(what,f.name+' · '+info)
}
function gitSearch(term='',loose=false){
 need('feature0');const f=fCurrent(),r=rCurrent(),used=new Set(db.features.flatMap(x=>x.rules.flatMap(u=>u.links)));
 let items=db.changed.filter(c=>(!loose||!used.has(c.id))&&fits([c.title,c.plain,c.pr,c.sha,c.detail,c.file,registry(c.project)?.repo||'demo/common',...allBranches(c)].join(' '),term));
 modal(loose?'미분류 변경과 구현 주장':'Git 변경 찾기',stack(note('선택한 기준 · '+esc(r.text)+(loose?'<br>같은 커밋을 가리키는 브랜치는 한 건으로 묶었습니다.':'제안 목록 밖의 변경도 검색할 수 있습니다.')),
 form('searchProof',row(field('term','저장소, 브랜치, 커밋, 변경 설명',term,'search','maxlength="80"'),submitBtn('검색',loose?'loose':'all'))),
 ...items.map(c=>stack(loose?row(meta('구현 주장 · '+c.plain),badge('park','브랜치 '+allBranches(c).length)):'' ,changeCandidate(c,r))),items.length?'':empty()),true)
}
submits.searchProof=(a,b)=>gitSearch(a.term,b==='loose');
Object.assign(actions,{
 toFeature:id=>go('feature',{id,p:view==='feature'&&by(db.features,id)?.project===q.p?q.p:''}),
 focusEvidence:()=>{
  const link=$('.candidate [data-do$=":add"]');
  if(!link){gitSearch();return}
  link.closest('.candidate').scrollIntoView({block:'center',behavior:'instant'});focusTarget(link)
 },
 rule:i=>{patch({r:i},false,false);if(innerWidth<800)$('.criteria')?.scrollIntoView({block:'start'})},gitFind:()=>gitSearch(),unclassified:()=>gitSearch('',true),
 linkProof:(id,state)=>{
  featureEdit();let r=rCurrent(),c=by(db.changed,id);yes(c,'변경을 찾지 못했습니다.');
  let was=r.links.includes(c.id),add=state==='add',deny=state==='deny';
  if(deny)yes(!was,'연결을 먼저 해제하세요.');
  if(!deny)yes(was!==add,'이미 반영된 변경입니다.');
  r.denied=r.denied.filter(v=>v!==c.id);
  if(deny)r.denied.push(c.id);
  else{
   if(add)r.links.push(c.id);else r.links=r.links.filter(x=>x!==c.id);
   r.dirty=!!r.links.length;if(!r.links.length)r.snapshot=null
  }
  reviewStamp(deny?'변경 후보 거절':add?'근거 연결 완료':'근거 연결 해제','PR #'+c.pr,r);
  if(add){$('.assessment')?.scrollIntoView({block:'center'});$('.assessment [data-do="analyze"]')?.focus({preventScroll:true})}
 },
 analyze:()=>{
  featureEdit();let r=rCurrent(),f=fCurrent();
  yes(r.links.length,'먼저 변경 근거를 연결하세요.');yes(r.dirty,'근거나 요구사항이 바뀌지 않았습니다.');
  checkFlow(3);charge('기능 검증',15);r.snapshot=ruleDecision(f,r);r.history.unshift(copy(r.snapshot));r.dirty=false;
  reviewStamp('재분석 완료 · '+label[r.snapshot.status],r.text);focusTarget('#analysis-result')
 },
 findRef:()=>{
  featureEdit();modal('명세 근거 찾기',stack(field('refTerm','기록 검색','','search','data-list="refRows"'),`<div id="refRows">${fRefTypes(fCurrent()).map(x=>tile('refConfirm:'+x.kind+':'+x.id,x.text,evidenceLabel(x.kind)+' · '+pname(x.project),rCurrent().refs.some(a=>a.id===x.id&&a.kind===x.kind)?badge('ok','연결됨'):ico('link'))).join('')}</div>`))
 },
 refConfirm:(kind,i)=>{
  featureEdit();let r=rCurrent(),ref=fRefTypes(fCurrent()).find(x=>x.kind===kind&&x.id===+i);
  yes(ref&&!r.refs.some(x=>x.kind===kind&&x.id===+i),'이미 연결했거나 이용할 수 없습니다.');
  ask('명세에 근거 연결',note(esc(ref.text)+'<br>'+esc(r.text)),()=>{r.refs.push(ref);reviewStamp('명세 근거 연결',ref.text)},'연결')
 },
 unbind:(kind,id)=>{
  featureEdit();let r=rCurrent();r.refs=r.refs.filter(x=>x.kind!==kind||x.id!==+id);reviewStamp('명세 근거 해제',evidenceLabel(kind)+' '+id)
 },
 specDraft:()=>{
  featureEdit();const f=fCurrent();yes(!f.draft,'검토 중인 기준이 있습니다.');
  modal('현재 기능 설명에서 기준 준비',form('prepareSpec',stack(meta(f.source),field('description','확인할 동작을 한 줄에 하나씩 적어 주세요.',f.description,'area','required maxlength="1800" rows="6"'),note('검토 후 확정하기 전까지는 기존 요구사항을 그대로 사용합니다.')),'검토본 만들기',cancel()))
 },
 specReview:()=>{
  featureEdit();let f=fCurrent(),draft=f.draft;yes(draft,'검토 중인 변경이 없습니다.');
  modal('새 요구사항 검토',stack(table(['현재 기준','검토할 기준'],Array.from({length:Math.max(draft.lines.length,f.rules.length)},(_,i)=>[esc(f.rules[i]?.text)||'—',esc(draft.lines[i])||'—'])),note('문구가 바뀐 조건은 다시 확인해야 합니다. 기존 판정과 원문은 이력에 보관합니다.'),row(soft('voteSpec:no','반려'),mainBtn('voteSpec:yes','확정'))),true)
 },
 voteSpec:vote=>{
  featureEdit();let f=fCurrent(),d=f.draft;yes(d,'검토할 기준이 없습니다.');
  let accepted=vote==='yes',what=accepted?'요구사항 확정':'요구사항 반려';
  db.reviewHistory.unshift({feature:f.id,time:dateStamp(),name:personName(db.who),what,info:'기존 기준\n'+f.description+'\n검토한 내용\n'+d.lines.join('\n'),previous:copy(f.rules)});
  if(accepted){
   f.rules=d.lines.map((line,i)=>{
    const old=f.rules[i];if(old?.text===line)return old;
    return {text:line,version:(old?.version||0)+1,refs:copy(old?.refs||[]),events:copy(old?.events||[]),links:[],dirty:false,suggest:unique([...(old?.links||[]),...(old?.suggest||[]),...db.changed.filter(c=>c.feature===f.id).map(c=>c.id)]),denied:[],pass:[],miss:[],some:[],history:copy(old?.history||[])}
   });f.description=d.lines.join('\n');q.r='0';replaceRoute()
  }f.draft=null;commit(what,f.name)
 }
});
submits.prepareSpec=a=>{
 featureEdit();let lines=unique(a.description.split('\n').map(x=>x.trim()).filter(Boolean));yes(lines.length&&lines.length<=14,'기준을 1개에서 14개까지 적어 주세요.');charge('요구사항 정리',7);
 const f=fCurrent();f.draft={lines,time:dateStamp()};stamp('기준 검토본 준비',f.name);render();actions.specReview()
};

initializers.push(()=>{
 db.logs[7].result='[불명확] 주문 상세의 확인 범위를 정해야 합니다.';
 db.logs[7].oldResult=db.logs[7].result;
 for(let l of db.logs.filter(x=>x.done)){l.reviewer=0;l.completed=dayIso(l.day)+' 17:10'}
});
function logFiltered(){
 let names=scheduleList('author'),d=q.period==='7'?7:q.period==='30'?30:4000;
 return db.logs.filter(x=>(!q.state||q.state==='all'||q.state==='done'&&x.done||q.state==='wait'&&!x.done)&&(!names.length||names.includes(String(x.person)))&&x.day>db.bizDay-d&&(!q.term||fits([personName(x.person),x.raw,x.title,x.body,x.result,pname(x.project)].join(' '),q.term))).sort((a,b)=>q.sort==='name'?personName(a.person).localeCompare(personName(b.person),'ko')||b.day-a.day:q.sort==='old'?a.day-b.day:b.day-a.day||a.id-b.id)
}
const unclearText=x=>/(?:불명확|미확인\s*항목|판독\s*불가|TBD|\?{2,}|\[확인\s*필요\])/i.test([x.body,x.result,x.title].join('\n'));
function logDetail(l){
 let editable=can('logs1')&&!l.done;
 const editing=editable&&q.edit==='1',unclear=unclearText(l);
 let contents=editing?form('reviewLogForm',stack(
 field('title','업무 제목',l.title,'text','required maxlength="100"'),richField('body','진행 내용',l.body,'required maxlength="6000"'),richField('result','결과와 후속 조치',l.result,'required maxlength="3000"'),
 row(soft('stopLogEdit','취소'),submitBtn('임시 저장','save','soft'),submitBtn('검토 완료','complete')),fold('동시 편집 상황 체험',stack(meta('다른 가상 검토자가 먼저 임시 저장한 상황을 만듭니다. 입력 중인 글은 그대로 유지됩니다.'),soft('simulateConcurrentLog:'+l.id,'다른 검토자 저장'))))):stack(rich(l.body),rich(l.result),
 editable?stack(row(soft('startLogEdit','수정','logs'),btn('completeLog:'+l.id,'바로 완료','primary','check',unclear?'disabled aria-describedby="log-needs-edit"':'')),
 unclear?'<p id="log-needs-edit" class="logReason">바로 완료하려면 ‘수정’에서 불명확한 부분을 먼저 고쳐 주세요.</p>':''):meta(l.done?'완료본은 잠겨 있습니다.':'열람 전용 계정입니다.'));
 return section(esc(l.title),pad(stack(row(proj(l.project),meta(fmt(l.day)+' · '+personName(l.person)+' · v'+l.rev),l.retry?badge('ready','출력 한도 조정 · 자동 재시도 완료'):''),
 `<div class="orig"><b>${esc(l.source)} 원문</b><p class="pre">${esc(l.raw)}</p></div>`,
 editing&&unclear?note('불명확한 표시가 남아 있습니다. 원문과 대조해 구체적인 표현으로 바꾸세요.','caution'):'',
 '<h3>'+(l.done?'검토 완료본':'AI 정리 초안')+'</h3>',contents,
 fold('첫 정리본과 수정 내역',stack(rich(l.original),rich(l.oldResult),historyBox(l.rawHistory))))),badge(l.done?'done':'wait',l.done?'완료':'미검토'),'','logDetail')
}
pages.logs=()=>{
 const list=logFiltered(),l=by(list,q.id)||list[0];
 s.logBase=l&&{id:l.id,rev:l.rev};
 const recent=db.logs.filter(x=>x.done).sort((a,b)=>b.completed.localeCompare(a.completed)).slice(0,10);
 const authors=unique(db.logs.map(l=>l.person)).map(i=>[i,personName(i)]);
 return stack(heading('업무일지 검토','원문은 그대로 보관합니다. 검토를 마친 정리본은 수정할 수 없습니다.',can('logs1')?soft('mockTeamsLogs','가상 Teams 수집','plus'):''),
 `<div class="panel filterPanel">${form('logFilter',bar(row(sel('state','검토 상태',[['all','전체 상태'],['wait','미검토'],['done','완료']],q.state),sel('period','조회 기간',[['all','전체 기간'],['7','최근 7일'],['30','최근 30일']],q.period),manyFilter('author','작성자',authors),sel('sort','정렬',[['new','최신순'],['old','오래된순'],['name','작성자순']],q.sort),`<input type="search" aria-label="업무일지 검색" name="term" value="${esc(q.term)}" placeholder="제목·원문·정리본 검색">`),row(soft('resetLogs','필터 초기화'),submitBtn('적용'))))}</div>`,
 split(section('원본 '+list.length+'건',list.length?list.map(x=>tile('logPick:'+x.id,x.title,fmt(x.day)+' · '+personName(x.person),badge(x.done?'ok':'hold',x.done?'완료':'미검토'),l===x)).join(''):
 pad(stack(empty('조건에 맞는 업무일지가 없습니다.'),soft('resetLogs','필터 초기화','reset'))),'','','logResults'),l?logDetail(l):''),
 fold('최근 완료 이력 · 최근 10건',table(['업무','작성자','검토자','해당 주','완료 시각'],recent.map(x=>[link('openLog:'+x.id,esc(x.title)),esc(personName(x.person)),esc(personName(x.reviewer)),dates(firstDay(x.day),firstDay(x.day)+6),esc(x.completed)]))))
};
function showLogs(params,target,announce=false,replace=true){
 if(!guardExit(()=>showLogs(params,target,announce,replace)))return;
 if(!go('logs',params,replace,false,true))return;
 const heading=$('.logResults .boxhead h2');
 if(!focusTarget(target))focusTarget(heading);
 if(announce&&heading)flash(heading.textContent)
}
submits.logFilter=(a,b,el)=>showLogs({...a,author:new FormData(el).getAll('author').join(',')},'.logResults .boxhead h2',true);
function saveLog(a,finish){
 need('logs0','logs1');let {id,rev}=s.logBase,x=by(db.logs,id);
 yes(x&&!x.done,'이미 검토한 일지입니다.');
 if(x.rev!==rev){
  modal('검토본이 먼저 바뀌었습니다.',stack(note('다른 검토자가 저장한 원본을 덮어쓰지 않았습니다. 최신본을 확인하고 수정해 주세요.','caution'),fold('내가 입력한 내용',rich(a.body)+rich(a.result),true),fold('먼저 저장된 내용',rich(x.body)+rich(x.result),true),row(soft('close','입력 유지'),mainBtn('reloadLog','최신본 열기'))));return
 }
 yes(a.title?.trim()&&a.body?.trim()&&a.result?.trim(),'제목과 진행 내용, 결과를 모두 입력하세요.');
 if(finish&&unclearText(a)){
  const key=['title','body','result'].find(k=>unclearText({[k]:a[k]}));
  const el=$('#reviewLogForm [name="'+key+'"]');
  if(el){focusTarget(el);el.setAttribute('aria-invalid','true');el.addEventListener('input',()=>el.removeAttribute('aria-invalid'),{once:true})}
  throw Error('불명확한 부분을 먼저 수정해 주세요.')
 }
 const list=logFiltered(),at=list.indexOf(x),next=list.slice(at+1).concat(list.slice(0,at)).find(v=>!v.done);
 const save=()=>{
  yes(!x.done&&x.rev===rev,'다른 사람이 먼저 저장했습니다.');
  x.rawHistory.unshift({what:finish?'검토 완료':'임시 저장',time:dateStamp(),name:personName(db.who),info:a.body+'\n'+a.result});
  Object.assign(x,{title:a.title,body:a.body,result:a.result,rev:x.rev+1,done:finish});
  if(finish){x.reviewer=db.who;x.completed=dateStamp()}
  s.guard=null;stamp(finish?'일지 검토 완료':'일지 임시 저장',x.title);patch({id:finish?next?.id??id:id,edit:null},false);
  focusTarget($('.logDetail .boxhead h2')||$('.logResults .boxhead h2'));
  const complete=fmt(x.day)+' '+personName(x.person)+' 일지를 검토 완료했습니다.';
  flash(finish?complete+(next?' 다음 미검토 원본을 열었습니다.':''):'임시 저장했습니다.')
 };
 if(finish)ask('이대로 검토를 마칠까요?',stack(note('검토 완료 후 수정할 수 없습니다. Teams 원문은 유지됩니다.'),rich(a.body),rich(a.result)),save,'검토 완료');else save()
}
submits.reviewLogForm=(a,what)=>saveLog(a,what==='complete');
function syncLogFixtures(){
 if(db.logs.some(x=>x.fixture))return false;
 for(let j of [0,1]){
  const person=j+1,id=uid(),body=j?'고객사 설명회 자료를 점검했습니다.':'내보낼 때 적용한 부서를 기록하도록 바꿨습니다.',result=j?'화면 예시를 보강할 예정입니다.':'목록과 파일의 건수를 다시 비교합니다.';
  const raw=j?'거래처 미팅 자료 점검. 화면 자료 더 필요.':'점검 파일에 부서 조건이 빠져서 요청 전 선택 값을 남기게 변경. 다시 비교 예정.\n'+Array.from({length:32},(_,i)=>'테스트 '+(i+1)+' · '+(i%2?'전체 부서':'선택 부서')+' / '+(i+1)+'일 구간 / 내보내기 확인').join('\n');
  db.logs.unshift({id,fixture:true,day:14,person,title:j?'설명회 자료 검토':'선택 부서 점검',raw,body,result,original:body,oldResult:result,done:false,rev:1,source:'Teams',project:j?'Canopy':'Atlas',rawHistory:[],retry:!j});
  if(!j)record('긴 일지 자동 재처리','첫 응답 길이 초과 · 출력 한도 2배로 재시도 성공','업무일지 검토')
 }
 markFlow(6,2);return true
}
Object.assign(actions,{
 openLog:id=>{if(go('logs',{id}))focusTarget('.logDetail .boxhead h2')},
 logPick:id=>showLogs({...q,id,edit:null},'.logDetail .boxhead h2',false,false),
 resetLogs:()=>showLogs({},'.logResults .boxhead h2',true),
 startLogEdit:()=>showLogs({...q,edit:1,id:s.logBase.id},'#reviewLogForm [name="title"]'),
 stopLogEdit:()=>showLogs({...q,edit:null},'.logDetail .boxhead h2'),
 reloadLog:()=>{s.guard=null;render();focusTarget('#reviewLogForm [name="title"]')},
 completeLog:id=>saveLog(by(db.logs,id),true),
 simulateConcurrentLog:id=>{need('logs1');let x=by(db.logs,id);yes(x&&!x.done,'이미 완료되었습니다.');x.rev++;x.result+=' (자료 대조 중)';stamp('다른 검토자의 임시 저장 시뮬레이션',x.title);flash('다른 검토자가 먼저 저장했습니다. 임시 저장으로 충돌을 확인하세요.')},
 mockTeamsLogs:()=>{
  need('logs0','logs1');checkFlow(0);checkFlow(6);
  if(db.logs.some(x=>x.fixture)){flash('새 수신 메시지가 없습니다.');return}
  charge('일지 정리',12);syncLogFixtures();stamp('Teams 일지 2건 수집','긴 문서 1건 자동 재시도');go('logs',{state:'wait',id:db.logs.find(x=>x.retry).id});flash('가상 원문 2개를 정리했습니다.')
 }
});
