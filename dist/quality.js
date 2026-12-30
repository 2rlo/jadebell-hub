'use strict';
const qaCases=r=>db.tests.filter(x=>x.report===r.id&&!x.removed);
const resultsFor=tests=>['pass','fail','hold'].map(k=>tests.filter(c=>latestRun(c)?.status===k).length);
const qaLabel=k=>inEnglish(label[k]||k,({pass:'Passed',fail:'Failed',hold:'On hold',pending:'Pending',ok:'Approved'})[k]||k);
const byReport=id=>id==null||id===''?undefined:db.qaReports.find(r=>String(r.id)===String(id)&&!r.removed);
const qaDoc=()=>byReport(q.report);
const qaLive=()=>db.qaReports.filter(r=>!r.removed);
const qaAccess=()=>need('qa0','qa1');
const currentWork=()=>db.qaDrafts[db.who];
const emptyCase=()=>({id:uid(),name:'',expected:'',actual:'',status:'hold',link:'',condition:'',steps:'',runs:[],slots:[],rev:0});
const qaTargets=()=>db.features.flatMap(f=>f.rules.map((v,i)=>[f.id+'-'+i,f.name+' · '+v.text]));
const toCaseDraft=c=>({...copy(c),status:latestRun(c)?.status||'hold',actual:latestRun(c)?.actual||'',link:c.feature!=null?c.feature+'-'+c.rule:''});
function qaComparisons(tests){
 return tests.filter(c=>latestRun(c)?.status==='fail').map(c=>{
  const h=latestRun(c);return {name:c.name,expected:h.expected??c.expected,actual:h.actual}
 })
}
function qaAnalysis(r){
 const tests=qaCases(r),[pass,fail,hold]=resultsFor(tests),left=tests.filter(t=>latestRun(t)?.status==='hold');
 const summary=`전체 ${tests.length}건 중 ${pass}건이 통과${fail?'했고 '+fail+'건이 실패':''}했습니다.`+(hold?' '+hold+'건은 판단을 보류했습니다.':'');
 const detail=left.length?'추가 확인이 필요합니다. '+left.map(x=>x.name).join(', '):fail?'':tests.length?'기록된 기대 결과를 모두 확인했습니다.':'평가할 사례가 없습니다.';
 return {time:dateStamp(),rev:r.rev,summary,comparisons:qaComparisons(tests),detail,canRelease:pass===tests.length&&pass>0}
}
function restoreAssessments(v){
 for(const r of v.qaReports){
  const a=r.analysis;if(!a||a.comparisons)continue;
  a.summary=a.summary.replace(/ 0건은 판단을 보류했습니다\.$/,'');
  a.comparisons=[];
  if(!a.detail.includes(' → '))continue;
  // Reformat saved results only. A retest must never update a previous assessment.
  if(r.rev===a.rev){
   a.comparisons=qaComparisons(v.tests.filter(c=>c.report===r.id&&!c.removed));
   if(a.comparisons.length){a.detail='';continue}
  }
  a.detail=a.detail.split('\n').filter(line=>{
   const m=line.match(/^(.+?) · (.+?) → (.+)$/);if(!m)return true;
   a.comparisons.push({name:m[1],expected:m[3],actual:m[2]});return false
  }).join('\n')
 }
}
function qaPair(expected,actual){
 const value=v=>esc(v||'—').replace(/(\d[\d,]*건)/g,'<strong>$1</strong>');
 return `<dl class="qaPair"><dt>${inEnglish('기대','Expected')}</dt><dd>${value(expected)}</dd><dt>${inEnglish('실제','Actual')}</dt><dd>${value(actual)}</dd></dl>`
}
function assessmentText(a){
 return `<div class="qaSummary"><p>${esc(a.summary)}</p>${a.comparisons.map(x=>`<div class="qaFinding"><b>${esc(x.name)}</b>${qaPair(x.expected,x.actual)}</div>`).join('')}${a.detail?rich(a.detail):''}</div>`
}
initializers.push(()=>{
 for(let [i,name] of ['점검 결과 파일 검수','고객사 권한 점검','검색 색인 검증'].entries()){
  const r={id:i,title:name,project:projects[i],day:11,author:5,manual:i!==1,purpose:['조회 조건과 내려받은 파일의 일치 여부 확인','다른 고객사 데이터의 노출 여부 확인','업무 문서를 본문과 제목으로 찾을 수 있는지 확인'][i],location:'가상 검수실 '+(i+1),model:'Web · '+['PC','Tablet','Mobile'][i],version:releases[i].tag,mode:'검증 환경',media:[],rev:1,history:[],translations:[],analysis:null};
  db.qaReports.push(r);
  for(const t of db.tests.filter(x=>by(db.features,x.feature).project===r.project)){
   Object.assign(t,{report:i,rev:1,condition:['부서 1개를 선택한 상태','고객사 계정 로그인','시험 문서 등록'][i],steps:['목록을 열고 파일을 내려받아 대조합니다.','주문 목록과 상세를 엽니다.','검사할 단어로 검색합니다.'][i],slots:[],changes:[]});
   t.runs.forEach(run=>{run.who=5;run.expected=t.expected})
  }
  r.analysis=qaAnalysis(r)
 }
 db.snapshots[0]=weekSnapshot(0);db.snapshots[1]=weekSnapshot(1)
});
function qaList(){
 const xs=qaLive().filter(r=>(!q.project||r.project===q.project)&&(!q.from||r.day>=dayNum(q.from))&&(!q.to||r.day<=dayNum(q.to))&&(!q.term||fits([r.title,r.purpose,r.version,...qaCases(r).map(x=>x.name)].join(' '),q.term))).sort((a,b)=>b.day-a.day||b.id-a.id);
 const tests=xs.flatMap(qaCases),[a,b,c]=resultsFor(tests);
 return stack(heading('테스트 기록','프로젝트별 보고서와 사례를 검토합니다. 번역본은 한 건으로 집계합니다.',can('qa1')?row(currentWork()?soft('qaResume','작성 이어가기'):'',mainBtn('qaEdit','보고서 작성','plus')):''),
 `<div class="filterPanel panel">${form('qaFilter',bar(row(sel('project','프로젝트',projectOpts(true),q.project),field('from','시작일',q.from,'date'),field('to','종료일',q.to,'date'),field('term','검색',q.term,'search')),row(link('qaClear','초기화'),submitBtn('조회'))))}</div>`,
 kpis(metric('보고서',xs.length+'건'),metric('통과',a+'건'),metric('실패',b+'건'),metric('보류',c+'건')),
 section('보고서 목록',xs.map(r=>{
  const cs=qaCases(r),[a,b,c]=resultsFor(cs);
  return `<article class="reportItem">${row(proj(r.project),meta(fmt(r.day)+' · '+r.version),r.manual?badge('park','직접 작성'):badge('park','이관본'))}${tile('qaOpen:'+r.id,r.title,'사례 '+cs.length+'개 · 통과 '+a+' / 실패 '+b+' / 보류 '+c,badge(b?'fail':c?'hold':'ok',b?'실패 있음':c?'보류 있음':'검사 완료'))}${row(link('qaPopup:'+r.id,'상세 창'),link('qaOpen:'+r.id,'전체 화면','arrow'),can('qa1')?link('qaEdit:'+r.id,'편집'):'')}</article>`
 }).join('')||empty()))
}
function sampleStill(title,info){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="360" viewBox="0 0 720 360"><rect width="720" height="360" fill="#eff5f2"/><rect x="22" y="24" width="676" height="312" rx="15" fill="white"/><rect x="40" y="48" width="640" height="58" rx="9" fill="#194c3e"/><g font-family="sans-serif" font-size="22" font-weight="bold"><text x="60" y="85" fill="#fff">${esc(title.slice(0,26))}</text><text x="55" y="151" fill="#35544b">${esc(info.slice(0,24))}</text></g>${Array.from({length:4},(_,i)=>`<rect x="55" y="${179+i*35}" width="606" height="25" rx="5" fill="${i%2?'#e7f1ea':'#f1f5f2'}"/><circle cx="75" cy="${191+i*35}" r="6" fill="#23765d"/><rect x="95" y="${185+i*35}" width="${130+i*45}" height="12" rx="4" fill="#bad8cb"/>`).join('')}</svg>`;
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
}
function qaAsset(m,wide=false){
 const tag=m.type==='video'?'video':'img';
 return `<${tag} class="proofImg" style="width:${wide?100:m.width}%" src="${esc(m.src)}" ${tag==='video'?'controls playsinline muted preload="metadata"':'alt="'+esc(m.caption||m.name)+'" loading="lazy"'}>${tag==='video'?'</video>':''}`
}
function mediaFor(r,c,slot){
 if(!can('files0'))return '';
 return r.media.filter(m=>c.slots?.some(s=>s.id===m.id&&s.slot===slot)).map(m=>`<figure>${qaAsset(m)}<figcaption>${esc(m.caption||m.name)} ${link('qaZoom:'+r.id+':'+m.id,inEnglish('확대','Zoom'))}</figcaption></figure>`).join('')
}
function qaReportView(r,popup=false){
 const t=inEnglish,cs=qaCases(r),current=cs.find(v=>String(v.id)===q.tc)||cs[0],a=r.analysis,en=uiEnglish();
 const tr=r.translations.find(x=>x.status==='yes'&&x.rev===r.rev),raw=en&&tr?tr:r;
 const d=current,translated=raw.cases?.find(y=>y.id===d?.id)||current,run=d&&latestRun(d);
 const tool=row(popup?soft('qaOpen:'+r.id,t('전체 화면','Full page')):soft('qaPopup:'+r.id,t('상세 창','Dialog')),soft('qaCopy:'+r.id,t('링크 복사','Copy link'),'link'),can('qa1')?mainBtn('qaEdit:'+r.id,t('편집','Edit'),'logs'):'');
 let status=a&&r.rev!==a.rev?t('수정 후 재생성 필요','Out of date'):t('평가 완료','Ready');
 const evaluation=section(t('AI 종합 평가','AI assessment'),pad(stack(r.assessmentError?note(esc(r.assessmentError),'caution'):'',a?stack(assessmentText(a),meta(status+' · '+a.time+' · '+t('가상 분석','Simulated result'))):empty(t('평가 전입니다.','Pending evaluation.')))),can('qa1')?soft('qaAI:'+r.id,t('재생성','Regenerate'),'spark'):'');
 const entry=d?section(esc(translated.name),pad(stack(detailList([[t('전제 조건','Conditions'),rich(translated.condition)],[t('실행 절차','Steps'),rich(translated.steps)],[t('기대 결과','Expected'),rich(translated.expected)+mediaFor(r,d,'expected')],[t('실제 결과','Actual'),rich(translated.actual??run?.actual)+mediaFor(r,d,'actual')]]),
 row(can('qa1')?mainBtn('qaRun:'+d.id,t('재시험 기록','Retest'),'plus'):'',can('qa2')?soft('qaHide:'+d.id,t('사례 삭제','Remove case')):''),
 fold(t('실행 이력 ','Runs ')+d.runs.length,[...d.runs].reverse().map(h=>`<article class="history">${row(badge(h.status,qaLabel(h.status)),meta(fmt(h.day)+' · '+personLabel(h.who)))}${qaPair(h.expected??d.expected,h.actual)}</article>`).join(''),true))),badge(run?.status||'hold',qaLabel(run?.status||'hold'))):empty(t('남아 있는 사례가 없습니다.','No cases.'));
 const titleTag=popup?'h2':'h1';
 const text=stack(`<div class="reportTitle">${row(proj(r.project),badge('park','v'+r.rev),meta(dayIso(r.day)+' · '+personLabel(r.author)))}<${titleTag}>${esc(raw.title)}</${titleTag}>${bar(tool,langBar())}</div>`,
 en&&!tr?note('No approved translation for this revision. Original text is shown.'):'',
 detailList([[t('시험 목적','Purpose'),rich(raw.purpose)],[t('장소','Location'),esc(raw.location)],[t('모델','Model'),esc(r.model)],[t('버전','Version'),esc(r.version)],[t('모드','Mode'),esc(raw.mode)]]),
 evaluation,split(section(t('테스트 사례','Test cases')+' · '+cs.length,cs.map(c=>tile('qaPick:'+c.id,raw.cases?.find(x=>x.id===c.id)?.name||c.name,fmt(latestRun(c)?.day),badge(latestRun(c)?.status||'hold',qaLabel(latestRun(c)?.status||'hold')),d===c)).join('')),entry),
 can('files0')&&r.media.length?section(t('첨부 자료','Media'),pad(grid(r.media.map(m=>`<div>${qaAsset(m)}${meta(m.caption||m.name)}${row(link('qaZoom:'+r.id+':'+m.id,t('크게 보기','View')),can('files1')&&db.who===m.who?link('qaCaption:'+r.id+':'+m.id,t('설명 수정·삭제','Edit media')):'')}</div>`),'mediaShelf'))):'',
 fold(t('번역과 검토','Translation'),stack(...r.translations.map(x=>row(badge(x.status,x.status==='yes'?t('확정','Approved'):t('초안','Draft')),meta(x.time+' · v'+x.rev),can('qa1')?link('translateEdit:'+x.id,t('검토','Review')):'')),can('qa1')?soft('translateQA:'+r.id,t('영문 초안 만들기','Create translation')):meta(t('열람 전용','Read-only'))),true),
 fold(t('변경 이력','History'),historyBox(r.history)),can('qa2')&&r.manual?link('qaDelete:'+r.id,t('직접 작성한 보고서 삭제','Delete manually written report')):'');
 return popup?text:stack(bar(soft('qaBack',t('목록으로','Report list')),meta(t('전체 화면','Full page'))),text)
}
pages.qa=()=>{
 if(q.mode==='edit'&&currentWork()&&can('qa1'))return qaWorkbench();
 let r=qaDoc();if(r&&!q.popup)return qaReportView(r);
 return (q.report&&!r?note('삭제되었거나 열 수 없는 보고서입니다. 목록에서 다시 선택하세요.','caution'):'')+qaList()
};
previews.qa=()=>{
 let r=qaDoc();if(q.mode==='edit'&&currentWork()&&can('qa1')){qaFocus();return}
 if(q.popup&&r){modal(inEnglish('테스트 보고서','Test report'),qaReportView(r,true),true);s.onExit=()=>{patch({popup:null,report:null,tc:null,lang:null});return false}}
};
submits.qaFilter=a=>{yes(!a.from||!a.to||a.from<=a.to,'기간을 확인하세요.');go('qa',a)};
async function copyURL(value){
 try{await navigator.clipboard.writeText(value);flash(inEnglish('주소를 복사했습니다.','URL copied.'));return true}
 catch{modal(inEnglish('주소 선택','Copy URL'),field('url',inEnglish('주소를 복사하세요.','Select and copy'),value,'text','readonly autofocus'));$('#panel input').select();return false}
}
function qaHistory(r,what,info){
 const h={what,info,time:dateStamp(),name:personName(db.who)};r.history.unshift(h);r.rev++;db.qHistory.unshift({...h,report:r.id})
}
function qaUpdate(r,msg){stamp(msg,r.title);render();flash(msg)}
Object.assign(actions,{
 qaCase:id=>{need('qa0');const c=by(db.tests,id);yes(c&&!c.removed&&byReport(c.report),'테스트가 삭제되었습니다.');go('qa',{report:c.report,tc:c.id})},
 qaClear:()=>go('qa'),qaOpen:id=>patch({report:id,popup:null,tc:q.report===id?q.tc:null},true,false),qaPopup:id=>patch({report:id,popup:1},false,false),
 qaPick:i=>patch({tc:i},false,false),qaBack:()=>patch({report:null,popup:null,lang:null,tc:null,mode:null},true,false),
 qaCopy:id=>{need('qa0');yes(byReport(id),'삭제된 보고서입니다.');return copyURL(urlFor('qa',{report:id,tc:q.tc,lang:q.lang}))},
 qaAI:id=>{qaAccess();const r=byReport(id);try{charge('테스트 종합 평가',17);r.analysis=qaAnalysis(r);r.assessmentError='';qaUpdate(r,'종합 평가 재생성')}catch(e){r.assessmentError=e.message;persist();render();errorMsg(e)}},
 qaRun:id=>{
  qaAccess();let c=by(db.tests,id);s.retest={id:c.id,rev:c.rev,reportRev:byReport(c.report).rev};
  modal('재시험 기록',form('qaRunForm',stack(note(esc(c.expected)),dateBox('day','시험일',db.bizDay),combo('status','결과',['pass','fail','hold'].map(k=>[k,label[k]]),'pass'),field('actual','실제 결과','','area','required maxlength="1800"')),'실행 기록 저장',cancel()))
 },
 qaHide:id=>{
  need('qa0','qa2');let c=by(db.tests,id),r=byReport(c.report),rev=r.rev;
  ask('사례를 삭제할까요?',note('현재 목록에서 숨깁니다. 이전 실행 이력은 보고서 변경 이력에 보존합니다.'),()=>{
   yes(!c.removed&&rev===r.rev,'최신본을 다시 확인하세요.');c.removed=true;qaHistory(r,'사례 삭제',c.name+'\n'+c.runs.map(x=>fmt(x.day)+' · '+label[x.status]+' · '+x.actual).join('\n'));qaUpdate(r,'테스트 사례 삭제')
  },'삭제')
 },
 qaDelete:id=>{
  need('qa0','qa2');const r=byReport(id),rev=r.rev;yes(r.manual,'직접 작성한 보고서만 삭제할 수 있습니다.');
  ask(inEnglish('직접 작성한 보고서 삭제','Delete manually written report'),note(esc(r.title)+' · 연결된 사례와 함께 목록에서 사라집니다.','caution'),()=>{yes(!r.removed&&rev===r.rev,'최신 상태를 확인하세요.');r.removed=true;qaHistory(r,'보고서 삭제',r.title);stamp('보고서 삭제',r.title);actions.qaBack()},'삭제')
 }
});
submits.qaRunForm=a=>{
 qaAccess();let c=by(db.tests,s.retest.id),r=byReport(c.report);yes(r&&!c.removed&&c.rev===s.retest.rev&&r.rev===s.retest.reportRev,'다른 검토자가 먼저 저장했습니다.');
 c.runs.push({actual:a.actual,status:a.status,day:dayNum(a.day),who:db.who,expected:c.expected});c.rev++;qaHistory(r,'재시험 · '+c.name,label[a.status]+' · '+a.actual);qaUpdate(r,'재시험 기록 저장')
};

function startQA(id){
 qaAccess();
 const r=id==null?null:byReport(id);yes(id==null||r,'조회할 수 없는 보고서입니다.');
 const draft=()=>{const cases=r?qaCases(r).map(toCaseDraft):[];if(!cases.length)cases.push(emptyCase());
 db.qaDrafts[db.who]={base:r?.rev??0,report:r?copy({...r,history:[],translations:[],analysis:null}):{id:null,title:'',purpose:'',day:db.bizDay,author:db.who,project:live()[0]?.code,location:'',model:'',mode:'',version:'',media:[],rev:0},cases,at:0,common:'',steps:'',failed:[],positions:{},origin:copy(q)};
 persist();go('qa',{mode:'edit'})};
 if(currentWork())ask('이전 작성 내용 교체',note('미저장 작업이 있습니다. 이어 쓰려면 취소한 뒤 작성 이어가기를 누르세요.','caution'),draft,'새로 시작');else draft()
}
function qaPull(){
 let w=currentWork(),el=$('#qaWriter');if(!w||!el)return;
 let a=Object.fromEntries(new FormData(el)),r=w.report,c=w.cases[w.at];
 for(let k of ['title','purpose','location','model','version','mode','project'])r[k]=a[k]??r[k];
 r.day=a.day?dayNum(a.day):null;
 for(let k of ['name','expected','actual','status','condition','steps','link'])c[k]=a[k]??c[k];
 w.common=a.sharedC;w.steps=a.sharedS;w.positions[c.id]=window.scrollY;
 w.inputScroll=Object.fromEntries([...el.querySelectorAll('textarea')].map(x=>[x.name,x.scrollTop]));
 w.stall=!!a.failCommon;w.stallMedia=!!a.failMedia
}
function qaFocus(){
 let w=currentWork();if(!w)return;
 let c=w.cases[w.at];
 for(let el of $$('#qaWriter textarea'))el.scrollTop=c.offsets?.[el.name]||0;
 if(!s.qaNoScroll)window.scrollTo(0,w.positions[c.id]||0);s.qaNoScroll=false
}
function rerenderWork(){persist();render()}
function qaSwitch(i){
 qaAccess();let w=currentWork();qaPull();w.cases[w.at].offsets=w.inputScroll;
 if(i==null){w.cases.push(emptyCase());i=w.cases.length-1}
 w.at=+i;rerenderWork();if(w.positions[w.cases[w.at].id]==null)$('#caseZone')?.scrollIntoView({block:'start'})
}
function inlineMedia(w,c,k){
 return c.slots.filter(x=>x.slot===k).map(z=>by(w.report.media,z.id)).filter(Boolean).map(m=>`<div>${qaAsset(m)}${row(meta(m.caption||m.name),link('unembed:'+m.id+':'+k,'본문에서 빼기'))}</div>`).join('')
}
function qaWorkbench(){
 let w=currentWork(),r=w.report,c=w.cases[w.at];let existing=byReport(r.id);
 const metaFields=stack(pair(field('title','보고서 제목',r.title,'text','required maxlength="110"'),combo('project','프로젝트',projectOpts(),r.project,'','required')),field('purpose','시험 목적',r.purpose,'area','required maxlength="2000"'),pair(dateBox('day','시험일',r.day),field('location','장소',r.location)),pair(field('model','모델',r.model),field('version','버전',r.version)),field('mode','동작 모드',r.mode));
 const applyShared=stack(pair(field('sharedC','공통 전제 조건',w.common,'area'),field('sharedS','공통 절차',w.steps,'area')),row(soft('qaApplyShared','빈칸에만 적용'),check('failCommon','마지막 사례 처리 실패 체험',w.stall)),w.sharedNote?note(esc(w.sharedNote)+(w.failed.length?link('qaCommonRetry','남은 사례만 재시도'):''),w.failed.length?'caution':''):'');
 const files=permit('files0','files1')?section('사진·영상',pad(stack(note('가상 자료 또는 공개해도 되는 예시 파일만 사용하세요. 외부로 전송하지 않습니다. 파일당 700 KB, 전체 2 MB까지 탭에 보관합니다.'),
 row(soft('qaStill','예시 사진','plus'),soft('qaVideo',s.videoBusy?'영상 만드는 중':'예시 영상','plus',s.videoBusy?'disabled':''),field('media','로컬 파일','','file','accept="image/png,image/jpeg,image/webp,video/webm,video/mp4" data-watch="qaMedia"')),
 check('failMedia','다음 가상 업로드 실패 체험',w.stallMedia),
 ...r.media.map(m=>`<article class="mediaEdit">${qaAsset(m)}<div>${row(esc(m.name),badge(m.failed?'fail':'ok',m.failed?'업로드 실패':'첨부 가능'))}${field('caption'+m.id,'설명',m.caption,'text','maxlength="180" data-caption="'+m.id+'" '+(m.who===db.who?'':'disabled'))}${field('width'+m.id,'표시 크기 (%)',m.width,'range','min="25" max="100" data-size="'+m.id+'"')}${row(m.failed?mainBtn('qaRetry:'+m.id,'업로드 재시도'):'',link('embed:'+m.id+':expected','기대 결과에 사용'),link('embed:'+m.id+':actual','실제 결과에 사용'),m.who===db.who?soft('removeMedia:'+m.id,'삭제'):'')}</div></article>`)))):'';
 return stack(heading(existing?'테스트 보고서 편집':'테스트 보고서 작성','다른 사례를 열어도 현재 탭에 글과 첨부가 남습니다.',row(soft('qaCancelWork','작성 취소'),soft('qaPause','나중에 계속'))),
 form('qaWriter',stack(section('기본 정보',pad(metaFields)),fold('여러 사례에 공통 조건 적용',applyShared,!!w.sharedNote),
 `<div id="caseZone">${split(section('사례 '+w.cases.length+'개',w.cases.map((x,i)=>tile('qaWork:'+i,(i+1)+'. '+(x.name||'새 테스트'),x.expected||'기대 결과를 입력하세요.',w.failed.includes(x.id)?badge('fail','적용 실패'):badge(x.status),w.at===i)).join('')+pad(mainBtn('qaAddCase','사례 추가','plus'))),
 stack(section('사례 '+(w.at+1),pad(stack(field('name','사례 이름',c.name,'text','required maxlength="110"'),combo('link','관련 요구사항',[['','연결 안 함'],...qaTargets()],c.link),
 field('condition','전제 조건',c.condition,'area'),field('steps','실행 절차',c.steps,'area'),field('expected','기대 결과',c.expected,'area','required'),inlineMedia(w,c,'expected'),field('actual','실제 결과',c.actual,'area','required'),inlineMedia(w,c,'actual'),combo('status','결과',['pass','fail','hold'].map(k=>[k,label[k]]),c.status))),
 w.cases.length>1&&!by(db.tests,c.id)?link('qaRemoveNew','새 사례 빼기'):''),files))}</div>`,
 `<div class="saveRow">${meta('사례 '+w.cases.length+'개 · '+r.media.length+'개 첨부')}${soft('qaPause','나중에 계속')}${submitBtn('보고서와 사례 저장')}</div>`)))
}
function qaAttach(src,type,name){
 qaAccess();need('files1');qaPull();let w=currentWork();yes(w,'작성 화면으로 돌아가세요.');
 let size=src.length+db.qaReports.filter(r=>r.id!==w.report.id).flatMap(r=>r.media).concat(w.report.media).reduce((n,x)=>n+x.src.length,0);
 yes(size<=2667000,'가상 첨부 공간이 부족합니다. 이전 파일을 제거하거나 작은 파일을 사용하세요.');
 let id=uid(),c=w.cases[w.at];
 w.report.media.push({id,src,type,name,who:db.who,caption:'',width:60,failed:w.stallMedia});c.slots.push({id,slot:'actual'});w.stallMedia=false;rerenderWork();flash('실제 결과에 첨부했습니다.')
}
function fileData(file){return new Promise((ok,reject)=>{let rd=new FileReader();rd.onload=()=>ok(rd.result);rd.onerror=()=>reject(Error('파일을 읽지 못했습니다.'));rd.readAsDataURL(file)})}
async function qaSampleVideo(){
 qaAccess();yes(window.MediaRecorder&&HTMLCanvasElement.prototype.captureStream,'이 환경에서는 예시 영상을 만들 수 없습니다. 사진이나 로컬 영상을 사용하세요.');
 if(s.videoBusy)return;const w=currentWork();s.videoBusy=true;
 let canvas=document.createElement('canvas');canvas.width=480;canvas.height=240;let ctx=canvas.getContext('2d');
 let stream=canvas.captureStream(12),chunks=[],rec=new MediaRecorder(stream,{videoBitsPerSecond:310000});
 try{
 const stopped=new Promise((ok,no)=>{rec.onstop=ok;rec.onerror=()=>no(Error('영상 생성 실패'));rec.ondataavailable=e=>chunks.push(e.data)});
 rec.start();flash('가상 시험 기록을 만들고 있습니다.');
 for(let i=0;i<=18;i++){
  ctx.fillStyle='#123b31';ctx.fillRect(0,0,480,240);ctx.fillStyle='white';ctx.font='bold 22px sans-serif';ctx.fillText('SAMPLE   /   EXPORT TEST',35,60);ctx.font='18px sans-serif';ctx.fillText('Visible rows     12',35,108);ctx.fillText('Exported rows  '+i,35,155);ctx.fillStyle=i<=12?'#b4efd0':'#ffb585';ctx.fillRect(35,180,390*i/18,15);await new Promise(r=>setTimeout(r,92))
 }
 rec.stop();await stopped;
 const blob=new Blob(chunks,{type:rec.mimeType||'video/webm'});yes(blob.size>0,'영상 데이터가 없습니다.');
 if(currentWork()===w&&$('#qaWriter'))qaAttach(await fileData(blob),'video','export-demo.webm')
 }finally{stream.getTracks().forEach(t=>t.stop());s.videoBusy=false;const b=$('[data-do="qaVideo"]');if(b){b.disabled=false;b.lastChild.textContent='예시 영상'}}
}
watches.qaMedia=async el=>{
 const file=el.files[0];if(!file)return;
 yes(file.size<=700000&&/^(image\/(png|jpeg|webp)|video\/(webm|mp4))$/.test(file.type),'PNG, JPEG, WebP, WebM, MP4 파일을 700 KB 이내로 선택하세요.');
 const w=currentWork(),src=await fileData(file);if(w===currentWork())qaAttach(src,file.type.startsWith('video')?'video':'img',file.name)
};
function commonCases(retry=false){
 qaAccess();qaPull();let w=currentWork(),failed=[],count=0,filled=0;
 yes(w.common.trim()||w.steps.trim(),'공통 조건 또는 절차를 입력하세요.');
 const arr=w.cases.filter(c=>(!retry||w.failed.includes(c.id))&&(!c.condition.trim()&&w.common.trim()||!c.steps.trim()&&w.steps.trim()));
 for(let c of arr){
  if(!retry&&w.stall&&c===arr.at(-1)){failed.push(c.id);continue}
  if(!c.condition.trim()&&w.common){c.condition=w.common;filled++}
  if(!c.steps.trim()&&w.steps){c.steps=w.steps;filled++}count++
 }
 w.stall=false;w.failed=failed;w.sharedNote=`${count}개 사례의 빈칸 ${filled}곳을 채웠습니다. 기존 입력은 유지했습니다. ${failed.length?failed.length+'개 남음.':''}`;rerenderWork()
}
Object.assign(actions,{
 qaEdit:startQA,qaResume:()=>{qaAccess();go('qa',{mode:'edit'})},qaWork:i=>qaSwitch(i),qaAddCase:()=>qaSwitch(),
 qaRemoveNew:()=>{qaAccess();qaPull();let w=currentWork();yes(w.cases.length>1&&!by(db.tests,w.cases[w.at].id),'기존 사례는 삭제 권한이 필요합니다.');w.cases.splice(w.at,1);w.at=0;rerenderWork()},
 qaCancelWork:()=>{const w=currentWork();ask('작성 내용 삭제',note('이 작업에서 작성한 미저장 내용과 첨부만 지웁니다.'),()=>{delete db.qaDrafts[db.who];persist();go('qa',w.origin||{})},'작성 취소')},
 qaPause:()=>{qaPull();persist();go('qa',{});flash('작성 이어가기로 돌아올 수 있습니다.')},
 qaApplyShared:()=>commonCases(),qaCommonRetry:()=>commonCases(true),
 qaStill:()=>{qaPull();let c=currentWork().cases[currentWork().at];qaAttach(sampleStill(c.name||'테스트 화면',c.actual||'화면 12건 / 파일 18건'),'img','qa-sample.svg')},
 qaVideo:qaSampleVideo,
 qaRetry:i=>{qaAccess();need('files1');qaPull();by(currentWork().report.media,i).failed=false;rerenderWork();flash('가상 업로드를 다시 실행했습니다.')},
 embed:(i,slot)=>{qaAccess();qaPull();let w=currentWork(),c=w.cases[w.at];yes(!c.slots.some(x=>x.id===+i&&x.slot===slot),'이미 사용 중인 자료입니다.');c.slots.push({id:+i,slot});rerenderWork()},
 unembed:(i,k)=>{qaAccess();qaPull();let w=currentWork(),c=w.cases[w.at];c.slots=c.slots.filter(v=>v.id!==+i||v.slot!==k);rerenderWork()},
 removeMedia:i=>{
  qaAccess();need('files1');qaPull();let w=currentWork(),m=by(w.report.media,i);yes(m.who===db.who,'직접 등록한 자료만 삭제할 수 있습니다.');
  const used=sum(w.cases,x=>x.slots.filter(z=>z.id===m.id).length);yes(!used,'본문 '+used+'곳에서 사용 중입니다. 먼저 본문에서 빼 주세요.');
  w.report.media=w.report.media.filter(v=>v!==m);rerenderWork()
 },
 qaZoom:(i,j)=>{need('qa0','files0');const m=by(byReport(i).media,j);modal(m.caption||m.name,qaAsset(m,true)+row(soft('returnReport','보고서로 돌아가기')),true)},
 returnReport:()=>render(),
 qaCaption:(i,j)=>{
  need('qa0','files1');let r=byReport(i),m=by(r.media,j);yes(m.who===db.who,'본인 자료만 편집할 수 있습니다.');s.attach={i,j,rev:r.rev};
  modal('첨부 설명',form('captionForm',field('caption','설명',m.caption,'text','maxlength="200"')+row(submitBtn('자료 삭제','remove','soft'),submitBtn('설명 저장'))))
 }
});
submits.captionForm=(a,b)=>{
 need('qa0','files1');const {i,j,rev}=s.attach,r=byReport(i),m=by(r.media,j);
 yes(r.rev===rev&&db.who===m.who,'이 첨부를 변경할 수 없습니다.');
 if(b==='remove'){yes(!qaCases(r).some(c=>c.slots.some(x=>x.id===+j)),'사용 중인 자료입니다. 편집 화면에서 본문 연결을 먼저 해제하세요.');r.media=r.media.filter(x=>x!==m)}else m.caption=a.caption;
 qaHistory(r,'첨부 변경',m.name);qaUpdate(r,'첨부 변경 완료')
};

submits.qaWriter=()=>{
 qaAccess();qaPull();const w=currentWork(),v=w.report,prior=byReport(v.id),newTests=w.cases.filter(c=>!by(db.tests,c.id));
 yes(v.id===null||prior&&prior.rev===w.base,'다른 검토자가 먼저 보고서를 수정했습니다. 기존 내용을 덮어쓰지 않았습니다.');
 yes(!v.media.some(m=>m.failed),'실패한 첨부를 다시 업로드한 뒤 저장하세요.');yes(!w.failed.length,'공통 조건을 적용하지 못한 사례를 다시 처리하세요.');
 yes(v.project&&v.title.trim()&&v.day!=null&&v.purpose.trim(),'시험 정보와 날짜를 확인하세요.');
 for(let [n,x] of w.cases.entries()){
  if(!x.name.trim()||!x.expected.trim()||!x.actual.trim()){qaSwitch(n);throw Error((n+1)+'번 사례의 이름, 기대 결과, 실제 결과를 모두 적어 주세요.')}
  if(x.link)yes(by(db.features,x.link.split('-')[0])?.project===v.project,'사례 '+(n+1)+'의 요구사항과 보고서 프로젝트가 다릅니다.')
 }
 if(v.id==null)v.id=uid();
 const r={...v,history:prior?.history||[],translations:prior?.translations||[],manual:prior?.manual??true,analysis:prior?.analysis,assessmentError:prior?.assessmentError||''};
 let nUpdates=0;
 for(let c of w.cases){
  let prev=by(db.tests,c.id),last=prev&&latestRun(prev),[feature=null,rule=null]=c.link?c.link.split('-').map(Number):[];
  let t={...prev,id:c.id,report:r.id,name:c.name,expected:c.expected,condition:c.condition,steps:c.steps,feature,rule,slots:copy(c.slots),runs:prev?.runs||[],changes:prev?.changes||[],rev:(prev?.rev||0)+1};
  if(!last||last.status!==c.status||last.actual!==c.actual||prev.expected!==t.expected){t.runs.push({day:r.day,status:c.status,expected:c.expected,actual:c.actual,who:db.who});nUpdates++}
  if(prev){t.changes.unshift({name:prev.name,expected:prev.expected,steps:prev.steps,condition:prev.condition,at:dateStamp()});Object.assign(prev,t)}else db.tests.push(t)
 }
 if(prior)db.qaReports[db.qaReports.indexOf(prior)]=r;else db.qaReports.unshift(r);
 qaHistory(r,prior?'보고서 편집':'보고서 작성',r.title+' · 신규 '+newTests.length+'개 · 새 실행 '+nUpdates+'건');
 if(!prior||newTests.length){
  try{charge('테스트 종합 평가',17);r.analysis=qaAnalysis(r);r.assessmentError=''}
  catch(e){r.assessmentError='보고서는 저장했습니다. '+e.message}
 }
 delete db.qaDrafts[db.who];stamp('테스트 보고서 저장',r.title);
 go('qa',{...w.origin,report:r.id,tc:w.cases[w.at].id,mode:null,popup:null},true);flash(r.assessmentError?'저장 완료 · 자동 평가 보류':'보고서와 사례를 저장했습니다.')
};
const qaEnglishSample=[
 ['Inspection export check','Check that export results match the on-screen filters.','Inspection lab A','Staging'],
 ['Customer permissions','Verify that other customer data is hidden.','Inspection lab B','Staging'],
 ['Search indexing','Check title and full-text search.','Inspection lab C','Staging']
];
const qaEnglishCases=[
 ['Row count by department','Only the 12 visible rows are exported.','The file contained 18 rows, including other departments.'],
 ['Customer order details','Private notes are hidden.','Verified that private notes are hidden for external accounts.'],
 ['Orders for another customer','Only this client’s orders are visible.','No other orders were shown.'],
 ['Full-text search','Find a term present only in the body.','Check again when indexing finishes.'],
 ['Download permission','Only site managers can download the file.','Blocked a standard user.'],
 ['Inspector name','Each row contains the inspector’s name.','Every row contained a name.'],
 ['Archived documents','Exclude archived items.','No matching archived items were returned.']
];
function translateReport(r){
 const [title,purpose,location,mode]=r.rev===1&&qaEnglishSample[r.id]||[r.title,r.purpose,r.location,r.mode].map(mockEnglish);
 return {id:uid(),title,purpose,location,mode,status:'wait',time:dateStamp(),rev:r.rev,cases:qaCases(r).map(c=>{
  const run=latestRun(c),[name,expected,actual]=c.rev===1&&qaEnglishCases[c.id]||[c.name,c.expected,run.actual].map(mockEnglish);
  return {id:c.id,name,expected,actual,condition:c.rev===1&&['One department selected','Signed in with a client account','Sample documents added'][r.id]||mockEnglish(c.condition),steps:c.rev===1&&['Open the list, export the file and compare.','Open the order list and details.','Search for the test term.'][r.id]||mockEnglish(c.steps)}
 })}
}
const trKeys={title:'제목',purpose:'목적',location:'장소',mode:'모드',name:'사례 이름',condition:'전제 조건',steps:'절차',expected:'기대 결과',actual:'실제 결과'};
Object.assign(actions,{
 translateQA:i=>{qaAccess();checkFlow(7);let r=byReport(i);charge('번역',9);let t=translateReport(r);r.translations.unshift(t);markFlow(7);stamp('테스트 영문 초안 생성',r.title);actions.translateEdit(t.id)},
 translateEdit:id=>{
  qaAccess();let r=qaDoc(),tr=by(r.translations,id),read=tr.status==='yes'||tr.rev!==r.rev; s.trId=tr.id;
  const edit=(o,arr,prefix='')=>arr.map(k=>field(prefix+k,trKeys[k],o[k],'area','required rows="2" '+(read?'readonly':''))).join('');
  modal('보고서 영문 검토',form('qaTranslation',stack(note('영문 초안은 가상 용어집을 적용합니다. 원문이 남아 있으면 직접 수정하고 확정하세요.'),edit(tr,['title','purpose','location','mode']),...tr.cases.map(c=>fold(c.name,edit(c,['name','condition','steps','expected','actual'],'case'+c.id),true)),!read?row(submitBtn('초안 저장','draft','soft'),submitBtn('검토 확정','yes')):meta('확정본과 이전 버전은 수정할 수 없습니다.'))),true)
 }
});
submits.qaTranslation=(a,v)=>{
 qaAccess();const r=qaDoc(),tr=by(r.translations,s.trId);yes(tr.status==='wait'&&tr.rev===r.rev,'이전 번역본입니다.');
 for(let k of ['title','purpose','location','mode'])tr[k]=a[k];
 for(let c of tr.cases)for(let k of ['name','condition','steps','expected','actual'])c[k]=a['case'+c.id+k];
 tr.status=v==='yes'?'yes':'wait';tr.time=dateStamp();if(v==='yes'){q.lang='en';replaceRoute()}qaUpdate(r,v==='yes'?'영문 검토 확정':'번역 초안 저장')
};
