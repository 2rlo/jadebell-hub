import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createContext, Script } from 'node:vm';

const dist = new URL('../dist/', import.meta.url);
const site = 'https://demo.jeongwonjo.dev/';
const read = name => readFileSync(new URL(name, dist), 'utf8');
const html = read('index.html');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map(m => m[1]);
const assets = ['index.html', 'preview.png', ...styles, ...scripts];

// Only publish standalone assets referenced by the demo, never an extra directory or a symlink.
const files = readdirSync(dist, { withFileTypes: true });
assert(files.every(f => f.isFile() && /^[a-z][a-z0-9-]*\.(html|js|css|png)$/.test(f.name)));
assert.deepEqual(files.map(f => f.name).sort(), assets.slice().sort(), 'Check dist files and references');
assert.equal(scripts[0], 'data.js');
assert.equal(scripts.at(-1), 'actions.js');
assert.deepEqual(styles, ['hub.css', 'ui.css']);
const sources = scripts.map(file => {
  const text = read(file);
  new Script(text, { filename: file });
  return text;
});
// Classic scripts share one global scope. Detect duplicate top-level declarations too.
new Script(sources.join('\n;\n'));
for (const [, js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(js);
for (const [i, flag] of ['--hub-base-loaded', '--hub-ui-loaded'].entries()) {
  assert(read(styles[i]).includes(flag), 'Missing CSS readiness marker in ' + styles[i]);
}
assert(html.includes('rel="canonical" href="' + site + '"'));
assert(html.includes('property="og:url" content="' + site + '"'));
for (const tag of ['property="og:image"', 'name="twitter:image"']) {
  assert(html.includes(tag + ' content="' + site + 'preview.png"'));
}
const preview = readFileSync(new URL('preview.png', dist));
assert.equal(preview.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
assert.equal(preview.readUInt32BE(16), 1200);
assert.equal(preview.readUInt32BE(20), 630);
console.log('Checked ' + assets.length + ' public files, JavaScript syntax and share metadata.');

// Exercise the demo's own state, markup and decisions without starting a browser.
const inert = { addEventListener() {} };
const app = createContext({
  structuredClone, URLSearchParams, URL,
  document: { ...inert, querySelector: () => inert },
  window: inert,
  sessionStorage: { setItem() {} },
});
for (const [i, source] of sources.entries()) {
  new Script(source, { filename: scripts[i] }).runInContext(app, { timeout: 2000 });
}
const run = expression => new Script(expression).runInContext(app, { timeout: 2000 });
run('fresh()');
assert.match(run('pages.home()'), /개발 운영 현황/);
run("view='feature'; q={id:'0',r:'1'}");
assert.match(run('pages.feature()'), /disabled aria-describedby="why-disabled"/);
assert.match(run('comparisonHint(rCurrent())'), /#76/);
run('const candidate = db.changed.find(c => c.pr === 76); rCurrent().denied.push(candidate.id)');
assert.match(run('comparisonHint(rCurrent())'), /거절한 후보/);
run('rCurrent().denied=[]; rCurrent().links=[candidate.id]; rCurrent().dirty=true');
assert.doesNotMatch(run('outcomeSection(fCurrent(), rCurrent())'), /disabled/);
assert.equal(run('ruleDecision(fCurrent(), rCurrent()).status'), 'miss');
assert.match(run("answerText(lookup('점검 파일 건수가 왜 다른가요?'), '점검 파일 건수가 왜 다른가요?')"), /18건/);
assert.equal(run("lookup('오늘 날씨는 어때요?').items.length"), 0);
run("db.plans[0].note='확인 완료 후 다시 시도'");
assert.equal(run("lookupDocs().find(x=>x.key==='일정/0').completed"), false);
assert.equal(run("lookupDocs().find(x=>x.key==='일정/1').completed"), true);
for (const prompt of ['지난주에 마친 일', '저번 주에 끝낸 일', '지난주에 어떤 개발을 마쳤나요?']) {
  app.question = prompt;
  const answer = run('answerText(lookup(question), question)');
  assert.match(answer, /지난주에 마친 일/);
  const finished = answer.split('남은 일')[0];
  assert.match(finished, /고객사별 주문 조회/);
  assert.match(finished, /파일 접근 권한/);
  assert.doesNotMatch(finished, /점검 결과 내보내기/);
}
assert.equal(run("lookup('지난주 날씨가 어땠나요?').items.length"), 0);
run('fresh()');
const discrepancy = run("answerText(lookup(chatQuestions[1]),chatQuestions[1])");
assert.match(discrepancy, /12건[\s\S]+18건[\s\S]+PR #76[\s\S]+부서 필터/);
assert.equal(run('rCurrent().links.length'), 0);
run('rCurrent().denied.push(candidate.id)');
assert.doesNotMatch(run("answerText(lookup(chatQuestions[1]),chatQuestions[1])"), /PR #76/);
run('db.members[0].overrides.people0=0; rCurrent().denied=[]');
assert.doesNotMatch(run("answerText(lookup(chatQuestions[1]),chatQuestions[1])"), /PR #76/);
run("db.who=4");
assert.equal(run("accessible('admin')"), false);
assert.equal(run("can('feature1')"), false);
console.log('Checked first visit, review evidence, chat, plan status and sales access.');

// Submit real turns through the chat handler. Keep the drawer closed in the DOM-free runner.
const startChat = () => run('s.dock={who:db.who,drafts:{},open:false}');
const askChat = question => {
  app.question = question;
  return structuredClone(run('askQuestion(question); currentChat().turns.at(-1)'));
};
const exportQuestion = '점검 결과 내보내기 어디까지 됐어?';
const guidance = '접근 가능한 기록에서 답을 찾지 못했습니다. 프로젝트명이나 담당자, 기능을 넣어 다시 물어보세요.';
run('fresh()');
startChat();
const first = askChat(exportQuestion);
assert.deepEqual(first.refs, ['업무일지/0', '일정/0']);
for (const q of ['아닌데?', '정말이야?', '더 있을 텐데?']) {
  const reply = askChat(q);
  assert.deepEqual(reply.refs, first.refs, q + ' must preserve the two relevant sources');
  assert.match(reply.answer, /(?:새로|추가).*없/);
  assert.match(reply.answer, /어느 부분|어떤 부분/);
  assert.match(reply.answer, /\[1\][\s\S]*점검 결과 내보내기[\s\S]*\[2\] ATL-001/);
}
const owner = askChat('그건 누가 맡았어?');
assert.match(owner.answer, /이도현/);
assert(owner.refs.includes('일정/0'));
const deadline = askChat('그거 언제 끝나?');
assert.match(deadline.answer, /09\.07\s*[~–]\s*09\.11/);
assert.match(deadline.answer, /막힘/);
assert.match(deadline.answer, /80%/);
assert(deadline.refs.includes('일정/0'));
assert.doesNotMatch(deadline.answer, /현장 검수|파일 접근 권한/);
assert.match(askChat('어느 정도 진행됐어?').answer, /ATL-001[\s\S]*80%/);
assert.match(askChat('그게 다야?').answer, /추가된 기록은 없습니다/);
assert.match(askChat('왜 막혔어?').answer, /12건[\s\S]*18건[\s\S]*PR #76/);
assert.deepEqual(askChat('그러면 근거는 뭐야?').refs, ['테스트/0', 'Git 변경/1']);
assert.match(askChat('그 기능의 담당자는?').answer, /이도현/);

// Even on the same project, a different feature must replace the prior subject.
const otherTask = askChat('점검 결과 표기 확인은?');
assert.match(otherTask.answer, /ATL-002/);
assert.doesNotMatch(otherTask.answer, /점검 결과 내보내기/);
askChat('파일 접근 권한은?');
const other = askChat('언제 끝나?');
assert.match(other.answer, /ATL-004[\s\S]*09\.09/);
assert.doesNotMatch(other.answer, /ATL-001|막힘/);
askChat('작업 이력 검색은 어디까지 됐어?');
assert.match(askChat('담당자는 누구야?').answer, /서지호/);
assert.doesNotMatch(askChat('한유진은 어떤 일을 했어?').answer, /서지호|이도현/);
assert.match(askChat('그 사람 담당 업무는?').answer, /한유진/);
assert.match(askChat('Atlas는?').answer, /ATL-/);
assert.match(askChat('그럼 고객사별 주문 조회 일정은?').answer, /CAN-002/);
assert.match(askChat('누가 맡았어?').answer, /한유진/);
assert.match(askChat('지금은?').answer, /CAN-002[\s\S]*100%/);
assert.match(askChat('그래서 끝난 거야?').answer, /실제 완료일은 09\.11/);
assert.match(askChat('혹시 더 없어?').answer, /어느 부분/);
assert.equal(askChat('정말 오늘 날씨가 좋아?').answer, guidance);
assert.equal(askChat('오늘 날씨는 어때?').answer, guidance);
assert.equal(askChat('정말이야?').answer, guidance);
assert.match(askChat('테스트 실패 목록 알려줘').answer, /실패/);
startChat();
assert.equal(askChat('아닌데?').answer, guidance);

// A recheck must search again, including evidence collected after the earlier turn.
startChat();
askChat(exportQuestion);
run('collectGit()');
const updated = askChat('더 있을 텐데?');
assert.match(updated.answer, /PR #91/);
assert(first.refs.every(key => updated.refs.includes(key)));
run('db.plans[0].person=2; db.plans[0].end=18; db.plans[0].progress=90');
assert.match(askChat('그건 누가 맡았어?').answer, /한유진/);
assert.match(askChat('그거 언제 끝나?').answer, /09\.18[\s\S]*90%/);

// Neither a previous account nor a revoked source may provide an answer.
run('db.who=5');
assert.equal(askChat('정말이야?').answer, guidance);
run('fresh()');
startChat();
askChat(exportQuestion);
run('db.members[0].overrides.logs0=0');
const reduced = askChat('아닌데?');
assert.deepEqual(reduced.refs, ['일정/0']);
assert.doesNotMatch(reduced.answer, /미검토|기간 조건을 반영/);
run('db.members[0].overrides.schedule0=0');
assert.equal(askChat('그거 언제 끝나?').answer, guidance);
console.log('Checked chained questions, changing evidence, subject changes and account boundaries.');
