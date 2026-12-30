'use strict';
// Every person, project, worklog and change below belongs to the fictional demo workspace.
const team=[
 {name:'이도현',initial:'도',role:'서비스 개발',project:'Atlas'},
 {name:'한유진',initial:'유',role:'웹 개발',project:'Canopy'},
 {name:'서지호',initial:'지',role:'플랫폼 개발',project:'Harbor'}
];
const projects=team.map(p=>p.project);
const weeks=[{name:'9월 2주',start:7,end:13},{name:'9월 1주',start:1,end:6}];
const baseline=14;
const logs=[
 [11,0,'점검 결과 내보내기','엑셀에 담당자 컬럼 추가. 기간 필터는 붙였고, 파트 선택하면 목록하고 다운 건수가 다름. QA 재확인 예정.','점검 결과에 담당자와 기간 조건을 반영했습니다.','목록에서 부서를 선택했을 때 내보낸 건수도 같은지 확인이 필요합니다.',false],
 [11,1,'고객사별 주문 조회','거래처 계정으로 조회. 다른 거래처 주문 안 뜸. 상세에서도 내부 메모 뺐어요. QA 통과.','고객사는 자기 회사의 주문만 볼 수 있고, 내부 메모는 상세에서도 보이지 않습니다.','다른 고객사 계정으로도 주문이 분리되는지 확인했습니다.',true],
 [11,2,'작업 이력 검색','문서명 검색은 반영. 본문은 색인 작업이 아직 돌아서 검증 보류.','문서 제목으로 작업 이력을 검색할 수 있습니다.','본문 검색은 색인 작업이 끝난 뒤 점검해야 합니다.',true],
 [10,0,'점검 결과 내보내기','조회한 기간 값을 다운로드 요청에도 넘기도록 수정. 담당자는 내일 추가.','선택한 조회 기간이 내보내는 파일에도 적용됩니다.','담당자 열을 추가할 예정입니다.',true],
 [10,1,'주문 상세 표시 항목','고객사 화면에 메모 보이는 이슈 확인. 주문 목록은 분리 끝.','고객사별 목록을 분리했습니다.','상세 화면의 내부 메모를 가리는 수정이 남았습니다.',true],
 [10,2,'작업 이력 검색','기존 제목 색인에서 폐기 문서 빼고 다시 적재함.','폐기된 문서를 제목 검색 대상에서 제외했습니다.','검색 결과를 표본 검사했습니다.',true],
 [9,0,'담당자 권한 설정','사업장 담당자만 내보내기 권한 부여. 검수 통과.','사업장 담당자만 점검 파일을 내려받을 수 있습니다.','일반 계정은 버튼과 요청이 모두 차단됩니다.',true],
 [9,1,'고객사별 주문 조회','주문 조회 기준에 고객사 추가. 상세 메모 노출 점검 필요.','주문 목록에 고객사 기준을 적용했습니다.','주문 상세는 별도로 확인해야 합니다.',false],
 [9,2,'작업 이력 검색','제목 검색에 보관함 항목이 계속 섞임.','보관한 문서가 검색되는 조건을 찾았습니다.','색인에서 제외할 예정입니다.',true],
 [8,0,'점검 결과 내보내기','내보내기 파일 형식 확정.','점검 결과 파일의 열 순서를 정했습니다.','다운로드 개발을 시작했습니다.',true],
 [7,1,'주문 상세 표시 항목','주문 상세 화면 협의.','영업팀과 주문 상세에 표시할 항목을 정했습니다.','내부 메모를 숨기기로 했습니다.',true],
 [4,2,'문서 분류','카테고리 정리 완료.','작업 문서의 분류를 정리했습니다.','분류별 검색을 준비 중입니다.',true],
 [4,0,'파일 형식 검토','CSV와 xlsx 샘플 비교.','점검 파일의 두 가지 형식을 비교했습니다.','현장 의견을 받아 확정합니다.',true],
 [3,1,'거래처 화면 기획','현장 인터뷰 진행.','거래처 담당자와 주문 화면의 범위를 협의했습니다.','내부 메모를 공개 대상에서 제외하기로 했습니다.',true]
].map(([day,person,title,raw,body,result,done],id)=>({id,day,person,title,raw,body,result,done,original:body,oldResult:result}));
const changes=[
 [0,11,82,'include inspector in audit export','점검 파일에 담당자 이름을 추가했습니다.','파일을 열면 각 행에서 점검한 사람을 확인할 수 있습니다.','report/columns · exportRows',0],
 [0,10,76,'pass date range into workbook query','조회 화면에서 선택한 시작일과 종료일만 파일에 적용합니다.','부서 필터는 파일 생성 요청에 전달되지 않습니다. 같은 날짜의 다른 부서 자료도 포함됩니다.','report/query · collectFilters',0],
 [0,9,67,'restrict file download to site managers','사업장 담당자만 파일을 받을 수 있게 했습니다.','일반 계정의 내려받기 요청을 거절합니다.','access/policies · allowDownload',3],
 [1,11,81,'omit private fields from order details','고객사 화면에서는 내부 메모를 숨깁니다.','공개용 상세에 내부 메모가 들어가지 않습니다.','orders/detail · clientFields',1],
 [1,10,72,'scope order query to account','로그인한 고객사의 주문만 조회합니다.','다른 고객사의 주문이 검색 결과에 섞이지 않습니다.','orders/list · accountScope',1],
 [2,11,84,'index active document titles','제목 검색에서 보관 중인 문서를 제외했습니다.','본문 색인 결과는 이번 변경 자료에서 확인할 수 없습니다.','search/documents · rebuildTitles',2],
 [2,10,69,'skip archived entries in index','수집할 때 폐기 문서를 제외합니다.','이전 색인 자료는 다시 만드는 중입니다.','search/import · keepActive',2],
 [1,9,61,'render account order list','고객사 전용 주문 목록을 추가했습니다.','이 변경은 목록 표시만 담당합니다.','orders/table · customerList',1],
 [0,8,52,'create workbook with header','내보낼 파일에 열 제목을 추가했습니다.','데이터를 거르는 조건은 포함하지 않습니다.','report/sheet · makeHeader',0],
 [1,7,48,'add partner detail preview','담당자는 주문 상세 화면을 미리 볼 수 있습니다.','목록과 상세를 분리했습니다.','orders/panel · preview',1],
 [2,4,38,'normalize category key','서로 달랐던 분류 표기를 하나로 합쳤습니다.','이름이 같은 분류의 중복이 사라집니다.','catalog/key · normalize',2],
 [0,4,37,'compare export formats','두 형식으로 점검 파일을 만들 수 있습니다.','시범 출력 단계입니다.','report/format · sample',0],
 [1,3,30,'split order templates','거래처용 화면의 틀을 분리했습니다.','입력 항목을 정하는 중입니다.','orders/layout · createView',1]
].map(([person,day,pr,title,plain,detail,file,feature],id)=>({id,person,day,pr,title,plain,detail,file,feature}));
const features=[
 {name:'점검 결과 내보내기',person:0,plan:0,source:'기획 회의 · 9월 7일',rules:[
  ['점검 결과 파일에 담당자 이름을 넣는다.',[0],[],[0],[]],
  ['목록에서 선택한 기간과 부서만 파일에 담는다.',[],[1,8],[],[1]],
  ['같은 조건이면 목록과 파일의 건수가 같다.',[],[8],[],[]]
 ]},
 {name:'고객사별 주문 조회',person:1,plan:1,source:'영업팀 협의 · 9월 7일',rules:[
  ['다른 고객사의 주문을 표시하지 않는다.',[4],[],[4],[]],
  ['고객사에 내부 메모를 공개하지 않는다.',[3],[],[3],[]]
 ]},
 {name:'작업 이력 검색',person:2,plan:2,source:'검색 개선 회의 · 9월 3일',rules:[
  ['제목 검색에서 보관한 문서를 제외한다.',[5],[],[5,6],[]],
  ['문서 본문의 단어로도 검색한다.',[],[5],[],[]]
 ]},
 {name:'점검 파일 접근 권한',person:0,plan:3,source:'개발 회의 · 9월 2일',rules:[
  ['해당 사업장 담당자만 파일을 내려받는다.',[2],[],[2],[]]
 ]}
].map((f,id)=>({...f,id,rules:f.rules.map(([text,links,suggest,pass,miss])=>({text,links,suggest,pass,miss,denied:[],dirty:false,history:[]}))}));
// Recorded days are separate from scheduled days. An unrecorded start has no progress line.
const recordedDates=[[8,0],[7,11],[10,0],[7,9],[0,0],[0,0],[0,0]];
const plans=[
 ['점검 결과 내보내기',0,7,11,80,'blocked',true,'부서별 파일 건수가 맞지 않아 재검증이 필요합니다.','Check result export'],
 ['고객사별 주문 조회',1,7,11,100,'done',true,'고객사별 열람 범위 확인을 마쳤습니다.','Client order list'],
 ['작업 이력 검색',2,9,16,55,'doing',true,'문서 제목 검색을 마쳤고 본문 검색을 점검 중입니다.','Work history search'],
 ['파일 접근 권한',0,7,9,100,'done',false,'담당자 계정과 일반 계정으로 검증했습니다.','Export access'],
 ['내부 색인 점검',2,11,15,70,'doing',false,'검색 대상을 다시 확인합니다.','Search index check'],
 ['고객사 화면 설명회',1,15,17,0,'todo',true,'고객사 담당자 대상 설명회입니다.','Client walkthrough'],
 ['현장 검수',0,16,18,0,'todo',true,'영업팀과 점검 결과를 함께 확인합니다.','Site review']
].map(([title,person,start,end,progress,status,shared,note,en],id)=>({id,title,person,project:team[person].project,start,end,progress,status,shared,note,en,rev:0,actualStart:recordedDates[id][0],actualEnd:recordedDates[id][1]}));
const tests=[
 [0,1,'부서별 파일 건수','목록에 보이는 12건만 파일에 포함됩니다.',[[11,'fail','다른 부서의 자료까지 18건이 파일에 담겼습니다.']]],
 [1,1,'고객사 상세 정보','내부 메모는 보이지 않습니다.',[[10,'fail','메모가 상세 하단에 보입니다.'],[11,'pass','외부 계정으로 메모가 보이지 않는 것을 확인했습니다.']]],
 [1,0,'다른 고객사 주문','자기 회사 주문만 표시합니다.',[[11,'pass','다른 고객사의 주문이 없습니다.']]],
 [2,1,'본문 검색','본문에만 있는 단어로도 찾을 수 있습니다.',[[11,'hold','색인 작업을 마친 뒤 다시 확인합니다.']]],
 [3,0,'일반 계정의 다운로드','사업장 담당자에게만 파일을 제공합니다.',[[9,'pass','일반 계정의 요청을 차단했습니다.']]],
 [0,0,'담당자 표시','점검 행마다 담당자 이름을 표시합니다.',[[11,'pass','파일의 모든 행에 이름이 표시됩니다.']]],
 [2,0,'보관 문서 제외','보관 문서가 검색 결과에 섞이지 않습니다.',[[4,'hold','대상 분류 확인 중'],[11,'pass','일치하는 문서 중 보관한 자료는 나타나지 않았습니다.']]]
].map(([feature,rule,name,expected,run],id)=>({id,feature,rule,name,expected,runs:run.map(([day,status,actual])=>({day,status,actual}))}));
const meetings=[
 {id:0,day:11,project:'Atlas',title:'주간 개발 점검',body:'부서별 조회 건수와 내려받은 파일의 건수가 달랐습니다.\n결정: 파일에 표시되는 항목은 현재 목록을 기준으로 정합니다.\n할 일: 부서별 건수를 다시 대조합니다.\n위험: 현장 검수 일정이 밀릴 수 있습니다.'},
 {id:1,day:7,project:'Canopy',title:'고객사 주문 조회 범위',body:'고객사에는 주문 내역과 처리 상태를 표시합니다.\n요구사항: 주문 상세에서는 내부 메모를 숨깁니다.'},
 {id:2,day:4,project:'Harbor',title:'검색 대상 협의',body:'문서 제목을 먼저 제공하고 본문은 색인 정리가 끝난 뒤 확인합니다.'}
];
const records=[
 {meeting:0,type:'결정',body:'파일에 표시되는 항목은 현재 목록을 기준으로 정합니다.',status:'yes'},
 {meeting:0,type:'할 일',body:'부서별 건수를 다시 대조합니다.',status:'wait'},
 {meeting:0,type:'위험',body:'현장 검수 일정이 밀릴 수 있습니다.',status:'wait'},
 {meeting:1,type:'요구사항',body:'주문 상세에서는 내부 메모를 숨깁니다.',status:'yes'}
].map((r,id)=>({...r,id,closed:false}));
const releases=[
 {project:'Atlas',tag:'2.3.0-rc1',state:'검증 중',day:11,desc:'점검 파일에 담당자 열을 추가하고 날짜 조건을 반영했습니다.',note:'부서별 건수를 확인하기 전입니다.'},
 {project:'Canopy',tag:'1.8.2',state:'정식',day:11,desc:'고객사별 주문 목록과 상세 조회를 분리했습니다.',note:'고객사는 자사 주문만 볼 수 있습니다.'},
 {project:'Harbor',tag:'3.2.0-dev',state:'개발용',day:10,desc:'보관 문서를 제목 검색에서 제외합니다.',note:'본문 검색은 별도 검증 중입니다.'},
 {project:'Atlas',tag:'2.2.1',state:'정식',day:9,desc:'점검 파일의 다운로드 권한을 조정했습니다.',note:'담당자 지정이 필요합니다.'}
];
const roles={owner:'대표',developer:'개발 운영',product_coordinator:'제품 조율',sales:'영업팀',qa:'QA 담당',qa_viewer:'QA 열람',none:'템플릿 없음'};
const matrix={
 home:['개발 운영 현황','조회'],weekly:['주간 요약','조회','생성','직접 작성'],
 people:['개발자별 현황','조회'],schedule:['일정 조망','조회','편집','변경안 관리','삭제'],
 feature:['기능 검증','조회','분석·연결'],qa:['테스트 기록','조회','편집','삭제'],
 meetings:['회의록','조회','작성·수정','추출','삭제'],versions:['버전 기록','조회','편집','제안·파일 관리'],
 logs:['업무일지 검토','조회','검토·완료'],inbox:['AI 기록 검토','조회','승인·반려'],
 saved:['확정 기록','조회','상태 변경'],knowledge:['지식 후보','조회','검토'],
 chat:['AI 채팅','이용','기록 제안','일정 제안'],find:['업무 검색','조회'],docs:['업무 문서','열람'],
 admin:['관리자','전체 관리','팀원 관리','비용 관리','프로젝트 관리','운영 조회','복구 실행'],
 audit:['관리 이력','조회'],files:['테스트 첨부','열람','등록·삭제']
};
const keys=Object.entries(matrix).flatMap(([k,r])=>r.slice(1).map((_,i)=>k+i));
const templates={
 owner:keys.filter(k=>!k.startsWith('knowledge')),
 developer:keys.filter(k=>!k.startsWith('admin')||k==='admin4'||k==='admin5'),
 product_coordinator:'home0 weekly0 weekly1 weekly2 people0 schedule0 schedule1 schedule2 feature0 feature1 qa0 meetings0 meetings1 meetings2 versions0 versions1 logs0 logs1 inbox0 inbox1 saved0 saved1 chat0 find0 docs0 files0'.split(' '),
 sales:['schedule0'],qa:'home0 schedule0 feature0 qa0 qa1 qa2 meetings0 versions0 chat0 find0 docs0 files0 files1'.split(' '),
 qa_viewer:['schedule0','qa0','files0'],none:[]
};
const demoMembers=[
 ['김나현','owner','프로젝트 총괄'],['이도현','developer','서비스 개발'],['한유진','product_coordinator','웹 개발'],['서지호','product_coordinator','플랫폼 개발'],
 ['박서윤','sales','영업'],['임주원','qa','품질 관리'],['강시우','qa_viewer','외부 검수'],['최지안','product_coordinator','운영 담당',{admin4:1}],['송유나','product_coordinator','팀 관리',{admin1:1}],['배우진','none','등록 대기'],['장수인','qa_viewer','휴직']
];
const baseDay=14;
const dayIso=n=>new Date(Date.UTC(2026,8,Number(n))).toISOString().slice(0,10);
const dayNum=v=>Math.round((Date.parse(v+'T00:00:00Z')-Date.UTC(2026,8,0))/86400000);
const originalProjects=['Atlas','Canopy','Harbor','Grove','Cedar','Prairie'];
function seedBase(){
 const db={
  schema:7,who:0,tick:0,serial:1000,bizDay:14,hour:15,audit:[],clock:0,activity:[],logReview:[],
  members:demoMembers.map(([name,role,job,overrides={}],id)=>({id,name,role,job,overrides,active:id!==10,pending:id===9,handle:'demo-'+(id+1),revision:0,git:id>0&&id<4?['fiction/'+['seed','dohyun','yujin','jiho'][id]]:[]})),
  registry:originalProjects.map((code,id)=>({id,code,name:code,mode:['live','live','live','live','park','other'][id],origin:'J-'+(300+id),repo:'demo/'+code.toLowerCase(),labels:[]})),
  limits:[8,12,120],usage:[],flow:[],alerts:[],requests:[],billings:[],pendingJobs:[],
  logs:structuredClone(logs),changed:structuredClone(changes),features:structuredClone(features),plans:structuredClone(plans),
  tests:structuredClone(tests),qaReports:[],meetings:structuredClone(meetings),records:structuredClone(records),releases:structuredClone(releases),
  docsDraft:[],manual:[],mHistory:[],vHistory:[],qHistory:[],reportHistory:[],reviewHistory:[],planHistory:[],proposals:[],sessions:[],activityLog:[],kb:[],teams:[],
  snapshots:{},reportRevisions:[],runHistory:[],qaDrafts:{},pendingNotes:[],changeRequests:[],approvalLog:[],threadIds:{},traces:[],pdfs:[],devStates:{},reviewSkips:[]
 };
 return db
}
