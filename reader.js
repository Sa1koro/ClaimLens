'use strict';
const $=id=>document.getElementById(id), main=$('main'), modal=$('modal');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function ext(url,label){return `<a target="_blank" rel="noreferrer noopener" href="${esc(url)}">${esc(label)} ↗</a>`}
function btn(label,fun,cls=''){return `<button type="button" class="${cls}" onclick="${esc(fun)}">${esc(label)}</button>`}
function dlg(title,body,large=false){modal.className=large?'large':'';modal.innerHTML=`<div class="dlghead row"><strong id="dtitle">${esc(title)}</strong><button aria-label="关闭" onclick="modal.close()">×</button></div><div class="dlgbody">${body}</div>`;modal.setAttribute('aria-labelledby','dtitle');if(!modal.open)modal.showModal();modal.scrollTop=0}
let toastTimer;
window.toast=function(msg){const el=$('toast')||document.createElement('div');el.id='toast';el.className='toast';(modal.open?modal:document.body).appendChild(el);el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>{el.classList.remove('show');document.body.appendChild(el)},2800)};
modal.addEventListener('close',()=>{if($('toast'))document.body.appendChild($('toast'))});
const imgURL=src=>window.localPages?.[src]||'pages/'+src+'.png';
const stylebox=([x,y,w,h])=>`left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
const paints=(bands,cls='')=>(bands||[]).map(box=>`<i aria-hidden="true" class="${cls}" style="${stylebox(box)}"></i>`).join('');
function sheet(q,j=-1,more=''){
  return `<span class="scan"><img src="${imgURL(q.src)}" alt="${esc(q.quote)}">${paints(q.boxes,j>=0?'soft':'')}${j<0?'':paints(q.marks[1-j],'alt')+paints(q.marks[j],'mark')}${more}</span>`;
}
function rect(q){let xs=q.boxes.map(b=>b[0]),ys=q.boxes.map(b=>b[1]);let l=Math.min(...xs),r=Math.max(...q.boxes.map(b=>b[0]+b[2])),t=Math.min(...ys),d=Math.max(...q.boxes.map(b=>b[1]+b[3]));let col=(l+r)/2<50?10.65:50.2;return [Math.min(l-.4,col),Math.max(0,t-.23),Math.max(39.55,r-col+.75),d-t+.55]}
function focusPage(q,zoom){const pane=$('sourcewin'),img=pane.querySelector('.scan'),[x,y,w,h]=rect(q);img.style.width=zoom+'%';const el=img.querySelector('img');function center(){if(!img.isConnected)return;pane.scrollTop=(y+h/2)*img.clientHeight/100-pane.clientHeight/2;pane.scrollLeft=(x+w/2)*img.clientWidth/100-pane.clientWidth/2}el.onload=center;requestAnimationFrame(center)}
window.openPage=function(p,i){const q=papers[p].items[i];dlg('论文原页  /  PDF 第 '+q.page+' 页',`<div class="row actions" style="margin-bottom:12px"><span class="small">${esc(q.where)}</span><div class="tools">${btn('整页宽度','focusPage(papers['+p+'].items['+i+'],100)')}${btn('放大本栏','focusPage(papers['+p+'].items['+i+'],218)')}${ext(papers[p].url+'#page='+q.page,'打开原 PDF')}</div></div><div id="sourcewin" class="sourcewin" tabindex="0">${sheet(q)}</div><details class="readtxt"><summary>可复制的原句</summary><p lang="en">${esc(q.quote)}</p></details>`,true);focusPage(q,innerWidth<680?218:112)};
const order=[0,3,2,4];
const lenses=[
  {parts:['平均有 ','74.5%',' 的','生成陈述','获得了引用材料的充分支持。'],names:['追数字 74.5%','追对象「生成陈述」'],pairs:['74.5% of citations','51.5% of generated statements'],probe:'这项比例以什么为分母？两种口径能互换吗？',correct:'在该研究评估的四个系统中，平均有 51.5% 的生成陈述得到引用充分支持。',alt:'按引用条数计算，平均有 74.5% 的引用能充分支持对应陈述。'},null,
  {parts:['共有 ','34 名标注员','','参与人工评估','。'],names:['追人数','追任务'],pairs:['34 annotators','participated in human evaluation'],probe:'这里说的是参与总人数，还是每道题的标注人数？',correct:'共有 34 名标注员参加了这项人工评估。'},
  {parts:['研究人员对','每组问答','都收集了','三份标注','。'],names:['追「每组」','追三份标注的范围'],pairs:['annotated once','250 randomly-sampled query-response pairs'],probe:'交叉标注覆盖全体问答，还是作者另外抽出的子集？',correct:'研究人员随机抽取 250 组问答，每组收集三份标注，用于检查标注一致性。'},
  {parts:['这些结果也适用于','今天','的生成式搜索与','多轮追问','。'],names:['追时间','追对话轮数'],pairs:['late February and late March 2023','first complete response'],probe:'采集窗口是什么时候？模型更新和多轮对话是否在这项研究里？',correct:'该研究分析了 2023 年 2 月底至 3 月底采集的首轮完整回答，不能据此判断今天的多轮表现。'}
];
let current=0,anchor=0;
const claimText=i=>lenses[i].parts.join('');
let pickedQuote=-1;
function pencil(){
 const l=lenses[current],choices=[['按引用算','按陈述算'],[],['核对人数','核对任务'],['常规标注','抽样复标'],['看时间窗','看回答轮次']][current];
 const lead=['选一个分母，试写两个版本','', '分别看人数和任务','区分常规流程与抽查','把研究的边界补回来'][current];
 let draft=pickedQuote<0?'点原页的彩色词组或上方选项，预览写法。':variant();
 return `<div class="pencil"><div class="row"><strong>${lead}</strong><span class="meta">试写</span></div><div class="tools">${choices.map((v,k)=>btn(v,'lift('+k+')',pickedQuote===k?'on':'')).join('')}${pickedQuote<0?'':btn('编辑 →','editVariant()','lnk')}</div><p class="${pickedQuote<0?'small':''}" aria-live="polite">${esc(draft)}</p></div>`;
}
function variant(){const k=pickedQuote;if(current===0)return k===0?lenses[0].alt:lenses[0].correct;if(current===3&&k===0)return '在常规人工评估中，每组问答标注一次。';if(current===2&&k===1)return '该论文报告的 34 人指参与整个评估的标注员总数。';if(current===4&&k===0)return '研究使用的回答采集于 2023 年 2 月底至 3 月底。';if(current===4&&k===1)return '研究只保存了每次输入后的首个完整回答。';return lenses[current].correct}
function lift(k){const same=pickedQuote===k;anchor=k;pickedQuote=same?-1:k;read();if(innerWidth<=760&&pickedQuote>=0)document.querySelector('.pencil').scrollIntoView({block:'center'})}
function editVariant(){decide(1);$('revision').value=variant()}
function pickPaper(e){if(e.target.classList.contains('mark'))lift(anchor);else if(e.target.classList.contains('alt'))lift(1-anchor);else openPage(0,current)}
function read(){
  let paper=papers[0],q=paper.items[current],l=lenses[current];
  const [x,y,w,h]=rect(q);let n=order.filter(i=>lookup('paper'+i)).length;
  const sentences=order.map((i,k)=>{
    const picked=i===current;
    const s=lenses[i].parts.map((t,j)=>j%2===0?esc(t):`<em data-pin="${(j-1)/2}" class="${picked&&j===anchor*2+1?'hot':''}">${esc(t)}</em>`).join('');
    const prev=lookup('paper'+i);
    return `<button class="sentence ${picked?'selected':''}" aria-pressed="${picked}" onclick="choose(${i},Number(event.target.dataset.pin||0))"><span class="no">0${k+1}</span><span class="stext">${s}${prev?'<i>✓ '+esc(prev.status)+'</i>':''}</span><span class="go">${picked?'→':'›'}</span></button>`;
  }).join('');
  main.innerHTML=`<div class="row intro"><div><div class="eyebrow">文献笔记　 /　生成式搜索　　01</div><h1>有引用的 AI 回答，有多少能被原文支持？</h1><p class="subtitle">点回答里的数字或限定词，找到论文原句。点原页里的彩色词组，试写一条笔记。</p></div><button class="jump" onclick="location.hash='audit'">原文本身有误呢？　追查勘误 ↗</button></div>
  <div class="papergrid"><section class="sheet leftsheet"><div class="panelbar row"><strong class="bartitle">AI 回答　<span class="kicker">模拟摘要</span></strong><span class="small">已记录 ${n} / 4</span></div><div class="sentences">${sentences}</div>${pencil()}<div class="labelhint">${btn('回放转述过程 ↗','drift()','lnk')} <span>跟踪一句话如何越传越偏</span></div></section>
  <section class="sheet" id="lens"><div class="row panelbar"><strong class="bartitle">论文原页　<span class="pillcount">0${order.indexOf(current)+1}</span></strong><div class="tools">${btn('看整页 ⤢','openPage(0,current)')}${btn('核查方法与版本','historyLens()')}</div></div>
   <div class="lens stitch"><h2>${paper.title}</h2><p class="by small">Liu, Zhang & Liang　·　Findings of EMNLP 2023</p>
    <div class="evidencewrap"><div class="row minirow"><span class="meta">${esc(q.where)}</span>${ext(paper.url+'#page='+q.page,'原 PDF')}</div>
    <div class="minipair"><button class="viewcrop" title="点彩色词组试写对应句子，点其余区域查看整页" onclick="pickPaper(event)" style="aspect-ratio:${w}/${h*1.414}">${sheet(q,anchor).replace('class="scan"','class="scan" style="width:'+10000/w+'%;left:'+-x/w*100+'%;top:'+-y/h*100+'%"')}</button>
    <div class="mapcol"><button class="thumb" title="查看整页" onclick="openPage(0,current)">${sheet(q,anchor,'<b style="'+stylebox([x-2,y-1,w+4,h+2])+'"></b>')}</button><span class="loc">第 ${q.page} 页</span></div></div></div>
    <div class="tracer"><div class="tools">${l.names.map((v,k)=>btn(v,'choose(current,'+k+',false)',k===anchor?'sun':'')).join('')}</div>
    <p aria-live="polite"><strong>${esc(l.parts[1+2*anchor])}</strong>　→　<span lang="en" style="font:18px/1.45 Georgia">${esc(l.pairs[anchor])}</span></p>
    <details class="readtxt"><summary>展开可复制原文</summary><p lang="en">${esc(q.quote)}</p></details></div>
    <div class="prompt"><b>核对提示</b> ${l.probe}</div>
    <div class="rail row"><span class="actionmenu">写进笔记前</span><div class="actions">${btn('保留','decide(0)')}${btn('存疑','decide(2)')}${btn('对照改写 →','decide(1)','primary')}</div></div>
  </div></section></div>`;
}
function choose(i,j=0,scroll=true){pickedQuote=-1;current=i;anchor=j;read();if(innerWidth<=760&&scroll)$('lens').scrollIntoView({block:'start'});}
function nextClaim(){choose(order[(order.indexOf(current)+1)%order.length])}
function decide(kind){const i=current,l=lenses[i],q=papers[0].items[i],raw=claimText(i),prev=lookup('paper'+i);let replacement=kind===1?(pickedQuote>=0?variant():l.correct):raw;
 dlg(['保留原句','对照改写','先留一个待查问题'][kind],`<div class="small">原始回答</div><p>${esc(raw)}</p><blockquote lang="en">${esc(q.quote)}</blockquote>
  ${kind===1?`<div class="actions">${btn(i===0?'保留统计对象，改数字':'使用有出处的写法','$("revision").value=lenses[current].correct')}${l.alt?btn('保留数字，改统计对象','$("revision").value=lenses[current].alt'):''}</div>`:''}
  <label class="formlabel" for="revision">${kind===2?'还缺什么证据？':'笔记正文 · 可编辑'}</label><textarea rows="3" id="revision">${esc(prev&&prev.status===['保留','改写','存疑'][kind]?prev.text:kind===2?l.probe:replacement)}</textarea>
  <p class="small">保存时附上原句、论文位置和原页链接。${kind===2?'待查项会单独标记。':''}</p>
  <details class="readtxt"><summary>查看案例解析</summary><div>${q.reason}</div></details>
  <div class="marg row actions">${btn('返回原文','modal.close()')}${btn('加入笔记','commitPaper('+kind+')','primary')}</div>`)}
function commitPaper(k){const i=current,q=papers[0].items[i],raw=claimText(i),t=$('revision').value.trim();if(!t)return toast('请写一句笔记或待核问题');const edited=t!==raw;
 saveNote({id:'paper'+i,original:raw,text:t,status:k===2?'存疑':edited?'改写':'保留',quote:q.quote,source:papers[0].title+' (Liu et al., 2023) · '+q.where+'\n'+papers[0].url+'#page='+q.page});modal.close();read();toast('已加入笔记，可导出 Markdown')}
function historyLens(){
 const p=papers[0];dlg('这篇论文能支持到哪一步？',`<h3>核对研究范围</h3><p>用四款生成式搜索引擎当时的首轮回答，能回答今天的多轮产品表现吗？</p><blockquote>${esc(p.items[4].quote)}</blockquote><div class="actions">${btn('定位到研究方法','openPage(0,4)')}${btn('查看抽样方法','openPage(0,3)')}${ext(p.url+'#page=5','查询分布与拒答率')}</div>
 <h3>核对发表记录与后续变化</h3><p>此处使用 2023 年的会议论文。请核查作者、版本及后续更正，只有这篇论文还不能确认其发现能否复现。</p><div class="actions">${ext('https://aclanthology.org/2023.findings-emnlp.467/','出版记录')}${ext('https://doi.org/10.18653/v1/2023.findings-emnlp.467','DOI')}${ext('https://api.crossref.org/works/10.18653/v1/2023.findings-emnlp.467','Crossref 元数据')}</div>
 <p class="small">元数据未列更正，并不能证明原始数据无误。</p><h3>如果发表后发现计算错误</h3><p>换一篇有作者勘误和独立复算的研究，亲手检查样本和权重。</p>${btn('追查一份勘误 →',"modal.close();location.hash='audit'",'primary')}`)}
function drift(stage=2){
 const a=[['原始研究','2023 年该研究评估的系统中，平均有 74.5% 的引用能充分支持对应陈述。','基于论文第 7 页转述。数值和统计对象必须成对保留。'],['二手摘要','AI 搜索中，74.5% 的陈述有充分引用支持。','第一次偏移：引用条数变成了陈述条数。'],['二次生成','今天的 AI 搜索有 74.5% 的答案是正确的。','又换了两个条件：有材料支持变成事实正确，2023 年被外推到今天。'],['多篇转引','多份报告一致证实，AI 搜索正确率为 74.5%。','如果三份材料都源自这篇论文，新增的是转述次数。没有新增独立的事实核查。']];
 dlg('回放一次转述偏移',`<p class="small">推演案例 · 第一步据原文改写，其余是模拟传播路径。</p><div class="tools marg">${a.map(([t],i)=>btn((i+1)+' '+t,'drift('+i+')',i===stage?'on':'')).join('')}</div>
 <div class="marg"><span class="meta">${stage===0?'原始口径':'上一步'}</span><p>${a[Math.max(stage-1,0)][1]}</p>${stage?`<p>↓</p><h3>${a[stage][1]}</h3>`:''}</div><div class="prompt">${a[stage][2]}</div>
 <div class="feedback">底层研究 1 篇　/　转述 ${stage} 次　/　新增独立验证 0 次</div><div class="row actions">${btn('回到最早的原页','openPage(0,0)')}${stage<3?btn('继续转述 →','drift('+(stage+1)+')','primary'):btn('修订第一句',"modal.close();choose(0);decide(1)",'primary')}</div>`)}
function help(){dlg('从一句话开始',`<h3>1　查字面</h3><p>点击“74.5%”，再点击“生成陈述”。金色跟着你指的词，薄荷色保留另一个线索。颜色仅表示位置。</p><h3>2　查边界</h3><p>点原页缩略图看完整上下文。要判断研究能否用在另一种场景，打开「核查方法与版本」。在「追查勘误」中还能按原表切换权重。</p><h3>3　留下可复查的记录</h3><p>保留、改写或存疑。右上角笔记可以导出 Markdown。用自己的文献时，在「我的材料」导入 Agent 的核查结果。</p><p class="small">阅读页快捷键：数字 1–4 选择句子，← / → 切换锚点，P 看整页，E 改写，Esc 关闭。</p>`)}
function credits(){dlg('材料、出处与使用范围',`<p>以下三篇 ACL Anthology 论文，© Association for Computational Linguistics，按 ${ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} 使用。原页转为灰度，叠加高亮，提取文本合并换行，中文模拟回答和题目为改编。</p>${papers.map(p=>`<div class="version">${ext(p.url,p.title)}<div class="small">${esc(p.authors)} (${p.year})</div></div>`).join('')}<h3>复算材料</h3><p>勘误页使用公开表格中的数值和中文转述，原刊、作者勘误及复核研究链接均在该页。</p><h3>工作台</h3><p>示例、问题与候选段落已预先编排。工作台在本机处理输入，不发起在线模型请求。关闭页面前请导出需要保留的内容。</p>`)}

