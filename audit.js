(() => {
  'use strict';

  const claim = '只修正公式漏掉的五国，年均增长率就从 −0.1% 升到了 2.2%。';
  const scope = '核对实际 GDP 年均增速，样本为 1946–2009 年 20 个发达经济体中公共债务占 GDP 超过 90% 的年份。';
  const publication = 'https://doi.org/10.1257/aer.100.2.573';
  const errata = 'https://carmenreinhart.com/wp-content/uploads/2020/02/36_data.pdf';
  const replication = 'https://www.peri.umass.edu/wp-content/uploads/joomla/images/WP322.pdf';
  const sources = [
    'Reinhart & Rogoff (2010). Growth in a Time of Debt. American Economic Review, 100(2), 573–578，图 2。' + publication,
    'Herndon, Ash & Pollin (2013-04-15). Does High Public Debt Consistently Stifle Economic Growth? PERI Working Paper 322，表 2（PDF 第 21 页）及表注。' + replication + '#page=21',
    '同文表 3（PDF 第 22 页），对照不同样本和权重。' + replication + '#page=22',
    'Reinhart & Rogoff (2013-05-05). Errata: “Growth in A Time of Debt”，第 4 页及第 8 页表 1。' + errata + '#page=8'
  ];

  // HAP 工作论文表 2。每国的均值只公布到小数点后一位。
  const data = [
    { id: 'AU', name: '澳大利亚', years: 5, rate: 3.8 },
    { id: 'BE', name: '比利时', years: 25, rate: 2.6 },
    { id: 'CA', name: '加拿大', years: 5, rate: 3.0 },
    { id: 'GR', name: '希腊', years: 19, rate: 2.9 },
    { id: 'IE', name: '爱尔兰', years: 7, rate: 2.4 },
    { id: 'IT', name: '意大利', years: 10, rate: 1.0 },
    { id: 'JP', name: '日本', years: 11, rate: 0.7 },
    { id: 'NZ', name: '新西兰', years: 5, rate: 2.6 },
    { id: 'GB', name: '英国', years: 19, rate: 2.4 },
    { id: 'US', name: '美国', years: 4, rate: -2.0 }
  ];
  const steps = [
    {
      name: '原刊口径', value: '−0.1%',
      detail: '原刊先求各国的平均增速，再给每国相同权重。新西兰只纳入 1951 年，这一年的权重和英国 19 年的总权重相同。'
    },
    {
      name: '修正抄录', value: '0.0%',
      detail: '按复核论文表 2 的脚注，新西兰 1951 年的增速从 −7.6% 误抄为 −7.9%。改回 −7.6% 后，七国均值四舍五入为 0.0%。'
    },
    {
      name: '修正范围', value: '0.3%',
      detail: '公式漏掉五国，这一步却只多了比利时。奥地利和丹麦没有跨过 90% 的年份，澳大利亚和加拿大的相关年份此时仍被排除。'
    },
    {
      name: '补齐年份', value: '1.9%',
      detail: '补入澳大利亚和加拿大的 1946–1950 年、新西兰的 1946–1949 年。新西兰现在有五年数据，各国仍然等权。'
    },
    {
      name: '调整权重', value: '2.2%',
      detail: '让每个国家的每一个入选年份各占一份。十国共 110 份，比利时占 25 份，新西兰占 5 份。试着切回各国等权，单看权重的影响。'
    }
  ];
  const state = {
    step: 2,
    weighting: 'country',
    removed: new Set(),
    status: '改写',
    drafts: {
      改写: '在战后公共债务占 GDP 超过 90% 的样本中，修正抄录和公式范围后，实际 GDP 年均增速约为 0.3%。Herndon 等人还补齐了早期年份，按各国入选年数加权后得到 2.2%。',
      存疑: '原作者勘误和复核论文对新西兰的年份、数据来源及各国权重如何处理？引用 2.2% 前还需说明依据。'
    }
  };

  function sampleForStep(country, step) {
    if (step < 2 && ['AU', 'BE', 'CA'].includes(country.id)) {
      return { ...country, reason: '公式漏算' };
    }
    if (step < 3 && ['AU', 'CA'].includes(country.id)) {
      return { ...country, reason: '年份未纳入' };
    }
    if (step < 3 && country.id === 'NZ') {
      return { ...country, years: 1, rate: step === 0 ? -7.9 : -7.6 };
    }
    return country;
  }

  function defaultWeight(step) {
    return step === 4 ? 'year' : 'country';
  }

  function weightLabel(weighting) {
    return weighting === 'year' ? '按年数加权' : '各国等权';
  }

  function number(value, decimals = 1) {
    const digits = Math.abs(value).toFixed(decimals);
    return value < 0 && Number(digits) > 0 ? '−' + digits : digits;
  }

  function calculate(rows, weighting) {
    let tenths = 0;
    let denominator = 0;
    for (const row of rows) {
      const weight = weighting === 'year' ? row.years : 1;
      tenths += Math.round(row.rate * 10) * weight;
      denominator += weight;
    }
    if (!denominator) return { value: '—', formula: '至少选入一个国家', denominator };
    const mean = tenths / (10 * denominator);
    return {
      value: number(mean) + '%',
      formula: `${number(tenths / 10)} ÷ ${denominator} ≈ ${number(mean, 4)}%`,
      denominator
    };
  }

  function link(url, label) {
    return `<a target="_blank" rel="noopener noreferrer" href="${url}">${label} <span aria-hidden="true">↗</span></a>`;
  }

  function evidence() {
    return `<section class="ad-sheet ad-reading" aria-labelledby="ad-evidence-title">
      <h2 id="ad-evidence-title">哪份文献给出了 2.2%？</h2>
      <h3>2010 年 5 月　原论文</h3>
      <p>Reinhart 与 Rogoff 在图 2 比较了四个债务区间。原作者后来的勘误表把最高一档的战后均值列为 −0.1%。</p>
      ${link(publication, '原论文 · 图 2')}
      <h3>2013 年 4 月 15 日　复核工作论文</h3>
      <p>Herndon、Ash 与 Pollin 用完整样本按国家年度加权，得到 2.2%。上方五步从表 3 的多种组合中选出一条路径，调整顺序会影响每一步的差值。</p>
      <div class="ad-links">${link(replication + '#page=21', '表 2 · 各国数据')} ${link(replication + '#page=22', '表 3 · 口径对照')}</div>
      <h3>2013 年 5 月 5 日　原作者勘误</h3>
      <p>原作者确认了五国漏算。勘误表 1 的战后均值在修正公式后为 0.3%，补入西班牙数据后仍为 0.3%。最后两组结果分别采用不同的新西兰 GDP 序列。</p>
      <dl class="ad-branches">
        <div><dt>新西兰历史统计序列</dt><dd>2.0%</dd></div>
        <div><dt>Maddison 序列</dt><dd>1.0%</dd></div>
      </dl>
      <div class="ad-links">${link(errata + '#page=4', '第 4 页 · 漏算范围')} ${link(errata + '#page=8', '第 8 页 · 勘误表 1')}</div>
    </section>`;
  }

  // 整数以 0.01 mV 为单位，保证逐行相减没有浮点尾差。
  const pairs = [[124, 134], [196, 206], [153, 163], [211, 221], [179, 189], [137, 147]];
  const reading = n => number(n / 100, 2);
  const question = '两列读数能否追溯到各自的采集文件和时间戳？用标准样本复测后，偏移还在吗？';

  function practice() {
    return `<details class="ad-sheet ad-practice">
      <summary>试查原始数据 · 两列读数的差值有什么规律？（合成练习）</summary>
      <p class="ad-dim">这是独立的模拟数据，与下方论文及真实人物、机构无关。A 和 B 分别记录同一组样本的电压，单位为 mV。</p>
      <div class="ad-line"><span role="status" id="ap-progress"></span>
        <div><button type="button" class="ad-reset" id="ap-all">全部做差</button>
        <button type="button" class="ad-reset" id="ap-clear">重来</button></div>
      </div>
      <table aria-label="合成电压读数与差值，单位毫伏">
        <thead><tr><th scope="col">样本</th><th scope="col">A</th><th scope="col">B</th><th scope="col">B − A</th><th scope="col">残差</th></tr></thead>
        <tbody>${pairs.map(([a, b], i) => `<tr>
          <th scope="row">${i + 1}</th><td>${reading(a)}</td><td>${reading(b)}</td>
          <td><button type="button" class="ad-reset" aria-label="样本 ${i + 1} 做差">做差</button><span hidden></span></td><td>—</td>
        </tr>`).join('')}</tbody>
      </table>
      <label for="ap-offset">假设 B 的固定偏移为 <output for="ap-offset" id="ap-value"></output> mV，残差 = B − A − 偏移。</label>
      <input type="range" id="ap-offset" min="0" max="20" step="1" value="0">
      <div id="ap-finding" hidden>
        <p class="ad-explain">六行读数差都是 +0.10 mV。试把偏移调到 0.10，观察残差。固定的校准偏差、导出时复制一列再加常数，都可能产生这种规律。仅凭六行数据无法判断成因，也不能认定学术不端。</p>
        <p><strong>下一步要查：</strong>${question}</p>
        <button type="button" class="ad-save">把问题和计算记录加入笔记</button>
      </div>
    </details>`;
  }

  function bindPractice(panel) {
    const rows = panel.querySelectorAll('tbody tr');
    const offset = panel.querySelector('#ap-offset');
    const done = new Set();
    function refresh() {
      panel.querySelector('#ap-progress').textContent = `已计算 ${done.size} / ${pairs.length} 行`;
      panel.querySelector('#ap-value').textContent = reading(offset.value);
      offset.setAttribute('aria-valuetext', reading(offset.value) + ' 毫伏');
      panel.querySelector('#ap-finding').hidden = done.size !== pairs.length;
      rows.forEach((row, i) => {
        const [a, b] = pairs[i];
        const shown = done.has(i);
        row.querySelector('button').hidden = shown;
        const value = row.querySelector('span');
        value.hidden = !shown;
        value.textContent = '+' + reading(b - a);
        row.cells[4].textContent = shown ? reading(b - a - offset.value) : '—';
      });
    }
    rows.forEach((row, i) => row.addEventListener('click', () => { done.add(i); refresh(); }));
    offset.addEventListener('input', refresh);
    panel.querySelector('#ap-all').addEventListener('click', () => { pairs.forEach((_, i) => done.add(i)); refresh(); });
    panel.querySelector('#ap-clear').addEventListener('click', () => { done.clear(); offset.value = 0; refresh(); });
    panel.querySelector('.ad-save').addEventListener('click', () => {
      const log = pairs.map(([a, b], i) => `样本 ${i + 1}：B ${reading(b)} − A ${reading(a)} = ${reading(b - a)}，残差 ${reading(b - a - offset.value)}。`);
      window.saveNote({id: 'synthetic-pairs', original: '两列合成读数相差固定数值，能否判断原因？', text: question,
        status: '存疑', source: 'ClaimLens 合成表格，样本 1–6，单位 mV。',
        scope: '合成练习，仅核对差值与残差。成因待查，不涉及真实人物或机构。',
        quote: `假设 B 的固定偏移为 ${reading(offset.value)} mV。\n` + log.join('\n')});
    });
    refresh();
  }

  function markup() {
    const controls = steps.map((step, i) => `<li><button type="button" data-step="${i}" aria-pressed="false">
      <span><span class="ad-seq">${i + 1}　</span>${step.name}</span><b>${step.value}</b>
    </button></li>`).join('');
    const rows = data.map(country => `<tr>
      <th scope="row"><label><input type="checkbox" value="${country.id}">${country.name}</label></th>
      <td></td><td></td><td></td>
    </tr>`).join('');
    return `<article class="audit" aria-labelledby="ad-claim">
      <style>${styles}</style>
      <div class="ad-lead">
        <p class="ad-tag">待核对的 AI 回答 · 模拟案例</p>
        <h1 id="ad-claim">${claim}</h1>
        <p class="ad-dim">${scope}</p>
      </div>
      ${practice()}
      <section class="ad-sheet ad-steps" aria-labelledby="ad-steps-title">
        <div class="ad-line"><h2 id="ad-steps-title">点选一步，查看怎么算</h2>${link(replication + '#page=22', '复核论文表 3')}</div>
        <ol>${controls}</ol>
        <p class="ad-explain" id="ad-explain" aria-live="polite"></p>
      </section>
      <div class="ad-layout">
        <section class="ad-sheet ad-math" aria-labelledby="ad-title">
          <div class="ad-line"><h2 id="ad-title">复算年均增速</h2><button type="button" class="ad-reset" id="ad-reset">恢复本步口径</button></div>
          <div class="ad-line ad-switches" role="group" aria-label="选择加权方式">
            <button type="button" data-weight="country" aria-pressed="false">各国等权</button>
            <button type="button" data-weight="year" aria-pressed="false">按年数加权</button>
          </div>
          <div class="ad-total" role="status" aria-atomic="true">
            <div><p id="ad-total-label"></p><strong id="ad-result"></strong></div>
            <div><p id="ad-method"></p><p class="ad-figure" id="ad-formula"></p><p id="ad-compare"></p></div>
          </div>
          <p class="ad-dim ad-help" id="ad-help">取消勾选可看单个国家对结果的影响。剔除选择会保留到其他步骤。</p>
          <table aria-label="逐国复算实际 GDP 年均增长率" aria-describedby="ad-help">
            <thead><tr><th scope="col">纳入国家</th><th scope="col">年数</th><th scope="col">国均增速</th><th scope="col">权重</th></tr></thead>
            <tbody>${rows}</tbody>
            <tfoot><tr><th scope="row" id="ad-count"></th><td id="ad-years"></td><td id="ad-mean"></td><td id="ad-sum"></td></tr></tfoot>
          </table>
          <p class="ad-dim ad-small" id="ad-omitted"></p>
          <details><summary>复算依据与精度</summary>
            <p>按${link(replication + '#page=21', '复核论文表 2')}列出的各国均值近似复算。国均增速只公布到小数点后一位，计算时保留完整权重，结果按一位小数展示。上方五步始终显示文献报告值。</p>
            <p>前三步沿用原刊的年份筛选。澳大利亚、加拿大在这一档只有 1946–1950 年的数据，要到补齐年份后才加入。奥地利和丹麦在此档没有观测值。</p>
            <p>希腊在表 2 及${link(replication + '#page=10', '第 10 页正文')}中为 2.9%，在${link(replication + '#page=25', '附表 A-1')}中为 3.1%。本页统一采用表 2。这里比较的是分组平均值，因果关系仍需其他证据。</p>
          </details>
        </section>
        <div class="ad-side">
          <form class="ad-sheet ad-note" id="ad-note">
            <div class="ad-line"><h2>我的核对意见</h2><div class="ad-choices" role="group" aria-label="笔记状态">
              <button type="button" data-status="改写">改写</button><button type="button" data-status="存疑">待核</button>
            </div></div>
            <label for="ad-draft" class="ad-dim ad-small" id="ad-draft-label"></label>
            <textarea id="ad-draft" rows="5" required></textarea>
            <p class="ad-small ad-dim" id="ad-attachment"></p>
            <button type="submit" class="ad-save">加入笔记</button>
          </form>
          ${evidence()}
        </div>
      </div>
    </article>`;
  }

  function compute() {
    const sample = data.map(country => sampleForStep(country, state.step));
    const included = sample.filter(row => !row.reason && !state.removed.has(row.id));
    const excluded = sample.filter(row => !row.reason && state.removed.has(row.id));
    const other = state.weighting === 'year' ? 'country' : 'year';
    const current = calculate(included, state.weighting);
    const comparison = calculate(included, other);
    const years = included.reduce((total, row) => total + row.years, 0);
    const modified = excluded.length > 0 || state.weighting !== defaultWeight(state.step);
    return { sample, included, excluded, other, current, comparison, years, modified };
  }

  function record() {
    const result = compute();
    const step = steps[state.step];
    const trajectory = [
      scope,
      '按复核工作论文表 2 保留一位小数的各国年均增速近似复算。',
      `第 ${state.step + 1} 步 · ${step.name}，复核论文表 3 报告值 ${step.value}。`,
      `${result.modified ? '自选条件试算' : '本步复算'} · ${weightLabel(state.weighting)}，${result.included.length} 国，${result.years} 个国家年度。`
    ];
    if (result.excluded.length) trajectory.push('手动剔除：' + result.excluded.map(row => row.name).join('、'));
    if (result.included.length) {
      trajectory.push(result.included.map(row => `${row.name} ${row.years} 年，${number(row.rate)}%`).join(' / '));
      trajectory.push(result.current.formula + '，约 ' + result.current.value + '。');
      trajectory.push(`同一批数据按另一口径（${weightLabel(result.other)}）试算为 ${result.comparison.value}。`);
    } else {
      trajectory.push('当前没有纳入任何国家，无法计算平均值。');
    }
    return trajectory.join('\n');
  }

  function renderAudit() {
    const main = document.getElementById('main');
    main.innerHTML = markup();
    const root = main.querySelector('.audit');
    const find = selector => root.querySelector(selector);
    const setText = (selector, text) => { find(selector).textContent = text; };
    const stepButtons = root.querySelectorAll('[data-step]');
    const weightButtons = root.querySelectorAll('[data-weight]');
    const noteButtons = root.querySelectorAll('[data-status]');
    const rows = root.querySelectorAll('.ad-math tbody tr');
    bindPractice(find('.ad-practice'));
    const draft = find('#ad-draft');

    function update() {
      const result = compute();
      const step = steps[state.step];
      const byYear = state.weighting === 'year';
      const count = result.included.length;
      stepButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(state.step === i)));
      weightButtons.forEach(button => button.setAttribute('aria-pressed', String(state.weighting === button.dataset.weight)));
      setText('#ad-explain', step.detail);
      setText('#ad-total-label', result.modified ? '自选条件试算' : '本步复算');
      setText('#ad-result', result.current.value);
      setText('#ad-method', byYear ? '各国均值乘以年数，求和后除以总年数' : '各国均值相加，再除以国家数');
      setText('#ad-formula', result.current.formula);
      setText('#ad-compare', count ? `同一批数据，${weightLabel(result.other)}为 ${result.comparison.value}` : '可用“恢复本步口径”重新纳入全部样本。');
      rows.forEach((tr, i) => {
        const item = result.sample[i];
        const removed = state.removed.has(item.id);
        const check = tr.querySelector('input');
        check.disabled = Boolean(item.reason);
        check.checked = !check.disabled && !removed;
        tr.classList.toggle('ad-off', !check.checked);
        tr.cells[1].textContent = item.reason ? '—' : item.years;
        tr.cells[2].textContent = item.reason ? '—' : number(item.rate) + '%';
        const weight = byYear ? item.years : 1;
        tr.cells[3].textContent = check.checked
          ? number(weight / result.current.denominator * 100) + '%'
          : item.reason || '已剔除';
      });
      setText('#ad-count', count + ' 国');
      setText('#ad-years', result.years);
      setText('#ad-mean', result.current.value);
      setText('#ad-sum', count ? '100%' : '—');
      const omitted = data.filter(row => state.removed.has(row.id)).map(row => row.name);
      setText('#ad-omitted', omitted.length ? '已手动剔除 ' + omitted.join('、') : '年数指该国债务占 GDP 超过 90% 且计入这一步的年份数。');
      setText('#ad-attachment', `附上文献链接和复算记录 · ${step.name}，${weightLabel(state.weighting)}，${count} 国，${result.current.value}`);
    }

    function showDraft() {
      noteButtons.forEach(button => button.setAttribute('aria-pressed', String(state.status === button.dataset.status)));
      setText('#ad-draft-label', state.status === '改写' ? '修改这段建议，写下你愿意引用的结论' : '记下需要再查的条件或数据');
      draft.value = state.drafts[state.status];
      draft.setCustomValidity('');
    }

    stepButtons.forEach((button, index) => {
      button.addEventListener('click', () => {
        state.step = index;
        state.weighting = defaultWeight(state.step);
        update();
      });
    });
    weightButtons.forEach(button => {
      button.addEventListener('click', () => {
        state.weighting = button.dataset.weight;
        update();
      });
    });
    rows.forEach(row => {
      const check = row.querySelector('input');
      check.addEventListener('change', () => {
        if (check.checked) state.removed.delete(check.value);
        else state.removed.add(check.value);
        update();
      });
      row.addEventListener('click', event => {
        if (!event.target.closest('label, input') && !check.disabled) check.click();
      });
    });
    find('#ad-reset').addEventListener('click', () => {
      state.removed.clear();
      state.weighting = defaultWeight(state.step);
      update();
    });
    noteButtons.forEach(button => {
      button.addEventListener('click', () => {
        state.status = button.dataset.status;
        showDraft();
      });
    });
    draft.addEventListener('input', () => {
      state.drafts[state.status] = draft.value;
      draft.setCustomValidity('');
    });
    find('#ad-note').addEventListener('submit', event => {
      event.preventDefault();
      const text = draft.value.trim();
      if (!text) {
        draft.setCustomValidity('请先写下核对意见。');
        draft.reportValidity();
        return;
      }
      window.saveNote({id: 'debt', original: claim, text, status: state.status, source: sources.join('\n'),
        scope: '依据复核论文表 2 公布的一位小数国均值近似复算，并与表 3 对照。未从逐年原始记录独立复现。', quote: record()});
    });
    update();
    showDraft();
  }

  const styles = `
    .audit { --ad-ink:#202528; --ad-green:#065f56; --ad-line:#d9dcd8; --ad-muted:#59635f; --ad-gold:#8b5310; max-width:1180px; margin:0 auto; color:var(--ad-ink); background:#f6f6f2; font:15px/1.7 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif; }
    .audit * { box-sizing:border-box; }
    .audit h1,.audit h2,.audit h3,.audit p,.audit ol,.audit dl,.audit dd { margin:0; padding:0; }
    .audit h1 { max-width:1080px; font-size:clamp(22px,2.4vw,30px); line-height:1.48; font-weight:650; letter-spacing:-.025em; margin:5px 0 7px; }
    .audit h2 { font-size:18px; font-weight:650; line-height:1.55; }
    .audit h3 { font-size:14px; font-weight:650; line-height:1.5; }
    .audit a { color:var(--ad-green); font-size:13px; font-weight:550; text-decoration:underline; text-decoration-color:#93b4ac; text-underline-offset:3px; }
    .audit a:hover { text-decoration-color:currentColor; }
    .audit button { cursor:pointer; background:transparent; color:inherit; font:inherit; font-size:14px; font-weight:550; border:0; border-radius:5px; padding:7px 12px; margin:0; }
    .audit button:hover { background:#f1f5f2; }
    .audit :focus-visible { outline:3px solid #c07a1e; outline-offset:3px; }
    .audit .ad-lead { margin-bottom:23px; }
    .audit .ad-tag { color:var(--ad-gold); font-size:13px; font-weight:650; }
    .audit .ad-dim { color:var(--ad-muted); font-size:14px; }
    .audit .ad-small { font-size:13px; }
    .audit .ad-sheet { background:white; border:1px solid var(--ad-line); border-radius:9px; padding:21px 24px; min-width:0; }
    .audit .ad-line,.audit .ad-links { display:flex; gap:12px; flex-wrap:wrap; justify-content:space-between; align-items:center; }
    .audit .ad-links { justify-content:flex-start; gap:9px 20px; }
    .audit .ad-steps ol { display:grid; grid-template-columns:repeat(5,minmax(0,1fr)); list-style:none; margin:16px 0; gap:8px; }
    .audit .ad-steps button { width:100%; height:100%; display:grid; text-align:left; align-content:start; gap:3px; padding:11px 16px; border:1px solid var(--ad-line); }
    .audit .ad-steps button:hover { border-color:#71a79d; }
    .audit .ad-steps b { font:normal 29px/1.3 Georgia,serif; font-variant-numeric:tabular-nums; }
    .audit .ad-seq { opacity:.75; }
    .audit button[aria-pressed="true"],.audit .ad-save { color:#fff; background:var(--ad-green); border-color:var(--ad-green); }
    .audit .ad-explain { padding-left:13px; border-left:3px solid #d8a249; }
    .audit .ad-layout { display:grid; grid-template-columns:minmax(0,1.48fr) minmax(325px,1fr); gap:20px; align-items:start; margin-top:20px; }
    .audit .ad-side { display:grid; gap:20px; min-width:0; }
    .audit .ad-reset { padding:4px 6px; color:var(--ad-green); }
    .audit .ad-choices,.audit .ad-switches { display:flex; gap:3px; padding:3px; background:#f0f2ef; border-radius:6px; }
    .audit .ad-switches { margin:16px 0 0; flex-wrap:nowrap; }
    .audit .ad-switches button { flex:1; }
    .audit .ad-choices button { font-size:13px; padding:4px 11px; }
    .audit .ad-total { display:flex; align-items:center; gap:20px; padding:18px 0; border-bottom:1px solid var(--ad-line); }
    .audit .ad-total>div:first-child { padding-right:22px; min-width:145px; border-right:1px solid var(--ad-line); }
    .audit .ad-total strong { color:var(--ad-green); display:block; font:normal clamp(34px,4vw,47px)/1.18 Georgia,serif; white-space:nowrap; }
    .audit .ad-total p { color:var(--ad-muted); font-size:13px; }
    .audit .ad-total .ad-figure { font:normal 21px/1.65 Georgia,serif; color:var(--ad-ink); }
    .audit .ad-help { margin:16px 0 10px; }
    .audit table { border-collapse:collapse; table-layout:fixed; margin:0 0 10px; width:100%; font-size:14px; }
    .audit th,.audit td { padding:9px 10px; text-align:right; border:0; border-bottom:1px solid #e5e7e4; vertical-align:middle; }
    .audit th { font-weight:500; }
    .audit th:first-child { text-align:left; width:33%; }
    .audit th:nth-child(2) { width:16%; }
    .audit th:last-child { width:26%; }
    .audit thead th { color:var(--ad-muted); font-size:13px; background:#f4f5f2; }
    .audit tbody th { padding-block:0; }
    .audit tbody tr:not(:has(input:disabled)),.audit label:has(input:enabled) { cursor:pointer; }
    .audit tbody tr:not(:has(input:disabled)):hover { background:#f2f8f6; }
    .audit tbody label { display:flex; align-items:center; gap:10px; min-height:43px; font-size:inherit; }
    .audit input[type="checkbox"] { accent-color:var(--ad-green); margin:0; width:16px; height:16px; flex-shrink:0; }
    .audit td { font:normal 16px/1.45 Georgia,serif; font-variant-numeric:tabular-nums; }
    .audit .ad-off { color:#747b76; }
    .audit .ad-off td:last-child { color:var(--ad-gold); font:normal 12px/1.45 'PingFang SC','Microsoft YaHei',sans-serif; }
    .audit tfoot { background:#edf5f1; color:var(--ad-green); }
    .audit tfoot td,.audit tfoot th { font-weight:600; }
    .audit details { margin:14px 0 0; border:0; border-top:1px solid var(--ad-line); font-size:13px; padding:14px 0 0; }
    .audit details p { margin-top:10px; }
    .audit summary { cursor:pointer; color:var(--ad-green); font-weight:600; }
    .audit .ad-note label { display:block; margin:14px 0 6px; }
    .audit textarea { display:block; width:100%; resize:vertical; padding:11px 13px; border:1px solid #c3cbc6; border-radius:5px; font:inherit; color:inherit; line-height:1.65; background:white; margin-bottom:10px; }
    .audit .ad-save { margin-top:12px; padding:9px 16px; width:100%; }
    .audit .ad-save:hover { background:#044c44; }
    .audit .ad-reading h3 { margin-top:18px; color:var(--ad-muted); }
    .audit .ad-reading p { margin:5px 0; font-size:14px; }
    .audit .ad-branches { font-size:14px; background:#faf6eb; padding:8px 12px; margin:9px 0; }
    .audit .ad-branches div { display:flex; gap:10px; justify-content:space-between; align-items:center; }
    .audit .ad-branches dd { font:normal 18px/1.55 Georgia,serif; color:var(--ad-gold); }
    .audit .ad-practice { margin:0 0 16px; padding-block:12px; font-size:14px; }
    .audit .ad-practice .ad-line { margin:10px 0; }
    .audit .ad-practice th,.audit .ad-practice td { width:20%; padding:5px 2px; }
    .audit .ad-practice th:first-child { width:13%; }
    .audit .ad-practice th:nth-child(4) { width:27%; }
    .audit .ad-practice input { display:block; width:100%; margin:12px 0 6px; accent-color:var(--ad-green); }
    .audit .ad-practice output { color:var(--ad-green); font-weight:650; }
    .audit .ad-practice [hidden] { display:none; }
    @media (max-width:900px) {
      .audit .ad-layout { grid-template-columns:1fr; }
      .audit .ad-steps button { padding:9px; text-align:center; }
      .audit .ad-seq { display:none; }
      .audit .ad-total>div:first-child { min-width:130px; }
    }
    @media (max-width:600px) {
      .audit { font-size:14px; }
      .audit h1 { font-size:21px; }
      .audit h2 { font-size:16px; }
      .audit .ad-lead { margin-bottom:14px; }
      .audit .ad-sheet { padding:16px 13px; }
      .audit .ad-layout,.audit .ad-side { gap:14px; }
      .audit .ad-layout { margin-top:14px; }
      .audit .ad-steps ol { gap:4px; margin:12px 0; }
      .audit .ad-steps button { font-size:clamp(11px,3.1vw,13px); line-height:1.6; padding:9px 1px; }
      .audit .ad-steps b { font-size:clamp(15px,4.8vw,22px); }
      .audit .ad-total { gap:12px; padding:13px 0; }
      .audit .ad-total>div:first-child { min-width:90px; padding-right:10px; }
      .audit .ad-total strong { font-size:31px; }
      .audit .ad-total .ad-figure { font-size:17px; }
      .audit .ad-total p { font-size:12px; }
      .audit th,.audit td { padding-inline:3px; }
      .audit tbody label { gap:5px; font-size:13px; }
      .audit table td { font-size:15px; }
      .audit textarea { font-size:16px; }
    }
  `;

  window.renderAudit = renderAudit;
})();
