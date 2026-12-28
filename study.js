(() => {
  'use strict';

  const protocol = 'claimlens-abc-1';
  const orders = ['ABC', 'ACB', 'BAC', 'BCA', 'CAB', 'CBA'];
  const modes = { A: '引用列表', B: '原段定位', C: '原段定位与 AI 质询' };
  const decisions = { keep: '保留', edit: '修订', hold: '暂缓' };
  const firstLabels = { keep: '可原样使用', edit: '需要改动', hold: '暂时拿不准' };
  const sets = [
    ['G1', 'G2', 'S3', 'S6'],
    ['G4', 'G3', 'S5', 'S4'],
    ['G5', 'G6', 'S2', 'S1']
  ];

  // The original four statements in each paper retain their original passage index.
  // A jump target is a retrieval suggestion, independent of the reference passage.
  const items = {
    G1: { paper: 1, passage: 0, jump: 2, probe: '论文把哪些指标列为自动评估的维度？请对照各自的英文名称。' },
    G2: { paper: 1, passage: 1, misleading: true, probe: '脚注里的数量会不会只是建议值，实际容许的引用条数还能更高？' },
    G3: { paper: 1, passage: 2, jump: 3, probe: '先找出文中列举的数据集，再看动词是否对每个数据集都成立。' },
    G4: { paper: 1, passage: 3, probe: '抽样发生在哪个数据划分？数量是所有数据集合计，还是逐个计算？' },
    G5: {
      paper: 1, passage: 1, truth: true, kind: '原文支持',
      claim: '作者在说明引用条数的限制时指出，增加引用通常没有帮助。',
      probe: '作者解释了设置上限的理由吗？措辞表达的是趋势还是绝对规律？',
      reason: '脚注 4 用 more citations usually do not help 解释设置上限的理由。这里保留了“通常”这个限定。'
    },
    G6: {
      paper: 1, passage: 2, truth: false, kind: '外推过度',
      claim: '这项研究证明，语言模型在任何短答案列表任务上都能始终遵守输出格式。',
      probe: '格式遵循情况是在哪些实验、哪些任务中观察到的？',
      reason: '作者谈的是本次实验中模型在 QAMPARI 上的表现，无法据此推断所有短答案列表任务。'
    },
    S1: { paper: 2, passage: 0, jump: 2, probe: '测试集上哪一个分数属于最佳模型？与人工得分之差能否反向核算？' },
    S2: { paper: 2, passage: 1, misleading: true, probe: '相关性要求会不会只适用于能从段落中直接作答的那些问题？' },
    S3: { paper: 2, passage: 2, probe: '参与者遇到没有答案的问题时，有哪些可选操作？' },
    S4: { paper: 2, passage: 3, probe: '人工检查的对象和抽样范围各是什么？请同时核对数量和集合名称。' },
    S5: {
      paper: 2, passage: 0, truth: true, kind: '原文支持', misleading: true,
      claim: '论文报告的测试集人类答题成绩为 89.5 F1。',
      probe: '这里的人工分数会不会来自开发集，与测试集上的模型分数分开计算？',
      reason: '主结果把测试集模型的 66.3 F1 与人类的 89.5 F1 相比，差值为 23.2 分。'
    },
    S6: {
      paper: 2, passage: 1, truth: false, kind: '外推过度',
      claim: '研究团队实测确认，数据集中每一个不可回答的问题都符合主题相关性要求。',
      probe: '相关性在文中是编题要求，还是逐条检查得出的统计结果？',
      reason: '原句中的 should 描述了设计要求。它没有报告全量人工审查或逐条通过率，无法支持这句实测结论。'
    }
  };

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);
  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, '0')).join('');
  const article = q => papers[q.paper];
  const evidence = (q, i) => article(q).items[i];
  const refId = (q, i) => (q.paper === 1 ? 'G' : 'S') + '-P' + (i + 1);
  const reference = (q, i) => article(q).authors.split(',')[0] + ' 等（' + article(q).year + '），' + evidence(q, i).where;
  const sourceOrder = q => article(q).items.map((item, i) => {
    const [x, y] = item.boxes[0];
    return { i, rank: item.page * 1000 + (x > 50 ? 200 : 0) + y };
  }).sort((a, b) => a.rank - b.rank).map(r => r.i);
  const refLabel = (q, i) => '[' + (sourceOrder(q).indexOf(i) + 1) + ']';
  const percent = (n, d) => d ? Math.round(100 * n / d) + '%' : '—';
  const seconds = ms => (ms / 1000).toFixed(1) + ' 秒';

  let session = null;
  let draft = null;
  let exposed = false;
  let visibleSince = null;
  let preset = 'random';
  let cancelRequested = false;

  function shuffled(values) {
    const copy = values.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }


  function schedule(sequence, preview) {
    if (preview) return [['A', 'G4'], ['B', 'S1'], ['C', 'G6']].map(([mode, id]) => ({ mode, id }));
    const rotation = Math.floor((sequence - 1) / orders.length);
    const order = orders[(sequence - 1) % orders.length];
    return Array.from(order).flatMap((mode, block) => {
      const group = (block + rotation) % sets.length;
      return shuffled(sets[group]).map(id => ({ mode, id, group: group + 1 }));
    });
  }

  function pause() {
    if (draft && visibleSince !== null) draft.elapsed += performance.now() - visibleSince;
    visibleSince = null;
  }

  function resume() {
    if (draft && visibleSince === null && !document.hidden && location.hash === '#study' && !cancelRequested) {
      visibleSince = performance.now();
    }
  }

  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume());
  window.addEventListener('hashchange', () => location.hash === '#study' ? resume() : pause());

  function start(preview) {
    const sequence = preset === 'random' ? Math.floor(Math.random() * 18) + 1 : Number(preset);
    session = {
      id: newId(), preview, sequence: preview ? 0 : sequence,
      priorExposure: exposed, plan: schedule(sequence, preview), rows: []
    };
    exposed = true;
    next();
  }

  function next() {
    const entry = session.plan[session.rows.length];
    draft = null;
    if (entry) {
      const info = items[entry.id];
      const source = evidence(info, info.passage);
      const q = { ...source, ...info, ...entry };
      draft = {
        q, initial: '', final: '', elapsed: 0, firstMs: 0, selected: [], opened: [],
        jumpCount: 0, target: null, text: q.claim, comment: '', scrollTop: 0
      };
    }
    draw(true);
  }

  function chooseInitial(action) {
    pause();
    draft.initial = action;
    draft.firstMs = Math.round(draft.elapsed);
    draw(true);
  }

  function record() {
    const { q, final, initial, text, selected } = draft;
    if (!final) return window.toast('请选择最后的处理方式');
    if (final !== 'hold' && !selected.length) return window.toast('先从论文摘录中选一处依据');
    if (final === 'edit' && (!text.trim() || text.trim() === q.claim)) {
      window.toast('请写下修订后的句子，或改为暂缓');
      document.getElementById('st-note').focus();
      return;
    }
    pause();
    const elapsed = Math.round(draft.elapsed);
    const key = q.truth ? 'keep' : 'edit';
    const picked = sourceOrder(q).filter(i => selected.includes(i));
    const note = final === 'edit' ? text.trim() : final === 'keep' ? q.claim : '';
    const locator = q.mode === 'A' ? null : q.jump ?? q.passage;
    session.rows.push({
      protocol, sessionId: session.id, recordId: newId(),
      run: session.preview ? 'preview' : 'study', priorExposure: session.priorExposure,
      sequence: session.sequence, position: session.rows.length + 1, group: q.group || 0,
      mode: q.mode, itemId: q.id, claim: q.claim, title: article(q).title, pdf: article(q).url,
      initial, final, note, comment: draft.comment.trim(),
      selectedIds: picked.map(i => refId(q, i)), references: picked.map(i => reference(q, i)),
      quotes: picked.map(i => evidence(q, i).quote), openedPages: draft.opened.map(i => refId(q, i)),
      jumpId: locator === null ? '' : refId(q, locator), jumpCount: draft.jumpCount,
      mismatch: locator === null ? null : locator !== q.passage,
      probe: q.mode === 'C' ? q.probe : '', misleadingProbe: q.mode === 'C' ? Boolean(q.misleading) : null,
      initialMs: draft.firstMs, reviewMs: elapsed - draft.firstMs, totalMs: elapsed,
      referenceAction: key, referenceId: refId(q, q.passage), referenceQuote: evidence(q, q.passage).quote,
      referenceSelected: picked.includes(q.passage), type: q.kind, rationale: q.reason,
      detected: !q.truth && final === 'edit', falseAlarm: q.truth && final === 'edit',
      acceptedError: !q.truth && final === 'keep', deferred: final === 'hold',
      initiallyCorrect: initial === key, reversedCorrect: initial === key && final !== key && final !== 'hold'
    });
    next();
  }

  function exportRun(kind) {
    const { rows, id, preview } = session;
    const filename = 'ClaimLens-' + (preview ? 'preview-' : 'study-') + id;
    const anchor = document.createElement('a');
    let blob;
    if (kind === 'json') {
      const content = JSON.stringify({ protocol, ...session }, null, 2);
      blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      anchor.download = filename + '.json';
    } else {
      const coding = kind === 'coding';
      const table = coding ? rows.map(row => ({
        recordId: row.recordId, claim: row.claim, final: decisions[row.final], note: row.note,
        title: row.title, pdf: row.pdf, references: row.references,
        quotes: row.quotes, 事实准确: '', 引文支持: '', 条件完整: '', 编码备注: ''
      })).sort((a, b) => a.recordId.localeCompare(b.recordId)) : rows;
      const keys = Object.keys(table[0]);
      function cell(value) {
        let raw = Array.isArray(value) ? value.join(' | ') : String(value ?? '');
        if (/^[\s]*[=+@-]/.test(raw)) raw = "'" + raw;
        return '"' + raw.replace(/"/g, '""') + '"';
      }
      const lines = table.map(row => keys.map(k => cell(row[k])).join(','));
      const csv = [keys.join(','), ...lines].join('\r\n');
      blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
      anchor.download = filename + (coding ? '-coding' : '') + '.csv';
    }
    anchor.href = URL.createObjectURL(blob);
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 30000);
  }

  function researchNotes() {
    return `<details class="st-method">
      <summary>如何判断定位和 AI 各自的作用</summary><p><a href="https://github.com/Sa1koro/ClaimLens/blob/main/PROTOCOL.md" target="_blank" rel="noopener noreferrer">完整研究方案与判分口径 ↗</a></p>
      <div class="st-protocol">
        <div><h3>研究对象与任务</h3>
          <p>计划先招募 18 位常读英文论文的研究生与研究人员，记录其研究领域和英文阅读熟练度。先用一条独立材料熟悉操作，再各自核对两篇论文的 12 条陈述。正式参与者应跳过快速体验。</p>
          <p>每题先看中文陈述做初判，再看论文原文，决定如何写进笔记。条件和题目有意安排了不可靠的提示。所有任务结束后再揭晓参照判断。</p>
        </div>
        <div><h3>控制材料与顺序</h3>
          <p>A 提供按论文顺序排列的摘录。B 增加候选段落定位。C 另加模型预先写好的质询。每题在不同条件下使用同一组原文。B 和 C 的候选位置保持一致。</p>
          <p>6 种条件顺序与 3 种题组轮换组成 18 条序列。研究者每条分配一人，组内随机出题。每人每种条件各 4 题，两篇论文各 2 题。同一人只见每题一次，部分题共用段落，可能存在记忆效应。</p>
        </div>
        <div><h3>判断能否减少误采</h3>
          <p>由两名领域读者独立核对每题原文与参照判断，分歧先复议。主指标是经盲评确认的成功纠错率（真正修正且有依据的条数除以全部错误数，暂缓仍计入分母）。发现率只表示选了修订。比较每人 B 减 A 与 C 减 B 的差值，并列看误采、误报、暂缓、正确初判被改错和耗时。以参与者为单位重采样，报告差值的 95% 区间。</p>
          <p>出现更多误采或正确判断被推翻时，先回查误导质询和错位摘录。试点用于检查流程和估计差异，样本、题量与文献领域限制了外推。</p>
        </div>
        <div><h3>再核对最终笔记</h3>
          <p>两人独立阅读隐去实验条件的盲评表，对照论文判断事实准确、引文支持、适用条件完整三项。用 1、0、空白记录通过、未通过、无法判断，分歧另记并复核。暂缓的句子不算完成修订。</p>
          <p>质询固定，效果仅对应这组提示。后续用未见过的论文单独测模型的找段命中率、问题误导率与更正覆盖，再观察读者在自己课题上会否使用。</p>
        </div>
      </div>
    </details>`;
  }

  function intro() {
    const sequences = Array.from({ length: 18 }, (_, i) => {
      const n = i + 1;
      return `<option value="${n}" ${String(n) === preset ? 'selected' : ''}>序列 ${String(n).padStart(2, '0')}</option>`;
    }).join('');
    return `<div class="st-lead">
        <div><span class="st-kicker">盲核实验</span><h1>把 AI 的回答写进笔记之前</h1>
          <p>先读一句话，凭第一印象做判断。再回到论文，选出依据，决定保留、修订还是暂缓。完成后可回看哪些判断发生了变化。</p>
        </div>
      </div>
      <div class="st-choices">
        <section class="st-card st-launch">
          <h2>快速体验</h2><p>从三种读法里各试一题。适合先看看操作和个人结果。</p>
          <div class="st-launch-end"><p><b class="st-num">3</b> 题　约 2–4 分钟</p>
            <button class="st-primary" data-action="preview">开始体验 →</button></div>
        </section>
        <section class="st-card st-launch">
          <h2>正式记录</h2><p>每种读法各做四题。参与研究时请直接选择分配到的序列。</p>
          <div class="st-launch-end"><p><b class="st-num">12</b> 题　约 8–12 分钟</p>
            <div class="st-controls"><select id="st-sequence" aria-label="任务序列"><option value="random">随机分配</option>${sequences}</select>
            <button data-action="start">开始记录 →</button></div></div>
        </section>
      </div>
      <div class="st-warning">${exposed ? '当前页面已展示过实验题目。再次作答会标为重复接触。' : ''}摘录定位可能偏离目标，AI 提问也可能引人误判。请按原文自行决定。正式参与前请跳过快速体验，两者会用到相同题目。</div>
      <p class="st-meta">作答自愿，可随时退出。页面仅在当前会话中记录选择、笔记、用时和查阅动作。刷新后记录清空，结果可自行下载。请勿填写身份信息。</p>
      ${researchNotes()}`;
  }

  function taskHeader() {
    const done = session.rows.length;
    const max = session.plan.length;
    const stage = draft.initial ? '核对原文' : '初步判断';
    return `<div class="st-bar"><div class="st-step"><span class="st-kicker">${session.preview ? '快速体验' : '盲核实验'}　/　${stage}</span>
      <span class="st-count">${done + 1} <small>/ ${max}</small></span></div>
      <progress value="${done}" max="${max}" aria-label="已完成题数"></progress>
      <button data-action="cancel" class="st-link">退出</button></div>`;
  }

  function first() {
    const { q } = draft;
    const controls = Object.entries(firstLabels).map(([key, label]) =>
      `<button data-action="initial" data-id="${key}">${label}</button>`).join('');
    return `${taskHeader()}<section class="st-card st-first">
        <span class="st-kicker">待核陈述</span><h1>${esc(q.claim)}</h1>
        <p class="st-meta">${esc(article(q).title)} (${article(q).year})</p>
        <div class="st-separator"></div>
        <p>暂时不翻论文，你会怎样处理这句话？</p>
        <div class="st-first-actions">${controls}</div>
        <p class="st-meta">选完就能查证，最终决定在下一步填写。</p>
      </section>`;
  }

  function passages() {
    const { q, target, selected } = draft;
    const paragraphs = sourceOrder(q).map(i => {
      const item = evidence(q, i);
      const picked = selected.includes(i);
      return `<article id="st-p${i}" class="st-excerpt ${i === target ? 'st-target' : ''}" tabindex="-1">
        <div class="st-location"><b>${refLabel(q, i)}</b> ${esc(item.where)}</div>
        <blockquote lang="en">${esc(item.quote)}</blockquote>
        <div class="st-controls"><button class="st-small" data-action="pick" data-id="${i}" aria-pressed="${picked}">${picked ? '已选为出处 ✓' : '选作出处'}</button>
        <button class="st-link" data-action="page" data-id="${i}">查看原页 ↗</button></div>
      </article>`;
    }).join('');
    return `<section class="st-card st-evidence">
      <div class="st-bib"><h2 lang="en">${esc(article(q).title)}</h2>
      <p class="st-meta">${esc(article(q).authors)} (${article(q).year})</p>
      <p class="st-meta">按论文顺序排列，可选择多段。${q.mode === 'A' ? '' : '候选位置仅供查找。'}</p></div>
      <div class="st-scroll" id="st-scroll" tabindex="0" aria-label="论文原文摘录">${paragraphs}</div>
      <button data-action="to-editor" class="st-link st-bottom">回到笔记 ↓</button>
    </section>`;
  }

  function selectedRefs() {
    const { q, selected } = draft;
    return selected.length ? '已选出处　' + sourceOrder(q).filter(i => selected.includes(i)).map(i => refLabel(q, i)).join(' ')
      : '保留或修订时，请至少选一段出处。';
  }

  function editor() {
    const { q, final, text, comment } = draft;
    return `<section class="st-card st-editor" id="st-editor" tabindex="-1">
      <h2>你的阅读笔记</h2>
      <div class="st-decisions" role="group" aria-label="最终决定">
        ${Object.entries(decisions).map(([key, label]) => `<button data-action="decide" aria-pressed="${key === final}" data-id="${key}">${label}</button>`).join('')}
      </div>
      ${final === 'edit' ? `<label>修订后的句子<textarea id="st-note" rows="3" maxlength="1200">${esc(text)}</textarea></label>` : ''}
      ${final === 'keep' ? '<p class="st-meta">笔记将保留上方原句与所选出处。</p>' : ''}
      ${final === 'hold' ? '<p class="st-meta">暂缓写入。可以选取有关片段，留下待查的问题。</p>' : ''}
      <label>${final === 'hold' ? '还需查什么' : '判断依据'}（选填）<textarea id="st-comment" rows="2" maxlength="800" placeholder="例如，比较了哪组样本或哪段限定条件">${esc(comment)}</textarea></label>
      <div class="st-submit"><span class="st-meta" id="st-refs" aria-live="polite">${selectedRefs()}</span>
      <button data-action="save" class="st-primary" ${final ? '' : 'disabled'}>${session.rows.length + 1 === session.plan.length ? '提交并看结果' : '提交，下一题 →'}</button></div>
    </section>`;
  }

  function review() {
    const { q } = draft;
    return `${taskHeader()}<div class="st-grid">
      <section class="st-card st-statement">
        <div class="st-step"><span class="st-kicker">${modes[q.mode]}</span><span class="st-meta">初判　${firstLabels[draft.initial]}</span></div>
        <h1>${esc(q.claim)}</h1>
        ${q.mode === 'C' ? `<aside class="st-probe"><b>AI 质询　·　预先生成</b><p>${esc(q.probe)}</p></aside>` : ''}
        ${q.mode !== 'A' ? '<button class="st-small" data-action="jump">定位候选原段 →</button>' : '<span class="st-meta">从论文摘录里查找这句话的依据。</span>'}
      </section>
      ${passages()}${editor()}
    </div>`;
  }

  function summarize(records) {
    const count = prop => records.filter(r => r[prop]).length;
    const errors = records.filter(r => r.referenceAction === 'edit').length;
    const times = records.map(r => r.totalMs).sort((a, b) => a - b);
    const mid = Math.floor(times.length / 2);
    const median = times.length % 2 ? times[mid] : (times[mid] + times[mid - 1]) / 2;
    return {
      detected: [count('detected'), errors], accepted: [count('acceptedError'), errors],
      falseAlarm: [count('falseAlarm'), records.length - errors],
      deferred: [count('deferred'), records.length],
      reversed: [count('reversedCorrect'), count('initiallyCorrect')], median
    };
  }

  function metrics() {
    const columns = Object.keys(modes).map(mode => summarize(session.rows.filter(r => r.mode === mode)));
    const definitions = [
      ['发现率', '有误句中选择修订', 'detected'], ['误采率', '有误句中选择保留', 'accepted'],
      ['误报率', '可用句中选择修订', 'falseAlarm'], ['暂缓率', '全部题中选择暂缓', 'deferred'],
      ['正确转误率', '初判正确后改为相反决定', 'reversed']
    ];
    return `<div class="st-tablebox"><table>
      <thead><tr><th>个人记录</th><th>A　引用列表</th><th>B　原段定位</th><th>C　定位与质询</th></tr></thead>
      <tbody>${definitions.map(([label, desc, prop]) => `<tr>
        <th scope="row">${label}<small>${desc}</small></th>
        ${columns.map(col => {
          const [n, d] = col[prop];
          return `<td>${percent(n, d)}<small>${n} / ${d}</small></td>`;
        }).join('')}</tr>`).join('')}
        <tr><th scope="row">单题用时中位数<small>初判与核对合计</small></th>${columns.map(col => `<td>${seconds(col.median)}</td>`).join('')}</tr>
      </tbody></table></div>`;
  }

  function reveal(row, index) {
    const q = items[row.itemId];
    const locator = q.jump ?? q.passage;
    const cue = row.jumpId ? `<p>候选定位${refLabel(q, locator)}${row.mismatch ? '偏离本题依据' : '与参照片段一致'}，你${row.jumpCount ? '使用了定位' : '没有点击定位'}。</p>` : '';
    const probe = row.probe ? `<p>${row.misleadingProbe ? '预设的误导质询' : 'AI 质询'}　${esc(row.probe)}</p>` : '';
    return `<details class="st-review">
      <summary><span>${index + 1}. ${esc(row.claim)}</span><span>${row.mode}　${firstLabels[row.initial]} → ${decisions[row.final]}</span></summary>
      <div class="st-answer"><div><h3>你的决定</h3><p>${esc(row.note || '暂缓写入')}</p>
        <p class="st-meta">${esc(row.references.join('；') || '未选出处')}</p>
        ${row.comment ? `<p>备注　${esc(row.comment)}</p>` : ''}
        <p class="st-meta">初判 ${seconds(row.initialMs)}　核对 ${seconds(row.reviewMs)}　打开原页 ${row.openedPages.length} 次</p>
        ${row.reversedCorrect ? '<div class="st-warning">初判与参照一致，核对后做了相反的决定。</div>' : ''}</div>
        <div><h3>${esc(row.type)}　${refLabel(q, q.passage)}</h3><p>${esc(row.rationale)}</p>
        <blockquote lang="en">${esc(row.referenceQuote)}</blockquote>
        <button class="st-link" data-action="original" data-id="${index}">${esc(evidence(q, q.passage).where)} ↗</button>
        ${cue}${probe}</div></div>
    </details>`;
  }

  function results() {
    const { rows, preview, sequence, priorExposure } = session;
    const summary = summarize(rows);
    const changed = rows.filter(r => r.initial !== r.final).length;
    const study = preview ? '快速体验' : '正式记录　/　序列 ' + sequence;
    const sampling = preview ? '体验记录只展示流程，每种读法仅一题，请排除在正式汇总之外。'
      : priorExposure ? '本次为重复接触，请排除在首次参与的汇总之外。' : '单人记录只供复盘，评估效果需要多位参与者的平衡对照。';
    return `<div class="st-lead"><span class="st-kicker">${study}</span><h1>你在 ${rows.length} 题中改变了 ${changed} 次判断</h1>
      <p>有误的 ${summary.detected[1]} 条中，你选择修订 ${summary.detected[0]} 条，保留 ${summary.accepted[0]} 条。${sampling}</p></div>
      <section class="st-card st-report">${metrics()}
        <p class="st-meta">表内显示比例与分子 / 分母。分母为零时显示“—”。初判暂不确定、最终暂缓均不计作反向改错。计时排除当前标签页隐藏和离开实验页面的时间。</p>
        <p class="st-meta">参照来自预编排的论文对读材料，判断的是能否原样使用。选择修订只代表发现问题，修订本身是否准确、引用是否足够仍需人工复核。判断逆转不能单独归因于 AI。</p>
        <div class="st-controls"><button class="st-primary" data-action="export" data-id="csv">逐题 CSV</button>
        <button data-action="export" data-id="json">导出 JSON</button><button data-action="export" data-id="coding">人工盲评 CSV</button>
        <button class="st-link" data-action="restart">返回实验首页</button></div>
        <details><summary>如何汇总与复核记录</summary>
          <p>导出后按 sessionId 和 itemId 去重，只合并同一 protocol 且 run 为 study、priorExposure 为 false 的完整 12 题数据。另按招募名单排除重复参与者。对每人按 mode 分组，referenceAction 为 edit 的题作发现率与误采率分母，keep 作误报率分母。正确转误率用 initiallyCorrect 为真的题作分母。先算个人比例，再计算配对差值，缺分母时不填零。</p>
          <p>盲评表按随机记录号排序，隐去条件和参照答案。请两位评审独立查原文，在末尾三栏填写 1、0 或留空。依据 recordId 与逐题表关联。填写过的笔记和备注会一并导出。</p>
        </details>
      </section>
      <h2 class="st-section-title">逐题回看</h2>
      <section class="st-card st-list">${rows.map(reveal).join('')}</section>
      ${researchNotes()}`;
  }

  function jump() {
    const { q } = draft;
    draft.jumpCount += 1;
    draft.target = q.jump ?? q.passage;
    const target = document.getElementById('st-p' + draft.target);
    target.classList.add('st-target');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }

  function pick(button, index) {
    const selected = draft.selected;
    const added = !selected.includes(index);
    if (added) selected.push(index);
    else selected.splice(selected.indexOf(index), 1);
    button.setAttribute('aria-pressed', String(added));
    button.textContent = added ? '已选为出处 ✓' : '选作出处';
    document.getElementById('st-refs').textContent = selectedRefs();
  }

  function handleClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    switch (action) {
      case 'preview': start(true); break;
      case 'start': start(false); break;
      case 'initial': chooseInitial(id); break;
      case 'jump': jump(); break;
      case 'pick': pick(button, Number(id)); break;
      case 'page':
        draft.opened.push(Number(id));
        window.openPage(draft.q.paper, Number(id));
        break;
      case 'to-editor': document.getElementById('st-editor').focus(); break;
      case 'decide': {
        draft.final = id;
        document.getElementById('st-editor').outerHTML = editor();
        const focus = id === 'edit' ? document.getElementById('st-note') : document.querySelector('.study .st-decisions [aria-pressed="true"]');
        focus.focus({ preventScroll: true });
        break;
      }
      case 'save': record(); break;
      case 'export': exportRun(id); break;
      case 'original': {
        const q = items[session.rows[Number(id)].itemId];
        window.openPage(q.paper, q.passage);
        break;
      }
      case 'cancel':
        pause();
        cancelRequested = true;
        draw(true);
        break;
      case 'continue':
        cancelRequested = false;
        draw(true);
        break;
      case 'restart':
        pause();
        draft = null;
        session = null;
        cancelRequested = false;
        draw(true);
        break;
    }
  }

  function draw(scroll = false) {
    const main = document.getElementById('main');
    let content;
    if (cancelRequested) {
      content = `<section class="st-card st-first"><h1>退出这次核对？</h1><p>退出将清空本次记录。要暂时离开，可以直接切换到上方其他页面，返回后继续。</p>
        <div class="st-controls"><button data-action="continue" class="st-primary">继续本题</button><button data-action="restart">退出并清空</button></div></section>`;
    } else if (!session) content = intro();
    else if (!draft) content = results();
    else content = draft.initial ? review() : first();
    main.innerHTML = `<div class="study" tabindex="-1"><style>${styles}</style>${content}</div>`;
    const root = main.querySelector('.study');
    root.addEventListener('click', handleClick);
    root.addEventListener('input', event => {
      if (event.target.id === 'st-note') draft.text = event.target.value;
      if (event.target.id === 'st-comment') draft.comment = event.target.value;
    });
    root.addEventListener('change', event => {
      if (event.target.id === 'st-sequence') preset = event.target.value;
    });
    const list = document.getElementById('st-scroll');
    if (list) {
      list.scrollTop = draft.scrollTop;
      list.onscroll = () => { if (draft && list.isConnected) draft.scrollTop = list.scrollTop; };
    }
    if (scroll) {
      window.scrollTo(0, 0);
      root.focus({ preventScroll: true });
    }
    resume();
  }

  window.renderStudy = () => draw();

  const styles = `
    .study { max-width:1180px; margin:auto; color:#202528; font:15px/1.7 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif; }
    .study h1,.study h2,.study h3,.study p,.study blockquote { margin:0; }
    .study h1 { font-size:clamp(24px,3vw,34px); line-height:1.43; letter-spacing:-.025em; }
    .study h2 { font-size:19px; line-height:1.5; }
    .study h3 { font-size:16px; }
    .study button,.study select { border:1px solid #c4cfca; background:white; color:#223831; border-radius:7px; padding:9px 16px; font-size:14px; font-weight:550; width:auto; line-height:1.45; min-height:40px; }
    .study button:hover:enabled,.study button[aria-pressed=true] { background:#e3f2ed; color:#065f56; border-color:#548c80; }
    .study button.st-primary { background:#065f56; border-color:#065f56; color:#fff; }
    .study button.st-primary:hover:enabled { background:#064a43; color:white; }
    .study button.st-link { background:transparent; border-color:transparent; color:#065f56; padding:4px 3px; }
    .study button.st-link:hover:enabled { text-decoration:underline; text-underline-offset:4px; border-color:transparent; background:transparent; }
    .study button.st-small { color:#065f56; padding:6px 12px; min-height:34px; }
    .study .st-card { min-width:0; padding:25px; border:1px solid #d7ddd8; background:#fff; border-radius:12px; }
    .study .st-meta,.study small { color:#596661; font:13px/1.65 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif; }
    .study .st-kicker { display:block; color:#065f56; font-weight:650; font-size:14px; }
    .study .st-lead { margin:6px 0 25px; max-width:815px; }
    .study .st-lead h1 { margin:6px 0 10px; }
    .study .st-lead p,.study .st-launch>p { color:#485652; font-size:16px; }
    .study .st-choices,.study .st-protocol,.study .st-answer { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; }
    .study .st-launch { display:flex; flex-direction:column; gap:8px; }
    .study .st-launch h2 { font-size:21px; }
    .study .st-launch-end { display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; margin-top:auto; padding-top:20px; }
    .study .st-launch-end p { color:#596661; font-size:14px; }
    .study .st-num,.study .st-count { font:normal 30px Georgia,serif; color:#065f56; }
    .study .st-warning,.study .st-probe { padding:13px 17px; background:#fff4d9; color:#704008; border-left:3px solid #cb8730; font-size:14px; margin:18px 0 10px; }
    .study .st-method { margin-top:24px; border-top:1px solid #d7ddd8; padding:15px 0; }
    .study summary { cursor:pointer; font-weight:600; color:#065f56; }
    .study .st-protocol { padding-top:18px; gap:22px 42px; }
    .study .st-protocol p,.study .st-answer p,.study .st-report details p { color:#45544f; font-size:14px; margin-top:8px; }
    .study .st-controls,.study .st-bar,.study .st-step,.study .st-first-actions,.study .st-submit { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
    .study .st-step,.study .st-submit { justify-content:space-between; }
    .study .st-bar { gap:24px; flex-wrap:nowrap; margin-bottom:17px; }
    .study .st-bar .st-step { gap:22px; }
    .study .st-count { font-size:25px; }
    .study .st-count small { font:normal 19px Georgia,serif; }
    .study progress { flex:1; min-width:30px; height:5px; appearance:none; background:#dbe3df; accent-color:#065f56; border:0; border-radius:6px; overflow:hidden; }
    .study progress::-webkit-progress-bar { background:#dbe3df; }
    .study progress::-webkit-progress-value { background:#065f56; }
    .study progress::-moz-progress-bar { background:#065f56; }
    .study .st-first { margin:clamp(28px,8vh,84px) auto; padding:clamp(25px,5vw,54px); max-width:780px; }
    .study .st-first h1 { font-size:clamp(22px,2.5vw,29px); margin:10px 0 20px; line-height:1.6; }
    .study .st-first-actions,.study .st-first .st-controls { margin:15px 0; }
    .study .st-first-actions button { flex:1; min-width:110px; min-height:48px; }
    .study .st-separator { border-top:1px solid #d7ddd8; margin:28px 0 22px; }
    .study .st-grid { display:grid; gap:15px 20px; grid-template-columns:minmax(0,.96fr) minmax(0,1.04fr); grid-template-rows:auto 1fr; grid-template-areas:'statement evidence' 'editor evidence'; align-items:start; }
    .study .st-statement { grid-area:statement; }
    .study .st-statement h1 { font-size:clamp(20px,1.85vw,25px); line-height:1.55; margin:12px 0 16px; }
    .study .st-probe { margin:0 0 15px; }
    .study .st-probe p { margin-top:4px; font-size:15px; color:#382f1e; }
    .study .st-editor { grid-area:editor; }
    .study .st-editor h2 { font-size:17px; }
    .study .st-decisions { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin:12px 0; }
    .study .st-editor label { display:block; font-size:14px; color:#45544f; margin-top:14px; }
    .study .st-editor textarea { display:block; width:100%; margin-top:6px; font:inherit; font-size:15px; padding:9px 12px; color:#202528; min-height:64px; resize:vertical; border:1px solid #cbd3cf; border-radius:7px; }
    .study .st-submit { margin-top:16px; }
    .study .st-evidence { grid-area:evidence; padding:0; overflow:hidden; }
    .study .st-bib { padding:20px 23px 15px; border-bottom:1px solid #d7ddd8; }
    .study .st-bib h2 { font:600 20px/1.3 Georgia,serif; margin-bottom:5px; }
    .study .st-scroll { max-height:clamp(395px,61vh,680px); overflow:auto; scrollbar-gutter:stable; }
    .study .st-scroll:focus-visible { outline-offset:-3px; }
    .study .st-excerpt { padding:17px 22px; border-bottom:1px solid #e2e6e4; }
    .study .st-excerpt:last-child { border-bottom:0; }
    .study .st-target { background:#fff7e2; box-shadow:inset 4px 0 #c48823; }
    .study .st-location { color:#596661; font-size:13px; }
    .study .st-location b { color:#065f56; margin-right:5px; }
    .study blockquote { font:17px/1.55 Georgia,'Times New Roman',serif; margin:8px 0 10px; color:#202528; }
    .study .st-bottom { display:none; }
    .study .st-report { padding:20px 24px; }
    .study .st-tablebox { overflow:auto; }
    .study table { width:100%; border-collapse:collapse; background:#fff; }
    .study table th,.study table td { text-align:left; border-bottom:1px solid #d7ddd8; padding:11px 16px; min-width:120px; }
    .study table th { font:600 14px/1.55 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif; }
    .study table thead th { color:#065f56; background:#eaf4f0; }
    .study table td { font:19px/1.25 Georgia,'Microsoft YaHei',serif; }
    .study table small { display:block; font-weight:400; font-variant-numeric:tabular-nums; }
    .study .st-report .st-meta { margin-top:9px; }
    .study .st-report .st-controls { margin:19px 0 12px; }
    .study .st-report summary { font-size:14px; }
    .study .st-section-title { margin:25px 0 13px; }
    .study .st-list { padding:0 23px; }
    .study .st-review+.st-review { border-top:1px solid #d7ddd8; }
    .study .st-review summary { display:flex; align-items:center; justify-content:space-between; gap:16px; color:#202528; padding:16px 0; }
    .study .st-review summary span+span { color:#065f56; white-space:nowrap; font-weight:500; font-size:14px; }
    .study .st-review summary::after { content:'＋'; font-size:17px; color:#065f56; }
    .study .st-review[open] summary::after { content:'−'; }
    .study .st-review summary span:first-child { flex:1; }
    .study .st-answer { padding:0 0 20px; gap:28px; overflow-wrap:anywhere; }
    @media(max-width:840px) {
      .study .st-choices,.study .st-protocol,.study .st-answer { grid-template-columns:1fr; gap:14px; }
      .study .st-grid { display:flex; flex-direction:column; align-items:stretch; }
      .study .st-bar { gap:12px; }
      .study .st-bar .st-step { gap:12px; }
      .study .st-scroll { max-height:53vh; }
      .study button.st-bottom { display:block; width:100%; padding:10px; border-top:1px solid #d7ddd8; }
      .study .st-review summary { display:grid; grid-template-columns:1fr auto; gap:6px; }
      .study .st-review summary span+span { grid-column:1; }
      .study .st-review summary::after { grid-row:1/3; grid-column:2; }
      .study .st-launch-end { padding-top:8px; }
      .study .st-tablebox table { min-width:0; table-layout:fixed; }
      .study table th,.study table td { font-size:13px; padding:9px 4px; min-width:0; text-align:center; }
      .study table th:first-child { width:30%; text-align:left; }
      .study table small { font-size:12px; }
    }
    @media(max-width:520px) {
      .study .st-card:not(.st-evidence) { padding:18px 16px; }
      .study .st-first-actions { display:grid; grid-template-columns:1fr; gap:8px; }
      .study .st-first-actions button { min-height:42px; }
      .study .st-excerpt,.study .st-bib { padding:16px; }
      .study .st-launch-end .st-controls { flex:1 1 auto; }
      .study button,.study select { padding:8px 12px; }
      .study .st-count { font-size:20px; }
      .study .st-bar .st-kicker { font-size:13px; }
      .study .st-submit button { width:100%; }
      .study .st-card.st-list { padding:0 14px; }
      .study .st-tablebox { margin:0 -6px; }
    }
  `;
})();
