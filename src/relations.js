// A multi-label incidence matrix preserves hybrid architectures. Similarity is
// Jaccard overlap of the catalog tags, independent of quality or training lineage.
const tagPalette=['#2569e9','#8358d5','#00a57e','#ef8846','#0e99b6','#bf5698']
function relatedModels(base,ms){
  const nearest=ms.filter(m=>m.id!==base.id).map(m=>{
    const common=m.arch.filter(id=>base.arch.includes(id))
    return {m,common,ratio:common.length/new Set([...base.arch,...m.arch]).size}
  }).filter(p=>p.common.length).sort((a,b)=>b.ratio-a.ratio||byRelease(a.m,b.m)).slice(0,3)
  return `<div class="at-simhead"><a href="#model/${safe(base.id)}">${safe(base.name)} ${ic('next',14)}</a>
    <span>${msg("相近模型 · Jaccard 标签重合度")}</span></div>
    <div class="at-neighbors">${nearest.map(({m,common,ratio})=>`<a href="#model/${safe(m.id)}"><strong>${safe(m.name)}</strong><b>${Math.round(100*ratio)}%</b><span>${common.map(id=>safe(getA(id).name)).join(' · ')}</span><i><b style="width:${ratio*100}%"></b></i></a>`).join('')||msg('<p>当前范围内没有共享标签的其他模型。</p>')}</div>
    <p class="at-note">${msg("重合度取共同标签数占两者全部去重标签数的比例。它只反映已收录的组件，不能推断训练谱系或性能。")}</p>`
}
function architectureMatrix(all,ms){
  const counts=arch.map(a=>({...a,count:all.filter(m=>m.arch.includes(a.id)).length}))
  const cols=counts.filter(a=>a.count||evo.tags.includes(a.id))
  const filters=`<div class="at-filtertags"><button data-at="clear-tags" aria-pressed="${!evo.tags.length}">${msg("全部机制")}</button>${cols.map(a=>`<button ${chartID(a.id,'tag')} aria-pressed="${evo.tags.includes(a.id)}">${safe(a.name)} <b>${a.count}</b></button>`).join('')}</div>`
  const matrix=`<div class="at-matrix" tabindex="0" role="region" aria-label="${msg("模型与架构组件矩阵")}">
    <table><thead><tr><th>${msg("模型 · ")}${ms.length}</th>${cols.map(a=>`<th><a href="#arch/${a.id}" title="${safe(a.full)}">${safe(a.name)}</a></th>`).join('')}</tr></thead>
    <tbody>${ms.map(m=>`<tr><th><button ${chartID(m.id)} title="${msg("查看相近模型")}">${safe(m.name)}</button></th>
      ${cols.map((a,i)=>`<td>${m.arch.includes(a.id)?`<a href="#arch/${a.id}" aria-label="${safe(m.name)} · ${safe(a.name)}" title="${safe(a.full)}" style="--at-color:${tagPalette[i%tagPalette.length]}">${ic('check',14)}</a>`:'<i></i>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  return `<section class="at-rel"><h3>${msg("架构共现 ")}<span>${ms.length}${msg(" 个模型")}</span></h3><p>${msg("多选机制，找出同时使用它们的模型。点模型名查看相似度，点色块查看机制图解。")}</p>
    ${filters}${ms.length?`<div id="at-related"></div>${matrix}`:emptyAtlas()}</section>`
}

main.addEventListener('click',e=>{
  const t=e.target.closest('[data-at]')
  if(!t)return
  const {at,id}=t.dataset
  const wasPlaying=evo.timer!=null
  atlasTimer()
  if(at==='play'&&!wasPlaying)startEvolution()
  if(at==='prev'||at==='next')changeDate(at==='next'?1:-1)
  if(at==='latest'){evo.day=lastDay;evo.selected=''}
  if(at==='region'){evo.region=t.classList.contains('at-label')&&evo.region===id?'':id;evo.selected=''}
  if(at==='metric')evo.bar=id
  if(at==='radius')evo.key=id
  if(at==='clear')evo.region=''
  if(at==='clear'||at==='clear-tags')evo.tags=[]
  if(at==='tag')evo.tags=evo.tags.includes(id)?evo.tags.filter(k=>k!==id):[...evo.tags,id]
  if(at==='pick'||at==='expand'){
    if(wasPlaying)renderTime(released())
    if(at==='expand')return zoomAtlas()
    evo.selected=id
    highlightAtlas(getM(id))
    if(t.closest('.at-list'))$('#at-focus').scrollIntoView?.({block:'nearest'})
    if(t.closest('.at-matrix'))$('#at-related').scrollIntoView?.({block:'nearest'})
    return
  }
  drawAtlas()
  if(!t.isConnected)$$('#evolution [data-at]').find(b=>b.dataset.at===at&&b.dataset.id===id)?.focus({preventScroll:true})
})
main.addEventListener('input',e=>{
  if(e.target.id!=='at-range')return
  atlasTimer()
  evo.day=Number(e.target.value)
  evo.selected=''
  drawAtlas()
})
main.addEventListener('keydown',e=>{
  if(!e.target.closest('.at-dot')||!['Enter',' '].includes(e.key))return
  e.preventDefault()
  e.target.dispatchEvent(new window.Event('click',{bubbles:true}))
})
main.addEventListener('pointerover',e=>{
  const node=e.target.closest('.at-dot')
  if(node && e.pointerType==='mouse' && !evo.timer && !node.contains(e.relatedTarget))highlightAtlas(getM(node.dataset.id))
})
main.addEventListener('focusin',e=>{
  const node=e.target.closest('.at-dot')
  if(node && !evo.timer)highlightAtlas(getM(node.dataset.id))
})
main.addEventListener('pointerout',e=>{
  if(e.pointerType!=='mouse'||!e.target.closest('.at-dot')||e.relatedTarget?.closest?.('.at-dot'))return
  const pop=$('.at-tooltip')
  if(pop)pop.hidden=true
})
