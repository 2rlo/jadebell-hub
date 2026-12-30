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
