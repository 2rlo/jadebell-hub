'use strict';
function syncTeams(){
 let records=[
 ['team-1','검수 채널','점검 결과와 부서 조건',['파일에 표시되는 항목은 전체 목록을 기준으로 하자는 의견이 있습니다.','기존 결정과 다릅니다. 부서별로 12건과 18건을 대조해 주세요.'],11,'Atlas'],
 ['team-2','개발 협의','문서 검색 상태',['제목 검색은 반영했습니다.','본문 색인은 다시 검증합니다.'],10,'Harbor'],
 ['team-3','고객 지원','주문 화면 확인',['고객사 계정에서 다른 회사의 주문은 보이지 않습니다.','상세에서 내부 메모도 숨겼습니다.'],11,'Canopy'],
 ['team-4','검수 채널','파일 조건 재검토',['파일 생성 전에 부서 선택 값을 남겼습니다.','이번 주 안에 실제 추출 건수를 확인합니다.'],14,'Atlas']
 ];
 let n=0;
 for(let [ref,source,title,parts,day,project] of records)if(!db.teams.some(v=>v.ref===ref)){
  db.teams.push({id:uid(),ref,source,title,project,day,parts,body:parts.join('\n'),indexed:true});n+=parts.length
 }
 return n
}
initializers.push(()=>{syncTeams();db.teams.pop()});
function lookupDocs(){
 let out=[];
 const plans=currentPlans();
 // Only resolve a link through records visible to this account.
 const taskFor=id=>{
  const f=id!=null&&can('feature0')&&by(db.features,id);
  return f&&(by(plans,f.plan)?.title||f.name)
 };
 const put=(k,i,title,body,project,day,go,extra={})=>out.push({k,i,key:k+'/'+i,title,body,project,day,go,...extra});
 if(can('logs0'))for(let x of db.logs)if(by(db.members,x.person)?.active)put('업무일지',x.id,personName(x.person)+' · '+x.title,x.body+' '+x.result,x.project,x.day,'openLog:'+x.id,{unverified:!x.done,person:x.person,task:x.title});
 if(can('versions0'))for(let x of db.releases)put('버전',x.id,x.tag+' · '+x.build,x.desc+' '+x.note,x.project,x.day,'versionJump:'+x.id);
 if(can('meetings0'))for(let x of db.meetings.filter(m=>!m.removed))put('회의',x.id,x.title,x.body,x.project,x.day,'openMeeting:'+x.id);
 if(can('saved0'))for(let x of approvedRecords())put('확정 기록',x.id,x.title?x.type+' · '+x.title:x.type,[x.body,x.extra].filter(Boolean).join(' '),x.project,by(db.meetings,x.meeting)?.day??11,'savedItem:'+x.id);
 if(can('find0')||can('chat0'))for(let x of db.kb.filter(x=>x.status==='yes'))put('사내 지식',x.id,x.title,x.body,x.project,db.bizDay,'kbRead:'+x.id);
 for(let x of plans)put('일정',x.id,x.code+' · '+x.title,personName(x.person)+' · '+label[x.status]+' · '+period(x)+' · '+x.progress+'% · '+x.note,x.project,x.actualEnd??x.start,'plan:'+x.id,{person:x.person,completed:x.status==='done',finishedOn:x.actualEnd,task:x.title,code:x.code});
 if(can('qa0'))for(let r of qaLive())for(let c of qaCases(r)){
   let h=latestRun(c);put('테스트',c.id,c.name+' · '+label[h.status],'기대 결과  '+(h.expected??c.expected)+'\n실제 결과  '+h.actual,r.project,h.day,'qaCase:'+c.id,{outcome:h.status,task:taskFor(c.feature)})
 }
 if(can('find0')||can('chat0'))for(let x of db.teams.filter(x=>x.indexed))put('Teams',x.id,x.title,x.parts.join('\n답글 · '),x.project,x.day,'teamMsg:'+x.id);
 if(can('people0'))for(let c of db.changed.filter(gitPerson))put('Git 변경',c.id,'PR #'+c.pr+' · '+personName(gitPerson(c).id),c.plain+' '+c.detail,c.project,c.day,'showGit:'+c.id,{person:gitPerson(c).id,task:taskFor(c.feature)});
 if(can('feature0'))for(let f of db.features)for(let [i,r] of f.rules.entries())put('기능 검증',f.id+'-'+i,f.name+' · '+label[fState(r)],r.text+' '+(r.dirty?'연결한 변경 기록을 다시 분석할 차례입니다.':r.snapshot?.detail||'아직 연결한 변경 기록이 없습니다.'),f.project,db.bizDay,'ruleJump:'+f.id+':'+i,{person:f.person,task:taskFor(f.id)});
 return out
}
function termsOf(raw){
 return unique(norm(raw).split(/[^가-힣a-z0-9-]+/g).map(k=>k.replace(/(에서는|에서|으로|하고|에게|이라면|까지|할까요|일까요|했나요|했어|인가요|이랑|에는|은|는|이|가|의|과|와|을|를|도|에)$/,'')).filter(k=>k&&k.length>1&&!['어떤','무엇','알려줘','알려주세요','어떻게','근거','그건','대해','있어','지난주','이번주','이번','저번주','지금','관련','보여줘','요약해줘','이유'].includes(k)))
}
const extraLookup=['테스트','Teams','기능 검증','Git 변경'];
function followKind(raw){
 // Match a short question, not a keyword inside a new subject or a command.
 const q=raw.replace(/[\s.?!,~…]+/g,'').replace(/^(그럼|그러면|그래서|그런데|근데|그렇다면|혹시)/,'')
   .replace(/^(?:[그이저](?:거|것|건|게|일|업무|기능|작업|계획|프로젝트|사람)|해당(?:업무|기능|작업|계획|프로젝트)|방금건)(?:은|는|을|를|의|에대해)?/,'');
 if(!q||q.length>24)return '';
 const doubt=/^(?:아닌데|아니야|아닌가|아닐텐데|(?:정말|진짜)(?:이야|인가|맞아|그래|야)?|확실(?:해|한가|한거야)|맞아|맞나|맞는거야|다야|다가아닌데)요?$/;
 const recheck=/^(?:(?:더|또)(?:있|없)|(?:다시|한번더)(?:확인|찾|검색|봐|조사)|(?:새로)?추가(?:로|된)?(?:건|없|있|더|찾|자료|기록|근거))/;
 if(doubt.test(q)||recheck.test(q))return 'retry';
 if(/^(?:누가|누구|누군|담당자|담당은|담당이|맡은사람|담당하는사람)/.test(q))return 'owner';
 if(/^(?:언제|며칠|마감|기한|완료일|완료예정|종료일|끝나는|일정|기간|계획기간|예정일)/.test(q))return 'dates';
 if(/^(?:현재|지금)(?:은|는|어때|어떻게됐어)?$/.test(q)||/^(?:현재|지금|무슨)?(?:진행|진도|진척|상태|어디까지|어느정도|얼마나|끝났|끝난|완료됐|다됐|다했)/.test(q))return 'status';
 if(/^(?:관련)?(?:근거|출처|증거|자료|기록)/.test(q))return 'sources';
 if(/^(?:왜|이유|원인|어떻게|다음|테스트|검수|위험|결과|변경점|뭐가|어떤부분|좀더|더자세히|자세히|담당업무|맡은일|뭘했|뭐했)/.test(q))return 'search';
 return ''
}
function sameTask(docs,anchor){
 return anchor?.task?docs.filter(x=>x.project===anchor.project&&x.task===anchor.task):[]
}
function lookup(prompt,prior=null,opts={}){
 const raw=norm(prompt),qs=termsOf(raw),d=lookupDocs();
 const pid=activePeople().find(m=>raw.includes(norm(m.name)))?.id;
 let project=opts.project||inferredProject(raw)||undefined;
 const named=!opts.plain&&d.find(x=>(x.task&&raw.includes(norm(x.task)))||(x.code&&raw.includes(norm(x.code))));
 const kind=!opts.plain&&prior?.refs?.length&&!project&&pid==null&&!named&&followKind(raw);
 // Rehydrate citations within this conversation's current access scope. Never
 // use a stored answer, or a project alone, to restore a hidden subject.
 const anchors=kind?presentSources(prior).refs.map(k=>d.find(x=>x.key===k)).filter(Boolean):[];
 const follow=anchors.length>0;
 const related=follow?sameTask(d,anchors[0]):[];
 if(follow)project=anchors[0].project;
 if(kind&&(!follow||kind!=='search')){
  let items=anchors,added=0;
  if(kind==='retry'){
   const seen=new Set(prior?.seen||[]);
   const fresh=related.filter(x=>seen.size&&!seen.has(x.key)&&!anchors.includes(x));
   items=anchors.concat(fresh.slice(0,3));added=items.length-anchors.length
  }else if(['owner','dates','status'].includes(kind)){
   const plan=related.find(x=>x.k==='일정');
   if(plan)items=[plan]
  }
  return {kind,items,added,seen:related.map(x=>x.key),refs:items.map(x=>x.key),project,follow,expand:true,firstCount:anchors.length,
   confidence:!items.length?'근거 없음':items.length>1||items[0].k==='일정'?'근거 충분':'추가 확인'}
 }
 // A date or connective alone is not evidence that the question concerns work.
 const completedWork=/마쳤|마친|완료|끝났|끝낸|끝냈|끝난|마무리한|마무리했/.test(raw);
 const workTopic=completedWork||/업무|개발|일지|작업|성과|요구|프로젝트|계획|마감|지연|기한|배포|일정|진행|진도|진척|막힌|위험|근거|출처|담당|검수|결과|테스트|실패|불일치|건수|차이|깃허브|git|qa|뭘\s?했|뭐\s?했/.test(raw);
 const week=/지난\s?주|저번\s?주/.test(raw),fin=completedWork||/했어/.test(raw),quality=/실패|테스트|검수|불일치|건수|왜|차이|달라/.test(raw),times=/언제|일정|기한|막힌|진도|진척|진행률|지연/.test(raw);
 const score=item=>{
  if(project&&item.project!==project||opts.type&&item.k!==opts.type||week&&!inPeriod(item.day,weeks[0])||pid!=null&&item.person!==pid)return 0;
  const text=norm([item.title,item.body,item.k,item.project,pname(item.project)].join(' ')),head=norm(item.title);
  let hits=qs.filter(z=>text.includes(z)),n=hits.length*4+hits.filter(z=>head.includes(z)).length*3;
  if(opts.plain)return n+(text.includes(raw)?8:0)+(raw.trim()?0:2);
  if(!n&&!project&&pid==null&&!follow&&(!workTopic||!(week||times||fin||quality)))return 0;
  if(project)n+=3;if(follow&&anchors.includes(item))n+=5;
  if(pid!=null)n+=6;
  if(/teams|팀즈/i.test(raw)&&item.k==='Teams')n+=15;
  if(item.k==='일정'&&qs.includes(norm(item.title.split(' · ')[0])))n+=25;
  if(week&&['일정','업무일지'].includes(item.k))n+=4;
  if(fin&&item.k==='일정'&&item.completed&&(!week||item.finishedOn!=null))n+=12;
  if((raw.includes('실패')||quality)&&item.k==='테스트')n+=item.outcome==='fail'?11:4;
  if(quality&&item.k==='Git 변경'&&/부서|빠|않|누락/.test(item.body))n+=7;
  if(times&&item.k==='일정')n+=12;
  if(/버전|빌드/.test(raw)&&item.k==='버전')n+=9;
  if(/변경|git|코드/.test(raw)&&item.k==='Git 변경')n+=8;
  if(/위험|이슈|결정/.test(raw)&&item.k==='확정 기록')n+=7;
  if(raw.includes('회의')&&item.k==='회의')n+=7;
  return n
 };
 // An explicit task replaces the previous one even when both share a project.
 const pool=follow?(related.length?related:anchors):named?sameTask(d,named):d;
 const results=pool.map(item=>({...item,score:score(item)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||b.day-a.day);
 const first=results.filter(x=>!extraLookup.includes(x.k)),expand=first.length<3||quality||follow||/테스트|구현|개발|변경|git|근거|teams/.test(raw);
 let items=opts.plain?results:(expand?results:first).slice(0,5);
 // For a failed test, show the relevant code change alongside the counts.
 // Select only from the current user's search results. Never change the review decision.
 if(!opts.plain&&quality&&/왜|차이|원인|이유|건수/.test(raw)&&!/(teams|팀즈)/.test(raw)&&can('feature0')){
  const failure=items.find(x=>x.k==='테스트'&&x.outcome==='fail');
  const test=failure&&by(db.tests,failure.i);
  const rule=test&&test.feature!=null&&by(db.features,test.feature)?.rules[test.rule];
  if(rule){
   const proof=unique([...rule.links,...rule.suggest]).filter(i=>!rule.denied.includes(i))
     .map(i=>results.find(x=>x.k==='Git 변경'&&x.i===i&&x.project===failure.project))
     .find(x=>x&&/누락|빠졌|전달되지 않|적용하지 않|제외/.test(x.body));
   if(proof)items=[failure,proof,...items.filter(x=>x!==failure&&x!==proof)].slice(0,5);
  }
 }
 const high=items.length>1&&items[0].score>=9&&items.some(z=>!z.unverified)&&unique(items.map(x=>x.k)).length>1;
 const seen=opts.plain?[]:sameTask(d,items[0]).map(x=>x.key);
 return {items,refs:items.map(x=>x.key),seen,expand,firstCount:first.length,confidence:high?'근거 충분':items.length?'추가 확인':'근거 없음',project:project||items[0]?.project,follow}
}
function cited(x,i=0){
 return tile(x.go,(i?'['+i+'] ':'')+x.k+' · '+x.title,fmt(x.day)+' · '+pname(x.project)+(x.unverified?' · 미검토':''),ico('arrow'))
}
function answerText(result,prompt){
 const {items}=result;if(!items.length)return '접근 가능한 기록에서 답을 찾지 못했습니다. 프로젝트명이나 담당자, 기능을 넣어 다시 물어보세요.';
 const best=items[0],next=items.find((x,i)=>i>0&&x.k!==best.k&&x.body!==best.body)||items[1],lines=[];
 const citations=[];
 result.refs=citations;
 const out=x=>{
  if(!citations.includes(x.key))citations.push(x.key);
  const title=x.k==='업무일지'?fmt(x.day)+' '+x.title:x.title;
  return '['+(citations.indexOf(x.key)+1)+'] '+title+'\n'+x.body.slice(0,310)+(x.unverified?' (미검토 일지)':'')
 };
 if(result.kind==='retry'){
  const lead=result.added?'다시 찾아보니 관련 기록이 '+result.added+'건 더 있습니다.':'다시 찾아봤습니다. 새로 추가된 기록은 없습니다.';
  return [lead,...items.map(out),'어느 부분이 알고 계신 내용과 다른가요?'].join('\n\n')
 }
 if(result.kind==='sources')return items.map(out).join('\n\n');
 if(['owner','dates','status'].includes(result.kind)){
  const plan=best.k==='일정'&&by(currentPlans(),best.i);
  if(plan){
   const progress='현재 상태는 ‘'+label[plan.status]+'’이고 진행률은 '+plan.progress+'%입니다.';
   let body=progress;
   if(result.kind==='owner')body=plan.person==null?'아직 담당자가 정해지지 않았습니다.':'담당자는 '+personName(plan.person)+'입니다.';
   else{
    if(result.kind==='dates')body='계획 기간은 '+fmt(plan.start)+'~'+fmt(plan.end)+'입니다. '+progress;
    if(plan.actualEnd!=null)body+=' 실제 완료일은 '+fmt(plan.actualEnd)+'입니다.';
    else if(latePlan(plan))body+=' 계획 종료일이 지났고 실제 완료일은 아직 기록되지 않았습니다.';
    if(plan.note)body+='\n'+plan.note
   }
   return out({...best,body})
  }
  const field={owner:'담당자',dates:'완료일',status:'진행 상태'}[result.kind];
  return ['열람할 수 있는 일정에서 '+field+' 정보를 찾지 못했습니다.',...items.map(out)].join('\n\n')
 }
 const finished=items.filter(x=>x.k==='일정'&&x.completed&&x.finishedOn!=null&&inPeriod(x.finishedOn,weeks[0]));
 if(/지난\s?주|저번\s?주/.test(prompt)&&finished.length){
  lines.push('지난주에 마친 일');
  for(let x of finished)lines.push(out(x));
  let left=items.find(x=>x.k==='일정'&&!x.completed);if(left)lines.push('남은 일\n'+out(left))
 }else{
  lines.push(out(best));if(next)lines.push(out(next))
 }
 return lines.join('\n\n')
}
function sessionList(){return db.sessions.filter(x=>x.who===db.who)}
const currentChat=()=>by(sessionList(),s.dock?.id)||null;
function promptDate(text){
 const dates=[...text.matchAll(/(?:(20\d\d)\s*(?:년|[-./])\s*)?(\d{1,2})\s*(?:월|[-./])\s*(\d{1,2})(?:일|(?=\D|$))/g)];
 if(dates.length!==1)return null;
 const [,y,m,d]=dates[0],iso=[y||dayIso(db.bizDay).slice(0,4),m.padStart(2,'0'),d.padStart(2,'0')].join('-'),n=dayNum(iso);
 return Number.isFinite(n)&&n===clampDate(n)&&dayIso(n)===iso?n:null
}
function chatIntent(prompt){
 const text=norm(prompt);
 if(/[?？]|하지\s*마|하면|인가요|어때|할까|알려|찾아|보여|하지\s*않|말고|되는지|검토해|취소|방법|않아|했어|끝났/.test(text))return '';
 if(!/(?:등록|제안|추가|바꿔|옮겨|미뤄|변경|조정|넣어|만들어)(?:\s*해)?\s*(?:줘요?|주세요|주십시오|부탁해요?|바랍니다)?\s*[.!]*$/.test(text))return '';
 if(/후보|검토함|이슈|요구사항|할\s*일|위험/.test(text))return 'record';
 return /종료|기한|마감|일정|[a-z]+-\d+/.test(text)?'plan':''
}
function suggestFromPrompt(prompt,result,turn){
 const plans=currentPlans().filter(p=>norm(prompt).includes(norm(p.title))||termsOf(prompt).includes(norm(p.code)));
 const day=promptDate(prompt),x=plans.length===1?plans[0]:null;
 if(!x||day==null||day===x.end||x.start!=null&&day<x.start||/시작|착수|등록|추가|신규/.test(prompt)){
  turn.answer='계획 한 건과 변경할 종료일을 확인해 주세요. 아래 ‘일정 변경 제안’에서 직접 지정할 수 있습니다.\n\n'+turn.answer;return
 }
 const target='일정/'+x.id,prior=proposedPlans().find(p=>p.plan===x.id&&p.after.end===day&&p.rev===x.rev);
 if(!turn.refs.includes(target))turn.refs.unshift(target);
 const item=prior||addProposal(x,{...x,end:day,memo:prompt.slice(0,250)},'AI 채팅',{refs:turn.refs});
 turn.proposal=item.id;turn.project=x.project;turn.confidence='검토 필요';
 turn.answer=(prior?'같은 변경안이 검토를 기다리고 있습니다.':'검토할 일정 변경안을 만들었습니다.')+'\n'+x.code+' · '+x.title+'\n종료일 '+fmt(x.end)+' → '+fmt(day)+'\n승인 전까지 공식 일정은 그대로입니다.';
 turn.tools.push('일정 변경안 확인');
 if(!prior)record('채팅에서 일정 변경안 등록',x.code+' · '+fmt(day),'일정')
}
function chatProposalLink(m){
 if(m.proposal==null||!can('schedule0'))return '';
 const p=by(db.proposals,m.proposal);
 if(!p||p.plan!=null&&!canSeePlan(by(db.plans,p.plan)))return meta('원본 계획이 없거나 열 수 없습니다.');
 const pending=p.status==='wait';
 return row(badge(pending?'hold':p.status==='yes'?'ok':'park',pending?'검토 대기':p.status==='yes'?'변경안 적용됨':'변경안 폐기됨'),pending&&can('schedule2')?mainBtn('proposalPage','변경안 검토','arrow'):p.plan!=null?link('plan:'+p.plan,'공식 계획 보기'):'')
}
// Older tabs saved search ranks as citation numbers. Reorder by actual use.
function presentSources(m){
 const refs=[];
 const answer=m.answer.replace(/(^|\n)\[(\d+)\] /g,(label,start,num)=>{
  const key=m.refs[+num-1];if(!key)return label;
  if(!refs.includes(key))refs.push(key);
  return start+'['+(refs.indexOf(key)+1)+'] '
 });
 return refs.length?{...m,answer,refs}:m
}
function messageView(m,c,n){
 m=presentSources(m);
 const all=lookupDocs(),refs=m.refs.map(k=>all.find(x=>x.key===k)).filter(Boolean),unavailable=refs.length!==m.refs.length;
 return `<div class="turn"><div class="question">${esc(m.ask)}</div><div class="response">${row(badge('park','Jadebell'),badge(m.confidence==='근거 충분'?'ok':'hold',m.confidence),meta(m.time))}${unavailable?note('현재 열람할 수 없는 근거가 있어 기존 답변을 숨겼습니다.'):rich(m.answer)}${refs.length?fold('인용한 자료 '+refs.length+'건',refs.map((x,i)=>cited(x,i+1)).join(''),true):''}${meta(m.tools.join(' → '))}${!unavailable?chatProposalLink(m):''}${!c.closed&&!unavailable?row(can('chat1')&&refs.length?soft('chatRecord:'+n,'검토 후보 제안'):'',refs.length&&m.proposal==null&&permit('chat2','schedule0')?soft('chatPlan:'+n,'일정 변경 제안'):''):''}</div></div>`
}
const chatQuestions=['지난주에 어떤 개발을 마쳤나요?','점검 파일은 왜 18건인가요?','이도현은 어떤 일을 했나요?','고객사 주문은 누가 볼 수 있나요?'];
function diagnostics(){
 return fold('진단 내역 · 대화 원문 제외',table(['시각','요청','기본 검색','추가 탐색','처리 결과'],db.traces.filter(v=>v.who===db.who||can('admin4')).slice(0,25).map(x=>[x.time,'T-'+x.id,x.n+'건',x.extra?'QA · Teams · Git':'생략',esc(x.status)])))
}
const dock=$('#chatDock'),shade=$('#chatShade');
function rememberChat(){
 if(!s.dock||!s.dock.open||dock.hidden)return;
 let fieldEl=$('#questionForm [name=ask]');if(fieldEl)s.dock.drafts[s.dock.id??'new']=fieldEl.value;
 const scroller=$('#messages');if(scroller)s.dock.scroll=scroller.scrollTop
}
function hideChat(focus=true){
 rememberChat();if(s.dock)s.dock.open=false;
 dock.hidden=true;shade.hidden=true;dock.innerHTML='';
 const button=$('.headerChat');button?.setAttribute('aria-expanded','false');
 if(focus)button?.focus({preventScroll:true});
 if(location.hash.split('?')[0]==='#chat'&&view!=='chat')replaceRoute()
}
function showChat(id,focus=true){
 need('chat0');if(panel.open){closeModal();if(panel.open)return false}
 if(s.dock?.who!==db.who)s.dock={who:db.who,id:sessionList().find(c=>!c.closed)?.id,drafts:{},scroll:0};
 const state=s.dock;
 rememberChat();
 if(id!==undefined){state.id=by(sessionList(),id)?.id;state.scroll=0;state.menu=false}
 state.open=true;paintChat({focus,last:id!==undefined});return true
}
function refreshDock(){
 if(s.dock?.who!==db.who||!s.dock?.open||!can('chat0')){
  dock.hidden=shade.hidden=true;dock.innerHTML='';if(s.dock&&(s.dock.who!==db.who||!can('chat0')))delete s.dock;
  $('.headerChat')?.setAttribute('aria-expanded','false');return
 }
 const inside=dock.contains(document.activeElement);rememberChat();paintChat({focus:inside})
}
function paintChat({focus=false,last=false}={}){
 if(!s.dock?.open||!can('chat0'))return;
 const state=s.dock,c=currentChat(),sessions=sessionList(),draft=state.drafts[state.id??'new']||'';
 const head=`<div class="dockHead"><h2 id="chat-title">${ico('chat',19)} AI 채팅</h2>${row(btn('chatHistory','내 대화','soft','clock','aria-expanded="'+!!state.menu+'"'),ib('newChat','새 대화','plus'),ib('hideChat','채팅 닫기','x'))}</div>`;
 const choices=`<div class="chatChoices"><div class="dockIntro"><h3>업무 기록에서 찾아볼까요?</h3><p>가상 팀의 업무일지, 회의록과 개발 기록을 검색해 근거와 함께 답합니다.</p></div>${chatQuestions.map((t,i)=>tile('askQuick:'+i,t,'',ico('arrow'))).join('')}</div>`;
 const actionBar=`<div class="dockTools">${row(can('find0')?link('go:find','업무 검색','find'):'',can('admin4')?link('teamsIn','Teams 수집','reset'):'',link('chatDiag','진단 내역','pulse'))}</div>`;
 const list=`<div class="chatHistory">${bar('<h3>내 대화</h3>',link('chatHistory','대화로 돌아가기','arrow'))}${sessions.map(x=>tile('chatSession:'+x.id,x.title,x.time+' · '+x.turns.length+'회',badge(x.closed?'park':'ok',x.closed?'종료':'진행'),x===c)).join('')||empty('질문하면 대화가 시작됩니다.')}${soft('newChat','새 대화','plus')}</div>`;
 const summary=c?`<div class="chatTopic"><b>${esc(c.title)}</b>${c.closed?badge('park','종료'):link('endChat','대화 종료')}</div>`:'';
 const turns=c?.turns.length?c.turns.map((m,i)=>messageView(m,c,i)).join(''):choices;
 const logs=`<div id="messages" tabindex="0" role="log" aria-label="대화 내용" aria-live="polite">${turns}${actionBar}</div>`;
 const box=c?.closed?`<div class="chatCompose">${note('대화를 종료했습니다. 확정 사용량 '+c.usage+' 토큰 · '+money(c.price)+' · 가상 비용')}${mainBtn('newChat','새 대화 시작','plus')}</div>`:
 `<div class="chatCompose">${form('questionForm',`<textarea name="ask" rows="2" aria-label="질문 또는 후속 질문" placeholder="기록에 대해 질문해 보세요" required maxlength="1600">${esc(draft)}</textarea>${bar((!c?.turns.length||c.turns.at(-1).refs.length>0)&&permit('chat2','schedule0')&&canSeePlan(by(db.plans,0))?link('fillProposal','일정 제안 예시 입력'):'',submitBtn('질문하기'))}`)}<small>가상 데이터로만 답하며 외부로 전송하지 않습니다.</small></div>`;
 dock.innerHTML=head+(state.menu?list:summary+logs+box);
 dock.hidden=shade.hidden=false;labelRegions(dock);watchRegions();$('.headerChat')?.setAttribute('aria-expanded','true');
 const scroller=$('#messages');
 if(scroller){
  if(last){let node=[...scroller.querySelectorAll('.turn')].at(-1);scroller.scrollTop=node?node.getBoundingClientRect().top-scroller.getBoundingClientRect().top-12:0}
  else scroller.scrollTop=state.scroll||0
 }
 if(focus){const target=(state.menu?$('.chatHistory .btn'):$('#questionForm [name=ask]'))||$('#chatDock [data-do=hideChat]');target?.focus({preventScroll:true})}
}
function chatKeys(e){
 if(!s.dock?.open||panel.open||e.isComposing)return;
 if(e.key==='Escape'){e.preventDefault();if(s.dock.menu)actions.chatHistory();else hideChat();return}
 if(e.target.matches('#questionForm textarea')&&e.key==='Enter'&&!e.shiftKey&&e.keyCode!==229){
  e.preventDefault();e.target.form.requestSubmit(e.target.form.querySelector('button[type=submit]'));return
 }
 if(e.key==='Tab'&&window.matchMedia('(max-width:700px)').matches){
  const els=[...dock.querySelectorAll('button:not(:disabled),textarea,[tabindex="0"],summary')].filter(x=>x.getClientRects().length);
  if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1)?.focus()}
  else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0]?.focus()}
 }
}
document.addEventListener('keydown',chatKeys);
pages.chat=()=>heading('AI 채팅','업무 자료를 찾아 출처와 함께 읽을 수 있습니다.',mainBtn('go:chat','대화 열기','chat'));
Object.assign(actions,{
 toggleChat:()=>s.dock?.open?hideChat():showChat(),
 hideChat:()=>hideChat(),
 chatHistory:()=>{rememberChat();s.dock.menu=!s.dock.menu;paintChat({focus:true})},
 chatDiag:()=>{need('chat0');modal('진단 내역',note('질문 원문을 제외하고 검색한 자료 수와 처리 결과를 보여줍니다.')+diagnostics().replace('<details ','<details open '),true)}
});
function askQuestion(prompt){
 need('chat0');let c=currentChat();yes(!c?.closed,'종료한 대화입니다.');
 const id=c?.id||uid(),price=4+Math.ceil(prompt.length/45),tokens=230+prompt.length*2;
 let diag={id:uid(),who:db.who,time:dateStamp(),n:0,extra:false,status:'검색 시작'};db.traces.unshift(diag);
 try{charge('채팅',price,null,{chat:'S-'+id,tokens})}catch(e){diag.status='비용 제한';persist();throw e}
 if(!c){c={id,who:db.who,time:dateStamp(),title:prompt.slice(0,38),turns:[],closed:false,usage:0,price:0};db.sessions.unshift(c)}
 const intent=chatIntent(prompt),previous=c.turns.at(-1);
 let result=lookup(prompt,previous);
 if(intent==='record'&&previous&&/(이 |그 |위 |이걸|그걸|해당|방금|이거|그거)/.test(prompt)){
  const available=lookupDocs(),refs=previous.refs.map(k=>available.find(x=>x.key===k)).filter(Boolean);
  if(refs.length){result.items=refs;result.refs=refs.map(r=>r.key);result.project=previous.project;result.confidence=previous.confidence}
 }
 if(/teams|팀즈/i.test(prompt))result.items.sort((a,b)=>Number(b.k==='Teams')-Number(a.k==='Teams'));
 result.refs=result.items.map(x=>x.key);
 let answer=answerText(result,prompt);
 Object.assign(diag,{n:result.firstCount,extra:result.expand,status:result.items.length?'근거 정리 완료':'근거 부족'});
 c.turns.push({ask:prompt,answer,refs:result.refs,seen:result.seen,confidence:result.confidence,project:result.project,tools:['기본 검색',...result.expand?['QA·Teams·변경 추가 탐색']:[],'답변 정리'],time:dateStamp(),tokens,price});
 const turn=c.turns.at(-1);if(intent==='plan'&&turn.refs.length&&permit('chat2','schedule0'))suggestFromPrompt(prompt,result,turn);
 c.usage+=tokens;c.price+=price;stamp('가상 채팅 응답','T-'+diag.id+' · '+diag.status,'AI 채팅');
 delete s.dock.drafts[s.dock.id??'new'];s.dock.id=id;paintChat({focus:true,last:true});
 if(intent==='record'&&can('chat1')&&turn.refs.length)chatCandidates(c.turns.length-1)
}
submits.questionForm=a=>askQuestion(a.ask);

function chatTurn(n){
 need('chat0');const c=currentChat();yes(c&&!c.closed&&c.turns[n],'활성 대화를 선택하세요.');
 return c.turns[n]
}
function chatSchedule(n){
 need('chat2','schedule0');let m=chatTurn(n),list=currentPlans();
 s.chatAction=n;
 const match=list.find(x=>norm(m.ask).includes(norm(x.code))||norm(m.ask).includes(norm(x.title)))||list.find(x=>m.ask.includes(personName(x.person)))||list.find(x=>x.project===m.project)||list[0];
 yes(match,'조회할 수 있는 일정이 없습니다.');
 const day=promptDate(m.ask);
 const end=day!=null&&(match.start==null||day>=match.start)?day:Math.max(db.bizDay+2,match.end+1);
 modal('대화에서 일정 변경 제안',form('chatScheduleForm',stack(note('공식 계획에는 바로 반영하지 않습니다. 일정 조망에서 권한자가 승인해야 반영됩니다.'),field('filter','코드·담당자·계획 이름 찾기','','search','data-pick-plan'),
 combo('plan','원본 계획',list.map(p=>[p.id,p.code+' · '+p.title+' · '+personName(p.person)]),match.id,'chatPlan'),
 '<div id="prevDate">'+meta('기존 계획 · '+period(match))+'</div>',dateBox('end','제안하는 종료일',end),field('memo','제안 이유',m.ask,'area','required maxlength="600"')),'변경안 등록',cancel()))
}
watches.chatPlan=el=>{
 let p=by(db.plans,el.value);if(!p)return;
 $('#prevDate').innerHTML=meta('기존 계획 · '+period(p));el.form.elements.end.value=dayIso(Math.max(db.bizDay+2,p.end+1))
};
submits.chatScheduleForm=a=>{
 need('chat2','schedule0');let m=chatTurn(s.chatAction),x=by(db.plans,a.plan),end=dayNum(a.end);
 yes(canSeePlan(x)&&(x.start==null||end>=x.start)&&x.end!==end,'계획 기간을 확인하고 기존과 다른 종료일을 선택하세요.');
 const item=addProposal(x,{...x,end,memo:a.memo},'AI 채팅',{refs:m.refs});m.proposal=item.id;stamp('일정 변경안 등록',x.code,'AI 채팅');dismiss();paintChat({last:true});if(can('schedule2'))proposalList();else flash('일정 변경안을 등록했습니다.')
};
function chatCandidates(n){
 need('chat1');const m=chatTurn(n);yes(m.refs.length,'인용할 근거가 없습니다.');
 s.chatAction=n;const docs=lookupDocs(),refs=m.refs.map(k=>docs.find(x=>x.key===k)).filter(Boolean);
 modal('근거를 붙여 검토함에 제안',form('chatPropose',stack(note('한 줄에 한 사안씩 적으세요. 결정, 이슈, 위험, 요구사항, 할 일을 구분해 검토함에 넣습니다. 승인 전에는 확정되지 않습니다.'),
 combo('project','프로젝트',[['','기타 · 직접 분류'],...projectOpts()],m.project||''),combo('kind','기본 분류',recordTypes,m.ask.match(/결정|이슈|위험|요구사항|할 일|일정 변경/)?.[0]||'이슈'),
 field('lines','검토할 내용',refs[0]?.body.split('\n')[0]||'','area','required maxlength="4000"'),fold('인용 근거',refs.map((v,i)=>check('cite',v.k+' · '+v.title,i<2,'value="'+esc(v.key)+'"')).join(''),true)),'후보 미리보기',cancel()))
}
submits.chatPropose=(a,b,f)=>{
 need('chat1');const m=chatTurn(s.chatAction);let keys=new FormData(f).getAll('cite');
 const refs=lookupDocs().filter(x=>keys.includes(x.key)&&m.refs.includes(x.key));yes(refs.length,'인용할 근거를 하나 이상 선택하세요.');
 let lines=[];
 for(let txt of a.lines.split(/\n+/).map(x=>x.trim()).filter(Boolean)){
  let heading=txt.match(/^(결정|이슈|위험|요구사항|할 일|일정 변경)\s*[:：]\s*/);
  let rest=txt.slice(heading?.[0].length||0);
  for(let i=0;i<rest.length;i+=320)lines.push({type:heading?.[1]||a.kind,body:rest.slice(i,i+320)})
 }
 yes(lines.length&&lines.length<=24,'한 번에 1~24건까지 제안할 수 있습니다.');
 ask('검토 후보 '+lines.length+'건',stack(...lines.map(y=>row(badge('park',y.type),esc(y.body))),meta('인용 근거 '+refs.length+'건')),()=>{
  need('chat1');let key='chat-'+uid(),first;
  for(let v of lines){
   let r=newCandidate({...v,origin:'AI 채팅',source:'대화에서 인용한 기록 '+refs.length+'건',sourceId:key,project:a.project,refs:keys,raw:refs.map(x=>x.k+' · '+x.title+'\n'+x.body).join('\n\n')});first??=r
  }
  stamp('대화에서 검토 후보 제안',lines.length+'건');if(can('inbox0'))actions.openCandidate(first.id);else{render();flash('검토함에 보냈습니다.')}
 },'검토함에 제안',true)
};
pages.find=()=>{
 const types=unique(lookupDocs().map(x=>x.k)),r=lookup(q.term||'',null,{plain:true,project:q.project,type:q.type});
 return stack(heading('업무 검색','현재 계정에서 열 수 있는 업무 자료를 검색합니다.',can('chat0')?soft('go:chat','AI 채팅','chat'):''),
 `<section class="panel filterPanel">${form('lookupForm',bar(row(field('term','검색어',q.term||'','search','placeholder="예) 부서" maxlength="120"'),sel('type','자료 유형',[['','모든 자료'],...types],q.type),sel('project','프로젝트',projectOpts(true),q.project)),row(link('go:find','초기화'),submitBtn('검색'))))}</section>`,
 section('검색 결과 '+r.items.length+'건',r.items.slice(0,80).map(x=>`<div class="hit">${cited(x)}<p>${esc(x.body.slice(0,185))}</p></div>`).join('')||empty('검색어 또는 필터를 바꿔 보세요.')))
};
submits.lookupForm=a=>go('find',a);
Object.assign(actions,{
 fillProposal:()=>{const el=$('#questionForm [name=ask]');el.value='ATL-001 종료일을 9월 18일로 변경해 줘';el.focus()},
 chatSession:id=>showChat(id),newChat:()=>showChat(null),askQuick:i=>askQuestion(chatQuestions[i]),
 endChat:()=>{need('chat0');let c=currentChat();yes(c&&!c.closed,'이미 종료했습니다.');
 ask('대화 종료',note('사용량 '+c.usage+' 토큰 · '+money(c.price)+'을 확정합니다. 종료한 대화는 읽을 수 있습니다.'),()=>{c.closed=true;c.ended=dateStamp();stamp('대화 종료',c.usage+' 토큰 · '+money(c.price),'AI 채팅');dismiss();paintChat({last:true})},'종료')},
 chatRecord:chatCandidates,chatPlan:chatSchedule,
 versionJump:id=>go('versions',{id}),ruleJump:(id,r)=>go('feature',{id,r}),
 showGit:id=>{need('people0');modal('Git 변경 근거',changeDetails(by(db.changed,id)))},
 kbRead:id=>{const x=by(db.kb,id);yes(x.status==='yes'&&(can('find0')||can('chat0')),'열람 권한이 없습니다.');modal(x.title,rich(x.body)+meta(x.origin))},
 teamMsg:id=>{yes(can('find0')||can('chat0'),'열람 권한이 없습니다.');let x=by(db.teams,id);modal(x.title,stack(row(proj(x.project),meta(x.source+' · '+fmt(x.day))),...x.parts.map((p,i)=>note((i?'답글 · ':'원문 · ')+esc(p)))))},
 teamsIn:()=>{
  need('chat0','admin4');checkFlow(0);yes(!db.requests.some(r=>r.fault===11&&r.status==='pending'),'같은 대화의 복구 작업이 실행 중입니다.');
  let n=syncTeams();if(n){markFlow(0,n);const issue=by(db.faults,11);if(issue)issue.status='done';stamp('가상 Teams 대화 수집',n+'개 메시지')}
  modal('Teams 수집 결과',stack(note(n?'허용된 채널의 새 메시지 '+n+'개를 답글과 묶고 검색에 반영했습니다.':'추가로 수집할 대화가 없습니다.'),...db.teams.map(x=>tile('teamMsg:'+x.id,x.title,x.source+' · '+x.parts.length+'개 메시지',badge('ok','검색 가능')))))
 }
});
