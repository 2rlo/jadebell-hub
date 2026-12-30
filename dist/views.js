'use strict';
paths.exit='M10 4H4v16h6 M9 12h12 M16 7l5 5-5 5';
const lastWeekday=(day,include=false)=>{let d=day-(include?0:1);while(['토','일'].includes(dow(d)))d--;return d};
const firstDay=day=>day-(new Date(dayIso(day)+'T12:00Z').getUTCDay()+6)%7;
// The weekly language selector translates the report inside the Korean workspace.
const localeKey=()=>db.who+':'+view;
const pageEnglish=()=>q.lang?q.lang==='en':db.languages?.[localeKey()]==='en';
const uiEnglish=()=>(['schedule','people'].includes(view)||(view==='qa'&&q.mode!=='edit'&&!!qaDoc()))&&pageEnglish();
const inEnglish=(a,b)=>uiEnglish()?b:a;
const navEn={home:'Overview',weekly:'Weekly summary',people:'Developer updates',schedule:'Schedule',feature:'Feature review',qa:'Test reports',meetings:'Minutes',versions:'Releases',logs:'Work logs',inbox:'AI review',saved:'Approved records',chat:'AI chat',find:'Search',docs:'Documents',admin:'Settings',empty:'No access',login:'Sign in'};
const englishRoles={owner:'Owner',developer:'Developer',product_coordinator:'Coordinator',sales:'Sales',qa:'QA',qa_viewer:'QA viewer',none:'Custom'};
const englishJobs={'프로젝트 총괄':'Project lead','서비스 개발':'Service development','웹 개발':'Web development','플랫폼 개발':'Platform development','영업':'Sales operations','품질 관리':'Quality assurance','외부 검수':'External reviewer','운영 담당':'Operations','팀 관리':'Team management','등록 대기':'Pending registration','휴직':'On leave','가상 팀원':'Team member'};
const jobLabel=m=>inEnglish(m.job,englishJobs[m.job]||'Team member');
const enNames=['Nahyun Kim','Dohyun Lee','Yujin Han','Jiho Seo','Seoyun Park','Juwon Lim','Siwoo Kang','Jian Choi','Yuna Song','Wujin Bae','Suin Jang'];
const personLabel=i=>uiEnglish()?enNames[i]||'Member '+i:personName(i);
function langBar(report=false){
 const en=report?pageEnglish():uiEnglish(),name=report?'보고서 언어':inEnglish('이 화면의 언어','Page language');
 return `<div class="languageBar" role="group" aria-label="${name}" ${report?'lang="ko"':''}>${report?'<span>보고서 언어</span>':''}${seg([['language:ko','<span lang="ko">한국어</span>'],['language:en','<span lang="en">English</span>']],'language:'+(en?'en':'ko'))}</div>`
}
const switchLabel=m=>m.role==='none'&&!levels(m).length?inEnglish('배정된 메뉴 없음','No menus assigned'):inEnglish(roles[m.role],englishRoles[m.role]);
const markFlow=(i,count=1)=>{const f=flowOf(i);f.last=dateStamp();f.n+=count};
const accessBtn=(k,title,mode='link')=>accessible(k)?(mode==='soft'?soft:link)('go:'+k,title,'arrow'):'';
const badgeN=k=>({inbox:db.records.filter(x=>x.status==='wait').length,logs:db.logs.filter(x=>!x.done).length})[k]||0;
function navItem(k){
 const n=badgeN(k),name=inEnglish(tabs[k],navEn[k]);
 const countText=k==='logs'?inEnglish('미검토 '+n+'건',n+' unreviewed logs'):inEnglish('승인 대기 '+n+'건',n+' pending records');
 return `<button type="button" class="navitem" data-do="go:${k}" aria-label="${esc(name+(n?', '+countText:''))}" ${k===view?'aria-current="page"':''}>${ico(k)}${esc(name)}${n?`<small aria-hidden="true">${n}</small>`:''}</button>`
}
function navigation(){
 return groups.map(([title,items],i)=>{
  let keys=items.filter(k=>k!=='chat'&&accessible(k));
  return keys.length?`<div class="navgroup"><span>${inEnglish(title,['Workspace','Quality','Records','Tools'][i])}</span>${keys.map(navItem).join('')}</div>`:''
 }).join('')
}
function shell(){
 let en=uiEnglish(),t=inEnglish,m=user();
 document.documentElement.lang=en?'en':'ko';$('.skip').textContent=t('본문으로','Skip to content');
 const title=t(tabs[view]||'가상 로그인',navEn[view]);
 const shellTitle=`<svg class="brandArt" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path fill="var(--brand)" d="M13 2h17v16c0 6.7-5 12-12 12H3l7-8h8c2.4 0 4-1.8 4-4V10H6z"/><path fill="var(--brand)" d="M7 13h12l-7 7H0z"/></svg><span>Jadebell <em>Hub</em></span>`;
 let act=!!m?.active&&!m.pending;
 const nav=act?navigation():'';
 const tools=`<div class="tools">${can('find0')?ib('go:find',t('업무 검색','Search'),'find'):''}${btn('help','<span>'+t('체험 안내','Guide')+'</span>','headBtn','help','aria-label="'+t('체험 안내','Guide')+'"')}${ib('reset',t('처음으로 초기화','Reset demo'),'reset')}${can('chat0')?btn('toggleChat','<span>'+t('AI 채팅','Chat')+'</span>','headBtn headerChat','chat','aria-controls="chatDock" aria-expanded="'+!!s.dock?.open+'" aria-label="'+t('AI 채팅','Chat')+'" title="'+t('AI 채팅','Chat')+'"'):''}${accessible('admin')?btn('go:admin','<span>'+t('관리자 설정','Settings')+'</span>','headBtn adminLink','admin','aria-label="'+t('관리자 설정','Settings')+'"'):''}${act?btn('switch',esc(switchLabel(m)),'switcher','user','aria-label="'+esc(t('가상 계정 전환','Switch account')+', '+switchLabel(m))+'"'):''}${act?btn('logout','','icon signOut','exit','title="'+t('가상 로그아웃','Sign out')+'" aria-label="'+t('가상 로그아웃','Sign out')+'"'):''}</div>`;
 const rail=`<nav class="rail" aria-label="${t('업무 메뉴','Main navigation')}">${nav}<div class="railFoot"><a href="https://atlas.jeongwonjo.dev/" target="_blank" rel="noreferrer">${ico('link',16)}${t('Atlas 포트폴리오','Atlas portfolio')} ↗</a>${act?`<button class="who" data-do="switch" aria-label="${esc(personLabel(m.id)+', '+jobLabel(m)+', '+t('계정 전환','Switch account'))}"><span class="avatar a${m.id%3}" aria-hidden="true">${esc(personLabel(m.id).slice(0,1))}</span><span>${esc(personLabel(m.id))}${meta(jobLabel(m))}</span></button>`:''}</div></nav>`;
 const mobile=act?`<nav class="mobile" aria-label="${t('빠른 이동','Shortcuts')}">${['home','weekly','feature','schedule','qa'].filter(accessible).slice(0,4).map(k=>`<button data-do="go:${k}" ${k===view?'aria-current="page"':''}>${ico(k)}${t(({home:'현황',weekly:'주간',feature:'기능 검증',schedule:'일정',qa:'테스트',admin:'관리자'})[k],({home:'Home',weekly:'Weekly',feature:'Review',schedule:'Schedule',qa:'Tests',admin:'Settings'})[k])}</button>`).join('')}<button data-do="menu">${ico('menu')}${t('전체 메뉴','Menu')}</button></nav>`:'';
 const foot=`<footer><span>Jadebell Hub &nbsp; / &nbsp; ${t('조정원 · 포트폴리오 체험판','Jeongwon Jo · Interactive demo')}</span><span>${t('가상 데이터 · 현재 탭에만 저장','Sample data · Saved in this tab only')}</span></footer>`;
 let page=pages[view]();
 return `<header class="top"><div class="topLeft"><button class="brand" data-do="landing" aria-label="${t('Jadebell Hub 첫 화면','Jadebell Hub home')}">${shellTitle}</button><span class="demoTag">DEMO</span></div>${tools}</header>${rail}<main id="main" data-page="${esc(view)}" tabindex="-1" aria-label="${esc(title)}">${!savedOk?note(t('탭 저장 공간이 부족합니다. 새로고침하면 최근 변경이 사라질 수 있습니다.','Storage unavailable. Recent edits may be lost on reload.'),'caution'):''}${page}${foot}</main>${mobile}`
}
const switchList=()=>{
 const t=inEnglish;
 return stack(note(t('가상 회사 계정으로 역할별 권한을 비교하세요. 사전 등록된 계정은 처음 로그인할 때 연결됩니다.','Choose a fictional account to compare permissions. A pending account is linked on first sign-in.')),
 db.members.map(m=>tile('as:'+m.id,personLabel(m.id)+' · '+switchLabel(m),jobLabel(m),
 m.id===db.who?badge('ok',t('현재','Current')):!m.active?badge('park',t('비활성','Inactive')):m.pending?badge('hold',t('첫 로그인','First sign-in')):ico('arrow'),
 undefined,m.id===db.who?'aria-current="true"':'')+
 (!m.active?`<span id="inactive-${m.id}" class="accountError" role="alert"></span>`:'')).join(''),
 user()?soft('logout',t('가상 계정 로그아웃','Sign out')):'')
};
function changeUser(i){
 const m=by(db.members,i);
 if(m&&!m.active){
  const why=inEnglish('비활성 계정은 로그인할 수 없습니다. 다른 계정을 고르거나 관리자 설정에서 다시 활성화하세요.','This account is inactive. Choose another account or reactivate this one in Settings.');
  const root=panel.open?panel:$('#main'),message=root.querySelector('#inactive-'+m.id),button=root.querySelector('[data-do="as:'+m.id+'"]');
  if(!message||!button)throw Error(why);
  message.textContent=why;button.setAttribute('aria-describedby',message.id);
  focusTarget(button);message.scrollIntoView({block:'nearest',behavior:'instant'});return
 }
 if(!guardExit(()=>changeUser(i)))return;
 const prev=user();if(prev)record('로그아웃',prev.handle,'인증');
 db.who=m?.id??-1;
 if(m){if(m.pending){m.pending=false;m.revision++;record('첫 로그인 연결',m.handle,'인증')}record('로그인',roles[m.role],'인증')}
 const ret=s.returnQA;s={};view=m?landing():'login';q={};if(m&&ret&&can('qa0')){view='qa';q=ret}replaceRoute();persist();render(true);if(m&&ret&&!can('qa0'))flash('이 계정은 보고서를 열 수 없습니다.')
}
pages.login=()=>heading('가상 조직 로그인','체험할 역할을 고르면 해당 팀원의 화면이 열립니다.')+section('체험 계정 선택',pad(switchList()));
pages.empty=()=>heading('연결된 메뉴가 없습니다.','관리자에게 열람 권한을 요청하세요.',soft('switch','계정 전환'));
Object.assign(actions,{
 landing:()=>{if(user())go(landing(),salesOnly()?{lang:q.lang}:{}) ;else render(true)},
 menu:()=>modal(inEnglish('전체 메뉴','Menu'),'<div class="drawer">'+(can('find0')?navItem('find'):'')+(can('chat0')?navItem('chat'):'')+navigation()+'</div>'+row(soft('switch',inEnglish('계정 전환','Switch account')),link('help',inEnglish('체험 안내','Guide')))),
 language:lang=>{
  const langCode=lang==='en'?'en':'ko';
  if(!guardExit(()=>actions.language(langCode)))return;
  db.languages??={};db.languages[localeKey()]=langCode;persist();
  patch({lang:langCode==='en'?'en':''});
 },switch:()=>modal(inEnglish('가상 계정 전환','Switch demo account'),switchList()),
 as:i=>changeUser(i),logout:()=>changeUser(-1),
 reset:()=>ask(inEnglish('체험 초기화','Reset demo'),note(inEnglish('이 탭에서 수정한 가상 데이터를 지우고 대표 계정의 첫 화면으로 돌아갑니다.','Discard your changes in this tab and return to the initial owner view.')),()=>{
  pendingTimers.forEach(clearTimeout);pendingTimers.clear();s={};fresh();go('home',{},true,true,true);flash('체험 데이터를 초기화했습니다.')
 },inEnglish('초기화','Reset'))
});
initializers.push(()=>{
 db.logs.forEach(l=>{l.project=team[l.person].project;l.person++;l.rev=1;l.source='Teams';l.rawHistory=[]});
 db.changed.forEach(c=>{c.project=team[c.person].project;c.person++;c.sha='c4b'+String(c.pr*109+17).padStart(4,'0');c.author=by(db.members,c.person).git[0]});
 db.features.forEach(f=>{f.project=team[f.person].project;f.person++});
 db.plans.forEach(p=>{p.person++;p.actualStart=p.actualStart||null;p.actualEnd=p.actualEnd||null});
 db.devStates={3:'ready',4:'ready',7:'ready',8:'ready',9:'ready',10:'ready',11:'ready',14:'absent'};
 db.unlinked=[{author:'fiction/river',day:11,project:'Harbor',title:'check file count',pr:87}];
 db.changed.push({id:uid(),person:1,author:'fiction/dohyun',day:11,pr:86,title:'verify shared column headings',plain:'다른 프로젝트의 주문 표도 열 이름을 점검했습니다.',detail:'주문 목록의 열 제목만 확인했습니다.',project:'Canopy',sha:'5db1a73',file:'order/table · headings',feature:null},{id:uid(),person:1,author:'fiction/dohyun',day:11,pr:85,title:'inspect common util',plain:'여러 화면에서 쓰는 도구를 점검했습니다.',detail:'어느 프로젝트에서 사용할지는 확인이 필요합니다.',project:null,sha:'e9b205a',file:'common · check',feature:null});
});

function comparisonHint(rule){
 if(!can('feature1'))return '요청한 조건과 개발 기록을 비교해 보세요.';
 if(rule?.snapshot&&!rule.dirty)return '판정 내용과 테스트 결과를 비교해 보세요.';
 if(rule?.links.length)return '연결한 변경 기록을 재분석하고 테스트 결과와 비교해 보세요.';
 if(rule?.denied.includes(1))return '거절한 후보에서 변경 #76을 다시 연결해 보세요.';
 if(rule?.version!==1)return '수정한 조건과 관련된 변경 기록을 연결하고 재분석해 보세요.';
 return '목록은 12건인데 파일은 왜 18건일까요? 변경 #76을 연결하고 재분석해 보세요.';
}
function guide(){
 if(uiEnglish())return modal('Interactive demo',stack('<p>I built this tool at work so our CEO could check progress by comparing team logs with code changes. This demo uses sample records and simulated service responses.</p>',note(salesOnly()?'Select a shared plan to compare planned dates with actual progress.':'Switch accounts to see what each role can review or edit.'),soft('switch','Switch demo account','user'),soft('reset','Reset demo','reset')));
 const first=permit('feature0','weekly0'),rule=by(db.features,0)?.rules[1];
 const steps=[
  [can('weekly0'),'01','지난주 업무 요약','주간 보고서에서 마친 일과 남은 일을 확인하세요.','go:weekly'],
  [can('people0'),'02','개발자별 작업 확인','이도현의 업무일지와 쉽게 풀어 쓴 개발 기록을 비교하세요.','samplePerson'],
  [can('feature0'),'03','요청과 결과 비교',comparisonHint(rule),'sampleFeature']
 ].filter(x=>x[0]);
 const cards=`<div class="journey">${steps.map(([,n,t,d,a])=>`<button data-do="${a}"><i>${n}</i><span><b>${t}</b>${a==='sampleFeature'?'<span class="bestPath">추천</span>':''}${meta(d)}</span>${ico('arrow',18)}</button>`).join('')}</div>`;
 modal('체험 안내',`<div class="guideIntro"><h3>${first?'지난주에 요청한 기능, <br>어디까지 됐을까요?':'역할에 따라 보이는 업무가 달라집니다.'}</h3><p>${first?'회사에서 만든 개발 관리 도구입니다. 업무일지와 개발 기록을 한곳에 모아 대표님이 팀의 진행 상황을 직접 확인할 수 있게 했습니다.':'대표 계정으로 바꾸면 팀 전체의 업무와 개발 기록을 확인할 수 있습니다.'}</p></div>`+
 (steps.length?cards:salesOnly()?tile('go:schedule','영업팀 일정 열람','영업팀에 표시된 계획을 선택해 진행 상황을 읽어 보세요.',ico('arrow')):'')+
 `<div class="guideContext">${link('background','제작 배경','docs')}${accessible('admin')?link('go:admin','관리자 설정','admin'):link('switch','계정 전환','user')}</div>`+
 `<p class="guideCaveat">체험판의 팀원, 업무 기록, 외부 서비스 응답은 가상입니다. 변경 내용은 이 탭에만 남습니다.</p>`+
 `<div class="guideFoot">${link('reset','체험 초기화','reset')}${mainBtn('close',view==='home'?'현황 바로 보기':'이 화면 계속 보기','arrow')}</div>`);
 panel.classList.add('guideModal');panel.scrollTop=0
}
function firstVisitGuide(){
 if(view!=='home'||panel.open||s.dock?.open)return;
 const key='jadebell:guide:01';
 try{if(sessionStorage.getItem(key))return;sessionStorage.setItem(key,'1')}catch{}
 guide()
}
Object.assign(actions,{help:guide,sampleFeature:()=>go('feature',{id:0,r:1}),samplePerson:()=>go('people',{id:1,day:11}),overviewDate:(i,d)=>go('schedule',{project:by(db.registry,i).code,anchor:d,type:'time'}),boardWeek:n=>patch({offset:offsetWeek(n),more:''}),boardMore:(i,n)=>{s.more??={};s.more[i+'-'+n]=!s.more[i+'-'+n];render()}});
function boardTable(){
 let start=firstDay(db.bizDay)+offsetWeek(q.offset)*7;
 const names=live().filter(x=>db.plans.some(p=>p.project===x.code&&canSeePlan(p)));
 const cols=[start,start+7],cell=(v,n)=>{
  const list=db.plans.filter(p=>p.project===v.code&&canSeePlan(p)&&(p.start??p.end??Infinity)<n+7&&((p.end??p.start??-Infinity)>=n||(n===firstDay(db.bizDay)&&latePlan(p)))).sort((a,b)=>priorityPlan(a)-priorityPlan(b)||(a.end??Infinity)-(b.end??Infinity));
  if(!list.length)return meta('—');
  const open=s.more?.[v.id+'-'+n];
  return list.slice(0,open?1000:2).map(p=>`<button class="boardPlan" data-do="plan:${p.id}">${planBadge(p)}<span>${esc(p.title)}${meta(personName(p.person)+' · '+period(p))}</span></button>`).join('')+(list.length>2?link('boardMore:'+v.id+':'+n,open?'접기':'+'+(list.length-2)+'건 더 보기'):'')
 };
 return section('주차별 계획',table(['프로젝트',...cols.map((n,i)=>(q.offset&&num(q.offset)?'':i?'다음 주  ':'이번 주  ')+dates(n,n+6))],names.map(v=>[stack(proj(v.code),link('overviewDate:'+v.id+':'+start,'일정 보기')),cell(v,start),cell(v,start+7)]),'boards'),row(soft('boardWeek:'+(offsetWeek(q.offset)-1),'이전 주'),link('boardWeek:0','이번 주'),soft('boardWeek:'+(offsetWeek(q.offset)+1),'다음 주')),'막히거나 기한을 넘긴 일부터 표시합니다.')
}
const withActions=(action,body,style='',extra='')=>`<button type="button" data-do="${esc(action)}" class="${style}" ${extra}>${body}</button>`;
const shortcut=(a,title,ic='arrow')=>withActions(a,esc(title)+ico(ic,15),'stLink');
const maybeBadge=(status,text)=>`<span class="signal state-${esc(status)}">${esc(text||label[status]||status)}</span>`;
const inCharge=x=>x==null?'담당 미정':personName(x);
const miniMark=p=>`<span class="miniMark">${esc(pname(p))}</span>`;
const dateDigits=d=>dayIso(d).slice(-2);
function waitingLinks(operations){
 const choices=[
 [can('logs0'),'go:logs','미검토 업무일지',badgeN('logs')],
 [can('inbox0'),'go:inbox','승인 전 기록',badgeN('inbox')],
 [can('schedule2'),'proposalPage','일정 변경안',proposedPlans().length],
 [can('admin4'),'adminTab:ops','운영 확인',operations?.total??0]
 ];
 return choices.filter(t=>t[0]).map(([,a,t,n])=>withActions(a,`<span>${t}</span><b>${n}</b>${ico('arrow',14)}`,'waitRow')).join('')
}
const workHeading=(title,action='',sub='')=>`<div class="workTitle"><h2>${esc(title)}${sub?'<small>'+esc(sub)+'</small>':''}</h2>${action}</div>`;
function plotCell(p,start,len){
 const end=start+len-1;
 const rect=(left,right,css)=>{
  if(!Number.isFinite(left)||!Number.isFinite(right)||left>end||right<start||left>right)return '';
  let x=Math.max(start,left)-start,y=Math.min(end,right)-start;
  return `<span class="geo ${css}" style="left:calc(${100*x/len}% + 2px);width:calc(${100*(y-x+1)/len}% - 4px)"></span>`
 };
 const actual=p.actualStart!=null?rect(p.actualStart,p.actualEnd??db.bizDay,'actualLine '+p.status):'';
 return `<span class="geoTrack" aria-label="계획 ${period(p)} · 실제 ${dates(p.actualStart,p.actualEnd)}">${rect(p.start,p.end,'planLine')}${actual}</span>`
}
paths.prev='M14 5l-7 7 7 7';paths.next='M10 5l7 7-7 7';
const offsetWeek=v=>Math.max(-52,Math.min(52,Math.trunc(num(v))));
function homeOps(operations){
 if(!can('admin4'))return '';
 const incidents=operations.rows.map(t=>withActions(t.action,'<b>'+esc(t.title)+'</b><span>'+esc(t.why)+'</span>'+ico('arrow',15),'incident')).join('');
 const history=db.flow.map(f=>row(esc(f.name),meta((f.last||'실행 전')+' · '+f.n+'건'),flowBadge(f))).join('');
 return `<section class="homeOps">${workHeading('운영 상태',shortcut('adminTab:ops','운영 상세'))}<div class="incidentRows">${incidents||empty('확인할 작업이 없습니다.')}</div>${fold('최근 처리 내역 · 자동 작업 '+db.flow.length+'개',history)}</section>`
}
function teamCalendar(){
 const week=offsetWeek(q.offset),start=firstDay(db.bizDay)-7+week*7,end=start+13;
 const dates14=Array.from({length:14},(_,i)=>start+i);
 const xs=currentPlans().filter(p=>(p.start!=null||p.end!=null||p.actualStart!=null)&&inRange(p,{start,end})).sort((a,b)=>Number(b.rank===1)-Number(a.rank===1)||(a.start??a.actualStart??a.end)-(b.start??b.actualStart??b.end)||a.id-b.id);
 const expanded=q.more==='1',shown=expanded?xs:xs.slice(0,7);
 const shift=(delta,label,icon)=>btn('boardWeek:'+(week+delta),'','icon',icon,`title="${label}" aria-label="${label}" ${Math.abs(week+delta)>52?'disabled':''}`);
 const calNav=`<div class="calNav"><span aria-live="polite" title="${dayIso(start)} — ${dayIso(end)}">${fmt(start)} — ${fmt(end)}</span>${shift(-1,'이전 주','prev')}${withActions('boardWeek:0','오늘','todayBtn','title="가상 업무일로 돌아가기"')}${shift(1,'다음 주','next')}</div>`;
 const top=`<div class="aTop"><div class="aTitle"><h2 id="teamCalendar">팀 일정</h2>${calNav}</div><div class="aTitle"><span class="plotKey"><i></i>계획<i></i>실제</span>${shortcut('go:schedule','일정 조망')}</div></div>`;
 const days=dates14.map(d=>`<span class="${d===db.bizDay?'now':['토','일'].includes(dow(d))?'off':''}" title="${dayIso(d)}" ${d===db.bizDay?'aria-current="date"':''}><small>${dow(d)}</small><i>${dateDigits(d)}</i></span>`).join('');
 const hdr=`<div class="stripLine plotHead"><span>프로젝트</span><span>계획 이름</span><span>담당자</span><span>상태</span><div class="axisDays">${days}</div><span>진행률</span></div>`;
 const body=shown.map(p=>{
   const details='계획 '+period(p)+' · 실제 '+(p.actualStart==null?'시작일 미기록':dates(p.actualStart,p.actualEnd??db.bizDay));
   const name=[pname(p.project),p.title,inCharge(p.person),planKo[p.status],details,p.progress+'%'].join(' · ');
   return withActions('plan:'+p.id,`${miniMark(p.project)}<b>${esc(p.title)}</b><span class="whoCell">${esc(inCharge(p.person))}</span>${maybeBadge(p.status)}${plotCell(p,start,14)}<span class="scanNum">${p.progress}%</span>`,'stripLine plotRow',`aria-label="${esc(name)}" title="${esc(details)}"`)
 }).join('');
 const more=xs.length>7?withActions('expandCalendar',expanded?'접기':(xs.length-7)+'개 계획 더 보기','plainMore',`aria-expanded="${expanded}" aria-controls="teamRows"`):'';
 return `<section class="scanner" aria-labelledby="teamCalendar">${top}<div class="plotWrap" tabindex="0" role="region" aria-label="팀 일정표"><div id="teamRows" class="plotGrid" style="--todayAt:${db.bizDay>=start&&db.bizDay<=end?(db.bizDay-start+.5)/14*100:-500}%">${hdr}${body}</div></div>${body?'':empty('이 기간에 등록된 계획이 없습니다.')}${more}</section>`
}
function weekLead(){
 const tools=[can('people0')?shortcut('samplePerson','개발자별 작업 확인','people'):'',can('feature0')?shortcut('sampleFeature','요청과 결과 비교','feature'):''].join('');
 if(!can('weekly0'))return tools?`<section>${workHeading('업무 확인')}<div class="taskTools">${tools}</div></section>`:'';
 const w=db.snapshots[0];
 const notes=w.results.slice(0,2).map(x=>withActions(can('logs0')?'openLog:'+x.id:'go:weekly',miniMark(x.project)+'<span>'+esc(x.txt)+'</span>','storyRow')).join('');
 return `<section>${workHeading('지난주에 마친 일',shortcut('go:weekly','주간 요약'),period(weeks[0]))}<p class="workLead">${esc(w.lead)}</p>${notes}${tools?'<div class="taskTools">'+tools+'</div>':''}</section>`
}
pages.home=()=>{
 const header=`<div class="scanHead"><h1>개발 운영 현황</h1><div class="demoBy">${shortcut('background','제작 배경','docs')}<span title="${dayIso(db.bizDay)} 가상 업무일">가상 데이터</span></div></div>`;
 const schedule=can('schedule0'),weekly=weekLead(),operations=can('admin4')?opsSummary():null,requests=waitingLinks(operations);
 const work=weekly||requests?`<div class="underGrid">${weekly}${requests?'<section>'+workHeading('검토할 일')+requests+'</section>':''}</div>`:'';
 const projects=schedule?`<details class="fold projectBoard" ${s.showProjects?'open':''}><summary>프로젝트별 일정</summary><div class="foldBody">${boardTable()}</div></details>`:'';
 return `<div class="aHome">${header}${schedule?teamCalendar():''}${work}${homeOps(operations)}${projects}${!work&&!schedule?empty('현재 계정에 표시할 업무가 없습니다.'):''}</div>`
};
actions.expandCalendar=()=>{
 const expanded=q.more==='1';patch({more:expanded?'':'1'});
 const el=$('.plainMore');if(el){el.focus({preventScroll:true});if(expanded)el.scrollIntoView({block:'nearest'})}
};
document.addEventListener('toggle',e=>{if(e.target.matches('.projectBoard'))s.showProjects=e.target.open},true);

actions.background=()=>modal('이 도구를 만든 과정',stack(
 '<h3>지난주에 부탁한 일, 어디까지 됐어요?</h3>',
 `<ol class="story">${[
 ['개발을 마치고 나서야 알게 된 차이','말로 주고받은 요청을 서로 다르게 이해하곤 했습니다. 기능을 다 만든 뒤에야 차이가 드러났습니다. 요청한 내용과 실제 작업을 나란히 볼 방법이 필요했습니다.'],
 ['업무일지를 모아 주간 보고서 만들기','5월과 6월에는 팀원들이 쓰던 업무일지의 날짜와 형식을 정리했습니다. Teams에 올라온 일지를 모아 주간 보고서를 만드는 작업을 자동화했습니다. 제 컴퓨터에서 실행하던 작업은 서버로 옮겼습니다.'],
 ['대표님께 첫 버전 전달','7월 1일에 대표님이 직접 접속할 수 있도록 첫 버전을 배포했습니다. 6일에는 사용법을 정리해 전달했습니다. 이어서 개발자별로 업무일지와 GitHub에 남긴 코드 변경 기록을 나란히 배치했습니다.'],
 ['써 본 사람의 의견을 듣고 바꾼 화면','8월과 9월에는 테스트 항목을 추가하기 불편하다는 의견을 듣고 추가 버튼을 목록 왼쪽 아래로 옮겼습니다. 개발자 외에 다른 팀원도 읽을 수 있게 변경 기록에 쉬운 설명을 먼저 붙였습니다. 일정표에는 계획과 실제 작업 기간을 함께 표시했습니다.']
 ].map(([a,b])=>`<li><b>${a}</b><p>${b}</p></li>`).join('')}</ol>`,
 note('대표님은 팀원에게 일일이 묻지 않고도 지난주에 마친 일과 남은 일을 확인했습니다. 요청과 달라진 부분은 개발 기록에서 직접 짚어 볼 수 있었습니다.'),
 row(soft('help','체험 안내'),can('feature0')?mainBtn('sampleFeature','직접 비교하기','arrow'):'')));
const inPeriod=(d,w)=>d>=w.start&&d<=w.end;
const latestRun=t=>t.runs.at(-1);
const reportFor=i=>by(db.qaReports,i);
const testsWeek=w=>db.tests.filter(t=>!t.removed&&!reportFor(t.report)?.removed&&t.runs.some(r=>inPeriod(r.day,w)));
function sourceWeek(w){
 let l=db.logs.filter(x=>inPeriod(x.day,w)&&by(db.members,x.person)?.active);
 let ts=testsWeek(w).map(t=>t.runs.filter(r=>inPeriod(r.day,w)).at(-1));
 let changes=db.changed.filter(c=>inPeriod(c.day,w));
 return {l,ts,changes,signature:JSON.stringify([l.map(t=>[t.id,t.rev,t.body,t.result,t.done]),ts,changes.map(x=>x.id)])}
}
function weekSnapshot(i){
 let w=weeks[i],{l,ts,changes,signature}=sourceWeek(w),open=l.filter(x=>!x.done).map(x=>x.id),results=[];
 for(const code of unique(l.map(x=>x.project))){
  let latest=l.filter(x=>x.project===code).sort((a,b)=>b.day-a.day)[0];
  results.push({project:code,txt:latest.body,rest:latest.result,id:latest.id,raw:!latest.done})
 }
 const cnt=k=>ts.filter(r=>r.status===k).length,pass=cnt('pass'),fail=cnt('fail'),hold=cnt('hold');
 const orders=testsWeek(w).filter(t=>t.feature===1).map(t=>t.runs.filter(r=>inPeriod(r.day,w)).at(-1));
 const lead=i===1?'점검 파일과 주문 화면의 범위를 정했습니다.':orders.length&&orders.every(t=>t.status==='pass')?'고객사 주문 조회 검증을 마쳤습니다.':'업무일지 '+l.length+'건과 테스트 '+ts.length+'건을 검토했습니다.';
 const leadEn=i===1?'Defined the scope of the export and customer view.':orders.length&&orders.every(t=>t.status==='pass')?'Verified customer-specific order visibility.':'Reviewed '+l.length+' logs and '+ts.length+' tests.';
 const risks=testsWeek(w).map(t=>({name:t.name,run:t.runs.filter(r=>inPeriod(r.day,w)).at(-1)})).filter(x=>x.run?.status!=='pass');
 return {id:i,risks,leadEn,at:dateStamp(),signature,open,logs:copy(l),changes:changes.length,pass,fail,hold,results,lead,rev:(db.snapshots[i]?.rev||0)+1}
}
function manualVisible(r){return r.who===db.who||r.publications.length>0}
function manualCard(r){
 const own=r.who===db.who,txt=own&&r.draft?r.draft:r.publications[0];
 return tile('readWeekly:'+r.id,txt.title,personName(r.who)+' · '+period(txt)+' · '+(txt.projects.length?txt.projects.map(pname).join(', '):'전체 프로젝트'),own&&r.draft?badge('hold','개인 초안'):badge('ok','공개 v'+r.publications.length))
}
function weeklyText(i){
 const w=weeks[i],snap=db.snapshots[i],t=inEnglish,z=sourceWeek(w),stale=snap.signature!==z.signature;
 const en=pageEnglish(),reportText=(ko,english)=>en?english:ko;
 const sr=snap.results.map(x=>`<article class="summaryRow">${row(proj(x.project),badge(x.raw?'hold':'ok',x.raw?reportText('미검토 초안','Unreviewed'):reportText('검토 완료','Reviewed')))}<h3>${esc(en?logEN(x.id,0,x.txt):x.txt)}</h3><p>${esc(en?logEN(x.id,1,x.rest):x.rest)}</p></article>`).join('');
 const un=snap.open.length,pending=z.l.filter(l=>!l.done);
 const warning=stale?t('검토 결과나 원본이 바뀌었습니다. 보고서 생성 시 미검토 원본 '+un+'건, 현재 미검토 '+pending.length+'건입니다. 최신 내용으로 다시 생성하세요.',
  'Source data changed. Unreviewed logs at generation: '+un+'. Remaining now: '+pending.length+'. Regenerate for the latest results.'):
  t('미검토 원본 '+un+'건이 포함된 보고서입니다. 검토를 마치고 다시 생성하세요.','This report contains '+un+' unreviewed log(s). Review them and regenerate the report.');
 const follow=can('logs0')&&pending.length?link('openLog:'+pending[0].id,t('일지 검토하기','Review log'),'arrow'):'';
 const right=stack(section(t('근거 업무일지','Source logs'),snap.logs.map(x=>can('logs0')?tile('openLog:'+x.id,fmt(x.day)+' · '+personLabel(x.person),x.title,badge(x.done?'ok':'hold',x.done?t('완료','Reviewed'):t('미검토','Unreviewed'))):pad(row(fmt(x.day),personLabel(x.person),badge(x.done?'ok':'hold',x.done?t('완료','Reviewed'):t('미검토','Unreviewed'))))).join(''),badge('ready',snap.logs.length+'건'),en?'한국어 원문과 검토 기록을 엽니다.':''),
 can('weekly2')?section(t('직접 작성한 보고서','Manual reports'),db.manual.filter(manualVisible).map(manualCard).join('')||empty(t('아직 직접 작성한 보고서가 없습니다.','No manual reports yet.')),soft('manual',t('작성','New'),'plus')):'');
 return stack(stale||pending.length?note(warning+follow,'caution'):'',
 kpis(metric(t('업무일지','Logs'),snap.logs.length),metric(t('Git 변경','Changes'),snap.changes),metric(t('테스트 통과','Passed'),snap.pass),metric(t('실패 / 보류','Failed / On hold'),snap.fail+' / '+snap.hold)),
 split(section(reportText('주간 보고서','Weekly report')+' '+badge('live','v'+snap.rev),pad(stack(`<h2>${esc(reportText(snap.lead,snap.leadEn))}</h2>`,sr,`<h3>${reportText('위험과 다음 확인 사항','Risks and next steps')}</h3><p>${esc(reportText(snap.risks.length?snap.risks.map(z=>z.name+' · '+z.run.actual).join(' '):i?'형식을 확정하기 전에 현장 의견을 확인합니다.':'기록된 시험에서 추가로 남은 실패·보류 항목이 없습니다.',snap.risks.length?'Review '+snap.fail+' failed and '+snap.hold+' deferred test(s) with the team.':i?'Check with site staff before choosing a file format.':'There are no failed or deferred tests.'))}</p>`,can('feature0')&&!i?link('sampleFeature',reportText('요구사항과 비교','Compare requirements (Korean)'),'arrow'):'')),langBar(true),snap.at+' · '+reportText('가상 분석 결과','Simulated analysis'),'weeklySummary',en?'lang="en"':'lang="ko"'),right,'mainSide'))
}
pages.weekly=()=>{
 const t=inEnglish,i=q.week==='1'?1:0;
 return stack(heading(t('주간 요약','Weekly summary'),t('업무일지와 변경 내역, 테스트 결과를 한 주 단위로 봅니다.','Review work logs, Git changes and test results for the week.'),can('weekly2')?mainBtn('manual',t('직접 작성','Write report'),'plus'):''),
 bar(seg(weeks.map((w,j)=>['week:'+j,t(w.name,'Week '+(2-j))+' · '+period(w)]),'week:'+i),can('weekly1')?soft('weeklyRun:'+i,t('다시 생성','Regenerate'),'reset'):''),
 weeklyText(i),!can('weekly2')&&db.manual.some(manualVisible)?section(t('직접 작성한 보고서','Manual reports'),db.manual.filter(manualVisible).map(manualCard).join('')):'')
};
Object.assign(actions,{
 week:i=>patch({week:i}),weeklyRun:i=>{
  need('weekly0','weekly1');const old=db.snapshots[i],same=sourceWeek(weeks[i]).signature===old.signature;
  if(same){stamp('보고서 재사용',weeks[i].name);flash(inEnglish('입력이 같아 기존 보고서를 사용했습니다. 추가 비용은 없습니다.','Same input. Reused the existing report at no charge.'));focusTarget('.weeklySummary .boxhead h2');return}
  checkFlow(5);charge('보고서',19);db.reportRevisions.unshift(old);db.snapshots[i]=weekSnapshot(+i);markFlow(5);commit('주간 요약 다시 생성',weeks[i].name,inEnglish('변경한 원본을 반영했습니다.','Report updated.'));focusTarget('.weeklySummary .boxhead h2')
 },
 manual:(id='')=>{
  need('weekly0','weekly2');let r=by(db.manual,id);yes(!r||r.who===db.who,'작성자만 수정할 수 있습니다.');let x=r?.draft||r?.publications[0]||{...weeks[0],projects:[]};
  s.manual=id;modal(r?'보고서 수정 초안':'주간보고 직접 작성',form('weeklyForm',stack(field('title','보고서 제목',x.title||'','text','required maxlength="120"'),pair(dateBox('start','시작일',x.start),dateBox('end','종료일',x.end)),fold('프로젝트 선택 · 비워 두면 전체',row(...live().map(p=>check('pr',p.name,x.projects.includes(p.code),'value="'+esc(p.code)+'"'))),true),richField('body','보고서 본문',x.body||''),note('작성 중인 내용은 본인만 볼 수 있습니다. 공개 시 이전 완료본도 이력에 남습니다.'),row(submitBtn('개인 초안 저장','draft','soft'),submitBtn('완료하고 공개','publish')))),true)
 },
 readWeekly:id=>{
  need('weekly0');let r=by(db.manual,id);yes(r&&manualVisible(r),'열람할 수 없습니다.');
  const out=x=>stack(`<h3>${esc(x.title)}</h3>`,meta(period(x)+' · '+(x.projects.map(pname).join(', ')||'전체 프로젝트')+' · '+x.time),rich(x.body));
  modal('사람이 작성한 주간보고',stack(meta(personName(r.who)),r.who===db.who&&r.draft?fold('나만 보는 초안',out(r.draft),true):'',...r.publications.map((x,i)=>fold('공개본 v'+(r.publications.length-i),out(x),!i)),can('weekly2')&&r.who===db.who?mainBtn('manual:'+id,r.draft?'초안 이어쓰기':'수정 초안 만들기'):''))
 }
});
submits.weeklyForm=(a,action,el)=>{
 need('weekly0','weekly2');let r=by(db.manual,s.manual);yes(!r||db.who===r.who,'다른 사람의 초안입니다.');
 const x={title:a.title,body:a.body,start:dayNum(a.start),end:dayNum(a.end),projects:new FormData(el).getAll('pr'),time:dateStamp()};yes(x.start<=x.end,'시작일과 종료일을 확인하세요.');
 if(!r){r={id:uid(),who:db.who,publications:[]};db.manual.unshift(r)}
 const pub=action==='publish';if(pub)r.publications.unshift(x);r.draft=pub?null:x;commit(pub?'보고서 공개 완료':'개인 초안 저장',pub?x.title:'본인만 열람');actions.readWeekly(r.id)
};

const logEng=[
 ['Added the inspector and date range to inspection exports.','Confirm the row count after filtering by department.'],
 ['Clients can see only their own orders. Private notes are hidden on the detail page.','Verified isolation with another client account.'],
 ['Work records can be searched by title.','Test full text after indexing.'],
 ['The selected date range applies to the file.','The inspector field is next.'],
 ['Separated order lists by account.','Internal notes still need to be hidden.'],
 ['Removed retired documents from the title index.','Checked a sample of results.'],
 ['Only site managers can download inspection files.','The request and button are both blocked for ordinary users.'],
 ['Scoped the order list by client.','Still need to check detail pages.'],
 ['Found why archived items were included.','Exclude them during indexing.'],
 ['Set the column order.','Started the download feature.'],
 ['Agreed with Sales on the fields to show on an order.','Exclude internal notes.'],
 ['Defined document categories.','Preparing category search.'],
 ['Compared two inspection file formats.','Collect feedback before choosing a format.'],
 ['Agreed on the scope of the client order page.','Internal notes will be hidden.']
];
const logEN=(i,j,v)=>i===7&&j===1&&v.startsWith('[불명확]')?'[Unclear] Determine what must be checked on the order details page.':logs[i]&&[logs[i].body,logs[i].result][j]===v?logEng[i][j]:mockEnglish(v);
const changeEng=[
 ['Added the inspector name to each row.','The file shows who inspected each item.'],
 ['Only the selected dates are applied to the file.','The request omits the department filter. Records from other departments are included.'],
 ['Only site managers can download the file.','Requests from ordinary accounts are denied.'],
 ['Hid internal notes on the client page.','The public detail view excludes private notes.'],
 ['Restricted results to the signed-in client.','Orders for other clients are excluded.'],
 ['Excluded archived titles.','No evidence of full text indexing yet.'],
 ['Skipped retired documents.','The previous index is being rebuilt.'],
 ['Added a customer order list.','Only the list changed.'],
 ['Added column titles.','Filtering is outside this change.'],
 ['Added an order preview.','Separated detail and list screens.'],
 ['Unified category labels.','Duplicate categories no longer appear.'],
 ['Exported two trial formats.','Trial only.'],['Split order views by client.','Fields are under review.']
];
const gitPerson=c=>activePeople().find(m=>m.git.some(v=>norm(v)===norm(c.author)));
const developerRoster=()=>activePeople().filter(m=>m.git?.length);
const changeText=(c,j)=>uiEnglish()?changeEng[c.id]?.[j]||c.en?.[j]||[c.title,c.title][j]:[c.plain,c.detail][j];
function collectGit(){
 if(db.changed.some(c=>c.pr===91))return false;
 rememberSummary(14);
 if(db.devStates[14]!=='pending')db.devStates[14]='absent';
 db.changed.unshift({id:uid(),day:14,person:1,project:'Atlas',sha:'7afe391',feature:0,pr:91,title:'log the selected department before export',author:'fiction/dohyun',file:'report/diagnostics · traceSelection',plain:'파일 요청 전 선택한 부서를 확인할 수 있게 했습니다.',detail:'선택 값을 기록하지만 파일의 조회 조건에는 아직 적용하지 않습니다.',en:['Logged the selected department before export.','The filter is recorded, but the export still omits it.']});markFlow(3);return true
}
function changeDetails(c,forReview=false){
 const t=inEnglish;
 return stack(row(proj(c.project||t('분류 확인','Unassigned')),badge('ready','PR #'+c.pr),meta(personLabel(gitPerson(c)?.id??c.person)+' · '+fmt(c.day))),
 '<h3>'+esc(changeText(c,0))+'</h3><p>'+esc(changeText(c,1))+'</p>',
 fold(t('변경 기록과 파일','Commit and files'),stack(`<code>${esc(c.title)}</code>`,meta((registry(c.project)?.repo||'demo/common')+' · '+(c.branch||'main')+' · '+c.sha),meta(c.file)),forReview),
 !forReview&&can('feature0')&&c.feature!=null?link('toFeature:'+c.feature,t('기능 검증 보기','Feature review'),'arrow'):'')
}
function selectedDay(){
 const d=parseInt(q.day,10);
 return withinDates(d)?d:lastWeekday(db.bizDay)
}
function personView(m,d){
 const t=inEnglish,en=uiEnglish(),all=q.span==='week',rng=all?{start:firstDay(d),end:firstDay(d)+6}:{start:d,end:d},
 logs=db.logs.filter(x=>x.person===m.id&&inPeriod(x.day,rng)),ps=db.changed.filter(x=>gitPerson(x)?.id===m.id&&inPeriod(x.day,rng)),state=all?'ready':db.devStates[d];
 let extra=can('admin4')?soft('refreshDev:'+d,all?fmt(d)+' '+t('하루 집계','Run day summary'):t('집계 시뮬레이션','Simulate run'),'reset'):'';
 if(state==='pending')return section(personLabel(m.id),pad(`<p id="devProgress" tabindex="-1" role="status">${esc(fmt(d)+' · '+t('집계 중입니다. 잠시 후 결과가 표시됩니다.','Preparing results. Please wait.'))}</p>`));
 if(!all&&state!=='ready'&&(logs.length||ps.length||state==='absent'))return section(personLabel(m.id),pad(stack(note(t('이 날짜의 현황을 아직 만들지 않았습니다.','No summary has been generated for this date.')),extra)));
 if(!logs.length&&!ps.length)return section(personLabel(m.id),empty(t('업무일지나 연결된 변경 기록이 없습니다.','No work logs or linked changes.')),extra);
 const un=logs.filter(l=>!l.done);
 return stack(section(personLabel(m.id),pad(stack(un.length?note(t('미검토 일지 '+un.length+'건을 포함합니다.','Includes '+un.length+' unreviewed work log(s).'),'caution'):'',
 ...unique([...logs,...ps].map(x=>x.project)).map(code=>{
 const ls=logs.filter(l=>l.project===code),changes=ps.filter(x=>x.project===code);
 return `<article class="changeSet">${code?proj(code):badge('hold',t('분류 확인 필요','Project needs review'))}
 ${ls.map(l=>`<div class="daily">${row(meta(fmt(l.day)),badge(l.done?'ok':'hold',l.done?t('검토 완료','Reviewed'):t('검토 전','Unreviewed')))}<h3>${esc(en?logEN(l.id,0,l.body):l.body)}</h3><p>${esc(en?logEN(l.id,1,l.result):l.result)}</p>${can('logs0')?fold(t('업무일지 원문','Original work log'),rich(l.raw)+link('openLog:'+l.id,t('일지 열기','Open log'),'arrow')):''}</div>`).join('')}
 ${changes.length?`<h3>${t('쉽게 풀어 쓴 변경','Changes in plain language')}</h3>`+changes.map(c=>tile('change:'+c.id,changeText(c,0),fmt(c.day)+' · PR #'+c.pr+' · '+c.sha,ico('git'))).join(''):meta(t('이 프로젝트의 변경 근거가 없습니다.','No Git evidence for this project.'))}</article>`
 }))),extra,(all?period(rng):fmt(d))+' · '+t('일지 '+logs.length+'건 · Git '+ps.length+'건',logs.length+' logs · '+ps.length+' changes')) )
}
pages.people=()=>{
 const t=inEnglish,d=selectedDay(),week=q.span==='week',ms=developerRoster(),m=by(ms,q.id)||ms[0],un=[...db.unlinked,...db.changed].filter(c=>!gitPerson(c));
 return stack(heading(t('개발자별 현황','Developer updates'),t('팀원의 업무일지와 GitHub에 남긴 코드 변경 기록을 비교하세요.','Compare each developer’s work log with their code changes on GitHub.'),langBar()),
 bar(row(soft('devDay:'+(week?d-7:lastWeekday(d)),week?t('이전 주','Previous week'):t('이전 평일','Previous weekday')),dateBox('d',t('기준일','Day'),d,'data-watch="devDate"'),seg([['span:day',t('하루','Day')],['span:week',t('한 주','Week')]],'span:'+(q.span==='week'?'week':'day'))),can('admin4')?soft('simGit',t('가상 GitHub 수집','Simulate GitHub'),'git'):''),
 summaryResult(d),
 un.length?note(esc(t('연결되지 않은 작성자','Unlinked contributors')+' · '+unique(un.map(x=>x.author)).join(', '))+' '+t('활성 계정과 연결되기 전에는 집계에서 제외합니다.','Excluded until linked to an active member.')+(can('admin1')?link('adminTab:members',t('연결 관리','Manage accounts')):''),'caution'):'',
 split(section(t('연결된 팀원','Linked members'),ms.map(v=>tile('person:'+v.id,personLabel(v.id),v.git.join(' · '),uiEnglish()?ico('user'):av(v.id),m.id===v.id)).join('')||empty()),m?personView(m,d):empty()),
 fold(t('정기 생성 기준 · 가상 시계','Schedule · Demo clock'),stack(meta(t('평일 오후 1시에 직전 평일의 자료를 집계합니다. 체험판의 현재 시각은 월요일 오후 3시입니다.','Runs at 1 PM KST on weekdays for the prior working day. Demo time is 3 PM on Monday.')),can('admin4')?link('runScheduled',t('오후 1시 작업 실행','Simulate 1 PM run')):''))
 )
};
function summaryChanges(d){
 return db.changed.filter(c=>c.day===d&&gitPerson(c)).map(c=>c.pr)
}
function rememberSummary(d){
 db.devApplied??={};
 if(!Object.hasOwn(db.devApplied,d))db.devApplied[d]=db.devStates[d]==='ready'?summaryChanges(d):[]
}
function runPeople(d,scheduled=false){
 need('people0','admin4');checkFlow(4);
 yes(withinDates(d),'조회 가능한 기준일을 선택하세요.');
 yes(db.devStates[d]!=='pending',inEnglish('이미 집계 중입니다.','The summary is already running.'));
 rememberSummary(d);
 if(summaryChanges(d).length||db.logs.some(l=>l.day===d))charge('개발자 현황',9);
 db.devRuns??={};
 db.devRuns[d]={scheduled,actor:db.who,readyAt:Date.now()+1550};
 db.devStates[d]='pending';stamp(scheduled?'오후 1시 정기 집계 시작':'현황 집계 시작',fmt(d));
 clearNotice();go('people',{...q,day:d,span:''},false,false);
 focusTarget('#devProgress');resumePeople()
}
const monthDay=d=>dayIso(d).slice(5).split('-').map(Number).join('월 ')+'일';
function summaryMessage(d){
 const r=db.devRuns?.[d];if(!r||!r.added)return '';
 const t=inEnglish,delta=r.added.length,ids=r.added.map(x=>'#'+x).join(', ');
 const when=r.scheduled?t('오후 1시 정기 작업으로 직전 평일인 '+monthDay(d)+' 자료를 다시 집계했습니다.','The 1 PM job rebuilt the summary for the previous weekday ('+fmt(d)+').'):
  t(monthDay(d)+' 집계를 마쳤습니다.','Summary for '+fmt(d)+' is ready.');
 const changes=delta?t('새로 반영한 변경 '+delta+'건 · PR '+ids,'New changes: '+delta+' · PR '+ids):t('새로 반영할 변경이 없습니다.','No new changes to include.');
 return {when,changes,delta,before:r.before,after:r.after}
}
function summaryResult(d){
 if(q.span==='week'||db.devStates[d]!=='ready')return '';
 const status=summaryMessage(d);if(!status)return '';
 const t=inEnglish;
 return `<section id="devResult" class="runResult" tabindex="-1" aria-label="${t('집계 결과','Summary result')}"><div><strong>${esc(status.when)}</strong><p>${esc(status.changes)}</p></div><div class="runCount">${t('팀 Git 변경','Team Git changes')} <b>${status.after}${t('건','')}</b>${status.delta?'<span>'+t('이전 '+status.before+'건','Previously '+status.before)+'</span>':''}</div></section>`
}
function resumePeople(){
 for(const [key,status] of Object.entries(db.devStates)){
  const d=Number(key),k='people'+key;
  if(status!=='pending'||pendingTimers.has(k))continue;
  const workspace=db;
  db.devRuns??={};rememberSummary(d);
  const run=db.devRuns[d]??={scheduled:false,actor:db.who,readyAt:Date.now()+1550};
  pendingTimers.set(k,setTimeout(()=>{
   pendingTimers.delete(k);
   if(db!==workspace||db.devStates[d]!=='pending'||db.devRuns[d]!==run)return;
   const before=db.devApplied[d],after=summaryChanges(d);
   Object.assign(run,{before:before.length,after:after.length,added:after.filter(pr=>!before.includes(pr))});
   db.devApplied[d]=after;db.devStates[d]='ready';markFlow(4);
   record('현황 집계 완료',fmt(d)+' · 팀 Git '+after.length+'건 · 새 변경 '+run.added.length+'건','개발자별 현황',run.actor);persist();
   if(view!=='people'||selectedDay()!==d||q.span==='week')return;
   if(panel.open){s.refreshPeople=d;return}
   const follow=document.activeElement?.id==='devProgress';render();
   if(follow)focusTarget('#devResult');
   const msg=summaryMessage(d);flash(msg.when+' '+msg.changes)
  },Math.max(0,run.readyAt-Date.now())))
 }
}
panel.addEventListener('close',()=>{
 if(panel.open||s.refreshPeople==null)return;
 const d=s.refreshPeople;delete s.refreshPeople;
 if(view==='people'&&selectedDay()===d&&q.span!=='week')render()
});
watches.devDate=el=>{
 if(!validDateInput(el.value)){
  el.value=dayIso(selectedDay());
  flash(inEnglish('기준일은 2025년부터 2028년 사이의 날짜를 연도-월-일 순서로 입력하세요.','Use a date from 2025 to 2028 in YYYY-MM-DD format.'));return
 }
 patch({day:dayNum(el.value)})
};
Object.assign(actions,{
 person:i=>patch({id:i}),span:v=>patch({span:v}),devDay:d=>{if(!withinDates(+d)){flash(inEnglish('조회 가능한 기간을 벗어났습니다.','Outside the available date range.'));return}patch({day:d})},
 change:i=>{need('people0');modal(inEnglish('변경 근거','Change evidence'),changeDetails(by(db.changed,i)))},
 refreshDev:d=>runPeople(+d),runScheduled:()=>runPeople(lastWeekday(db.bizDay),true),
 simGit:()=>{
  need('people0','admin4');checkFlow(3);
  yes(!db.requests.some(r=>r.fault===12&&r.status==='pending'),'이미 복구를 실행하고 있습니다.');if(!collectGit()){flash(inEnglish('새로 가져올 변경이 없습니다.','No new changes.'));return}
  let x=by(db.faults,12);x.status='done';db.billings.find(v=>v.ref==='PR #91').state='정산 완료';stamp('가상 GitHub 변경 수집','PR #91 정산 후 반영');
  go('people',{...q,day:14,id:1,span:''});if(db.devStates[14]==='pending'){focusTarget('#devProgress');flash(inEnglish('변경 #91을 가져왔습니다. 진행 중인 9월 14일 집계에 포함됩니다.','Imported change #91 for the current Sep 14 summary.'));return}
  focusTarget('[data-do="refreshDev:14"]');flash(inEnglish('9월 14일 변경 #91을 가져왔습니다. 집계를 실행해 보세요.','Imported change #91 for Sep 14. Run the summary to view it.'))
 }
});
