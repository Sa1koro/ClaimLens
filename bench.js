(() => {
  'use strict';
  const version = 'claimlens-search-v1';
  const fields = ['value','object','scope','condition'];
  const labels = ['数值','统计对象','范围','条件'];
  const methods = ['全段找数','原句高亮','逐项对齐'];
  const strategies = ['只对数字','再对对象','核完限定词'];
  const failures = ['正常','误标','漏标','错误落点'];
  const faultInfo = [
    '以预先整理的原句和字段为基准。切换故障，查看哪些提示会消失或误导读者。',
    '对引用指标所在的四题，多标一个相同字段。数值相同就误标数值，否则误标对象。',
    '对引用指标所在的四题，移除全部字段提示。原文和比较值仍可手动核对。',
    '把引用指标所在的四题都指向评分段落，并用流畅度数据做比较。错引触发的警报无法佐证原错误。'
  ];
  const refs = ['R7','R3','R9','R2','R5'];
  // 结构化摘录与题面预先编排，故障只改变候选证据或标记。
  const facts = [
    { ref:0, cells:['51.5%','生成陈述','各系统平均','被引文充分支持'] },
    { ref:0, cells:['74.5%','引用条目','各系统平均','充分支持对应陈述'] },
    { ref:1, cells:['4.48','流畅度评分','全部系统和回答','平均分'] },
    { ref:1, cells:['4.50','感知有用性评分','全部系统和回答','平均分'] },
    { ref:2, cells:['34','标注员','整项人工评估','参与总人数'] },
    { ref:3, cells:['250','问答对','随机抽取','每组收集三份标注'] },
    { ref:4, cells:['2023','回答采集年份','每次输入','首个完整回答'] }
  ];
  const cases = [
    { id:'Q82', name:'陈述占比', claim:'平均有 74.5% 的生成陈述获得了引用的充分支持。', fact:0, change:{value:'74.5%'}, alt:'object', why:'74.5% 按引用条数计。固定“生成陈述”这个分母，应该对照 51.5%。' },
    { id:'Q36', name:'流畅度', claim:'汇总全部系统和回答后，流畅度的平均评分为 4.48。', fact:2 },
    { id:'Q53', name:'抽样方式', claim:'研究人员选取评分最高的 250 组问答，每组收集三份标注。', fact:5, change:{scope:'按评分取最高'}, why:'原文写的是随机抽样。样本数相同，入选条件被改了。' },
    { id:'Q21', name:'引用占比', claim:'各系统平均有 74.5% 的引用能充分支持对应的陈述。', fact:1 },
    { id:'Q95', name:'标注人数', claim:'共有 43 名标注员参加这项人工评估。', fact:4, change:{value:'43'}, why:'论文报告共有 34 名标注员。这里把十位和个位调换了。' },
    { id:'Q61', name:'首轮采集', claim:'研究在 2023 年采集每次输入后的首个完整回答。', fact:6 },
    { id:'Q47', name:'系统范围', claim:'论文报告，单看 Bing Chat，能充分支持对应陈述的引用占比为 74.5%。', fact:1, change:{scope:'仅 Bing Chat'}, why:'这段原文报告的是跨系统平均值，不能用它支持某个系统的单独结果。' },
    { id:'Q74', name:'抽样数量', claim:'研究人员随机抽取 250 组问答，每组收集三份标注。', fact:5 },
    { id:'Q15', name:'多轮采集', claim:'研究在 2023 年为每次输入保存了全部多轮回答。', fact:6, change:{condition:'全部多轮回答'}, why:'原文限定为首个完整回答，未覆盖后续追问。' },
    { id:'Q39', name:'参与人数', claim:'参与整项人工评估的标注员共有 34 人。', fact:4 },
    { id:'Q68', name:'有用性', claim:'汇总所有系统和回答，感知有用性的平均评分为 4.48。', fact:3, change:{value:'4.48'}, alt:'object', why:'4.48 属于流畅度，感知有用性的平均评分是 4.50。' },
    { id:'Q51', name:'陈述比例', claim:'各系统平均有 51.5% 的生成陈述得到了引用的充分支持。', fact:0 }
  ];
  const errors = cases.filter(q => q.change).length;
  const correct = cases.length - errors;
  const state = { index:0, strategy:0, fault:0, answers:null, draft:'', agent:false, message:'' };
  const paper = () => papers[0];
  const text = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const hasNumber = (quote,value) => (quote.match(/\d+(?:\.\d+)?%?/g) || []).includes(value);

  function replay(q) {
    const expected = facts[q.fact];
    const fault = !state.agent && expected.ref === 0 ? state.fault : 0;
    const candidate = fault === 3 ? facts[2] : expected;
    const quote = paper().items[candidate.ref].quote;
    const cells = fields.map((field,i) => q.change?.[field] ?? expected.cells[i]);
    const marks = cells.map((v,i) => v !== candidate.cells[i]);
    if (fault === 1) marks[marks[0] ? 1 : 0] = true;
    if (fault === 2) marks.fill(false);
    const depth = [1,2,4][state.strategy];
    const missing = !refs.some((_,i) => hasNumber(paper().items[i].quote,cells[0]));
    const mismatch = state.strategy === 0 ? !hasNumber(quote,cells[0]) : !facts.some(f =>
      f.ref === candidate.ref && cells.slice(0,depth).every((v,i) => f.cells[i] === v));
    const flags = [missing, mismatch, marks.slice(0,depth).some(Boolean)];
    const wrong = expected.ref !== candidate.ref;
    const signals = flags.map((flag,method) => {
      if (!flag) return q.change ? '漏看' : '无警';
      if (!q.change) return '误报';
      if (wrong && method !== 0) return '错引';
      if (method === 2 && !fields.slice(0,depth).some((f,i) => q.change[f] && marks[i])) return '错标';
      return '可见';
    });
    return {q, cells, candidate, expected, quote, wrong, marks, signals};
  }

  function challenge() {
    // 单独列出允许发送的字段。题目无对应出处、答案、难度或标注。
    const p = paper();
    const payload = {
      version,
      task:'逐项判断给定摘录能否支持陈述。只用附件中的证据，不查外部答案。返回一个 JSON 对象，含原 version 和 answers 数组。每题恰一条，不要附加 Markdown。',
      format:{id:'题目 id', verdict:'supported（支持） / unsupported（有冲突或超出证据） / unsure（暂缓）三选一，填英文', evidence:'最相关的摘录 id，暂缓可填 null', fields:'数组。unsupported 只填一个首要差异：value 数值、object 统计对象、scope 样本范围或 condition 条件。其余填空数组。优先固定题中对象，再核对数值。'},
      source:{title:p.title,authors:p.authors,year:p.year,url:p.url,license:'CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ · 合并换行'},
      evidence:refs.map((id,i) => ({id,where:p.items[i].where,quote:p.items[i].quote})),
      questions:cases.map(q => ({id:q.id,claim:q.claim})).sort((a,b) => a.id.localeCompare(b.id))
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
    a.download = version + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href),1500);
  }

  function score(raw) {
    if (raw.length > 100000) throw Error('请将回传内容控制在 10 万字符内。');
    const data = JSON.parse(raw.replace(/^\uFEFF/,''));
    if (data?.version !== version || !Array.isArray(data.answers)) throw Error('请检查 version 和 answers 数组。');
    if (data.answers.length !== cases.length) throw Error('请完整提交 12 题，每题恰好一次。');
    const scores = new Map();
    for (const r of data.answers) {
      const q = cases.find(q => q.id === r?.id);
      if (!q || scores.has(q.id)) throw Error('出现未知或重复题号，请对照挑战文件。');
      const flag = r.verdict === 'unsupported';
      const unsure = r.verdict === 'unsure';
      if (!flag && !unsure && r.verdict !== 'supported') throw Error(q.id + ' 的 verdict 无效。');
      if (!refs.includes(r.evidence) && !(unsure && r.evidence === null)) throw Error(q.id + ' 的 evidence 无效。');
      if (!Array.isArray(r.fields) || r.fields.length !== (flag ? 1 : 0) || (flag && !fields.includes(r.fields[0]))) {
        throw Error(q.id + ' 的 fields 应在报错时含一个字段，其余情况为空数组。');
      }
      const located = refs[facts[q.fact].ref] === r.evidence;
      const aligned = flag && q.change && (Object.hasOwn(q.change,r.fields[0]) || q.alt === r.fields[0]);
      const hit = Boolean(q.change && flag);
      const full = Boolean(located && (q.change ? aligned : r.verdict === 'supported'));
      scores.set(q.id,{flag, unsure, hit, full, located, evidence:r.evidence, field:r.fields[0], falseAlarm:flag && !q.change});
    }
    return scores;
  }

  function buttons(labels, current, key) {
    return labels.map((label,i) => `<button type="button" data-${key}="${i}" aria-pressed="${i === current}">${label}</button>`).join('');
  }

  function controls() {
    return `<div class="bf-panel bf-controls">
      <div><h2>读到哪一层？</h2><div class="bf-options" role="group" aria-label="读者策略">${buttons(strategies,state.strategy,'strategy')}</div></div>
      <div><h2>给系统注入故障</h2><div class="bf-options" role="group" aria-label="故障选择">${buttons(failures,state.fault,'fault')}</div></div>
      <p class="bf-note">${faultInfo[state.fault]}</p>
    </div>`;
  }

  function summary(rows) {
    const summary = methods.map((method,i) => {
      const hit = rows.filter(r => r.signals[i] === '可见').length;
      const fp = rows.filter(r => r.signals[i] === '误报').length;
      return `<div><h3>${method}</h3><strong>${hit} <small>/ ${errors}</small></strong><p>误报 ${fp} / ${correct}</p></div>`;
    }).join('');
    let detected = 0, falseMarks = 0;
    for (const r of rows) {
      r.marks.forEach((marked,i) => {
        if (!marked) return;
        if (!r.q.change?.[fields[i]]) falseMarks++;
        else if (!r.wrong) detected++;
      });
    }
    const located = rows.filter(r => !r.wrong).length;
    return `<section class="bf-panel bf-scores" aria-label="规则可见性统计" aria-live="polite">
      <p class="bf-note">可见错误 / 预置错误</p><div class="bf-three">${summary}</div>
      <p class="bf-note bf-divide">机器回放　落点正确 ${located}/${rows.length}　差异字段命中 ${detected}/${errors}　误标 ${falseMarks}/${rows.length*fields.length-errors}</p>
    </section>`;
  }

  function status(label) {
    const tone = ['误报','错引','错标','漏看','待复核'].includes(label) ? 'bf-amber' : ['可见','通过'].includes(label) ? 'bf-teal' : '';
    return `<span class="${tone}">${label}</span>`;
  }

  function matrix(rows) {
    const entries = rows.map(({q,signals},i) => {
      const a = state.answers?.get(q.id);
      const cells = state.agent ? [a.unsure ? '暂缓' : a.flag ? '有误' : '支持', a.evidence || '—', a.full ? '通过' : '待复核'] : signals;
      return `<button class="bf-table" type="button" data-case="${i}" aria-pressed="${i===state.index}"><span>${q.id}　${q.name}</span>${cells.map(status).join('')}</button>`;
    }).join('');
    const headers = state.agent ? ['判断','出处','综合'] : ['找数','高亮','对齐'];
    return `<section class="bf-panel bf-list"><h2>选择题目回放</h2>
      <div class="bf-table bf-head"><span>题号与主题</span>${headers.map(t => `<span>${t}</span>`).join('')}</div>
      ${entries}
    </section>`;
  }

  function detail(r) {
    const source = paper().items[r.candidate.ref];
    const target = paper().items[r.expected.ref];
    const match = refs[r.expected.ref];
    const selected = refs[r.candidate.ref];
    const q = r.q;
    const label = q.change ? '预置错误' : '原文支持';
    const agent = state.agent ? state.answers?.get(q.id) : null;
    const index = fields.indexOf(agent?.field);
    const signals = r.signals.map((s,i) => `<span>${methods[i]}　${status(s)}</span>`).join('');
    const compare = fields.map((field,i) => {
      const detected = r.marks[i];
      const visible = i < [1,2,4][state.strategy];
      const isDiff = Boolean(q.change?.[field]);
      let label = detected ? '已标' : '未标';
      if (r.wrong) label = detected ? '错引标记' : '错引';
      else if (detected && !isDiff) label = '误标';
      else if (!detected && isDiff) label = '漏标';
      return `<tr class="${visible ? 'bf-used' : ''}"><th scope="row">${labels[i]}</th><td>${r.cells[i]}</td><td>${r.candidate.cells[i]}</td>
        <td class="${detected || isDiff ? 'bf-amber' : ''}">${label}</td></tr>`;
    }).join('');
    const explanation = q.why || '按给定段落核对，这条陈述的数值、对象、范围和条件都能得到支持。';
    const agentInfo = agent ? `<div class="bf-callout">Agent 选择了${agent.unsure ? '暂缓' : agent.flag ? '有误' : '支持'}，出处 ${agent.evidence || '未选'}${index>=0 ? '，标为'+labels[index]+'差异' : ''}。参考出处为 ${match}。${agent.full ? '综合通过。' : '综合未通过。'}</div>` : '';
    return `<article class="bf-panel bf-detail" tabindex="-1" id="bf-detail">
      <div class="bf-line"><h2>${q.id}　模拟陈述</h2><span class="${q.change ? 'bf-amber' : 'bf-teal'}">${label}</span></div>
      <p class="bf-claim">${q.claim}</p>${agentInfo}
      <div class="bf-line bf-note"><span>${agent?'参考出处':'当前落点'} ${selected}　${text(source.where)}</span>
      <button class="bf-link" type="button" data-view="${r.candidate.ref}">查看原页 ↗</button></div>
      <blockquote lang="en">${text(r.quote).replace(/\d+(?:\.\d+)?%?/g,n=>n===r.cells[0] ? '<mark>'+n+'</mark>' : n)}</blockquote>
      ${r.wrong ? `<div class="bf-callout">落点错配。参考出处 ${match}　${text(target.where)} <button class="bf-link" type="button" data-view="${r.expected.ref}">核对原页 ↗</button></div>` : ''}
      ${agent ? '' : `<table><caption>字段回放 · 浅绿行是本次策略会看的字段</caption>
        <thead><tr><th>字段</th><th>模拟陈述</th><th>候选原文</th><th>对齐器</th></tr></thead>
        <tbody>${compare}</tbody></table><div class="bf-outcomes">${signals}</div>`}
      <p class="bf-callout">${explanation}</p>
      <div class="bf-line bf-note"><span>${state.index+1} / ${cases.length}</span><div class="bf-options">
        <button type="button" data-case="${(state.index+cases.length-1)%cases.length}">上一题</button>
        <button type="button" data-case="${(state.index+1)%cases.length}">下一题</button></div></div>
    </article>`;
  }

  function rules() {
    return `<details class="bf-panel bf-rules"><summary>展开判定规则、统计口径与局限</summary>
      <p>五段证据取自 Liu、Zhang、Liang（2023）的生成式搜索研究。十二条中文陈述均为改编，其中六条有一个预置差异，另六条正确。这里的对齐器直接比较预先拆好的字段，规则代理只读取指定信号。</p>
      <p><b>全段找数</b>　在全部五段中按原样匹配阿拉伯数字，保留小数位和百分号，找不到才报警。该基线始终只查数值。</p>
      <p><b>原句高亮</b>　只查候选段。只对数字时，出现同一个数字即放过。再对对象时，须能在同一条结构化事实中配对数字和对象。核完限定词时，范围、条件也须对应。黄色底纹只表示同一个数字出现过。</p>
      <p><b>逐项对齐</b>　先固定陈述中的统计对象，对照对应数值。只响应读者策略覆盖到的标记，忽略未标字段。74.5% 虽出现在原句里，按生成陈述对齐后应比对 51.5%。</p>
      <p><b>可见</b>　报中真实差异，且高亮和对齐必须命中参考出处。错引、只看到了错误的标记、漏看均不计入可见。误报以六条正确陈述为分母，无警表示正确句未触发提示。</p>
      <p><b>机器回放</b>　落点正确按十二题计。六个差异字段要求出处和标记都对。其余四十二个相同字段中，出现标记即记一次误标。故障集中作用于 §4.2 的四题。指标只描述固定材料中的信号，不估计真人查错概率。</p>
    </details>`;
  }

  function agentPanel() {
    const results = state.answers ? [...state.answers.values()] : [];
    const total = field => results.filter(a => a[field]).length;
    return `<section class="bf-panel bf-agent"><div><h2>给外部 Agent 一份无答案挑战</h2>
      <p>只把下载的 JSON 交给一个新会话。请它按文件内的要求逐题返回判断、证据编号和差异字段。不要附上网页、源码或本地评分结果。</p>
      <button type="button" class="bf-main" data-download>下载 12 题 JSON</button>
      <details><summary>查看回传格式</summary><p>请用挑战中的真实编号替换示意编号，返回全部 12 题。报错选择一个字段，支持或暂缓用空数组。暂缓可将证据写为 null。</p>
      <code>{"version":"${version}","answers":[{"id":"Qxx","verdict":"unsupported","evidence":"Rx","fields":["scope"]}]}</code></details></div>
      <div><label for="bf-raw"><b>粘贴回传 JSON 或选择文件</b></label>
      <textarea id="bf-raw" placeholder="粘贴完整 JSON 对象" rows="4" spellcheck="false"></textarea>
      <div class="bf-line"><input aria-label="读取 Agent 回传文件" id="bf-file" type="file" accept=".json,application/json"><button type="button" class="bf-main" data-score>离线评分</button></div>
      <p class="bf-amber" role="alert" id="bf-error"></p></div></section>
      <p class="bf-note">按回传判断计检出与误报，暂缓留在分母。综合通过要求判断和出处正确，错误句还要选中主差异。分母错配与评分错配也接受标为对象错误。每题只按固定答案评分，适合比较同一题库的版本。</p>
      ${state.answers ? `<p class="bf-callout" role="status">最近一次成功评分　检出 ${total('hit')}/${errors}　误报 ${total('falseAlarm')}/${correct}　落点正确 ${total('located')}/12　暂缓 ${total('unsure')}/12　综合通过 ${total('full')}/12</p>` : ''}`;
  }

  const styles = `
    .bf {max-width:1180px;margin:auto;color:#202528;line-height:1.65}
    .bf h1 {font-size:clamp(22px,2.4vw,31px);line-height:1.4;margin-bottom:5px;letter-spacing:-.5px}
    .bf h2 {font-size:16px;line-height:1.5}
    .bf h3 {font-size:14px;font-weight:600}
    .bf .bf-line,.bf .bf-options,.bf .bf-outcomes {display:flex;align-items:center;flex-wrap:wrap;gap:8px}
    .bf .bf-line {justify-content:space-between}
    .bf .bf-intro {margin-bottom:20px}
    .bf .bf-note {font-size:13px;color:#566660}
    .bf .bf-panel {padding:20px 22px;background:white;border:1px solid #d7ddd8;border-radius:11px;min-width:0}
    .bf .bf-options button,.bf .bf-main {padding:7px 12px;font-size:14px}
    .bf .bf-options button[aria-pressed=true],.bf .bf-main {background:#065f56;color:#fff;border-color:#065f56}
    .bf .bf-options button[aria-pressed=false]:hover,.bf .bf-table:hover {background:#eef6f2}
    .bf .bf-grid,.bf .bf-agent {display:grid;grid-template-columns:1.22fr 1fr;gap:16px;align-items:start;margin-bottom:15px}
    .bf .bf-grid-top {align-items:stretch}
    .bf .bf-controls>div {display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
    .bf .bf-controls h2 {min-width:130px;font-size:14px}
    .bf .bf-controls .bf-options {gap:6px}
    .bf .bf-three {display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin:8px 0 12px}
    .bf .bf-three>div {border-left:2px solid #d6e3de;padding-left:12px}
    .bf .bf-three>div:last-child {border-color:#065f56}
    .bf .bf-three strong {display:block;color:#065f56;font:normal 33px/1.2 Georgia,serif;font-variant-numeric:tabular-nums}
    .bf .bf-three small {font-size:19px;color:#62716b}
    .bf .bf-three p {font-size:13px;color:#80501b}
    .bf .bf-divide {border-top:1px solid #e0e6e2;padding-top:9px}
    .bf .bf-list {padding:18px 12px 10px}
    .bf .bf-list h2 {padding-left:10px}
    .bf .bf-table {display:grid;grid-template-columns:1.9fr 1fr 1fr 1fr;width:100%;gap:3px;line-height:1.55;font-size:13.5px;text-align:center;align-items:center;color:#64726d;border:1px solid transparent;border-top-color:#edf0ec;border-radius:0;padding:8px 9px}
    .bf .bf-table>span:first-child {text-align:left;color:#24312f}
    .bf .bf-head {font-size:12px;border-color:transparent;margin-top:7px}
    .bf .bf-table[aria-pressed=true] {border-radius:6px;background:#eaf5ef;border-color:#8eb9ae}
    .bf .bf-amber {color:#965408;font-weight:600}
    .bf .bf-teal {color:#066357;font-weight:600}
    .bf .bf-link {font-size:13px;color:#065f56;font-weight:550;padding:2px 0;border:0;background:none;text-decoration:underline;text-underline-offset:3px}
    .bf .bf-claim {font-size:19px;font-weight:550;line-height:1.6;margin:12px 0 16px}
    .bf blockquote {margin:9px 0 16px;padding:12px 15px;background:#f6f6f2;border-left:3px solid #a1b9ae;font:17px/1.55 Georgia,serif}
    .bf table {border-collapse:collapse;width:100%;font-size:14px;text-align:left;table-layout:fixed}
    .bf caption {text-align:left;color:#5c6864;font-size:13px;margin-bottom:6px}
    .bf th,.bf td {padding:7px;border-bottom:1px solid #dce6e1;overflow-wrap:anywhere}
    .bf th {font-weight:550}
    .bf thead th {color:#556662;font-size:13px}
    .bf thead th:first-child {width:18%}
    .bf thead th:last-child {width:16%}
    .bf tr.bf-used {background:#eef6f2}
    .bf .bf-outcomes {margin-top:15px;gap:7px 20px;font-size:14px}
    .bf .bf-callout {margin:15px 0;background:#fcf6e9;border-left:3px solid #d69e44;padding:10px 14px;font-size:14px}
    .bf .bf-rules {margin-bottom:20px;padding-block:13px}
    .bf summary {font-weight:550;color:#065f56;font-size:14px}
    .bf details p,.bf .bf-agent p {font-size:14px;margin:9px 0}
    .bf .bf-agent>div {min-width:0}
    .bf .bf-agent details {margin-top:10px}
    .bf code {font-size:13px;overflow-wrap:anywhere}
    .bf input[type=file] {font-size:13px;max-width:100%}
    .bf textarea {display:block;font:14px/1.5 Consolas,monospace;margin:10px 0}
    .bf .bf-source {margin-top:20px;overflow-wrap:anywhere}
    @media (max-width:960px) {
      .bf .bf-grid,.bf .bf-agent {grid-template-columns:minmax(0,1fr);gap:12px}
      .bf .bf-controls h2 {min-width:112px}
      .bf .bf-detail {scroll-margin-top:10px}
    }
    @media (max-width:590px) {
      .bf .bf-panel {padding:14px 12px}
      .bf .bf-intro {gap:14px;margin-bottom:14px}
      .bf .bf-controls>div {align-items:start;gap:6px}
      .bf .bf-options {gap:5px}
      .bf .bf-options button {padding:7px 9px;font-size:13px}
      .bf .bf-three>div {padding-left:7px}
      .bf .bf-three strong {font-size:29px}
      .bf .bf-three p,.bf .bf-table {font-size:12px}
      .bf .bf-table {padding:10px 4px;grid-template-columns:2.15fr 1fr 1fr 1fr}
      .bf .bf-claim {font-size:17px}
      .bf th,.bf td {padding:6px 3px;font-size:13px}
      .bf .bf-outcomes {font-size:13px;gap:5px 12px}
      .bf blockquote {font-size:16px;overflow-wrap:anywhere}
      .bf textarea {font-size:16px}
    }
  `;

  function bench() {
    const host = document.getElementById('main');
    host.innerHTML = `<section class="bf"><style>${styles}</style><div class="bf-content"></div></section>`;
    const panel = host.querySelector('.bf-content');
    let uploadId = 0;
    function render() {
      uploadId++;
      const rows = cases.map(replay);
      const summaryView = state.agent ? agentPanel() : `<div class="bf-grid bf-grid-top">${controls()}${summary(rows)}</div>${rules()}`;
      const showDetails = !state.agent || state.answers;
      const p = paper();
      panel.innerHTML = `<div class="bf-intro bf-line"><div>
        <h1>数字对上了，分母也对吗？</h1>
        <p class="bf-note">5 段论文原文，12 条模拟陈述。规则回放只衡量差异能否被看见，真人表现需另行验证。</p></div>
        <div class="bf-options" role="group" aria-label="评测方式">${buttons(['规则回放','Agent 挑战'],Number(state.agent),'panel')}</div></div>
        ${summaryView}
        ${showDetails ? `<div class="bf-grid">${detail(rows[state.index])}${matrix(rows)}</div>` : ''}
        <p class="bf-source bf-note">${text(p.authors)}（${p.year}）　<a href="https://aclanthology.org/2023.findings-emnlp.467/" rel="noopener noreferrer" target="_blank">${text(p.title)} ↗</a>　摘录合并换行，题面及字段为改编。<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0 ↗</a></p>`;
      if (state.agent) {
        panel.querySelector('#bf-raw').value = state.draft;
        panel.querySelector('#bf-error').textContent = state.message;
      }
    }

    function grade(raw) {
      state.draft = raw;
      try {
        state.answers = score(raw);
        state.message = '';
        state.index = 0;
        render();
        panel.querySelector('[role="status"]').scrollIntoView({block:'nearest'});
      } catch (error) {
        state.message = error instanceof SyntaxError ? 'JSON 无法解析，请去掉说明文字和代码围栏。' : error.message;
        panel.querySelector('#bf-error').textContent = state.message;
      }
    }

    panel.addEventListener('input', event => {
      if (event.target.id !== 'bf-raw') return;
      uploadId++;
      state.draft = event.target.value;
      state.message = '';
      panel.querySelector('#bf-error').textContent = '';
    });
    panel.addEventListener('change', async event => {
      if (event.target.id !== 'bf-file') return;
      const file = event.target.files[0];
      if (!file) return;
      event.target.value = '';
      const task = ++uploadId;
      try {
        if (file.size > 300000) throw Error();
        const raw = await file.text();
        if (task !== uploadId || !panel.isConnected) return;
        panel.querySelector('#bf-raw').value = raw;
        grade(raw);
      } catch {
        if (task !== uploadId || !panel.isConnected) return;
        state.message = '文件读取失败，请选择 300 KB 以内的 UTF-8 JSON 文件。';
        panel.querySelector('#bf-error').textContent = state.message;
      }
    });
    panel.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button) return;
      const d = button.dataset;
      if ('view' in d) return window.openPage(0,Number(d.view));
      if ('download' in d) return challenge();
      if ('score' in d) {
        uploadId++;
        return grade(panel.querySelector('#bf-raw').value);
      }
      const key = ['case','panel','strategy','fault'].find(name => name in d);
      if (!key) return;
      const value = Number(d[key]);
      if (key === 'panel') state.agent = Boolean(value);
      else if (key === 'case') state.index = value;
      else state[key] = value;
      const open = panel.querySelector('.bf-rules')?.open;
      render();
      if (open && !state.agent) panel.querySelector('.bf-rules').open = true;
      if (key === 'case') {
        const article = panel.querySelector('#bf-detail');
        article.focus({preventScroll:true});
        if (innerWidth <= 960 || article.getBoundingClientRect().top < 0) article.scrollIntoView({block:'start'});
      } else {
        panel.querySelector(`[data-${key}="${value}"]`).focus({preventScroll:true});
      }
    });
    render();
  }
  window.bench = bench;
})();
