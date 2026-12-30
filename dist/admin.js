'use strict';
const roleOptions=()=>Object.entries(roles).filter(([k])=>k!=='developer'&&(can('admin0')||k!=='owner'));
const permLabel=k=>matrix[k.slice(0,-1)][0]+' · '+matrix[k.slice(0,-1)][+k.slice(-1)+1];
const visibleRole=m=>m.pending?'사전 등록':!m.active?'비활성':roles[m.role];
const levels=m=>keys.filter(k=>allowed({...m,active:true,pending:false},k));
const memberNow=()=>by(db.members,q.m)??db.members[0];
function auditTable(filter=''){
 const list=db.audit.filter(x=>!filter||filter===x.type);
 return historyBox(list)
}
pages.admin=()=>{
 const avail=adminTabs.filter(x=>can(x[3])),at=avail.find(x=>x[0]===q.tab)||avail[0];
 const nav=`<div class="adminTabs">${avail.map(([k,name,ic])=>btn('adminTab:'+k,name,k===at[0]?'selected':'',ic,`aria-pressed="${k===at[0]}"`)).join('')}</div>`;
 return heading('관리자 설정','이 탭에서만 가상 팀의 권한과 운영 상태가 바뀝니다.',row(can('audit0')&&soft('auditLog','변경 이력','clock'),soft('switch','계정 전환','user')))+nav+({members:memberPage,cost:costPage,projects:projectPage,ops:opsPage})[at[0]]()
};
function editBlock(m){
 if(m.role==='developer')return '개발 운영 계정은 이 화면에서 변경할 수 없습니다.';
 if(!can('admin0')&&(m.role==='owner'||m.id===db.who))return '위임 관리자는 본인과 대표의 권한을 바꿀 수 없습니다.';
 return ''
}
function validateMember(m,next){
 need('admin1');yes(!editBlock(m),editBlock(m));
 yes(next&&m.id===next.id&&m.revision===next.revision,'다른 관리자가 변경했습니다. 최신 내역을 불러오세요.');
 yes(next.role!=='developer'&&Object.hasOwn(roles,next.role),'허용된 역할만 선택하세요.');
 if(!can('admin0')){
  yes(next.role!=='owner'&&!allowed(next,'admin0'),'대표 권한은 위임할 수 없습니다.');
  for(let k of ['admin1','admin2','admin3','admin4','admin5'])yes(next.overrides[k]===m.overrides[k]&&(m.active===next.active||!levels(m).includes(k)),'위임 관리자는 관리 권한을 부여하거나 회수할 수 없습니다.')
 }
 const set=levels(next);
 for(const k of set){
  const g=k.slice(0,-1);if(!['admin','audit','files'].includes(g))yes(set.includes(g+'0'),matrix[g][0]+' 조회 권한을 함께 허용하세요.')
 }
 yes(!set.includes('admin5')||set.includes('admin4'),'운영 조회와 복구 실행을 함께 허용하세요.');
 yes(!set.includes('weekly2')||set.includes('weekly1'),'직접 작성에는 주간 요약 생성도 필요합니다.');
 yes(!set.includes('files1')||(set.includes('files0')&&set.includes('qa1')),'첨부 편집에는 첨부 열람과 테스트 편집이 필요합니다.');
 yes(!set.includes('files0')||set.includes('qa0'),'첨부를 보려면 테스트 조회가 필요합니다.');
 yes(!set.includes('chat2')||set.includes('schedule0'),'일정 제안은 일정 조회 권한이 필요합니다.');
 yes(!set.includes('inbox1')||set.includes('saved0'),'승인하려면 확정 기록 조회도 필요합니다.');
 const possible=db.members.map(x=>x.id===next.id?next:x);
 yes(possible.some(x=>allowed(x,'admin0')),'마지막 전체 관리자입니다. 다른 팀원에게 대표 권한을 먼저 지정하세요.');
 return true
}
function memberPage(){
 const m=memberNow(),read=editBlock(m);
 let draft=s.memberDraft;
 if(!draft||draft.id!==m.id||draft.revision!==m.revision||s.editor!==db.who){draft=s.memberDraft=copy(m);s.editor=db.who}
 const dirty=()=>JSON.stringify(m)!==JSON.stringify(s.memberDraft);
 s.guard=()=>dirty();
 let optsRole=read?[[m.role,roles[m.role]]]:roleOptions();
 const access=levels(draft),missing=keys.filter(k=>!access.includes(k));
 const excluded=missing.map(k=>esc(permLabel(k))).join(' / ');
 const unavailable=missing.length>4?fold('사용할 수 없는 권한 '+missing.length+'개',meta(excluded)):
  missing.length?`<p class="permissionMissing"><b>미포함 권한 ${missing.length}개</b> ${excluded}</p>`:'';
 const matrixRows=Object.entries(matrix).map(([key,group])=>{
 const checks=group.slice(1).map((a,n)=>{
  let k=key+n,own=draft.overrides[k],inherit=templates[draft.role].includes(k),on=access.includes(k);
  let locked=!!read||key==='knowledge'||k==='admin0'||key==='admin'&&(draft.role==='owner'||(!can('admin0')));
  return `<div class="grant ${own!==undefined?'changed':''}">${check('grant-'+k,a,on,`data-watch="perm:${k}" aria-label="${esc(group[0]+' '+a)}" ${locked?'disabled':''}`)}${own!==undefined?btn('inherit:'+k,own===1?'직접 허용':'직접 회수','tag smallBtn','',locked?'disabled':''):meta(locked?(on?'역할에 포함':key==='knowledge'?'개발자 전용':'역할 제한'):inherit?'기본 허용':'기본 꺼짐')}</div>`
 }).join('');
 return `<div class="grantGroup" role="group" aria-labelledby="grant-group-${key}"><b id="grant-group-${key}">${esc(group[0])}</b><div>${checks}</div></div>`
 });
 const controls=read?'':row(m.pending?can('admin0')&&soft('uninvite:'+m.id,'등록 취소'):soft('deactivate:'+m.id,m.active?'비활성화':'재활성화'),!m.pending&&m.active&&soft('as:'+m.id,'이 계정으로 보기'));
 return split(section('팀원 '+db.members.length+'명',db.members.map(x=>tile('member:'+x.id,x.name,x.job,badge(x.pending?'wait':!x.active?'no':'yes',visibleRole(x)),m.id===x.id)).join(''),can('admin0')?soft('invite','팀원 추가','plus'):'','', 'memberList'),
 section(esc(m.name)+'의 권한',pad(stack(read?note(read):'',row(meta('가상 로그인 · '+m.handle+' · '+(m.pending?'미연결':'연결됨')),meta('GitHub · '+(m.git.join(', ')||'미연결')),can('admin0')&&m.active&&!m.pending?link('mockGit:'+m.id,'가상 계정 연결'):''),bar(combo('role','역할 템플릿',optsRole,draft.role,'role',read?'disabled':''),controls),
 `<div class="accessTotals"><b>사용 가능 ${access.length} / ${keys.length}개</b><span>${m.pending?'첫 로그인 후 적용':!m.active?'재활성화 후 적용':'역할과 개인 설정을 합산합니다.'}</span></div>`,unavailable,
 dirty()?note('저장하지 않은 변경 사항이 있습니다.','caution'):'',
 `<div class="matrix">${matrixRows[15]}${matrixRows.filter((_,n)=>n!==15).join('')}</div>`,
 !read?`<div class="saveRow">${soft('memberCancel','변경 취소')}${mainBtn('memberCheck','변경 미리보기')}</div>`:'',
 fold('권한 변경 기록',historyBox(db.audit.filter(a=>a.type==='팀원'&&a.info.includes(m.name)))))),badge(m.active?'yes':'no',visibleRole(m)),m.pending?'로그인 전 가상 등록입니다. 이메일은 발송하지 않습니다.':'기본값과 다르면 상세 항목에서 개인 설정을 취소할 수 있습니다.'))
}
function saveMember(next,what,info){
 const m=by(db.members,next.id);validateMember(m,next);
 next.revision++;Object.assign(m,copy(next));s.memberDraft=null;s.guard=null;
 stamp(what,next.name+' · '+info,'팀원');render();flash(what)
}
function changeOverride(k,val){
 const m=memberNow(),d=s.memberDraft;yes(!editBlock(m),editBlock(m));yes(keys.includes(k),'선택할 수 없는 권한입니다.');
 if(val===null||templates[d.role].includes(k)===val)delete d.overrides[k];else d.overrides[k]=val?1:-1;
 render()
}
Object.assign(watches,{
 role(el){const d=s.memberDraft;d.role=el.value;if(d.role==='owner')for(let k of keys.filter(k=>k.startsWith('admin')))delete d.overrides[k];render()},
 perm:(el,k)=>changeOverride(k,el.checked)
});
Object.assign(actions,{
 adminTab:k=>go('admin',{tab:k}),member:i=>patch({m:i},false,false),inherit:k=>changeOverride(k,null),
 memberCancel(){s.memberDraft=null;render();flash('저장 전 변경을 취소했습니다.')},
 memberCheck(){
  const m=memberNow(),next=copy(s.memberDraft);validateMember(m,next);
  const before=levels(m),after=levels(next),diff=keys.filter(k=>before.includes(k)!==after.includes(k));
  yes(JSON.stringify(m)!==JSON.stringify(next),'바뀐 항목이 없습니다.');
  const changes=diff.map(k=>(after.includes(k)?'허용 ':'회수 ')+permLabel(k));
  let desc=roles[m.role]+' → '+roles[next.role];
  ask('권한 변경 미리보기',`<p><b>${esc(m.name)}</b> · ${desc}</p>`+note('실제 사용할 수 있는 권한 '+before.length+'개에서 '+after.length+'개로 변경')+
   (changes.length?table(['항목','변경 후'],diff.map(k=>[permLabel(k),after.includes(k)?badge('yes','허용'):badge('no','회수')])):meta('기본값과 개인 설정의 조합만 바뀝니다.')),
   ()=>saveMember(next,'권한 저장 완료',[desc,...changes].join(' / ')),'변경 저장')
 },
 deactivate(i){
  const m=by(db.members,i),next={...copy(m),active:!m.active};validateMember(m,next);
  const what=next.active?'재활성화':'비활성화';
  ask('팀원 '+what,`<p>${esc(m.name)} 님의 가상 계정을 ${what}합니다.</p>`+note(m.active?'해당 팀원은 로그인과 담당자 선택에서 제외됩니다. 작업 이력은 유지됩니다.':'현재 역할과 개인 권한을 다시 검증했습니다. 활성화 후 '+levels(next).length+'개 권한을 사용합니다.'),
   ()=>saveMember(next,'계정 '+what,roles[m.role]),what)
 },
 invite(){need('admin0');modal('팀원 사전 등록',note('가상 이름과 식별자만 입력하세요. 실제 주소와 이메일은 사용하지 않습니다.')+
  form('inviteForm',field('name','표시 이름','','text','required maxlength="18" placeholder="가상 팀원"')+field('handle','가상 계정 ID','','text','required pattern="[A-Za-z0-9_]{2,24}" placeholder="예) tester10"')+combo('role','역할 템플릿',roleOptions(),'none'),'등록',cancel()))},
 uninvite(i){need('admin0');let m=by(db.members,i);yes(m?.pending,'이미 연결된 계정입니다.');ask('등록 취소',`<p>${esc(m.name)} 님의 미연결 등록을 취소합니다.</p>`,()=>{db.members=db.members.filter(v=>v.id!==m.id);s.guard=null;s.memberDraft=null;stamp('사전 등록 취소',m.name,'팀원');go('admin',{tab:'members'},true)},'등록 취소')},
 auditLog(){need('audit0');modal('가상 변경 이력',note('요청별로 작업한 계정과 변경 내용을 기록합니다. 초기화하면 함께 지워집니다.')+auditTable(),true)}
});
submits.inviteForm=a=>{
 need('admin0');yes(!db.members.some(x=>norm(x.handle)===norm(a.handle)),'이미 등록된 계정 ID입니다.');
 const m={...a,job:'가상 팀원',id:uid(),pending:true,active:true,revision:0,git:[],overrides:{}};
 yes(roleOptions().some(([k])=>k===m.role),'역할을 확인하세요.');db.members.push(m);stamp('팀원 사전 등록',m.name,'팀원');go('admin',{tab:'members',m:m.id});flash('등록했습니다. 계정 전환에서 첫 로그인을 체험하세요.')
};

function projectPage(){
 const order=s.order??=copy(live()),all=db.registry.filter(t=>t.mode!=='live');
 const dirty=()=>JSON.stringify(order)!==JSON.stringify(live());
 s.guard=dirty;
 const rows=order.map((p,i)=>{
  const [n,w]=projectLinks(p.code);
  return [`<b>${esc(p.code)}</b>${meta(p.origin)}`,`<input aria-label="${esc(p.code)} 표시 이름" data-label="${p.id}" value="${esc(p.name)}" required maxlength="25">`,
    row(soft('move:'+i+':-1','위로','',!i?'disabled':''),soft('move:'+i+':1','아래로','',i===order.length-1?'disabled':'')),
    `${n}건 · ${w}건`,row(soft('archive:'+p.id,'보관'),(n||w)?meta('연결된 계획이 있습니다.'):'')];
 });
 return section('추적 프로젝트',note('코드는 고정됩니다. 이름과 순서를 저장하면 일정·보고·AI 분류의 선택지에 함께 반영됩니다.')+
 form('projectForm',table(['코드','표시 이름','순서','계획 · 신규 제안','보관'],rows,'registry')+pad(row(`<span id="unsaved">${dirty()?'저장하지 않은 변경이 있습니다.':''}</span>`,soft('orderCancel','취소'),submitBtn('목록 저장'))),''),
 mainBtn('projectAdd','프로젝트 추가','plus'))+
 section('보관함과 미추적 항목',table(['코드','표시 이름','상태','기존 연결','관리'],all.map(x=>[esc(x.code),esc(x.name),badge(x.mode),esc(x.repo),soft((x.mode==='park'?'recoverP:':'promote:')+x.id,x.mode==='park'?'복원':'추적 전환')])),'','기존 연결을 유지하고 추적 목록 끝에 추가합니다.')+fold('등록·보관 이력',auditTable('프로젝트'))
}
function projectLinks(code){return [db.plans.filter(p=>p.project===code&&!p.deleted).length,db.proposals.filter(t=>t.status==='wait'&&t.kind==='create'&&t.after.project===code).length]}
function projectSafe(){
 need('admin3');yes(!s.order||JSON.stringify(s.order)===JSON.stringify(live()),'표시 이름과 순서를 먼저 저장하거나 취소하세요.')
}
function projectChange(p,mode,what){
 projectSafe();p.mode=mode;db.registry=[...db.registry.filter(x=>x!==p),p];s.order=null;s.guard=null;
 stamp(what,p.code+' · '+p.name,'프로젝트');render();flash(what)
}
Object.assign(actions,{
 move(i,delta){need('admin3');const a=s.order;let j=+i+Number(delta);if(a[j]){[a[i],a[j]]=[a[j],a[i]];render()}},
 orderCancel(){s.order=null;render()},
 projectAdd(){projectSafe();modal('프로젝트 추가',note('기존 미추적 항목과 코드가 같으면 연결을 보존하는 추적 전환을 안내합니다.')+
  form('addProjectForm',field('code','고유 코드','','text','required pattern="[a-zA-Z][a-zA-Z0-9_\\-]{1,22}" placeholder="예) Prairie"')+field('name','표시 이름','','text','maxlength="25" placeholder="비워 두면 코드를 사용합니다."'),'등록 확인',cancel()))},
 archive(i){
  projectSafe();const p=by(db.registry,i),[n,w]=projectLinks(p.code);
  if(n+w)return modal('보관할 수 없습니다',note('공식 계획 '+n+'건과 대기 중인 신규 계획 제안 '+w+'건이 남아 있습니다.','caution')+row(can('schedule0')&&soft('projectPlans:'+p.id,'연결된 일정 보기'),mainBtn('close','확인')));
  ask('프로젝트 보관',`<p>${esc(p.name)}을 추적 목록에서 제외합니다. 코드와 기존 기록은 보관함에 유지됩니다.</p>`,()=>{yes(!sum(projectLinks(p.code),x=>x),'연결 대상을 다시 확인하세요.');projectChange(p,'park','프로젝트 보관')},'보관')
 },
 projectPlans:i=>go('schedule',{project:by(db.registry,i).code,type:'list'}),
 recoverP:i=>moveToLive(i,'보관 프로젝트 복원'),
 promote:i=>moveToLive(i,'미추적 프로젝트 전환')
});
function moveToLive(i,title){
 projectSafe();const p=by(db.registry,i);
 ask(title,`<p><b>${esc(p.code)} · ${esc(p.name)}</b></p>`+note(esc(p.origin)+' · '+esc(p.repo)+' 연결과 이전 기록을 유지하고 추적 목록 끝에 추가합니다.'),()=>projectChange(p,'live',title),'확인 후 추가')
}
submits.projectForm=()=>{
 need('admin3');let out=s.order;yes(out.every(p=>p.name.trim()),'빈 이름을 확인하세요.');
 yes(unique(out.map(p=>norm(p.name))).length===out.length,'표시 이름이 중복됩니다.');
 for(let p of out)p.name=p.name.trim();
 db.registry=[...out,...db.registry.filter(p=>p.mode!=='live')];s.order=null;s.guard=null;stamp('프로젝트 순서·이름 저장',out.map(p=>p.name).join(' · '),'프로젝트');render();flash('목록을 저장했습니다.')
};
submits.addProjectForm=a=>{
 projectSafe();let found=db.registry.find(x=>norm(x.code)===norm(a.code));
 if(found?.mode==='other')return actions.promote(found.id);
 if(found?.mode==='park')return actions.recoverP(found.id);
 yes(!found,'이미 추적 중인 코드입니다.');
 const name=a.name||a.code;yes(!live().some(p=>norm(p.name)===norm(name)),'같은 표시 이름이 있습니다.');
 ask('등록 확인',`<p>${esc(a.code)} · ${esc(name)}</p>`+note('저장 후에는 고유 코드를 수정할 수 없습니다.'),()=>{const id=uid();projectChange({id,origin:'J-'+id,repo:'연결 전',name,code:a.code,mode:'live'},'live','프로젝트 등록')},'등록')
};

// The remaining recovery paths are opt-in exercises, never initial incidents.
const recoverySamples=[
 {flow:0,id:11,title:'회의 채널의 메시지 저장 지연',why:'수집 중 연결이 끊겼습니다. 저장된 원문부터 이어갈 수 있습니다.',code:'SAVE_DELAY',target:'채널 A · 미반영 메시지 2건',price:0,action:'재처리',status:'fail'},
 {flow:1,id:13,title:'검토 후보 추출 실패',why:'작성본은 그대로이며 처리 결과가 없습니다. 확인 후 한 번만 새로 요청합니다.',code:'INPUT_LIMIT',target:'주간 개발 점검 · 공개본 1건',price:22,action:'다시 추출',status:'fail'},
 {flow:5,id:14,title:'이전 주의 처리 중단',why:'같은 주차의 최신 결과가 정상입니다. 원본과 실패 이력은 보존합니다.',code:'OLDER_RESULT',target:'9월 1주',price:0,action:'과거 오류로 분류',status:'fail'}
];
const otherRecoveries=()=>recoverySamples.filter(x=>!by(db.faults,x.id)&&
 (x.id!==11||!db.teams.some(t=>t.ref==='team-4'))&&
 (x.id!==13||db.meetings.some(m=>m.id===0&&!m.removed)));
function recoveryItem(id){
 const current=by(db.faults,id);
 if(current)return current;
 const sample=can('admin5')&&by(otherRecoveries(),id);
 yes(sample,'현재 처리할 수 없는 사례입니다.');return {...sample}
}
function flowBadge(f,items=unresolved().filter(x=>x.flow===f.id)){
 if(f.stopping)return badge('running',f.paused?'재개 처리 중':'중지 처리 중');
 if(f.paused)return badge('paused');
 if(items.some(x=>x.status==='running'))return badge('running');
 if(items.some(x=>x.status==='fail'))return badge('fail');
 if(items.length)return badge('hold',items[0].code==='UNCONFIRMED'?'담당자 확인':items[0].code==='LEDGER_WAIT'?'정산 대기':undefined);
 return f.n?badge('ready'):badge('unknown','대상 없음')
}
function restoreIncidents(v){
 // Older tabs started with three extra errors. Never discard completed or in-flight work.
 v.faults=v.faults.filter(x=>x.status!=='fail'||!by(recoverySamples,x.id)||v.requests.some(r=>r.fault===x.id));
 v.faults.sort((x,y)=>Number(y.id===15)-Number(x.id===15))
}
initializers.push(()=>{
 db.limits=[800,1200,12000];db.wallet=5000;
 const feeds=['채팅','Git 분석','보고서','번역','테스트 종합 평가','회의 후보'];
 for(let d=1;d<=14;d++)for(let j=0;j<6;j++){
  if((j===0&&[2,5,12].includes(d))||(d*3+j)%8===0)continue;
  db.usage.push({day:d,kind:feeds[j],model:j%2?'Birch':'Iris',turns:2+(d+j)%7,tokens:3000+(d+j)*281,price:40+(d*j+5)%48,hit:(d+j)%3>0,chat:j===0?'S-'+d:'',id:'evt-'+d+'-'+j})
 }
 db.flow=['Teams 수집','회의 후보','버전 수집','Git 분석','개발자 현황','주간 보고','업무일지 정리','QA 번역'].map((name,i)=>({id:i,name,paused:false,last:i===7?'':i%2?'09.14 12:58':'09.14 13:10',n:[5,4,9,13,3,2,14,0][i]}));
 db.faults=[
  {flow:4,id:15,title:'외부 응답 도착 여부 미확인',why:'수신 여부가 불분명해 중복 과금 위험이 있습니다. 담당자 확인이 필요합니다.',code:'UNCONFIRMED',target:'집계 작업 D-018',price:0,action:'담당자 전달',status:'hold'},
  {flow:3,id:12,title:'변경 요약 게시 대기',why:'응답은 저장됐지만 정산이 남아 있습니다. 새 호출 없이 반영합니다.',code:'LEDGER_WAIT',target:'PR #91 · 저장 결과 1건',price:0,action:'정산 및 반영',status:'hold'}
 ];
 db.alerts=[{at:'09.14 13:03',channel:'메일',title:'Git 분석 · 게시 지연',state:'전송 기록'}];
 db.billings=[{ref:'PR #91',state:'정산 대기',cost:0},{ref:'집계 작업 D-018',state:'결과 미확인',cost:0}];
});
const money=n=>'$'+(n/100).toFixed(2);
function spend(days=db.bizDay){
 const month=dayIso(days).slice(0,7),events=db.usage;
 return [sum(events.filter(x=>x.day===days),x=>x.price),sum(events.filter(x=>dayIso(x.day).slice(0,7)===month),x=>x.price)]
}
function budget(price=1){
 const [a,b]=spend(),[warn,day,month]=db.limits;
 return a+price>day?'일일 중지액 초과':b+price>month?'월간 중지액 초과':db.wallet<price?'가상 잔액 부족':''
}
function charge(kind,price,key,extras={}){
 if(key&&db.usage.some(x=>x.id===key))return false;
 const why=budget(price);
 if(why){
  db.billings.unshift({ref:kind+' · '+dateStamp(),state:why+' · 차단',cost:0});record('가상 유료 요청 차단',kind+' · '+why,'비용');persist();
  throw Error(why+'로 요청을 중지했습니다. 관리자 설정의 API 비용에서 한도를 확인하세요.')
 }
 db.wallet-=price;db.usage.unshift({day:db.bizDay,kind,price,tokens:price*118,model:price>=18?'Birch':'Iris',hit:price%2===0,id:key||'evt-'+uid(),turns:1,...extras});return true
}
function costPage(){
 const [a,b]=spend(),[warn,max,month]=db.limits,why=budget(),mode=q.cost==='model'?'model':'kind';
 const rows=db.usage.filter(t=>dayIso(t.day).slice(0,7)===dayIso(db.bizDay).slice(0,7));
 const tally=unique(rows.map(x=>x[mode])).map(v=>{let set=rows.filter(x=>x[mode]===v);return [v,set.length,sum(set,x=>x.tokens).toLocaleString(),Math.round(100*set.filter(x=>x.hit).length/set.length)+'%',money(sum(set,x=>x.price))]}).sort((x,y)=>+y[4].slice(1)- +x[4].slice(1));
 const series=Array.from({length:14},(_,i)=>{let day=db.bizDay-i,list=db.usage.filter(x=>x.day===day&&x.chat);return [fmt(day),unique(list.map(x=>x.chat)).length,sum(list,x=>x.turns),sum(list,x=>x.tokens).toLocaleString(),money(sum(list,x=>x.price))]});
 return kpis(metric('오늘 사용액',money(a),'중지 기준 '+money(max)),metric('이번 달',money(b),'월 한도 '+money(month)),metric('남은 일일 예산',money(Math.max(0,max-a)),'경고 '+money(warn)),metric('새 유료 요청',why?'중지':a>=warn?'경고':'가능',why||'채팅 포함'))+
 note('모든 금액은 가상 호출의 추정값입니다. 결제나 외부 전송은 없습니다. 이미 받은 응답은 한도와 관계없이 정산할 수 있습니다.')+
 section('예산 한도',pad(form('limitsForm',grid([['일 경고',warn],['일 중지',max],['월 중지',month]].map(([t,v],i)=>field('lim'+i,t+' (USD)',(v/100).toFixed(2),'number','required min="0" max="99999999.99" step="0.01"')),'cols3')+
  meter(a/max*100)+row(submitBtn('한도 저장'),soft('priceTry','가상 호출 시험'),soft('billConsole','가상 결제 콘솔')))),badge(why?'no':a>=warn?'wait':'yes',why||'가상 예산'))+
 grid([section('이번 달 호출 내역',table([mode==='model'?'모델':'기능','호출','토큰','캐시 적중','추정액'],tally),seg([['cost:kind','기능별'],['cost:model','모델별']],'cost:'+mode)),
 section('요청과 정산',table(['대상','처리 상태','추가 비용'],db.billings.map(x=>[esc(x.ref),esc(x.state),money(x.cost)])),can('admin4')?soft('adminTab:ops','운영 상태'):'','저장된 결과와 신규 요청을 구분합니다.')])+
 section('최근 14일 채팅 사용량',table(['기준일','세션','대화 수','토큰','추정액'],series))+
 fold('예산 변경 이력',auditTable('비용'))
}
submits.limitsForm=a=>{
 need('admin2');const v=[0,1,2].map(i=>Math.round(a['lim'+i]*100));
 yes(v[0]>=0&&v[0]<v[1]&&v[1]<=v[2],'일 경고액은 일 중지액보다 작아야 하며, 일 중지액은 월 중지액을 넘을 수 없습니다.');
 let old=db.limits.map(money).join(' / '),next=v.map(money).join(' / ');
 ask('예산 변경 확인',`<p>기존 ${old}</p><p>변경 ${next}</p>`+note(spend()[0]>=v[1]||spend()[1]>=v[2]?'저장 즉시 새 유료 호출이 중지됩니다.':'새 요청부터 적용합니다.','caution'),()=>{need('admin2');db.limits=v;stamp('예산 변경',old+' → '+next,'비용');render();flash('한도를 적용했습니다.')},'한도 적용')
};
Object.assign(actions,{
 cost:k=>patch({cost:k}),
 billConsole(){need('admin2');modal('가상 결제 콘솔',note('결제 과정을 체험하는 예시입니다. 카드 정보나 실제 돈이 필요하지 않습니다.')+kpis(metric('가상 지갑',money(db.wallet)),metric('시뮬레이션','USD'))+mainBtn('topUp','가상 $10 충전'))},
 topUp(){need('admin2');db.wallet+=1000;stamp('가상 지갑 충전','$10.00','비용');actions.billConsole()},
 priceTry(){need('admin2');ask('가상 호출 시험',note('보고서 생성 1건을 가정합니다. 승인되면 예산에서 $0.50을 차감하고 한도 초과 시에는 $0으로 남깁니다.'),()=>{
  let ok=false;try{ok=charge('보고서',50)}catch(e){render();flash(e.message);return}
  if(ok){db.billings.unshift({ref:'시험 요청',state:'가상 정산 완료',cost:50});stamp('가상 호출','$0.50','비용');render();flash('가상 비용을 반영했습니다.')}
 },'시험 실행')}
});
const flowOf=i=>by(db.flow,i);
function checkFlow(i){let f=flowOf(i);yes(!f?.paused&&!f?.stopping,f.name+' 작업이 중지 상태입니다. 운영 상태를 확인하세요.')}
const unresolved=()=>db.faults.filter(f=>!['done','closed'].includes(f.status));
// One row per unresolved incident, or per pause/resume. Never count a pending
// request a second time when its incident / paused job is already present.
function opsSummary(){
 const faults=unresolved(),pending=db.requests.filter(r=>r.status==='pending');
 const rows=faults.map(f=>{
  const r=pending.find(x=>x.job==='fix'&&x.fault===f.id);
  return {title:f.title,action:'failure:'+f.id,state:r||f.status==='running'?'running':'waiting',
   why:r?'처리 중 · '+f.action+' · R-'+r.id+' · '+r.phase:f.status==='running'?'처리 중입니다.':f.why}
 });
 for(const f of db.flow){
  const r=pending.find(x=>x.job==='pause'&&x.flow===f.id);
  if(!r&&!f.paused&&!f.stopping)continue;
  const moving=!!(r||f.stopping),status=moving?(f.paused?'재개':'중지')+' 처리 중':'중지';
  rows.push({title:f.name+' · '+status,action:'adminTab:ops',state:moving?'running':'paused',
   why:r?'R-'+r.id+' · '+r.phase:moving?'처리 결과를 기다리고 있습니다.':'관리자 설정의 수집·분석 현황에서 재개할 수 있습니다.'})
 }
 const count=state=>rows.filter(r=>r.state===state).length;
 return {faults,rows,waiting:count('waiting'),running:count('running'),paused:count('paused'),total:rows.length}
}
function updateOpsScreen(){
 if(view!=='home'&&!(view==='admin'&&q.tab==='ops'))return;
 if(panel.open){s.refreshOps=true;return}
 render()
}
panel.addEventListener('close',()=>{
 if(panel.open||!s.refreshOps)return;
 delete s.refreshOps;updateOpsScreen()
});
function opsPage(){
 const status=opsSummary(),faults=status.faults,all=q.all==='1',run=permit('admin4','admin5');
 const jobs=db.flow.map(f=>{
  const fails=faults.filter(x=>x.flow===f.id);
  return [`<b>${f.name}</b>`,flowBadge(f,fails),f.last||'미확인',f.n+'건',fails.length?link('failure:'+fails[0].id,fails.length+'건 상세','',actionName(f.name,fails.length+'건 상세')):'—',run&&!f.stopping?soft('pause:'+f.id,f.paused?'재개':'중지','',actionName(f.name,f.paused?'재개':'중지')):meta(f.stopping?'처리 대기':'조회 전용')]
 });
 return kpis(metric('작업 흐름',db.flow.length+'개','가상 수집·분석 작업'),metric('운영 확인',status.total+'건','미해결 '+status.waiting+'건 · 처리 중 '+status.running+'건 · 중지 '+status.paused+'건'),metric('중지한 작업',status.paused+'개','처리 중인 요청은 제외'),metric('새 AI 요청',budget()?'중지':'가능',budget()||'가상 호출'))+
 (!run?note('조회 전용입니다. 복구를 실행하려면 별도 권한이 필요합니다.','caution'):'')+
 section('실패와 보류',table(['작업과 원인','상태','확인할 대상','대응'],(all?db.faults:faults).map(x=>[`<b>${x.title}</b>${meta(x.code)}`,badge(x.status,x.status==='closed'?'이력 보존':undefined),x.target,soft('failure:'+x.id,'상세 보기','',actionName(x.title,'상세 보기'))])),soft('allFaults',all?'미해결만':'과거 이력 포함'),'응답이 확인되지 않은 작업은 다시 호출하기 전에 담당자가 확인합니다.')+
 section('수집·분석 현황',table(['작업','상태','마지막 성공','처리량','미해결','제어'],jobs),soft('refreshJobs','상태 새로고침'))+
 section('복구 요청',db.requests.length?table(['접수 번호','대상','처리 상태','비용','확인 시각'],db.requests.map(x=>['R-'+x.id,esc(x.title),badge(x.status,x.phase),money(x.cost),x.at])):empty('아직 요청이 없습니다.'),run&&otherRecoveries().length?soft('recoveryLab','다른 복구 사례 체험'):'')+
 section('가상 장애 알림',table(['시각','연락 수단','내용','처리'],db.alerts.map(x=>[x.at,x.channel,esc(x.title),x.state])),run?soft('sendTest','알림 시험'):'','실제 메시지 전송 없이 수신함에서 확인합니다.')
}
function opsControls(){need('admin4','admin5')}
function enqueueOps(x,job){
 opsControls();let f=flowOf(x.flow);
 if(job==='fix'){
  checkFlow(x.flow);yes(['fail','hold'].includes(x.status),'이미 접수한 요청입니다.');
  if(x.price)charge(f.name,x.price,'retry-'+x.id);
  if(!by(db.faults,x.id))db.faults.push(x);
  x.status='running'
 }else{yes(!f.stopping,'처리 대기 중입니다.');f.stopping=true}
 const r={id:uid(),started:Date.now(),title:job==='fix'?x.title:f.name+' · '+(f.paused?'재개':'중지'),job,flow:x.flow,fault:x.id,cost:x.price||0,phase:'접수',status:'pending',actor:db.who,at:dateStamp(),readyAt:Date.now()+1450};
 db.requests.unshift(r);stamp('운영 작업 접수','R-'+r.id+' · '+r.title,'운영');render();flash('R-'+r.id+' 요청을 접수했습니다.');tickOps()
}
function tickOps(){
 for(const r of db.requests.filter(t=>t.status==='pending')){
  if(pendingTimers.has('op'+r.id))continue;
  let timer=setTimeout(()=>{
   pendingTimers.delete('op'+r.id);
   if(!db.requests.includes(r)||r.status!=='pending')return;
   if(Date.now()<r.readyAt&&r.phase==='접수'){
    r.phase=r.job==='fix'?'실행 중':'요청 전달 중';persist();
    updateOpsScreen();tickOps();return
   }
   const f=flowOf(r.flow),x=by(db.faults,r.fault);
   r.status='done';r.phase='반영 완료';r.at=dateStamp();
   if(r.job==='fix'){
    x.status=x.id>=14?'closed':'done';
    if(x.id<14){f.last=fmt(db.bizDay)+' '+r.at.slice(-5);f.n++}
    if(x.id===11){let n=syncTeams();f.n+=n-1}
    if(x.id===12){db.billings.find(a=>a.ref==='PR #91').state='정산 완료';if(collectGit())f.n--}
    if(x.id===13){const m=by(db.meetings,0);if(m&&!m.removed)extractMeeting(m,r.actor??0);else r.phase='원본 삭제 · 반영 건너뜀'}
    if(x.id===14)r.phase='제외 · 이력 보존';
    if(x.id===15){r.phase='담당자 전달';db.billings.find(v=>v.ref==='집계 작업 D-018').state='담당자 확인 대기';db.alerts.unshift({at:r.at,channel:'가상 메신저',title:x.title,state:'전달 대기'})}
   }else{f.stopping=false;f.paused=!f.paused;r.phase=f.paused?'중지 확인':'재개 확인'}
   record('처리 상태 갱신','R-'+r.id+' · '+r.phase,'운영',r.actor);persist();updateOpsScreen();
  },Math.max(0,(r.phase==='접수'?r.started+430:r.readyAt)-Date.now()));pendingTimers.set('op'+r.id,timer)
 }
}
Object.assign(actions,{
 refreshJobs(){tickOps();render();flash('최근 처리 상태를 불러왔습니다.')},
 allFaults:()=>patch({all:q.all==='1'?'':'1'}),
 recoveryLab(){
  opsControls();
  modal('다른 복구 사례 체험',stack(note('선택한 사례는 실행을 확인한 뒤에만 이 탭의 처리 이력에 남습니다.'),...otherRecoveries().map(x=>tile('practice:'+x.id,x.action,x.title,ico('arrow')))))
 },
 practice(id){opsControls();actions.failure(id)},
 failure(i){
  need('admin4');const x=recoveryItem(i),f=flowOf(x.flow);
  modal(x.title,stack(row(!by(db.faults,i)?badge('park','가상 복구 연습'):badge(x.status,x.status==='closed'?'처리 이력':undefined),meta(x.code)),`<p>${x.why}</p>`,`<dl><dt>대상</dt><dd>${x.target}</dd><dt>마지막 성공</dt><dd>${f.last||'미확인'}</dd><dt>추가 비용</dt><dd>${money(x.price)}</dd></dl>`,
  !can('admin5')?note('복구 실행은 별도 권한이 필요합니다.'):!['fail','hold'].includes(x.status)?note('이미 처리했거나 접수한 요청입니다.'):f.paused||f.stopping?note('작업이 중지됐습니다. 재개 후 확인하세요.'):form('recoverForm',`<input type="hidden" name="fault" value="${x.id}">`,'처리 미리보기')))
 },
 pause(i){
  opsControls();const f=flowOf(i);
  yes(!db.requests.some(r=>r.flow===f.id&&r.status==='pending'),'이 작업에 접수된 요청을 처리 중입니다. 잠시 뒤 다시 확인하세요.');
  ask(f.name+(f.paused?' 재개':' 중지'),note('선택한 작업만 변경합니다. 접수 후 처리 상태에서 결과를 확인하세요.'),()=>enqueueOps({flow:f.id},'pause'),f.paused?'재개 요청':'중지 요청')
 },
 sendTest(){opsControls();modal('장애 알림 시험',form('alertForm',combo('channel','가상 수신함',['메일','문자','메신저'],'메일')+note('실제 메시지를 보내지 않습니다.'),'가상 수신 확인'))}
});
submits.alertForm=a=>{opsControls();db.alerts.unshift({at:dateStamp(),channel:a.channel,title:'시험 알림 · '+(unresolved()[0]?.title||'복구 완료'),state:'가상 수신 확인'});commit('알림 시험 완료',a.channel)};
submits.recoverForm=a=>{
 opsControls();const x=recoveryItem(a.fault);checkFlow(x.flow);
 ask('처리 미리보기',`<h3>${x.action}</h3><p>${x.target}</p>`+note(x.id===15?'외부 요청을 다시 보내지 않고 담당자에게 확인을 요청합니다. 추가 비용은 없습니다.':x.why+' 추가 비용 '+money(x.price)+' · 확인하면 한 번만 처리합니다.'),()=>enqueueOps(recoveryItem(x.id),'fix'),x.id===15?'담당자에게 전달':x.id===12?'정산하고 반영':x.action+' 실행')
};

actions.mockGit=i=>{
 need('admin0');const m=by(db.members,i);yes(!s.guard?.(),'권한 변경을 먼저 저장하거나 취소하세요.');
 let names=unique([...db.changed,...db.unlinked].map(x=>x.author));
 modal('가상 GitHub 계정 연결',stack(note('가상 연결 정보를 바꾸면 개발자 현황의 대상과 집계가 달라집니다.'),form('gitLinkForm',names.map(n=>{
  let person=db.members.find(v=>v.git.includes(n));
  return check('gitLink',n+(person?' · '+person.name:''),m.git.includes(n),'value="'+esc(n)+'" '+(person&&person.id!==m.id?'disabled':''))
 }).join('')+'<input type="hidden" name="member" value="'+m.id+'">','연결 저장',cancel())))
};
submits.gitLinkForm=(a,_,el)=>{
 need('admin0');let m=by(db.members,a.member),list=new FormData(el).getAll('gitLink');
 for(const d of Object.keys(db.devStates))rememberSummary(+d);
 const before=m.git.join(', ');m.git=list;m.revision++;
 for(let c of db.unlinked)if(list.includes(c.author)&&!db.changed.some(k=>k.pr===c.pr))db.changed.push({...c,id:uid(),person:m.id,feature:null,file:'search/count · verify',sha:'dac80fa',plain:'문서 수를 비교했습니다.',detail:'분류별 개수의 일치 여부를 확인했습니다.',en:['Compared document counts.','Checked counts by category.']});
 s.memberDraft=null;stamp('가상 계정 연결 변경',m.name+' · '+(before||'없음')+' → '+(list.join(', ')||'없음'),'팀원');render()
};
