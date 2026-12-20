const tagTarget = {
  'Multi-agent RL':'hydra','Bidirectional attention':'decision','Parallel decisions':'decision',
  'Gated DSA':'dsa','Gated MLA':'mla','DeltaNet':'gdn','LatentMoE':'moe',
  'HCA':'csa','CSA':'csa','双向注意力':'decision','并行判定':'decision',
  '多智能体 RL':'hydra','IndexCache':'dsa','IndexShare':'dsa'
}
function tags(m,full=false){
  const seen=new Set()
  const labels=[m.type,...m.highlight.split(' + ')]
  function tag(label,kind=''){
    const id=tagTarget[label] || arch.find(a=>a.name===label)?.id
    if(id && m.arch.includes(id)){
      seen.add(id)
      return `<a class="tag ${kind}" href="#arch/${id}" title="${safe(getA(id).full)}">${safe(label)}</a>`
    }
    return full?`<button class="tag ${kind}" data-component="${m.id}">${safe(label)}</button>`:
      `<a class="tag ${kind}" href="#model/${m.id}">${safe(label)}</a>`
  }
  const first=labels.map((s,i)=>tag(s,i?'':'type')).join('')
  const extra=full?m.arch.filter(id=>!seen.has(id)).map(id=>tag(getA(id).name)).join(''):''
  return `<div class="tags">${first}${extra}</div>`
}
const blockColors=['#4487ff','#40dcca','#ad8eff','#fcb66d']
function stackType(m,index){
  const stack=m.stack
  const kind=+stack.order[index]
  const [name,id]=stack.kinds[kind]
  const ff=stack.ffn?.[index]
  const detail=ff==='D'?msg('稠密 FFN'):ff==='M'?`MoE · ${m.topk} / ${m.experts}`:''
  return {name,id,kind,detail}
}
function layerNumber(s,index){
  const unit=s.unit==='layers'?'Layer':s.unit==='sublayers'?'Sublayer':'Module'
  return bilingual(`第 ${index+1} ${s.unit}`,`${unit} ${index+1}`)
}
function stackBoard(m) {
  const s=m.stack
  if(!s)return ''
  const n=s.order.length
  const labels=s.kinds.map(([name,id],i)=>{
    const count=[...s.order].filter(k=>Number(k)===i).length
    if(!count)return ''
    const title=`<i style="background:${blockColors[i]}"></i>${safe(name)} <b>${count}</b>`
    return id?`<a href="#arch/${id}">${title} ${ic('next',12)}</a>`:`<span>${title}</span>`
  }).join('')
  const cells=[...s.order].map((_,i)=>{
    const {name,kind,detail}=stackType(m,i)
    const text=`${layerNumber(s,i)} · ${name}${detail?' · '+detail:''}`
    return `<button data-level="${i}" aria-label="${safe(text)}" title="${safe(text)}" aria-pressed="${i===0}" tabindex="${i===0?'0':'-1'}" style="--cell:${blockColors[kind]}">${i+1}${s.ffn?`<i class="ff-${s.ffn[i]}"></i>`:''}</button>`
  }).join('')
  return `<section class="stackboard" aria-label="${msg("逐层架构")}">
    <div class="stack-main">
      <div class="stack-title"><h2>${n} ${s.unit} <span>${safe(m.highlight)}</span></h2><a href="${safe(s.source)}" target="_blank" rel="noopener noreferrer" title="${safe(s.field)}">${s.field.startsWith(msg('镜像'))?msg('配置镜像'):s.field.includes(msg('示意'))?msg('模型说明'):msg('权重配置')} ↗</a></div>
      <p>${safe(s.caption)}</p>
      <div class="stack-legend">${labels}</div>
      <div class="stack-grid" role="group" aria-label="${msg("按计算顺序排列，方向键切换层")}">${cells}</div>
      <div class="stack-under">${s.ffn?msg('<span><i class="ff-D"></i>稠密 FFN</span><span><i class="ff-M"></i>MoE</span>'):''}
      <span>${msg("从左到右 · 逐行读取")}</span></div>
    </div>
    <div class="stack-probe">
      <div class="stack-jump"><button data-jump="-1" aria-label="${msg("上一层")}">${ic('prev')}</button>
      <b id="layer-title"></b><button data-jump="1" aria-label="${msg("下一层")}">${ic('next')}</button></div>
      <div id="layer-exhibit"></div>
      <button class="walk-layer" data-view="pipeline" data-from-layer>${ic('play',15)}${bilingual('从此层展开架构','Explore from this layer')}</button>
    </div>
  </section>`
}
function selectLayer(m,index,focus=false){
  const s=m.stack
  if(!s)return
  const n=wrap(index,s.order.length)
  const {name,id,detail}=stackType(m,n)
  const slot=$('[data-level="'+n+'"]')
  const old=$('[data-level][aria-pressed="true"]')
  if(old){old.tabIndex=-1;old.setAttribute('aria-pressed','false')}
  slot.tabIndex=0
  slot.setAttribute('aria-pressed','true')
  if(focus)slot.focus({preventScroll:true})
  $('#layer-title').textContent=`${layerNumber(s,n)} · ${name}`
  const a=getA(id)
  const route=detail||((s.unit===msg('层')&&m.type==='Dense')?'Dense FFN':s.unit===msg('层')?msg('序列混合'):s.unit)
  const notes=`<div class="stack-end"><span>${safe(route)}</span>${a?`<a href="#arch/${id}">${safe(a.name)}${msg(" 图解 ")}${ic('next',13)}</a>`:`<button data-component="${m.id}">${msg("结构说明 ")}${ic('next',13)}</button>`}</div>`
  $('#layer-exhibit').innerHTML=(a?`<button class="stack-demo" data-demo="${id}" aria-label="${msg("播放 ")}${safe(a.name)}${msg(" 机制图")}">${processSVG(id,1)}<span>${ic('play',14)}</span></button>`:
    `<button class="layer-plain" data-view="pipeline"><span>${msg("输入")}</span>${ic('next')}<b>${safe(name)}</b>${ic('next')}<span>${msg("输出")}</span></button>`)+notes
}
main.addEventListener('click',e=>{
  const button=e.target.closest('[data-level],[data-jump],[data-demo],[data-component]')
  if(!button)return
  const d=button.dataset
  const m=getM(current().id)
  if(d.level!=null)return selectLayer(m,Number(d.level))
  if(d.jump)return selectLayer(m,Number($('[data-level][aria-pressed="true"]').dataset.level)+Number(d.jump))
  if(d.demo)return explain(getA(d.demo),0)
  if(d.component)modal(m.name,`<div class="method"><h3>${safe(m.highlight)}</h3><p>${inlineMath(m.mechanism)}</p><p>${safe(m.training)}</p><div class="linkset">${archLinks(m)}</div></div>`)
})
main.addEventListener('keydown',e=>{
  const el=e.target.closest('[data-level]')
  if(!el)return
  const m=getM(current().id)
  const i=+el.dataset.level
  const step=window.innerWidth<=560?10:window.innerWidth<=850?15:20
  const to={ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i-step,ArrowDown:i+step,Home:0,End:m.stack.order.length-1}[e.key]
  if(to==null)return
  e.preventDefault()
  selectLayer(m,to,true)
})
