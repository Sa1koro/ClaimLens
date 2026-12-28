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
function rect(q){let xs=q.boxes.map(b=>b[0]),ys=q.boxes.map(b=>b[1]);let l=Math.min(...xs),r=Math.max(...q.boxes.map(b=>b[0]+b[2])),t=Math.min(...ys),d=Math.max(...q.boxes.map(b=>b[1]+b[3]));let col=(l+r)/2<50?10.65:50.2;if(q.page>=23&&q.src.startsWith("0_"))return [l-2,t-1.3,r-l+4,d-t+2.6];return [Math.min(l-.4,col),Math.max(0,t-.23),Math.max(39.55,r-col+.75),d-t+.55]}
function focusPage(q,zoom){const pane=$('sourcewin'),img=pane.querySelector('.scan'),[x,y,w,h]=rect(q);img.style.width=zoom+'%';const el=img.querySelector('img');function center(){if(!img.isConnected)return;pane.scrollTop=(y+h/2)*img.clientHeight/100-pane.clientHeight/2;pane.scrollLeft=(x+w/2)*img.clientWidth/100-pane.clientWidth/2}el.onload=center;requestAnimationFrame(center)}
window.openPage=function(p,i){const q=papers[p].items[i];dlg('论文原页  /  PDF 第 '+q.page+' 页',`<div class="row actions" style="margin-bottom:12px"><span class="small">${esc(q.where)}</span><div class="tools">${btn('整页宽度','focusPage(papers['+p+'].items['+i+'],100)')}${btn('放大本栏','focusPage(papers['+p+'].items['+i+'],218)')}${ext(papers[p].url+'#page='+q.page,'打开原 PDF')}</div></div><div id="sourcewin" class="sourcewin" tabindex="0">${sheet(q)}</div><details class="readtxt"><summary>可复制的原句</summary><p lang="en">${esc(q.quote)}</p></details>`,true);focusPage(q,innerWidth<680?218:112)};
const order=[0,3,2,4];
const lenses=[
  {parts:['平均有 ','74.5%',' 的','生成陈述','获得了引用材料的充分支持。'],names:['追数字 74.5%','追对象「生成陈述」'],pairs:['74.5% of citations','51.5% of generated statements'],probe:'这项比例以什么为分母？两种口径能互换吗？',correct:'该研究在四个系统中测得，平均有 51.5% 的生成陈述得到引用充分支持。',alt:'按引用条数计算，平均有 74.5% 的引用能充分支持对应陈述。'},null,
  {parts:['共有 ','34 名标注员','','参与人工评估','。'],names:['追人数','追任务'],pairs:['34 annotators','participated in human evaluation'],probe:'这里说的是参与总人数，还是每道题的标注人数？',correct:'共有 34 名标注员参加了这项人工评估。'},
  {parts:['研究人员对','每组问答','都收集了','三份标注','。'],names:['追「每组」','追三份标注的范围'],pairs:['annotated once','250 randomly-sampled query-response pairs'],probe:'交叉标注覆盖全体问答，还是作者另外抽出的子集？',correct:'研究人员随机抽取 250 组问答，每组收集三份标注，用于检查标注一致性。'},
  {parts:['这些结果也适用于','今天','的生成式搜索与','多轮追问','。'],names:['追时间','追对话轮数'],pairs:['late February and late March 2023','first complete response'],probe:'采集窗口是什么时候？模型更新和多轮对话是否在这项研究里？',correct:'该研究分析了 2023 年 2 月底至 3 月底采集的首轮完整回答，不能据此判断今天的多轮表现。'}
];
let current=0,anchor=0;
const claimText=i=>lenses[i].parts.join('');

function historyLens(){
 const p=papers[0];dlg('这篇论文能支持到哪一步？',`<h3>核对研究范围</h3><p>用四款生成式搜索引擎当时的首轮回答，能回答今天的多轮产品表现吗？</p><blockquote>${esc(p.items[4].quote)}</blockquote><div class="actions">${btn('定位到研究方法','openPage(0,4)')}${btn('查看抽样方法','openPage(0,3)')}${ext(p.url+'#page=5','查询分布与拒答率')}</div>
 <h3>核对发表记录与后续变化</h3><p>此处使用 2023 年的会议论文。请核查作者、版本及后续更正，只有这篇论文还不能确认其发现能否复现。</p><div class="actions">${ext('https://aclanthology.org/2023.findings-emnlp.467/','出版记录')}${ext('https://doi.org/10.18653/v1/2023.findings-emnlp.467','DOI')}${ext('https://api.crossref.org/works/10.18653/v1/2023.findings-emnlp.467','Crossref 元数据')}</div>
 <p class="small">元数据未列更正，并不能证明原始数据无误。</p><h3>如果发表后发现计算错误</h3><p>换一篇有作者勘误和独立复算的研究，亲手检查样本和权重。</p>${btn('追查一份勘误 →',"modal.close();location.hash='audit'",'primary')}`)}
function drift(stage=2){
 const a=[['原始研究','2023 年该研究评估的系统中，平均有 74.5% 的引用能充分支持对应陈述。','基于论文第 7 页转述。数值和统计对象必须成对保留。'],['二手摘要','AI 搜索中，74.5% 的陈述有充分引用支持。','第一次偏移：引用条数变成了陈述条数。'],['二次生成','今天的 AI 搜索有 74.5% 的答案是正确的。','又换了两个条件：有材料支持变成事实正确，2023 年被外推到今天。'],['多篇转引','多份报告一致证实，AI 搜索正确率为 74.5%。','如果三份材料都源自这篇论文，新增的是转述次数。没有新增独立的事实核查。']];
 dlg('回放一次转述偏移',`<p class="small">推演案例 · 第一步据原文改写，其余是模拟传播路径。</p><div class="tools marg">${a.map(([t],i)=>btn((i+1)+' '+t,'drift('+i+')',i===stage?'on':'')).join('')}</div>
 <div class="marg"><span class="meta">${stage===0?'原始口径':'上一步'}</span><p>${a[Math.max(stage-1,0)][1]}</p>${stage?`<p>↓</p><h3>${a[stage][1]}</h3>`:''}</div><div class="prompt">${a[stage][2]}</div>
 <div class="feedback">底层研究 1 篇　/　转述 ${stage} 次　/　新增独立验证 0 次</div><div class="row actions">${btn('回到最早的原页','openPage(0,0)')}${stage<3?btn('继续转述 →','drift('+(stage+1)+')','primary'):btn('修订第一句',"modal.close();choose(0);decide(1)",'primary')}</div>`)}
function credits(){dlg('材料、出处与使用范围',`<p>以下三篇 ACL Anthology 论文，© Association for Computational Linguistics，按 ${ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')} 使用。原页转为灰度，叠加高亮，提取文本合并换行，中文模拟回答和题目为改编。</p>${papers.map(p=>`<div class="version">${ext(p.url,p.title)}<div class="small">${esc(p.authors)} (${p.year})</div></div>`).join('')}<h3>复算材料</h3><p>勘误页使用公开表格中的数值和中文转述，原刊、作者勘误及复核研究链接均在该页。</p><h3>工作台</h3><p>示例、问题与候选段落已预先编排。工作台在本机处理输入，不发起在线模型请求。关闭页面前请导出需要保留的内容。</p>`)}

