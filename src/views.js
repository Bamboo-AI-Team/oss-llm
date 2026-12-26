function home(){
 main.innerHTML=`<section class="hero" aria-label="${msg("本周焦点")}" aria-roledescription="${msg("轮播")}">${hero()}</section>
 <section class="catalogue"><div class="toolbar"><div class="at-library"><h2>${msg("模型库 ")}<span id="count"></span></h2><a href="#evolution/map" class="at-invite">${ic("play",14)}${msg(" 演化地图")}</a></div>
 <div class="controls"><label class="search">${ic('search')}<input type="search" placeholder="${msg("搜索模型、机构、架构")}" value="${safe(query)}" aria-label="${msg("搜索模型、机构、架构")}"><kbd>/</kbd></label>
 <button class="btn" id="filter" aria-label="${msg("筛选模型")}" data-action="filter">${ic('filter')}${msg("筛选")}</button>
 <label class="select">${ic('sort')}<select id="sort" aria-label="${msg("模型排序")}">${opt({date:msg('最新发布'),score:msg('智能指数'),downloads:msg('下载量'),likes:msg('点赞数'),total:msg('总参数量'),active:msg('激活量从小到大'),context:msg('上下文长度')},sortBy)}</select>${ic('down',15)}</label>
 <div class="switch">${['grid','list'].map((v,i)=>`<button data-layout="${v}" class="icon ${layout===v?'selected':''}" aria-label="${i?msg('表格'):msg('卡片')}${msg("视图")}" aria-pressed="${layout===v}">${ic(v)}</button>`).join('')}</div></div></div>
 <div id="chips"></div><div id="results"></div></section>`
 results()
 annotateTerms($('.hero'))
 schedulePosters()
}
// The catalog uses model-family marks, but the filter identifies the publisher.
const companyMarks={
 Alibaba:'alibaba-color',Amazon:'amazon',Google:'google-color',inclusionAI:'antgroup-color',
 'Moonshot AI':'moonshot',Perplexity:'perplexity-color',Tencent:'tencent-color',
 'Thinking Machines':'thinking-machines',Xiaomi:'xiaomi-color'
}
const makeFilterOpts=()=>({
 country:[msg('发布国家'),country],
 company:[bilingual('发布公司','Company'),Object.fromEntries(
   [...new Set(models.map(m=>m.org))].sort((a,b)=>a.localeCompare(b,'en')).map(org=>[org,org]))],
 type:[msg('模型结构'),{MoE:'MoE',Dense:'Dense'}],
 size:[msg('激活参数'),{s:'≤ 10B',m:msg('10B – 40B（含）'),l:'> 40B'}],
 arch:[msg('架构机制'),Object.fromEntries(arch.map(a=>[a.id,a.name]))],
 context:[msg('上下文'),{m:'≥ 1M',k:'≥ 256K'}],
 license:[msg('权重许可'),{common:msg('MIT 或 Apache 2.0'),other:msg('其他许可')}],
 kept:[msg('收藏'),{yes:msg('只看收藏')}]
})
let filterOpts=makeFilterOpts()
function filterLabel(key,value,label,scope){
 if(key!=='company'||!value)return safe(label)
 const mark=logos[companyMarks[value]]||logoSVG({org:value})
 // Prefix SVG gradient IDs so a filtered-out card cannot hide a company's mark.
 const svg=mark.replace(/(id="|url\(#|href="#)([\w-]+)/g,'$1'+scope+'-$2')
 return `<span class="company-mark" aria-hidden="true">${svg}</span><span>${safe(label)}</span>`
}
function filterModal(){
 modal(msg('筛选模型'),`<div class="filters">${Object.entries(filterOpts).map(([key,[label,options]])=>`<fieldset><legend>${label}</legend>${Object.entries({'':msg('全部'),...options}).map(([v,t])=>`<button data-filter="${key}" data-value="${safe(v)}" aria-pressed="${(filters[key]||'')===v}">${filterLabel(key,v,t,'filter')}</button>`).join('')}</fieldset>`).join('')}</div><div class="dialogfoot"><button data-action="clearFilters">${msg("清除条件")}</button><button class="btn primary" data-action="close">${msg("查看 ")}${matches().length}${msg(" 个模型")}</button></div>`)
}
function matches(){
 const f=filters, exactOrg=models.find(m=>m.org.toLowerCase()===query.toLowerCase().trim())?.org
 return models.filter(m=>{
   if(f.company && m.org!==f.company)return false
   if(exactOrg && m.org!==exactOrg)return false
   const s=[m.name,m.hf,m.org,m.attention,m.type,m.highlight,country[m.country],m.license,m.summary,...m.arch.map(a=>getA(a)?.full)].join(' ').toLowerCase().replace(/[. _-]/g,'')
   return (!f.country||m.country===f.country)&&(!f.type||m.type===f.type)&&(!f.arch||m.arch.includes(f.arch))&&(!f.size||m.active!=null&&(m.active<=10?'s':m.active<=40?'m':'l')===f.size)&&(!f.kept||saved.includes(m.id))&&(!f.context||m.context>=(f.context==='m'?1048576:262144))&&(!f.license||(/^MIT|Apache/i.test(m.license)?'common':'other')===f.license)&&query.toLowerCase().trim().split(/\s+/).every(w=>s.includes(w.replace(/[. _-]/g,'')))
 }).sort((a,b)=>(sortBy==='score'?(score(b)?.score??-1)-(score(a)?.score??-1):sortBy==='date'?0:sortBy==='active'?(a.active??Infinity)-(b.active??Infinity):b[sortBy]-a[sortBy])||b.date.localeCompare(a.date))
}
const pretty=m=>m.name.replace(/ 1214$| Preview$/,'')
const meta=m=>`<div class="meta"><span>${safe(m.org)}</span><b>·</b><span>${flag(m.country)}</span><b>·</b><time>${date(m.date)}</time></div>`
const identity=m=>`<div class="identity">${logo(m,39)}<div><h3>${safe(pretty(m))}</h3>${meta(m)}</div></div>`
const compareBtn=m=>`<button data-compare="${m.id}" aria-pressed="${compare.includes(m.id)}" class="addcompare">${compare.includes(m.id)?ic('check',15)+msg('已加入'):ic('plus',15)+msg('对比')}</button>`
const saveBtn=m=>`<button class="bookmark icon" title="${saved.includes(m.id)?msg('取消收藏'):msg('收藏')}" aria-label="${msg("收藏 ")}${safe(m.name)}" aria-pressed="${saved.includes(m.id)}" data-save="${m.id}">${ic('save',19)}</button>`
function card(m){
 const b=score(m)
 return `<article class="card"><a class="cover" href="#model/${m.id}" aria-label="${msg("查看 ")}${safe(m.name)}"></a>
 <div class="row">${identity(m)}${saveBtn(m)}</div>${tags(m)}
 <div class="nums">${val(m.checkpoint?msg('主干参数'):msg('总参数'),params(m.total))}${val(m.prefill?msg('解码激活'):msg('激活参数'),params(m.active))}${val(msg('上下文'),ctx(m.context))}${val(msg('智能指数'),b?ic('chart',15)+b.score:'—',b?'blue':'dim')}</div>
 <div class="cardfoot"><span title="${msg("Hugging Face 近 30 天下载 ")}${fmt(m.downloads)}${msg(" 次")}">${ic('download',16)}${compact(m.downloads)}</span><span title="${msg("Hugging Face 点赞 ")}${fmt(m.likes)}">${ic('heart',16)}${compact(m.likes)}</span>${compareBtn(m)}</div></article>`
}
function modelTable(items){
 return `<div class="tablebox cardbox"><table><thead><tr>${[msg('模型'),msg('架构'),msg('总参数'),msg('激活'),msg('上下文'),msg('智能指数'),msg('近 30 天下载'),''].map(l=>`<th>${l}</th>`).join('')}</tr></thead><tbody>${items.map(m=>`<tr><td><a href="#model/${m.id}">${identity(m)}</a></td><td>${tags(m)}</td><td>${params(m.total)}</td><td>${params(m.active)}</td><td>${ctx(m.context)}</td><td class="blue">${score(m)?.score??'—'}</td><td>${fmt(m.downloads)}</td><td>${compareBtn(m)}</td></tr>`).join('')}</tbody></table></div>`
}
function results(){
 const list=matches()
 $('#count').textContent=list.length
 $('#chips').innerHTML=Object.entries(filters).map(([k,v])=>`<button data-remove="${k}">${filterLabel(k,v,filterOpts[k][1][v],'chip')} ${ic('x',15)}</button>`).join('')
 $('#filter').classList.toggle('blue',!!Object.keys(filters).length)
 $('#results').innerHTML=list.length?(layout==='grid'?`<div class="cards">${list.map(card).join('')}</div>`:modelTable(list)):`<div class="empty">${ic('search',30)}<h3>${msg("没有符合条件的模型")}</h3><button class="btn" data-action="reset">${msg("重置筛选与搜索")}</button></div>`
 annotateTerms($('#results'))
}

const makeSpecs=()=>([
 [msg('参数与开放性'),[
 [msg('发布机构'),m=>m.org],[msg('发布国家'),m=>country[m.country]],[msg('发布日期'),m=>m.date],[msg('权重许可'),m=>m.license],[msg('发布精度'),m=>m.precision],[msg('总参数 / 主干'),m=>params(m.total)],[msg('完整权重参数'),m=>m.checkpoint?params(m.checkpoint):null],[msg('单 token 激活'),m=>m.prefill?params(m.prefill)+msg(' 预填充 / ')+params(m.active)+msg(' 解码'):params(m.active)],[msg('上下文上限'),m=>m.context?fmt(m.context)+' tokens':null],[msg('近 30 天下载'),m=>fmt(m.downloads)],[msg('HF 点赞'),m=>(m.likesRounded?msg('约 '):'')+fmt(m.likes)]]],
 [msg('网络结构'),[
 [msg('模型类型'),m=>m.type],[msg('注意力机制'),m=>m.attention],[msg('层数 / 模块数'),m=>m.layers],[msg('隐藏维度'),m=>m.hidden],[msg('查询头'),m=>m.heads],[msg('KV 头 / 压缩配置'),m=>m.kv],[msg('路由专家'),m=>m.experts],[msg('每 token 选用'),m=>m.topk],[msg('共享专家'),m=>m.shared],[msg('索引 Top-k'),m=>m.indexTopK],[msg('词表大小'),m=>m.vocab],[msg('专家中间维度'),m=>m.expertIntermediate]]],
 [msg('同版评测 · AA v')+aa.version,[[msg('智能指数'),m=>score(m)?.score],[msg('推理配置'),m=>score(m)?.mode||'—'],[msg('API 费用 / 任务'),m=>money(score(m)?.cost)],[msg('分钟 / 任务'),m=>score(m)?.minutes],[msg('首个答案 token（秒）'),m=>score(m)?.first]]]
])
let specs=makeSpecs()
function specList(m,index){
 const [head,items]=specs[index]
 return `<section class="cardbox spec"><h3>${head}</h3><dl>${items.filter(([,fn])=>fn(m)!=null).map(([k,fn])=>`<div><dt>${k}</dt><dd>${inlineMath(fn(m))}</dd></div>`).join('')}</dl></section>`
}
function homeCrumb(s){return `<div class="crumb"><a href="#home">${msg("模型总览")}</a>${ic('next',14)}<span>${safe(s)}</span></div>`}
const archLinks=m=>m.arch.map(id=>`<a href="#arch/${id}" class="chiplink">${ic('diagram',15)}${safe(getA(id).name)}</a>`).join('')
function calc(m) {
 const p=m.checkpoint??m.total
 return `<section class="cardbox module capacity">
 <div class="capacity-head"><div><h3>${ic('chip',20)}${bilingual('推理与训练','Inference and training')}</h3>
 <p>${bilingual('估算基数','Parameter basis')} · ${params(p)} ${m.checkpoint?bilingual('完整权重','checkpoint'):bilingual('总参数','total')}</p></div>
 <div class="calcbar"><label>${bilingual('推理权重精度','Inference precision')}<select id="bits">${opt({16:'16 bit',8:'8 bit',4:'4 bit'},'8')}</select></label>
 <label>${msg("单卡显存")}<select id="cap">${opt({24:'24 GiB',48:'48 GiB',80:'80 GiB',96:'96 GiB',141:'141 GiB',180:'180 GiB',192:'192 GiB'},'80')}</select></label></div></div>
 <div id="calcResult" aria-live="polite" data-id="${m.id}"></div>
 <p class="note">${bilingual('卡数按理想均匀分片向上取整，未计复制、分片约束与运行时开销。实际部署还需要留出余量。','GPU counts assume perfect sharding rounded up. Allow headroom for replication, sharding constraints and runtime overhead.')}${m.id==='qwen4-35b'?msg('已包括约 20B n-gram 嵌入与 2B MTP。'):''}</p>
 </section>`
}
function optimizerNote(id){
 const k3=id==='kimi-k3',pro=id==='kimi-k31-pro'
 if(!k3&&!pro)return ''
 const report=ext('https://arxiv.org/pdf/2607.24653#page=10',bilingual('K3 技术报告 §2.5','K3 report §2.5'))
 const source=ext('https://www.kimi.ai/blog/kimi-k3-1-pro',bilingual('K3.1 Pro 技术博客','K3.1 Pro technical blog'))
 const evidence=bilingual('Kimi K3 的矩阵参数使用 Muon，Q、K、V 投影按注意力头分别更新。','Kimi K3 uses Muon for matrix weights and Per-Head Muon for Q, K and V projections.')
 const qualifier=pro?bilingual('K3.1 Pro 的官方说明未列出各阶段使用的优化器。','Moonshot does not specify the optimizer for each K3.1 Pro training stage.'):''
 return `<p class="note optimizer-note">${evidence} ${qualifier} ${report}${pro?' · '+source:''}</p>`
}
function recalc(){
 const el=$('#calcResult')
 if(!el)return
 const m=getM(el.dataset.id),bits=Number($('#bits').value),cap=Number($('#cap').value)
 const p=m.checkpoint??m.total
 const lane=train=>{
   const bytes=train?16:bits/8
   const gib=p*1e9*bytes/2**30
   const parts=train?[[2,msg('权重显存')],[2,bilingual('梯度','Gradients')],[4,bilingual('主权重','Master copy')],[8,bilingual('一阶与二阶矩','Moments')]]:[[bytes,bilingual('统一位宽权重','Weights at selected precision')]]
   const title=train?bilingual('全参训练','Full training'):msg('推理部署')
   return `<div class="costlane ${train?'train':'infer'}">
    <h4>${ic(train?'layers':'chip',17)} ${title}</h4><small>${train?bilingual('估算假设 · BF16 + AdamW','Assumes BF16 + AdamW'):bits+' bit · '+bilingual('仅权重','weights only')}</small>
    <div class="costnums"><strong>${fmt(+gib.toFixed(1))} GiB</strong><b>${bilingual('至少 ','Min. ')}${fmt(Math.ceil(gib/cap))} ${bilingual('张卡','GPU'+(gib>cap?'s':''))}</b></div>
    <div class="costbar" aria-hidden="true">${parts.map(([size,label],i)=>`<i title="${safe(label)} · ${size} B" style="width:${100*size/16}%;--i:${i}"></i>`).join('')}</div>
    <small>${bytes} B / ${bilingual('参数','parameter')}</small></div>`
 }
 const detail=(train)=>`<div class="advice ${train?'train':'infer'}">
  <h4>${train?msg('训练与微调'):msg('推理部署')}</h4>
  <p>${safe(train?m.training:m.inference)}</p>
  ${train?optimizerNote(m.id):''}
  <p class="note">${train?bilingual('统一按 AdamW 估算，每参数含 BF16 权重 2 B、梯度 2 B、FP32 主权重 4 B 和一阶、二阶矩共 8 B。另需激活、通信和工作区。','The AdamW estimate includes 2 B per parameter for BF16 weights, 2 B for gradients, 4 B for FP32 master weights and 8 B for Adam moments. Activations, communication and workspace are extra.'):bilingual('按统一位宽计入所有权重。还需预留缓存、量化元数据、激活和工作区。','Includes all weights at one precision. Budget separately for caches, quantization metadata, activations and workspace.')}</p></div>`
 el.innerHTML=`<div class="costpair">${lane(false)}${lane(true)}</div><div class="advicepair">${detail(false)}${detail(true)}</div>`
 annotateTerms(el)
}

function modelPage(m){
 const b=score(m)
 main.innerHTML=homeCrumb(m.name)+`<section class="cardbox profile"><div class="row"><div class="identity">${logo(m,56)}<div><h1>${safe(m.name)}</h1>${meta(m)}</div></div><div class="actions">${saveBtn(m)}${compareBtn(m)}${ext('https://huggingface.co/'+m.hf,'Hugging Face','btn primary')}</div></div>
 <p>${safe(m.summary)}</p>${tags(m,true)}
 <div class="nums">${val(m.checkpoint?msg('主干参数'):msg('总参数'),params(m.total))}${val(m.prefill?msg('激活 · 预填充 / 解码'):msg('激活参数'),(m.prefill?params(m.prefill)+' / ':'')+params(m.active))}${val(msg('上下文'),ctx(m.context))}${val(msg('智能指数'),b?.score??'—','blue')}${val(msg('近 30 天下载'),compact(m.downloads))}${val(msg('HF 点赞'),compact(m.likes))}</div></section>
 ${stackBoard(m)}
 ${calc(m)}
 <div class="detailgrid"><div class="col">
 <section class="cardbox module"><h3>${ic('layers',20)}${safe(m.highlight)}</h3><p>${inlineMath(m.mechanism)}</p>
 ${composition(m)}<button class="pipeline open-flow" data-view="pipeline" aria-label="${msg('播放模型架构')}">
    <div>${ic('play',16)} ${msg('播放模型架构')}</div>
    <div class="mini-path">${[...new Set([...m.stack.order])].map(k=>m.stack.kinds[+k]).filter(([n,id])=>id!=='moe'&&n!=='Dense').map(([n,id])=>[n,['gdn','kda','gdp','mamba2'].includes(id)?'write':['dsa','msa','qsa','csa','csa2','ling-csa'].includes(id)?'select':'group']).concat([[m.type,m.type==='MoE'?'experts':'project']]).map(([n,g])=>`<div>${signalGlyph(g,m)}${safe(n)}</div>`).join(ic('next',14))}</div>
   </button><div class="linkset">${archLinks(m)}</div></section>
 <section class="cardbox module"><h3>${ic('chart',20)}${msg("智能评测")}</h3>
 ${b?`<div class="estimate">${val('AA v'+aa.version,b.score,'blue')}${val(msg('API / 任务'),money(b.cost))}${val(msg('分钟 / 任务'),b.minutes??'—')}</div><p class="note">${ext(b.url,'Artificial Analysis')} · ${safe(b.mode||msg('默认配置'))}${bilingual('。','. ')}<a class="external" href="#rank">${msg("对比闭源模型")}</a></p>`:`<p class="note">${msg("此权重版本未匹配到 AA v")}${safe(aa.version)}${msg(" 的独立综合分。")}</p>`}
 ${m.bench.length?msg('<h4>单项成绩</h4>'):msg('<p>暂无与此权重精度匹配的公开成绩。</p>')}${m.bench.map(x=>`<div class="meter"><span>${ext(x.source,x.label,'benchlink')}</span><i><b style="width:${Math.min(100,Math.max(0,parseFloat(x.score)||0))}%"></b></i><strong>${safe(x.score)}</strong></div>`).join('')}
 <p class="note" ${m.bench.length?"":"hidden"}>${msg("单项沿用各评测的原始计分方式。点击名称查看题集版本、工具环境和推理配置。")}</p></section>
 <section class="cardbox module"><h3>${ic('book',20)}${msg("原始资料")}</h3><div class="linkset">${m.sources.map(s=>ext(s.url,s.label,'chiplink')).join('')}</div><p class="note">${msg("Hugging Face 热度采集于 ")}${date(m.popDate)}${bilingual("，",", ")}${ext(m.popSource||'https://huggingface.co/'+m.hf,m.hf)}${msg("。近 30 天下载 ")}${fmt(m.downloads)}${msg(" 次，")}${m.likesRounded?msg('约 '):''}${fmt(m.likes)}${msg(" 个赞。")}</p></section></div>
 <aside class="col">${specList(m,1)}${specList(m,0)}<div class="cardbox module"><h3>${msg("相关模型")}</h3>${models.filter(o=>o.id!==m.id).sort((x,y)=>similar(m,y)-similar(m,x)).slice(0,3).map(o=>`<a class="related" href="#model/${o.id}">${logo(o,24)}${safe(o.name)}</a>`).join('')}</div></aside></div>`
 recalc()
 selectLayer(m,0)
}
function similar(m,o){return (o.org===m.org?4:0)+o.arch.filter(i=>m.arch.includes(i)).length+(score(o)?.score||0)/100}
function tray(){
 $('#tray').innerHTML=compare.length&&!location.hash.startsWith('#compare')?`<div class="tray"><b>${msg("对比 ")}${compare.length}/4</b><div>${compare.map(id=>`<button data-compare="${id}" title="${msg("移除 ")}${safe(getM(id).name)}">${logo(getM(id),22)}${ic('x',14)}</button>`).join('')}</div><button data-action="clearCompare">${msg("清空")}</button><a class="btn primary" href="#compare">${compare.length<2?msg('选择模型'):msg('开始对比')}</a></div>`:''
}
function comparePage(){
 const ms=compare.map(getM)
 main.innerHTML=homeCrumb(msg('参数对比'))+`<div class="toolbar"><h2>${msg("模型对比")}</h2><button class="btn" data-action="clearCompare">${msg("清空对比")}</button></div>
 <div class="picker">${ms.map(m=>`<button class="btn" data-compare="${m.id}">${logo(m,20)}${safe(pretty(m))}${ic('x',16)}</button>`).join('')}${ms.length<4?`<label class="select">${ic('plus')}<select id="pick" aria-label="${msg("添加模型")}">${opt({'':msg('添加模型'),...Object.fromEntries(models.filter(m=>!compare.includes(m.id)).map(m=>[m.id,m.name]))},'')}</select>${ic('down',15)}</label>`:''}</div>
 ${ms.length<2?`<div class="empty">${ic('compare',30)}<h3>${msg("请选择 2 至 4 个模型")}</h3><a class="btn" href="#home">${msg("浏览模型库")}</a></div>`:
 `${shortlistPlots(ms)}<div class="cardbox tablebox comparison"><table><thead><tr><th>${msg("规格")}</th>${ms.map(m=>`<th><a href="#model/${m.id}">${logo(m,25)}${safe(m.name)}</a></th>`).join('')}</tr></thead>
 <tbody>${[specs[2],specs[0],specs[1],[msg('工程关注点'),[[msg('架构亮点'),m=>m.summary],[msg('推理'),m=>m.inference],[msg('训练'),m=>m.training]]]].map(([head,lines])=>`<tr class="section"><td colspan="${ms.length+1}">${safe(head)}</td></tr>${lines.filter(([,fn])=>ms.some(m=>fn(m)!=null)).map(([k,fn])=>`<tr><td>${safe(k)}</td>${ms.map(m=>`<td>${inlineMath(fn(m))}</td>`).join('')}</tr>`).join('')}`).join('')}</tbody></table></div><p class="note">${msg("同版综合分限已核实的权重与评测配置。横向滑动查看全部模型。")}</p>`}`
}

function ranks(){
 const open=aa.models.filter(m=>m.open).sort((x,y)=>y.score-x.score)[0],closed=aa.models.filter(m=>!m.open).sort((x,y)=>y.score-x.score)[0],peer=aa.models.find(m=>m.name===aa.reference)||closed
 const tasks=Object.keys(aa.tasks).filter(k=>open.tasks?.[k]!=null&&peer.tasks?.[k]!=null)
 main.innerHTML=`<div class="pagehead"><h1>${msg("智能榜单")}</h1><p>${ext(aa.source,'Artificial Analysis Intelligence Index v'+aa.version)} · ${date(aa.date)}${msg(" · 同版本对比")}</p></div>
 <div class="rankhero"><div class="cardbox module"><h3>${msg("开放与闭源的差距")}</h3><p class="gap"><strong>${closed.score-open.score}</strong>${msg(" 分")}</p>${[open,closed].map(m=>`<div class="rankbar"><div>${logo(m,22)}${safe(m.name)} <b>${m.score}</b></div><i><b style="background:${m.open?'var(--blue)':'var(--purple)'};width:${m.score/Math.max(closed.score,open.score)*100}%"></b></i></div>`).join('')}<p class="note">${msg("两组最高综合分之差。平均 API 费用为 ")}${ext(open.url,money(open.cost))}${msg(" 与 ")}${ext(closed.url,money(closed.cost))}${msg(" / 任务。")}</p></div>
 <div class="cardbox module"><h3>${msg("分任务看差异")}</h3><div class="legend"><span>${safe(open.name)}</span><span>${safe(peer.name)} · ${safe(peer.mode)}</span></div>
 ${tasks.map(k=>`<div class="taskrow"><div>${ext(aa.tasks[k].url,aa.tasks[k].name,'benchlink')}<span>${open.tasks[k].toFixed(1)}% <b>/</b> ${peer.tasks[k].toFixed(1)}%</span></div>${[open,peer].map(m=>`<i><b style="width:${m.tasks[k]}%;background:${m.open?'var(--blue)':'var(--purple)'}"></b></i>`).join('')}</div>`).join('')||msg('<p class="note">首位模型没有可直接比较的单项数据。</p>')}
 </div></div>
 <section class="cardbox readout"><h3>${msg("工程解读")}</h3><p>${safe(aa.takeaway)}</p><p>${msg("开放权重允许团队自选量化方式、并行策略和微调流程。部署前还要核对服务许可，并用自己的请求分布实测吞吐和尾延迟。")}</p></section>
 ${budgetLab()}<div class="toolbar"><h2>${msg("评测明细")}</h2><div class="controls"><div class="switch">${Object.entries({all:msg('全部'),open:msg('开放权重'),closed:msg('闭源')}).map(([k,v])=>`<button class="${k===rankScope?'selected':''}" data-scope="${k}">${v}</button>`).join('')}</div><label class="select">${ic('sort')}<select aria-label="${msg("榜单排序")}" id="rankSort">${opt({score:msg('智能指数'),cost:msg('费用最低'),minutes:msg('耗时最短'),first:msg('答案最快')},sortRank)}</select>${ic('down',15)}</label></div></div>
 <div class="tablebox cardbox ranking"><table><thead><tr>${[msg('排名'),msg('模型'),msg('类型'),msg('智能指数'),msg('API 费用 / 任务'),msg('分钟 / 任务'),msg('首个答案 token'),msg('原始数据')].map(t=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${aa.models.filter(m=>rankScope==='all'||m.open===(rankScope==='open')).sort((a,b)=>sortRank==='score'?b.score-a.score:(a[sortRank]??Infinity)-(b[sortRank]??Infinity)).map((m,i)=>`<tr><td>${i+1}</td><td><a class="rankname" ${m.id?'href="#model/'+m.id+'"':'href="'+safe(m.url)+'" target="_blank" rel="noopener noreferrer"'}>${logo(m,26)}<div>${safe(m.name)}<small>${safe(m.org)} ${m.mode?'· '+safe(m.mode):''}</small></div></a></td><td><span class="tag ${m.open?'':'type'}">${m.open?msg('开放'):msg('闭源')}</span></td><td><span class="rankscore"><b>${m.score}</b><i><b style="width:${m.score}%;background:${m.open?'var(--blue)':'var(--purple)'}"></b></i></span></td><td>${money(m.cost)}</td><td>${m.minutes??'—'}</td><td>${m.first==null?'—':m.first+' s'}</td><td>${ext(m.url,msg('AA 数据'))}</td></tr>`).join('')}</tbody></table></div>
 <p class="note">${msg("榜单选取开放权重代表与闭源旗舰，每个模型保留一个推理档位。API 费用和耗时来自 AA 的评测任务。首个答案 token 延迟包含答案前的推理时间，与流式首 token 延迟不同。")}${ext(aa.methodology,msg('计分方法'))}</p>`
 budgetResult()
}
function logPage(){
 main.innerHTML=`<div class="pagehead"><h1>${msg("更新日志")}</h1><p>${msg("最近核对于 ")}${date(updated)}${msg(" · 以美国太平洋时间记录")}</p></div><div class="detailgrid"><div class="col">
 ${updates.filter(u=>u.kind==='content').map(u=>`<div class="cardbox module"><div class="logdate">${date(u.date)}</div><h2>${safe(u.title)}</h2>${u.items.map(n=>`<p>${safe(n.text)} ${n.id?`<a href="#model/${n.id}" class="external">${safe(getM(n.id).name)}</a> ${n.url?ext(n.url,msg('原始资料')):''}`:n.url?ext(n.url,msg('查看来源')):''}</p>`).join('')}</div>`).join('')}</div>
 <aside class="cardbox module"><h3>${msg("最近发布")}</h3>${[...models].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,9).map(m=>`<a class="related" href="#model/${m.id}">${logo(m,22)}${safe(pretty(m))}<time>${date(m.date).slice(5)}</time></a>`).join('')}</aside></div>`
}
function method(){return `<h3>${msg("数据口径与来源")}</h3><h4>${msg("收录条件")}</h4><p>${msg("优先收录已发布可下载权重的通用语言或多模态模型，保留有代表性的历史版本。国家按发布机构归属标注。日期优先使用权重发布日期，部分版本采用官方首次发布日。自定义开放权重协议可能限制模型托管、衍生训练或商业用途，具体以模型卡原文为准。")}</p><h4>${msg("总参数与激活参数")}</h4><p>${msg("采用模型团队公布的主干或权重仓库规模。附加模块、视觉塔、共享专家和重复层的计数方式存在差异，详情中单列已知差异。激活量按单个 token 计，分阶段模型在卡片上显示解码值。上下文以 token 计，1,024 记作 1K，1,048,576 记作 1M。")}</p><h4>${msg("智能指数")}</h4><p>${msg("使用 ")}${ext(aa.source,'Artificial Analysis v'+aa.version)}${msg("。只匹配相应版本，未经确认的分数用「—」表示。独立评测的托管模型与发布权重在推理配置上可能不同。其他单项成绩附原始链接，不参与排序。")}${ext(aa.methodology,msg('评测方法'))}</p><h4>${msg("热度")}</h4><p>${msg("采用 Hugging Face 对应仓库近 30 天的下载次数和累计点赞数，部分点赞数为页面近似值。下载包含自动拉取，无法推断独立用户或真实调用量。新模型可能尚未经历完整统计窗口。")}${ext('https://huggingface.co/docs/hub/models-download-stats',msg('下载统计口径'))}</p><h4>${msg("本地偏好")}</h4><p>${msg("收藏、对比、语言、视图和明暗偏好仅保存在当前浏览器。模型图标取自 ")}${ext('https://github.com/lobehub/lobe-icons','Lobe Icons')}${msg("，各品牌标识归所属机构。")}</p>`}

