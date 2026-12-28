'use strict';
const saved=new Map();
const lookup=id=>saved.get(id);
function saveText(text,name,type='text/markdown'){const u=URL.createObjectURL(new Blob([text],{type:type+';charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1500)}
window.saveNote=function(note){saved.set(note.id,note);$('ncount').textContent=saved.size;toast('已加入笔记 · 可导出 Markdown')};
function markdown(){const safe=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/([\[\]*_`\\])/g,'\\$1');return '# ClaimLens · 阅读核对记录\n'+[...saved.values()].map((n,i)=>`\n## ${i+1}　${esc(n.status)}\n\n${safe(n.text)}\n\n- 待核句：${safe(n.original)}\n- 材料与定位：${safe(n.source).replace(/\n/g,'\n  - ')}\n\n> ${safe(n.quote||'暂无引文').replace(/\n/g,'\n> ')}\n`).join('')}
async function clip(s){try{await navigator.clipboard.writeText(s);toast('已复制')}catch{dlg('请手动复制',`<textarea readonly rows="10" id="manual">${esc(s)}</textarea>`);$('manual').select()}}
function dropNote(k){saved.delete([...saved.keys()][k]);$('ncount').textContent=saved.size;notebook();if(routeKey()==='read')read()}
function notebook(){dlg('核对笔记　'+saved.size,`<p class="small">记录仅保留在当前页面。再次保存同一条会更新内容，关闭或刷新前请导出。</p>${saved.size?`<div class="actions marg">${btn('导出 Markdown',"saveText(markdown(),'ClaimLens-notes.md')",'primary')}${btn('复制到笔记软件','clip(markdown())')}</div>`:'<p>选择一个结论，保留、改写或暂存待查问题。笔记会连同出处保存在这里。</p>'}${Array.from(saved.values(),(n,i)=>`<div class="noteline marg noteitem"><div class="row"><b class="kicker">${esc(n.status)}</b><button class="lnk" onclick="dropNote(${i})">移除</button></div><p class="containtext">${esc(n.text)}</p><details class="readtxt"><summary>待核句与来源</summary><div class="containtext">${esc(n.original)}<br>${esc(n.source)}<br>${esc(n.quote)}</div></details></div>`).join('')}`)}
const defaultTask='请按 ClaimLens 的 claim-skill 对我附上的 AI 回答和论文逐句核对。优先找能推翻或收窄原结论的证据，追查勘误、数据底本和版本。输出一个适合导入的 JSON，不要写成报告。';
const skillURL='https://github.com/Sa1koro/ClaimLens/blob/main/skills/claim-skill/SKILL.md';
const exampleData=()=>JSON.stringify({claims:[{claim:claimText(0),probe:lenses[0].probe,revision:lenses[0].correct,sources:['正式版','同一论文的二次摘录（示例）'].map((name,i)=>({title:name+' · '+papers[0].title,url:papers[0].url+'#page=7',locator:'§4.2 · p.7007',root:'10.18653/v1/2023.findings-emnlp.467',quote:i?'74.5% of citations':'51.5% of generated statements',context:papers[0].items[0].quote}))}]},null,2);
let incoming='',work=[],at=0,uid=0;
function exampleImport(){incoming=exampleData();$('incoming').value=incoming;parseWork()}
async function fileLoad(f){if(!f)return;if(f.size>1500000){toast('文件过大，请拆分后导入。');return}try{incoming=await f.text();$('incoming').value=incoming;parseWork()}catch{toast('无法读取该文件。')}}
function parseWork(){
 try{let raw=$('incoming').value.trim();incoming=raw;if(raw.length>1500000)throw Error('请按 12 条以内、1.5 MB 以内拆分。');const parsed=JSON.parse(raw.replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
 if(!Array.isArray(parsed?.claims)||parsed.claims.length<1||parsed.claims.length>12)throw Error('需要含有 1 至 12 项的 claims 数组。');
 const val=(o,key)=>{if(typeof o?.[key]!=='string')throw Error('请核对 '+key+' 字段，应为文本。');return o[key].trim()};
 work=parsed.claims.map((row,i)=>{const claim=val(row,'claim');if(!claim||!Array.isArray(row.sources)||row.sources.length>5)throw Error('第 '+(i+1)+' 项需要一个待核句和 0–5 个来源。');
 const sources=row.sources.map(s=>{const fields=Object.fromEntries(['title','locator','root','url','quote','context'].map(k=>[k,val(s,k)]));let x='';try{const u=new URL(fields.url);if(u.protocol==='https:'&&!u.username&&!u.password)x=u.href}catch{}
 return {...fields,url:x,found:!!fields.quote&&fields.context.includes(fields.quote),group:fields.root.toLowerCase().replace(/^https?:\/\/(?:dx\.)?doi\.org\//,'').replace(/^doi:\s*/,'')};});
 return {claim,sources,probe:val(row,'probe'),revision:val(row,'revision'),draft:claim};});
 at=0;uid++;bring();
 }catch(e){$('warning').textContent=e instanceof SyntaxError?'JSON 无法解析。请对照示例检查引号、逗号和多余说明。':e.message}}
function sourceBlock(s,k){let quote=esc(s.context);if(s.found){let offset=s.context.indexOf(s.quote);quote=esc(s.context.slice(0,offset))+'<mark>'+esc(s.quote)+'</mark>'+esc(s.context.slice(offset+s.quote.length))}
 return `<div class="version"><h3>${k+1}. ${esc(s.title||'来源未署名')}</h3><div class="small">${esc(s.locator)}　${s.url?ext(s.url,'查看所附链接'):'没有可打开的 HTTPS 链接'}</div><p class="small containtext">底本：${esc(s.root||'未知')}</p>
 <blockquote class="containtext">${quote||'未提供上下文'}</blockquote>${s.found?'<span class="small">在所附上下文中找到了短引。请打开原件复核。</span>':'<strong class="caution">短引无法逐字定位，请回查原件。</strong><p>'+esc(s.quote)+'</p>'}</div>`}
function noteWork(k){const a=work[at], t=$('editWork').value.trim();if(!t)return toast('请先填写自己的判断。');a.draft=t;
 saveNote({id:'import'+uid+'-'+at,status:k===2?'存疑':t===a.claim?'保留':'改写',original:a.claim,text:t,source:a.sources.map(s=>[s.title,s.locator,s.root,s.url].filter(Boolean).join('　')).join('\n')||'无可定位来源',quote:a.sources.map(s=>(s.found?'[仅匹配给定上下文] ':'[未定位] ')+s.quote).join('\n')});}
function bring(){
 const a=work[at],roots=a?new Set(a.sources.filter(s=>s.group).map(s=>s.group)):null;
 const groups=roots?[...roots].map(root=>a.sources.flatMap((s,i)=>s.group===root?[i+1]:[])).filter(g=>g.length>=2):[];
 const intro=`<div class="row intro"><div><div class="eyebrow">自带文献　/　AGENT</div><h1>把你的 AI 回答带进来</h1><p class="subtitle">用自己的 Agent 整理原件，在本页核对引文和来源，再把笔记带走。</p></div></div>`;
 if(!a){main.innerHTML=intro+`<div class="bringgrid"><section class="sheet sheetpad"><h2>1　让 Agent 准备证据</h2><p>把核对说明、待查回答和你有权使用的原件交给 Codex 或 Claude Code。让它返回 JSON 文件。</p><div class="actions marg">${btn('复制完整核对指令',"clip(defaultTask+'\\n\\n'+skillText)",'primary')} ${ext(skillURL,'查看 SKILL.md')}</div><p class="small marg">本页不上传文献或请求模型。复制指令后，在你选用的工具中处理原件。</p><div class="splitup"><h3>没有自己的材料？</h3><p>试导入一份论文的两条摘录，查看为什么它们不能算两份独立研究。</p><div class="actions marg">${btn('载入示例','exampleImport()')}${btn('查看格式',"$('incoming').value=incoming=exampleData()")}</div></div></section>
 <section class="sheet sheetpad"><h2>2　读取核对材料</h2><input class="bringtext" aria-label="选择 JSON 文件" type="file" accept=".json,application/json" onchange="fileLoad(this.files[0])"><textarea rows="7" id="incoming" placeholder="也可以粘贴 Agent 返回的 JSON" aria-label="Agent JSON" oninput="incoming=this.value">${esc(incoming)}</textarea><p id="warning" role="alert" class="caution"></p><div class="actions marg">${btn('在本页打开','parseWork()','primary')}<span class="small">最多 12 句，每句 5 个来源。</span></div></section></div>`;return}
 main.innerHTML=intro+`<div class="row actions" style="margin-bottom:16px"><div class="tools">${work.map((r,i)=>btn('第 '+(i+1)+' 句','at='+i+';bring()',i===at?'on':'')).join('')}</div>${btn('换一份材料','work=[];bring()')}</div><div class="bringgrid"><section class="sheet sheetpad"><h2>${esc(a.claim)}</h2><div class="prompt">${esc(a.probe||'原文的哪些字词能支持这句话？')}</div>
 <label for="editWork" class="formlabel">自己的笔记</label><textarea rows="5" id="editWork" oninput="work[at].draft=this.value">${esc(a.draft)}</textarea>${a.revision&&a.sources.some(s=>s.found)?`<details class="marg"><summary>查看 Agent 的候选改写</summary><p class="marg">${esc(a.revision)}</p>${btn('放进编辑框',"$('editWork').value=work[at].draft=work[at].revision")}</details>`:''}<div class="actions marg">${btn('暂存待查','noteWork(2)')}${btn('加入笔记','noteWork(1)','primary')}</div></section>
 <section class="sheet sheetpad"><h2>${a.sources.length} 条材料　/　${roots.size} 个已标注底本</h2><p class="small">依据导入文件的底本标识分组，独立性需回查。另有 ${a.sources.filter(s=>!s.group).length} 条来源关系未知。</p>${groups.map(g=>`<div class="prompt">材料 ${g.join('、')} 指向同一底本。请勿重复计为独立验证。</div>`).join('')}${a.sources.map(sourceBlock).join('')||'<p class="caution marg">未提供可定位来源。请补查证据或先存疑。</p>'}</section></div>`;
}
function routeKey(){const v=location.hash.slice(1);return ['audit','bring','study'].includes(v)?v:'read'}
function route(){let page=routeKey();for(const a of document.querySelectorAll('#navigation a')){if(a.hash==='#'+page)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 if(modal.open)modal.close();if(page==='audit')window.renderAudit();else if(page==='study')window.renderStudy();else if(page==='bring')bring();else read();window.scrollTo(0,0)}
window.addEventListener('hashchange',route);
window.addEventListener('keydown',e=>{if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||modal.open||routeKey()!=='read'||/textarea|input|select/i.test(e.target.tagName))return;
 if(['1','2','3','4'].includes(e.key))choose(order[+e.key-1]);else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();choose(current,1-anchor,false)}else if(e.key.toLowerCase()==='p')openPage(0,current);else if(e.key.toLowerCase()==='e')decide(1);else if(e.key==='?')help();});
route();
