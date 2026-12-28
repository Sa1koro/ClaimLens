'use strict';
// One paper, two lenses. A pin is a proposed location, never a verdict.
const extraMap=[
  [4, '方法', '边界', []], [3, '标注', '',[3,2]], [0, '结果', '',[0]],
  [5, '局限', '',[]], [6, '表 7','召回率',[]], [7,'表 8','精确率',[]]
];
const pdfItem=i=>papers[0].items[i];
const edits=new Map(), tableLabels=['Bing Chat','NeevaAI','perplexity.ai','YouChat','四系统平均'];
const tableValues=[[58.7,67.6,68.7,11.1,51.5],[89.5,72,72.7,63.6,74.5]];
let viewAt=0, tableAt=4, foldDiff=false;
const pad=i=>String(order.indexOf(i)+1).padStart(2,'0');
const toView=i=>i===2?3:i;
function pinmap(){
  const pins=extraMap.map(([q,label,hint,ii])=>{
    const ref=pdfItem(q),active=toView(viewAt)===q;
    const items=ii.map(i=>`<span class="pushpin ${i===current?'picked':''}" data-ref="${i}">${pad(i)}</span>`).join('');
    return `<button class="leaf ${active?'active':''}" type="button" aria-pressed="${active}" onclick="visit(${q},event.target.dataset.ref)" title="${esc(ref.where)}"><span class="folio">${sheet(ref,-1)}${items}</span><span><b>${label}</b><small>${7000+ref.page}</small></span></button>`;
  }).join('');
  return `<div class="paperhead"><div><b>${esc(papers[0].title)}</b><small>Liu, Zhang & Liang　/　Findings of EMNLP 2023</small></div>${ext(papers[0].url,'PDF')}</div>
  <div class="folioWrap"><div class="row atlasLabel"><strong>回答落点</strong><span>3 句找到相关段落　·　1 句无直接依据</span></div><div class="folioLine">${pins}</div></div>`;
}
function visit(i,pin){
  if(pin!==undefined)return choose(+pin,0,false);
  if(i===3)return choose(current===3?2:3,0,false);
  if(i===4||i===0)return choose(i,0,false);
  if(i>5){current=0;anchor=i===7?0:1;tableAt=4}
  viewAt=i;read();
}
function answerCard(i){
  const lt=lenses[i],active=i===current,record=lookup('paper'+i);
  const sent=lt.parts.map((t,k)=>k%2?`<em data-pin="${(k-1)/2}" class="${active&&k===1+anchor*2?'hot':''}">${esc(t)}</em>`:esc(t)).join('');
  return `<button type="button" class="sentence ${active?'selected':''}" onclick="choose(${i},Number(event.target.dataset.pin||0))" aria-pressed="${active}"><span class="pinno ${i===4?'unbound':''}">${pad(i)}</span><span class="stext">${sent}${record?' <i>'+esc(record.status)+'</i>':''}</span><span class="pinref ${i===4?'lost':''}">${i===4?'无落点':7000+pdfItem(i).page}</span></button>`;
}
function variant(){
  if(viewAt>=6&&tableAt!==4){
    const t=viewAt-6;return '该研究中 '+tableLabels[tableAt]+' 的'+(t?'引用精确率':'引用召回率')+'为 '+tableValues[t][tableAt].toFixed(1)+'%（全部查询）。';
  }
  if(current===0&&anchor===0)return '在该研究评估的四个系统中，平均有 74.5% 的引用充分支持对应陈述。';
  if(current===3&&anchor===0)return '在常规人工评估中，每组问答标注一次。';
  return lenses[current].correct;
}
function choose(i,j=0,scroll=true){
  current=i;anchor=j;viewAt=i;tableAt=4;
  read();if(innerWidth<=760&&scroll)$('lens').scrollIntoView({block:'start'});
}
function nextClaim(){choose(order[(order.indexOf(current)+1)%order.length])}
function lift(k){
  if(current===0&&viewAt>=6)viewAt=k?6:7;
  else viewAt=current;
  anchor=k;tableAt=4;read();
}
function specs(){
  const cited=anchor===0;
  return [
    [ ['数值','74.5%',cited?'74.5%':'51.5%',!cited], ['分母','生成的陈述',cited?'引用条数':'生成的陈述',cited], ['范围','平均值','四个系统的平均值',false] ], null,
    [ ['人数','34 人','34 人',false], ['任务','参加人工评估','参加人工评估',false], ['单位','标注员总数','标注员总数',false] ],
    [ ['每组','三份标注',cited?'一份标注':'三份标注',cited],['样本','每组问答',cited?'常规评估的每组问答':'随机抽取的 250 组',!cited],['用途','未说明',cited?'常规评估':'检查标注一致性',false] ],
    [ ['时间','今天','2023 年 2 月底至 3 月底',true],['轮次','多轮追问','首轮完整回答',true],['范围','生成式搜索','四个受测系统',true] ]
  ][current];
}
function fields(){
 const rows=specs(), key=current+':'+anchor;
 return rows.map(([label,left,right,flag],i)=>{
  const val=edits.get(key+':'+i); const marked=val?val.state==='不同':flag;
  const extra=val?val.state:flag?'不同':'';
  return `<button type="button" class="field ${marked?'mismatch':''}" onclick="fieldForm(${i})" title="复核或修改${label}的对齐"><span>${label}</span><span>${left}</span><strong>${esc(val?.text||right)}</strong><span>${esc(extra)}${val?' · 已批':''} <span aria-hidden="true">✎</span></span></button>`;
 }).join('');
}
function fieldForm(i){
 const k=current+':'+anchor+':'+i, [label,left,right,flag]=specs()[i],v=edits.get(k);
 dlg('校对映射  /  '+label,`<p>AI 回答：${left}</p><blockquote lang="en">${esc(pdfItem(current).quote)}</blockquote><label for="fix" class="formlabel">原文对应的口径</label><input type="text" id="fix" maxlength="96" value="${esc(v?.text||right)}"><label class="formlabel" for="markdiff">我的判断</label><select id="markdiff">${['不同','一致','待查'].map(t=>'<option '+((v?.state||(flag?'不同':'一致'))===t?'selected':'')+'>'+t+'</option>').join('')}</select><p class="small">这条批注随下一次保存的笔记导出。改写建议仍来自原始示例，请自行编辑正文。</p><div class="actions marg">${btn('恢复原映射',"edits.delete('"+k+"');modal.close();read()") }${btn('应用批注','applyField('+i+')','primary')}</div>`);
}
function applyField(i){
 const text=$('fix').value.trim();if(!text)return toast('请写下口径，或注明未找到对应内容。');
 edits.set(current+':'+anchor+':'+i,{text,state:$('markdiff').value});modal.close();read();
}
function sourcePane(){
 const q=pdfItem(viewAt),table=viewAt>5,limit=viewAt===5;
 let [x,y,w,h]=rect(q);
 if(limit){y-=3.8;h+=10.2}
 let inner=sheet(q,table||limit?-1:anchor);
 if(table){
   const marks=q.marks.map((m,k)=>{
     const [a,b,width,height]=m[0];let bottom=Math.max(...m.map(x=>x[1]+x[3]));
     return k?`<button class="sheetrow ${k===tableAt+1?'chosen':''}" type="button" style="${stylebox([x+1,b-.15,w-2,bottom-b+.3])}" aria-label="${esc(tableLabels[k-1])} ${tableValues[viewAt-6][k-1]}%" onclick="tableAt=${k-1};read()"></button>`:'';
   }).join('');
   inner=sheet({...q,boxes:[]},-1,paints(q.marks[0],'soft')+marks);
 }
 const css='aspect-ratio:'+w+'/'+(h*1.4143);
 const page=inner.replace('class="scan"','class="scan" style="width:'+10000/w+'%;left:'+-x/w*100+'%;top:'+-y/h*100+'%"');
 const crop=table?`<div class="viewcrop" style="${css}">${page}</div>`:`<button class="viewcrop" onclick="pickPaper(event)" title="点击高亮词组选择口径，点击空白查看上下文" style="${css}">${page}</button>`;
 return `<div class="sourcebar row"><strong>${esc(q.where)}</strong><div>${btn('整页 ⤢','openPage(0,viewAt)','lnk')} ${ext(papers[0].url+'#page='+q.page,'原件')}</div></div><div class="cut ${table?'tablecut':''}">${crop}${table?tablePreview():''}</div>`;
}
function tablePreview(){
 const t=viewAt-6,n=tableValues[t][tableAt].toFixed(1),mean=tableAt===4;
 return `<div class="cellview"><span class="small">${tableLabels[tableAt]} · 全部查询</span><b>${n}%</b><p>${t?'引用精确率：按引用条数计':'引用召回率：按生成陈述计'}</p><p class="small">点原表任一行，保留表头和系统名。${mean?'此处为四个系统的均值。':'单个系统的值不能当成均值。'}</p><div class="tools">${btn('对照表 '+(t?7:8),'switchTable()') }${btn('回到正文','choose(0,anchor,false)')}</div></div>`;
}
function switchTable(){viewAt=viewAt===7?6:7;anchor=viewAt===6?1:0;read()}
function pickPaper(e){
 if(viewAt!==5&&e.target.classList.contains('mark'))return lift(anchor);
 if(viewAt!==5&&e.target.classList.contains('alt'))return lift(1-anchor);
 openPage(0,viewAt);
}
function diffPane(){
 if(viewAt===5)return `<div class="limittext"><h3>能查到出处，能推出内容属实吗？</h3><p>这篇研究考察引用能否支持陈述，作者没有判定那些陈述本身的真假。如果底层研究算错，回答仍可能忠实地复述错误。</p><div class="actions">${btn('回到第 '+pad(current)+' 句','choose(current,anchor,false)')}${btn('试着重算一项研究 →',"location.hash='audit'",'primary')}</div></div>`;
 if(viewAt>=6)return `<div class="tblnote"><p>${esc(variant())}</p>${btn('用这一行写笔记','decide(1)','primary')}</div>`;
 const opts=[['定位 74.5%','定位生成陈述'],[],['看人数','看任务'],['常规标注','三份标注'],['看时间','看轮次']][current];
 const switcher=opts.map((o,k)=>btn(o,'lift('+k+')',anchor===k?'on':'')).join('');
 return `<div class="diffhead row"><div class="tools">${switcher}</div>${btn(foldDiff?'展开口径对齐 ↓':'收起对齐 ↑','foldDiff=!foldDiff;read()','lnk')}</div>
 ${foldDiff?'':`<div class="alignbox"><div class="field flabel"><span>口径</span><span>AI 回答</span><span>${current===4?'研究实际范围':'对照原文'}</span><span>点行批注</span></div>${fields()}</div>`}
 <div class="row difffoot"><span>${current===4?'该段只能说明研究边界。':'模拟对齐 · 点行修正误标或漏标。'}</span>${btn('复制原句','clip(pdfItem(current).quote)','lnk')}</div>`;
}
function pencil(){
 const options=[['保留 74.5%','保留生成陈述'],[],[],['写常规流程','写抽样复标'],[]][current];
 return `<div class="scratch"><div class="row"><b>${current===0?'想保留哪一项？':'建议写法'}</b>${btn('核到哪一步？','levels()','lnk')}</div>
 ${options.length?'<div class="tools">'+options.map((v,i)=>btn(v,'lift('+i+')',anchor===i?'on':'')).join('')+'</div>':''}<p aria-live="polite">${esc(variant())}</p></div>`;
}
function read(){
 const count=order.filter(i=>lookup('paper'+i)).length;
 main.innerHTML=`<div class="row intro rintro"><div><div class="eyebrow">文献笔记　/　生成式搜索</div><h1>AI 搜索的引用，能支持多少陈述？</h1></div><div class="actions">${btn('试一道校准题','warm()')}${btn('原文本身有误呢？ ↗',"location.hash='audit'",'jump')}</div></div>
 <div class="desk"><section class="sheet answers"><div class="row panelbar"><strong class="bartitle">AI 回答　<span class="kicker">模拟</span></strong><span class="small">已记录 ${count} / 4</span></div><div class="sentences">${order.map(answerCard).join('')}</div>
 <div class="firsthint">选一个带下划线的词，原页会跟着切换。</div>${pencil()}
 <div class="actions noteacts">${btn('保留原句','decide(0)')}${btn('存疑','decide(2)')}${btn('编辑笔记 →','decide(1)','primary')}</div></section>
 <section class="sheet paperdesk" id="lens">${pinmap()}<div class="paperframe stitch">${sourcePane()}${diffPane()}</div><div class="mobileactions">${pencil()}${btn('保留原句','decide(0)')}${btn('存疑','decide(2)')}${btn('编辑笔记 →','decide(1)','primary')}</div></section></div>
 <div class="dock row"><span>${btn('回放转述过程 ↗','drift()','lnk')}${btn('查看版本与更正 ↗','historyLens()','lnk')}</span><span>${btn('如果 AI 漏标了差异？',"location.hash='bench'",'lnk')} ${btn('做一次盲核 →',"location.hash='study'",'lnk')}</span></div>`;
}
function levels(){
 dlg('笔记可以声称核到哪一步？',`<div class="gradeguide"><h3>01　定位原句</h3><p>能返回原件，找到这串数字及上下文。重复引用同一篇论文只算一个底本。</p><h3>02　核对口径</h3><p>读者确认过分母、范围和时间。打开表 7 和表 8，看同一系统在两个表头下的数值。</p><h3>03　独立复算</h3><p>从另外给出的数据重新得到数值，注明数据版本、公式和取整误差。本例只给出汇总表，不能凭它证明原始标注可靠。</p><h3>04　独立取证</h3><p>用独立数据检查能否复现。换模型再读同一张表，仍缺这一层证据。</p><div class="actions marg">${btn('去看表 7','modal.close();visit(6)')}${btn('换一个能复算的案例 →',"modal.close();location.hash='audit'",'primary')}</div></div>`);
}
function decide(kind){
 const i=current,q=pdfItem(i),p=pdfItem(viewAt),raw=claimText(i),prev=lookup('paper'+i),comparison=viewAt!==i;
 const initial=kind===2?lenses[i].probe:kind===1?variant():raw;
 const checks=specs().map(([label,left,right,flag],j)=>{let v=edits.get(i+':'+anchor+':'+j);return v?label+'：'+left+' → '+v.text+'（'+v.state+'）':''}).filter(Boolean);
 const proof=comparison?[q,p]:[q];
 const missing=order.filter(j=>j!==i&&!lookup('paper'+j)).length;
 dlg(['保留原句','编辑笔记','留下待查问题'][kind],`<p class="small">模拟回答　/　${pad(i)}</p><p>${esc(raw)}</p>${proof.map(e=>'<blockquote lang="en">'+esc(e.quote)+'</blockquote>').join('')}
 ${kind===1&&i===0?`<div class="actions">${btn('按陈述改数字',"$('revision').value=lenses[0].correct")}${btn('按数字改分母',"$('revision').value=lenses[0].alt")}</div>`:''}
 <label for="revision" class="formlabel">${kind===2?'要补哪一份证据？':'最终写法'}</label><textarea rows="3" id="revision">${esc(initial)}</textarea>
 ${prev?btn('载入上次保存的文字',"$('revision').value=lookup('paper'+current).text",'lnk'):''}
 ${checks.length?'<p class="small">我的批注：'+esc(checks.join('；'))+'</p>':''}
 <label for="scope" class="formlabel">我核到哪一步？</label><select id="scope"><option>尚待核对</option><option>已定位原句，未核对口径</option><option>已核对口径，未独立复算</option></select>
 <p class="small">核对范围由你选择。保存后附 ${proof.map(e=>7000+e.page).join('、')} 页的出处。${missing?'另有 '+missing+' 句未记录。':''}</p><details><summary>案例解析</summary><p>${esc(q.reason)}</p></details>
 <div class="row actions marg">${btn('继续核对','modal.close()')}${btn('保存到笔记','commitPaper('+kind+')','primary')}</div>`);
}
function commitPaper(k){
 const t=$('revision').value.trim(),i=current,raw=claimText(i);if(!t)return toast('请写下笔记或待查问题');
 const proof=[...new Set([i,viewAt])].map(pdfItem);
 const comments=specs().flatMap(([l,a],j)=>{let v=edits.get(i+':'+anchor+':'+j);return v?['手动批注 · '+l+'：'+a+' → '+v.text+'（'+v.state+'）']:[]});
 saveNote({id:'paper'+i,original:raw,text:t,status:k===2?'存疑':t===raw?'保留':'改写',scope:$('scope').value,
 source:[papers[0].title+' (Liu et al., 2023)',...proof.map(q=>q.where+' · '+papers[0].url+'#page='+q.page),...comments].join('\n'),quote:proof.map(q=>q.quote).join('\n')});modal.close();read();toast('已加入笔记 · 可导出 Markdown');
}
function warm(attempt=-1){
 const q=pdfItem(1);
 dlg('校准题  /  两个分数',`<p class="small">${attempt<0?'只给原文，试着决定这句话能否写进笔记。':'现在把分数和评价对象放回同一行。'}</p><h3>AI 摘要：这些系统的平均流畅度为 4.50 分。</h3><blockquote lang="en">Averaging across all systems and responses yields an average rating of 4.48 for fluency and <mark>4.50</mark> for perceived utility, indicating that annotators generally found generated responses fluent and helpful for answering the user’s input query.</blockquote>${attempt<0?`<div class="actions">${btn('保留','warm(0)')}${btn('需要改写','warm(1)')}${btn('暂时存疑','warm(2)')}</div>`:`<p>你选择了「${['保留','需要改写','暂时存疑'][attempt]}」。</p><div class="feedback"><b>4.48　流畅度</b><br>4.50　感知有用性</div><p>4.50 确实出现在论文里，但它评的是有用性。要写流畅度，应改成 4.48。回到正文，试着切换数字和分母。</p><div class="actions">${btn('查看原页','openPage(0,1)')}${btn('试试两个分母','modal.close();choose(0,1)','primary')}</div>`}<p class="small">练习不计分，不记录。${ext(papers[0].url+'#page='+q.page,'原 PDF')}</p>`);
}
function help(){dlg('从摘录到笔记',`<h3>先试一个分数</h3>${btn('试一道校准题','warm()')}<h3>点数字，再点分母</h3><p>金色跟着你选的词，青色保留另一处。点对齐表中的一行可以修正映射。对齐和改写建议来自固定示例，可能不充分。</p><h3>找到没被引用的部分</h3><p>图钉表示回答里的哪一句落在这张原页。第 04 句只找到研究条件，没有直接支持的原文。翻到局限和附表，点击原表里的一行带走系统名和列头。</p><h3>只标自己核实过的部分</h3><p>选择保留、改写或存疑，标注核查范围。到笔记导出 Markdown。若要核查自己的材料，可用已有的 Coding Agent 生成材料包。</p><p class="small">1–4 选句，← / → 切换口径，P 查看原页，E 写笔记，Esc 关闭对话框。</p>`)}
function levels(){
 dlg('笔记可以声称核到哪一步？',`<h3>01　定位原句</h3><p>能返回原件，找到这串数字及上下文。同一篇论文的多次转述只算一个底本。</p><h3>02　核对口径</h3><p>确认分母、范围和时间。打开表 7 和表 8，看同一系统在两个表头下的数值。</p><h3>03　独立复算</h3><p>从数据重新得到数值，注明版本、公式和取整误差。仅凭这两张汇总表无法验证原始标注。</p><h3>04　独立取证</h3><p>用独立数据检查结论能否复现。换模型再读同一张表，仍缺这一层证据。</p><div class="actions marg">${btn('去看表 7','modal.close();visit(6)')}${btn('换一个能复算的案例 →',"modal.close();location.hash='audit'",'primary')}</div>`);
}
function userComments(){
 return specs().flatMap(([l,a],j)=>{let v=edits.get(current+':'+anchor+':'+j);return v?['手动批注 · '+l+'：'+a+' → '+v.text+'（'+v.state+'）']:[]});
}
function evidenceSet(){return [...new Set([current,viewAt])].map(pdfItem)}
function decide(kind){
 const i=current,q=pdfItem(i),raw=claimText(i),prev=lookup('paper'+i);
 const initial=kind===2?lenses[i].probe:kind===1?variant():raw;
 const checks=userComments(),proof=evidenceSet();
 const missing=order.filter(j=>j!==i&&!lookup('paper'+j)).length;
 dlg(['保留原句','编辑笔记','留下待查问题'][kind],`<p class="small">模拟回答　/　${pad(i)}</p><p>${esc(raw)}</p>${proof.map(e=>'<blockquote lang="en">'+esc(e.quote)+'</blockquote>').join('')}
 ${kind===1&&i===0?`<div class="actions">${btn('按陈述改数字',"$('revision').value=lenses[0].correct")}${btn('按数字改分母',"$('revision').value=lenses[0].alt")}</div>`:''}
 <label for="revision" class="formlabel">${kind===2?'要补哪一份证据？':'最终写法'}</label><textarea rows="3" id="revision">${esc(initial)}</textarea>
 ${prev?btn('载入上次保存的文字',"$('revision').value=lookup('paper'+current).text",'lnk'):''}
 ${checks.length?'<p class="small">'+esc(checks.join('；'))+'</p>':''}
 <label for="scope" class="formlabel">我核到哪一步？</label><select id="scope"><option>尚待核对</option><option>已定位原句，未核对口径</option><option>已核对口径，未独立复算</option></select>
 <p class="small">保存后附 ${proof.map(e=>7000+e.page).join('、')} 页的出处。${missing?'另有 '+missing+' 句未记录。':''}</p><details><summary>案例解析</summary><p>${esc(q.reason)}</p></details>
 <div class="row actions marg">${btn('继续核对','modal.close()')}${btn('保存到笔记','commitPaper('+kind+')','primary')}</div>`);
}
function commitPaper(k){
 const t=$('revision').value.trim(),i=current,raw=claimText(i);if(!t)return toast('请写下笔记或待查问题');
 const proof=evidenceSet();
 saveNote({id:'paper'+i,original:raw,text:t,status:k===2?'存疑':t===raw?'保留':'改写',scope:$('scope').value,
 source:[papers[0].title+' (Liu et al., 2023)',...proof.map(q=>q.where+' · '+papers[0].url+'#page='+q.page),...userComments()].join('\n'),quote:proof.map(q=>q.quote).join('\n')});modal.close();read();toast('已加入笔记 · 可导出 Markdown');
}
function warm(attempt=-1){
 const q=pdfItem(1);
 const outcome=attempt<0?`<div class="actions">${btn('保留','warm(0)')}${btn('需要改写','warm(1)')}${btn('暂时存疑','warm(2)')}</div>`:`<p>你选择了「${['保留','需要改写','暂时存疑'][attempt]}」。</p><div class="feedback"><b>4.48　流畅度</b><br>4.50　感知有用性</div><p>4.50 确实出现在论文里，但它评的是有用性。要写流畅度，应改成 4.48。回到正文，试着切换数字和分母。</p><div class="actions">${btn('查看原页','openPage(0,1)')}${btn('试试两个分母','modal.close();choose(0,1)','primary')}</div>`;
 dlg('校准题  /  两个分数',`<p class="small">${attempt<0?'只给原文，试着决定这句话能否写进笔记。':'现在把分数和评价对象放回同一行。'}</p><h3>AI 摘要：这些系统的平均流畅度为 4.50 分。</h3><blockquote lang="en">${esc(q.quote).replace('4.50','<mark>4.50</mark>')}</blockquote>${outcome}<p class="small">练习不计分，不记录。${ext(papers[0].url+'#page='+q.page,'原 PDF')}</p>`);
}
function help(){dlg('从摘录到笔记',`<h3>先试一个分数</h3>${btn('试一道校准题','warm()')}<h3>点数字，再点分母</h3><p>金色跟着你选的词，青色保留另一处。点对齐表中的一行可以修正映射。对齐和改写建议来自固定示例，可能不充分。</p><h3>找到没被引用的部分</h3><p>图钉表示回答里的哪一句落在这张原页。第 04 句只找到研究条件，没有直接支持的原文。翻到局限和附表，点击原表里的一行带走系统名和列头。</p><h3>只标自己核实过的部分</h3><p>选择保留、改写或存疑，标注核查范围。到笔记导出 Markdown。若要核查自己的材料，可用已有的 Coding Agent 生成材料包。</p><p class="small">1–4 选句，← / → 切换口径，P 查看原页，E 写笔记，Esc 关闭对话框。</p>`)}
