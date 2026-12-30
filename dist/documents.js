'use strict';
const docPages={meetings:['회의록','회의',db=>db.meetings],versions:['버전 기록','버전',db=>db.releases]};
const meetingKind=()=>view==='meetings';
const docNow=()=>by(docPages[view][2](db).filter(x=>!x.removed),q.id);
const draftsFor=k=>db.docsDraft.filter(x=>x.kind===k&&x.who===db.who);
const dLabel=(d,k=view)=>k==='meetings'?d.title:pname(d.project)+' '+(d.tag||'미정')+' · '+(d.build||'—');
const releaseStates=['개발용','검증 중','배포 대기','정식','중단'];
const fakeProjectURL='https://demo.invalid/releases/';
const teamDrops=[
 ['Atlas','현장 검수용 2.3.0 빌드 23 · 테스트 모드 · 부서 조건 점검 필요','2.3.0','23','검증 중'],
 ['Canopy','상담용 태블릿 1.8.2 빌드 19 · 상세에서 내부 메모 제외','1.8.2','19','배포 대기']
];
function seedDrops(){
 for(let [project,body,tag,build,state] of teamDrops){
  if(!db.changeRequests.some(x=>x.raw===body))db.changeRequests.push({id:uid(),project,raw:body,tag,build,state,status:'wait',at:dateStamp()})
 }
}
initializers.push(()=>{
 for(let m of db.meetings)Object.assign(m,{author:0,attendees:m.id===0?'김나현, 이도현, 임주원':m.id===1?'한유진, 박서윤':'서지호, 임주원',history:[],rev:1,jobs:[],titleStyle:1});
 for(let [i,r] of db.releases.entries())Object.assign(r,{id:i,build:String(18-i),author:1,history:[],target:'점검 태블릿',compat:'가상 기기 · OS 12 이상',install:'기존 설치본의 설정을 확인하세요.',source:fakeProjectURL+(i+1),rev:1,files:[],origin:'직접 작성'});
 db.releases[0].files=[{id:uid(),name:'atlas-rc1.apk',mode:'sample',size:4123000,who:1,reference:'가상 설치 패키지 A'}];
 seedDrops()
});
function docHistory(x){
 return fold('수정 이력 · '+x.history.length,x.history.map(v=>fold(v.time+' · '+v.name+' · v'+v.prev.rev,stack(meta('이전 기록과 현재 기록 비교'),docDiff(v.prev,x)))).join('')||empty('이전 수정본이 없습니다.'))
}
const docKeys={project:'프로젝트',day:'기록일',title:'제목',attendees:'참석자',body:'회의 원문',titleStyle:'제목 단계',tag:'버전명',build:'빌드',state:'상태',desc:'변경 내용',note:'검증 결과',target:'대상',compat:'호환 조건',install:'설치 주의사항',source:'출처'};
function docDiff(a,b){
 const text=(x,k)=>k==='day'?dayIso(x.day):k==='project'?pname(x[k]):x[k];
 return table(['항목','이전','현재'],Object.keys(docKeys).filter(k=>a[k]!==b[k]).map(k=>[docKeys[k],rich(text(a,k)),rich(text(b,k))]))
}
function newDocValues(k){
 return k==='meetings'?{day:db.bizDay,project:'',title:'',attendees:'',body:'',titleStyle:1}:{day:db.bizDay,project:live()[0]?.code,tag:'',build:'',state:'개발용',desc:'',note:'',target:'',compat:'',install:'',source:''}
}
function docEdit(id,kind='edit',saved=null){
 need(view+'0',view+'1');
 let early=id==null?null:by(docPages[view][2](db),id);
 if(id!=null)yes(early&&!early.removed,'삭제한 원본입니다.');
 let draft=kind==='draft'?by(draftsFor(view),saved):null,req=kind==='proposal'?by(db.changeRequests,saved):null;
 if(kind==='proposal'){need('versions2');yes(req?.status==='wait','이미 처리한 제안입니다.')}
 if(draft?.base!=null)early=by(docPages[view][2](db),draft.base);
 let x=draft?.data||early||newDocValues(view);
 if(req)Object.assign(x,{project:req.project,desc:req.raw,tag:req.tag,build:req.build,state:req.state,target:'가상 태블릿'});
 s.docEdit={base:early?.id,rev:draft?.rev??early?.rev,draft:draft?.id,request:req?.id,kind:view};
 docForm(x,req)
}
function docForm(x,req,preview=null){
 const m=meetingKind(),dat=pair(combo('project',m?'프로젝트 · 선택':'프로젝트',m?[['','자동 분류 · 불분명하면 기타'],...projectOpts()]:projectOpts(),x.project,'',m?'':'required'),dateBox('day',m?'회의일':'배포일',x.day));
 const fields=m?stack(pair(field('title','회의 제목',x.title,'text','required maxlength="140"'),combo('titleStyle','제목 서식',[[1,'제목 1'],[2,'제목 2'],[3,'제목 3']],x.titleStyle)),field('attendees','참석자',x.attendees,'text','maxlength="240"'),
 richField('body','회의 원문',x.body,'required rows="7" maxlength="18000"'),meta('결정, 요구사항, 이슈, 위험, 할 일을 줄마다 적으면 가상 추출기가 후보를 구분합니다.'),link('sampleMinutes','예시 원문 넣기')):
 stack(pair(field('tag','버전명',x.tag,'text','required maxlength="90"'),field('build','빌드 번호',x.build,'text','required maxlength="50"')),pair(combo('state','상태',releaseStates,x.state),field('target','대상 기기',x.target)),
 field('desc','변경 내용',x.desc,'area','required maxlength="4500"'),pair(field('compat','호환 조건',x.compat,'area'),field('install','설치 주의사항',x.install,'area')),field('note','검증 결과',x.note,'area'),field('source','출처 링크 · 가상 주소만 사용하세요.',x.source,'url','maxlength="360"'),
 fold('AI 미리보기 · 선택 적용',stack(meta('가상 분석이 바꿀 내용을 확인하고 필요한 항목만 적용하세요.'),row(soft('releasePreview','미리보기 생성','spark'),link('releasePreview:fail','실패 상황 체험')),preview||'<div id="releaseSuggestions"></div>'),true));
 const actionsRow=row(!req?submitBtn('내 초안 저장','draft','soft','formnovalidate'):'',submitBtn(req?'검토 후 승인':m?'원문 공개':'확인 후 공개','publish',m&&can('meetings2')?'soft':'primary'),m&&can('meetings2')?submitBtn('공개하고 후보 추출','extract'):'');
 modal(req?'Teams 제안 검토':(s.docEdit.base!=null?'공개본 수정':s.docEdit.draft?'초안 이어쓰기':docPages[view][1]+' 작성'),form('docWriter',stack(req?note('Teams 수신 원문 · '+esc(req.raw)):'',dat,fields,actionsRow)),true)
}
function docData(a){
 const raw=Object.fromEntries(Object.keys(newDocValues(view)).map(k=>[k,String(a[k]??'').trim()]));
 raw.day=raw.day?dayNum(raw.day):null;if(meetingKind())raw.titleStyle=+raw.titleStyle||1;
 return raw
}
function publishDoc(x,context,run){
 const {base,rev,draft,request}=context,k=context.kind;
 need(k+'0',k+'1');let xs=docPages[k][2](db),prev=by(xs,base);
 if(base!=null)yes(prev&&!prev.removed&&prev.rev===rev,'공개본이 바뀌었습니다. 새로 확인하세요.');
 if(k==='meetings'){x.projectSpecified=!!x.project;x.project=x.project||inferredProject(x.title+' '+x.body)}
 if(k==='versions'){
  yes(x.project&&x.tag&&x.build&&x.desc,'프로젝트, 버전명, 빌드 번호와 변경 내용을 채우세요.');
  yes(!db.releases.some(v=>v.id!==base&&v.project===x.project&&norm(x.tag)===norm(v.tag)&&norm(v.build)===norm(x.build)),'같은 프로젝트에 동일한 버전명과 빌드가 있습니다.');
  yes(!x.source||/^https?:\/\//i.test(x.source),'웹 주소를 확인하세요.')
 }else{yes(x.title&&x.body,'제목과 본문을 입력하세요.');if(run)need('meetings2')}
 yes(x.day!=null,'날짜를 입력하세요.');let req=by(db.changeRequests,request);
 if(request!=null){need('versions2');yes(req?.status==='wait','이미 처리한 제안입니다.')}
 if(prev){
  const history=prev.history,stored=copy({...prev,history:[],jobs:[]});history.unshift({name:personName(db.who),time:dateStamp(),prev:stored});Object.assign(prev,x);prev.rev++
 }else{prev={...x,author:db.who,id:uid(),rev:1,history:[],jobs:[],files:[],origin:req?'Teams 검토':'직접 작성'};xs.unshift(prev)}
 if(req){req.status='yes';req.release=prev.id;req.info=personName(db.who)+' · '+dateStamp()}
 if(draft)db.docsDraft=db.docsDraft.filter(x=>x.id!==draft);
 stamp(docPages[k][1]+(base==null?' 공개':' 수정'),dLabel(prev,k));go(k,{id:prev.id},false,true,true);
 if(run)runMeeting(prev);else flash(k==='versions'?'버전 기록을 확정했습니다. 실제 기기에 배포하지 않습니다.':'회의 원문을 저장했습니다.')
}
submits.docWriter=(a,b,el)=>{
 const ctx=s.docEdit;need(view+'0',view+'1');yes(ctx.kind===view,'편집 화면을 다시 여세요.');
 const x=docData(a);
 if(b==='draft'){
  yes(ctx.request==null,'승인 대기 제안은 초안으로 저장할 수 없습니다.');
  let d=by(draftsFor(view),ctx.draft);if(!d){d={id:uid(),kind:view,base:ctx.base,rev:ctx.rev,who:db.who};db.docsDraft.unshift(d)}
  d.data=x;d.time=dateStamp();commit('내 초안 저장','작성자만 열람 가능');return
 }
 if(view==='versions')ask('버전 기록 확정',stack(note('기록을 공개합니다. 실제 설치나 배포는 실행되지 않습니다.'),detailList([['버전명',esc(x.tag)],['빌드',esc(x.build)],['상태',esc(x.state)],['내용',rich(x.desc)]])),()=>publishDoc(x,ctx,false),'확정');
 else publishDoc(x,ctx,b==='extract')
};
function docList(){
 const k=view,m=meetingKind(),all=docPages[k][2](db),drafts=draftsFor(k);
 let rows=all.filter(v=>!v.removed&&(!q.project||q.project===v.project)&&(!q.from||v.day>=dayNum(q.from))&&(!q.to||v.day<=dayNum(q.to))&&(!q.term||fits([pname(v.project),v.title,v.body,v.attendees,v.desc,v.note,v.tag,v.build,v.target].join(' '),q.term))).sort((a,b)=>q.sort==='old'?a.day-b.day||a.id-b.id:b.day-a.day||b.id-a.id);
 let count=Math.max(1,Math.ceil(rows.length/5)),page=Math.max(1,Math.min(count,Math.trunc(num(q.page))||1));
 let next=rows.slice((page-1)*5,page*5);
 const filters=form('docSearch',bar(row(sel('project','프로젝트',projectOpts(true),q.project),field('term',m?'제목·본문·참석자':'버전·빌드·변경 내용',q.term,'search'),field('from','시작일',q.from,'date'),field('to','종료일',q.to,'date'),sel('sort','정렬',[['new','최신순'],['old','오래된순']],q.sort)),row(link('go:'+k,'초기화'),submitBtn('조회'))));
 const list=section('공개 기록 '+rows.length+'건',(next.map(v=>tile('docOpen:'+v.id,dLabel(v),dayIso(v.day)+' · '+pname(v.project)+' · v'+v.rev,m?ico('arrow'):badge('park',v.state))).join('')||empty())+pad(row(page>1?soft('docPage:'+(page-1),'이전'):'',meta(page+' / '+count),page<count?soft('docPage:'+(page+1),'다음'):'')));
 const own=can(k+'1')?section('내 초안 '+drafts.length+'건',drafts.length?drafts.map(d=>pad(bar(link('docDraft:'+d.id,esc(dLabel(d.data)||'제목 없음')),meta(d.time),soft('draftRemove:'+d.id,'폐기')))).join(''):empty('저장한 개인 초안이 없습니다.')):'';
 return stack(heading(tabs[k],m?'공개한 원문에서 검토 후보를 따로 추출합니다.':'빌드별 변경 이력과 전달 조건을 관리합니다.',row(!m&&can('versions2')?soft('releaseQueue','Teams 제안 '+db.changeRequests.filter(x=>x.status==='wait').length):'',can(k+'1')?mainBtn('docNew',docPages[k][1]+' 작성','plus'):'')),
 `<div class="panel filterPanel">${filters}</div>`,own?pair(list,own):list,
 m&&can('meetings3')&&all.some(x=>x.removed)?fold('삭제 처리 이력',historyBox(db.mHistory)):'')
}
function docPage(){
 const k=view,m=meetingKind(),x=docNow();
 if(!x)return (q.id?note('이 기록을 열 수 없습니다. 공개 목록으로 돌아갑니다.','caution'):'')+docList();
 return stack(bar(soft('docBack','목록으로'),row(soft('docCopy','주소 복사','link'),can(k+'1')?mainBtn('docEdit:'+x.id,'수정','logs'):'',m&&can('meetings3')?soft('docRemove:'+x.id,'삭제'):'')),
 section(esc(dLabel(x)),pad(stack(row(proj(x.project||'기타'),m&&x.projectSpecified===false?badge('park','자동 분류'):'',meta(dayIso(x.day)+' · '+personName(x.author)+' · v'+x.rev)),m?meetingView(x):releaseView(x),docHistory(x)))),m?extractionView(x):filePanel(x))
}
pages.meetings=docPage;pages.versions=docPage;
submits.docSearch=a=>{yes(!a.to||!a.from||a.from<=a.to,'기간을 확인하세요.');go(view,a)};
Object.assign(actions,{
 docOpen:id=>patch({id},true,false),docBack:()=>patch({id:null},true,false),docCopy:()=>copyURL(urlFor(view,q)),docPage:page=>patch({page},true,false),
 docNew:()=>docEdit(),docDraft:id=>docEdit(null,'draft',id),docEdit:id=>docEdit(id),
 draftRemove:id=>{need(view+'1');let d=by(draftsFor(view),id);yes(d,'본인 초안만 폐기할 수 있습니다.');ask('초안 폐기',note('공개본은 유지됩니다.'),()=>{db.docsDraft=db.docsDraft.filter(x=>x!==d);commit('초안 폐기')},'폐기')},
 docRemove:id=>{
  need('meetings0','meetings3');const m=by(db.meetings,id),rev=m.rev;
  ask('회의록 삭제 처리',note('원문을 목록에서 숨기고 삭제 이력을 남깁니다. 이미 승인한 기록은 보존합니다.','caution'),()=>{
   yes(m.rev===rev&&!m.removed,'원문이 바뀌었습니다.');m.removed=true;
   db.mHistory.unshift({time:dateStamp(),name:personName(db.who),what:'삭제 · '+m.title,info:'v'+m.rev+' · 회의일 '+dayIso(m.day)});stamp('회의록 삭제',m.title);actions.docBack()
  },'삭제')
 },
 sampleMinutes:()=>{let f=$('#docWriter').elements;f.title.value=f.title.value||'모바일 점검 화면 회의';f.attendees.value=f.attendees.value||'김나현, 임주원';f.body.value+=(f.body.value?'\n':'')+'## 합의한 내용\n결정: 점검 결과 표에 재검수 여부를 표시합니다.\n할 일: 재검수 조건을 정리합니다.\n위험: 모바일에서 이름이 잘릴 수 있습니다.'}
});

function meetingView(m){
 let tag=[null,'h2','h3','h4'][m.titleStyle]||'h3';
 return stack(meta('참석자 · '+(m.attendees||'미기록')),`<div class="docText"><${tag}>${esc(m.title)}</${tag}>${rich(m.body)}</div>`)
}
function linesFor(body){
 const result=[];let chunks=body.split(/\n|(?<=\.)\s+/).map(s=>s.replace(/^[\s*\-•]+/,'').trim()).filter(v=>v&&!v.startsWith('#'));
 for(let line of chunks){
  let match=line.match(/^(결정(?:사항)?|할\s?일|위험|리스크|이슈|요구사항|요청|후속\s?업무)\s*[:：\-]\s*(.+)$/);
  let type=match?.[1].replace(/\s/g,''),text=match?.[2]||line;
  if(!type)type=/위험|우려/.test(line)?'위험':/오류|불일치|문제/.test(line)?'이슈':/하기로|확정/.test(line)?'결정':/해야|예정|하기|확인합니다/.test(line)?'할 일':null;
  if(type)result.push({type:({결정사항:'결정',후속업무:'할 일',할일:'할 일',요청:'요구사항',리스크:'위험'})[type]||type,body:text.trim()})
 }
 return result.length?result.slice(0,16):chunks.slice(0,1).map(body=>({type:'이슈',body}))
}
function extractMeeting(m,actor=db.who,jobid=uid()){
 let result=linesFor(m.body).map(item=>newCandidate({...item,actor,meeting:m.id,project:m.project,origin:'회의록',source:m.title,raw:m.body,sourceId:'meeting-'+m.id,revision:m.rev,job:jobid}));return result.length
}
function runMeeting(m,fail=false){
 need('meetings0','meetings2');yes(m&&!m.removed,'삭제된 회의입니다.');yes(!m.jobs.some(j=>j.status==='running'),'이미 추출 중입니다.');
 let j={id:uid(),actor:db.who,rev:m.rev,status:'running',time:dateStamp(),ready:Date.now()+1150,fail,count:0};
 m.jobs.unshift(j);
 try{checkFlow(1);if(!fail)charge('회의 후보',11,'meeting-'+j.id)}
 catch(e){j.status='fail';j.error=e.message}
 stamp('회의 후보 추출 요청',m.title);render();resumeMeetings()
}
function resumeMeetings(){
 for(let m of db.meetings)for(let j of m.jobs){
  let k='m'+j.id;if(j.status!=='running'||pendingTimers.has(k))continue;
  pendingTimers.set(k,setTimeout(()=>{
   pendingTimers.delete(k);
   if(m.removed||m.rev!==j.rev||j.fail){j.status='fail';j.error=j.fail?'가상 응답 시간이 초과됐습니다. 원문은 그대로입니다.':'회의 원문이 바뀌었습니다.'}
   else{j.count=extractMeeting(m,j.actor,j.id);j.status='done';markFlow(1)}
   record('회의 후보 추출 '+label[j.status],m.title+' · '+j.count+'건','회의록',j.actor);persist();
   if(view==='meetings'&&q.id===String(m.id)&&!panel.open)render()
  },Math.max(0,j.ready-Date.now())))
 }
}
function extractionView(m){
 const latest=m.jobs[0],items=db.records.filter(x=>x.meeting===m.id),permit=can('meetings2');
 return section('후보 추출과 이전 판단',pad(stack(latest?row(badge(latest.status),meta(latest.time+' · 원문 v'+latest.rev),latest.error?note(esc(latest.error),'caution'):meta(latest.status==='done'?latest.count+'건 생성':'가상 응답 대기')):meta('원문과 후보는 별도로 보관합니다.'),
 can('inbox0')?table(['후보','원본','처리','메모'],items.map(x=>[link('openCandidate:'+x.id,esc(x.type+' · '+x.body)),esc('v'+(x.revision||1)),badge(x.status),esc(x.reason||'—')])):meta('후보 내용은 AI 기록 검토 권한이 필요합니다.'),
 fold('추출 이력',historyBox(m.jobs.map(j=>({what:label[j.status],info:j.error||j.count+'건 · v'+j.rev,name:personName(j.actor),time:j.time})))))),
 permit?row(link('extract:'+m.id+':fail','실패 체험'),btn('extract:'+m.id,latest?.status==='fail'?'다시 시도':'후보 추출','primary','spark',latest?.status==='running'?'disabled':'')):'')
}
const releaseView=x=>stack(row(badge('live',x.state),meta(x.origin)),detailList([['배포일',dayIso(x.day)],['대상',esc(x.target)],['변경 내용',rich(x.desc)],['호환 조건',rich(x.compat)],['설치 주의사항',rich(x.install)],['검증 결과',rich(x.note)],['출처',esc(x.source)||'—']]));
function filePanel(x){
 return section('설치 자료',pad(stack(note('APK와 외부 자료는 가상 참조입니다. 다운로드하면 실행할 수 없는 예시 명세 파일을 받습니다.'),
 ...x.files.map(f=>bar(row(esc(f.name),meta(f.reference+' · '+Math.ceil(f.size/1024)+' KB')),row(soft('fileTicket:'+x.id+':'+f.id,'임시 주소 발급'),can('versions2')?link('detachFile:'+x.id+':'+f.id,'연결 해제'):''))),!x.files.length?empty('등록된 자료가 없습니다.'):'')
 ),can('versions2')?soft('addFile:'+x.id,'APK 등록','plus'):'')
}
function issueTicket(i,j){
 need('versions0');const x=by(db.releases,i),f=by(x.files,j);yes(f,'이미 해제된 자료입니다.');
 let nonce=uid(),expires=Date.now()+60000;s.fileAuth={actor:db.who,i,j,nonce,expires};stamp('설치 자료 임시 주소 발급',f.name);
 modal('60초 동안 유효한 가상 주소',stack(note('현재 탭의 권한과 만료 시간을 다시 확인한 후 명세 파일을 받습니다.'),meta('demo.invalid/file/'+nonce+' · '+f.name),row(mainBtn('getFile:'+nonce,'가상 파일 다운로드'),soft('expireTicket','만료 체험'))))
}
function releasePreview(mode){
 need('versions1');const f=$('#docWriter'),els=f.elements,area=$('#releaseSuggestions');
 try{
  yes(mode!=='fail','가상 분석 응답을 받지 못했습니다. 입력 내용은 보존됩니다.');
  let x=els.desc.value.trim();yes(x,'변경 내용을 먼저 입력하세요.');charge('버전 미리보기',8);
  s.suggestions={desc:x.split(/\n|[·;]/).map(l=>l.trim()).filter(Boolean).map(t=>'• '+t.replace(/^• /,'')).join('\n'),note:/검수|테스트|확인 필요/.test(x)?'추가 검증 후 전달합니다.':'검증 결과를 확인해 주세요.',state:/중단|보류/.test(x)?'중단':/검수|테스트/.test(x)?'검증 중':els.state.value};
  area.innerHTML=stack(...Object.entries(s.suggestions).map(([k,v])=>check('preview-'+k,docKeys[k]+' · '+v)),soft('acceptPreview','선택 항목 적용'));stamp('버전 미리보기 생성','가상 분석')
 }catch(e){area.innerHTML=note(esc(e.message),'caution')+soft('releasePreview','다시 시도')}
}
Object.assign(actions,{
 extract:(id,mode)=>runMeeting(by(db.meetings,id),mode==='fail'),
 releasePreview,acceptPreview:()=>{
  need('versions1');let f=$('#docWriter'),n=0;for(let [k,v] of Object.entries(s.suggestions))if(f.elements['preview-'+k]?.checked){f.elements[k].value=v;n++}
  yes(n,'적용할 항목을 선택하세요.');$('#releaseSuggestions').innerHTML=meta(n+'개 항목을 반영했습니다. 확인 후 저장하세요.')
 },
 releaseQueue:()=>{
  need('versions0','versions2');modal('Teams 버전 제안',stack(note('메시지는 정식 배포 기록과 분리되어 있습니다. 담당자가 내용을 검토하고 확정해 주세요.'),...db.changeRequests.map(x=>stack(row(proj(x.project),badge(x.status),meta(x.at)),rich(x.raw),
  x.status==='wait'?row(soft('excludeRelease:'+x.id,'제외'),can('versions1')?mainBtn('acceptRelease:'+x.id,'검토하기'):meta('버전 편집 권한 필요')):meta(x.info)))))
 },
 excludeRelease:i=>{need('versions2');let x=by(db.changeRequests,i);yes(x.status==='wait','이미 처리했습니다.');x.status='no';x.info=personName(db.who)+' · '+dateStamp();commit('Teams 제안 제외',x.tag);actions.releaseQueue()},
 acceptRelease:id=>docEdit(null,'proposal',id),
 addFile:i=>{
  need('versions0','versions2');s.releaseFile=i;modal('가상 설치 자료 등록',form('releaseFile',stack(note('실제 설치 파일이나 주소는 필요 없습니다. 가상의 APK를 고르거나 외부 자료 식별자를 적어 주세요.'),combo('mode','자료 유형',[['local','가상 APK 업로드'],['ref','외부 자료 참조']],'local'),field('name','파일 이름','demo-'+by(db.releases,i).build+'.apk','text','required maxlength="100"'),field('reference','가상 자료 ID','PKG-'+uid(),'text','required maxlength="70"'),field('size','크기 (KB)',4100,'number','min="1" max="999999" required')),'등록',cancel()))
 },
 detachFile:(i,j)=>{
  need('versions2');const r=by(db.releases,i);ask('설치 자료 연결 해제',note('버전 기록은 공개 상태로 유지합니다.'),()=>{r.files=r.files.filter(v=>v.id!==+j);commit('첨부 연결 해제',dLabel(r))},'연결 해제')
 },
 fileTicket:issueTicket,expireTicket:()=>{s.fileAuth.expires=0;errorMsg(Error('주소가 만료되었습니다. 다시 발급받으세요.'))},
 getFile:nonce=>{
  need('versions0');const a=s.fileAuth;yes(a?.actor===db.who&&+nonce===a.nonce&&Date.now()<a.expires,'주소가 만료되었습니다. 다시 발급받으세요.');
  const x=by(db.releases,a.i),f=by(x.files,a.j);yes(f,'자료가 해제되었습니다.');
  download(f.name.replace(/[\\/:*?"<>|]/g,'_')+'.sample.txt','Jadebell Hub · DEMO\n설치가 불가능한 예시 자료입니다.\n'+[x.tag,x.build,f.name,f.reference,f.size].join('\n'));stamp('가상 명세 다운로드',f.name);dismiss()
 }
});
submits.releaseFile=a=>{
 need('versions2');const r=by(db.releases,s.releaseFile);
 yes(/\.apk$/i.test(a.name),'확장자가 .apk인 가상 이름을 사용하세요.');
 yes(!r.files.some(x=>norm(x.reference)===norm(a.reference)),'이미 등록한 자료입니다.');
 r.files.push({...a,id:uid(),size:+a.size*1024,who:db.who});commit('가상 설치 자료 등록',a.name)
};
const loopDocs=[
 ['주간 개발 검토 순서','먼저 미검토 일지를 대조하고 주간 보고서를 갱신합니다. 조건과 구현 결과가 어긋나는 기능은 변경 근거와 테스트를 함께 봅니다.','weekly'],
 ['테스트 보고서 작성법','목적과 환경을 분리해서 적고 사례별로 기대 결과와 실제 결과를 비교합니다. 재검증 시에는 이전 결과를 남기고 실행을 추가합니다.','qa'],
 ['회의 후속 검토','추출한 후보에서 결정과 할 일을 구분합니다. 담당자가 승인한 뒤에만 확정 기록에 나타납니다.','meetings']
];
pages.docs=()=>stack(heading('업무 문서','외부 Loop 문서를 이 탭에서 재현한 가상 문서함입니다.'),section('Loop · 가상 작업 공간',loopDocs.map(([title,,k],i)=>tile('loop:'+i,title,tabs[k],ico('docs'))).join('')));
actions.loop=i=>{need('docs0');let [title,body,key]=loopDocs[i];modal('Loop · '+title,stack(meta('가상 외부 업무 문서 · 읽기 전용'),rich(body),accessBtn(key,tabs[key]+' 열기')))};
