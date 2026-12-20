const makeEvolutionModes=()=>({map:msg('世界地图'),size:msg('参数气泡'),bars:msg('指标对比'),links:msg('架构关系')})
let evolutionModes=makeEvolutionModes()
const evolutionDays = [...new Set(models.map(m=>m.date))].sort()
const dayIndex = d => Date.parse(d+'T00:00:00Z')/86400000
const isoDay = i => new Date(i*86400000).toISOString().slice(0,10)
const firstDay = dayIndex(evolutionDays[0]), lastDay = dayIndex(evolutionDays.at(-1))
const evo = {mode:'map',day:lastDay,key:'total',bar:'context',region:'',tags:[],selected:'',timer:null}
const byRelease = (a,b)=>b.date.localeCompare(a.date)||a.name.localeCompare(b.name)
const released = () => models.filter(m=>dayIndex(m.date)<=evo.day).sort(byRelease)
const regionFilter = m=>!evo.region || m.country===evo.region
const tagFilter = m=>evo.tags.every(id=>m.arch.includes(id))
const atGroup = () => released().filter(regionFilter).filter(m=>evo.mode!=='links'||tagFilter(m))
const atSwitch = (options,active,action) => Object.entries(options).map(([id,label])=>
  `<button ${chartID(id,action)} aria-pressed="${id===active}">${safe(label)}</button>`).join('')
const atDate = () => date(isoDay(evo.day))
function evolutionPage(mode) {
  if(Object.hasOwn(evolutionModes,mode))evo.mode=mode
  const span=Math.max(1,lastDay-firstDay)
  const marks=evolutionDays.map(d=>{
    const n=models.filter(m=>m.date===d).length
    return `<i style="left:${100*(dayIndex(d)-firstDay)/span}%;height:${6+6*n}px"></i>`
  }).join('')
  main.innerHTML=`<section id="evolution">
    <div class="at-top"><div><h1>${msg("模型演化")}</h1><p id="at-stats"></p></div>
      <div class="at-tabs" role="group" aria-label="${msg("可视化视图")}">${Object.entries(evolutionModes).map(([k,v])=>
        `<a href="#evolution/${k}" ${evo.mode===k?'aria-current="page"':''}>${safe(v)}</a>`).join('')}</div>
    </div>
    <section class="at-board cardbox">
      <div class="at-time">
        <div class="at-controls"><button id="at-play" data-at="play" aria-label="${msg("播放发布历程")}"></button>
          <button data-at="prev" aria-label="${msg("上一个发布日期")}">${ic('prev')}</button>
          <button data-at="next" aria-label="${msg("下一个发布日期")}">${ic('next')}</button>
        </div>
        <time id="at-date"></time>
        <div class="at-track"><div class="at-ticks">${marks}</div>
          <input aria-label="${msg("截至发布日期")}" type="range" id="at-range" min="${firstDay}" max="${lastDay}" value="${evo.day}" step="1">
          <div><span>${date(evolutionDays[0])}</span><span>${date(evolutionDays.at(-1))}</span></div>
        </div>
        <button class="at-latest" data-at="latest">${msg("最新")}${ic('next',14)}</button>
      </div>
      <div class="at-options"><div id="at-countries"></div><div id="at-metrics"></div></div>
      <div id="at-content"></div>
    </section>
    <div id="at-results"></div>
  </section>`
  drawAtlas()
}

function atlasTimer() {
  clearTimeout(evo.timer)
  evo.timer=null
}
function changeDate(dir) {
  const next=dir===1?evolutionDays.find(d=>dayIndex(d)>evo.day):evolutionDays.filter(d=>dayIndex(d)<evo.day).at(-1)
  if(next)evo.day=dayIndex(next)
  evo.selected=''
}
function startEvolution() {
  if(evo.day>=lastDay)evo.day=firstDay
  evo.selected=''
  const advance=()=>{
    if(!$('#evolution'))return atlasTimer()
    changeDate(1)
    evo.timer=evo.day<lastDay?setTimeout(advance,1050):null
    drawAtlas()
  }
  evo.timer=setTimeout(advance,1050)
}
function renderTime(ms) {
  const playing=evo.timer!=null
  const ctl=$('#at-play')
  ctl.innerHTML=ic(playing?'pause':'play',18)
  ctl.setAttribute('aria-label',playing?msg('暂停发布历程'):msg('播放发布历程'))
  $('#at-range').value=evo.day
  $('#at-range').setAttribute('aria-valuetext',atDate())
  $('#at-date').textContent=atDate()
  $('#at-date').dateTime=isoDay(evo.day)
  $('#evolution [data-at="prev"]').disabled=evo.day===firstDay
  $('#evolution [data-at="next"]').disabled=evo.day===lastDay
  $('#at-stats').textContent=`${msg("累计收录 ")}${ms.length}${msg(" 个模型　·　")}${new Set(ms.map(m=>m.country)).size}${msg(" 个国家　·　")}${ms.filter(m=>score(m)?.score!=null).length}${msg(" 个有同版评分")}`
  const countries=[...new Set(models.map(m=>m.country))].sort()
  $('#at-countries').innerHTML=atSwitch(Object.fromEntries(['',...countries].map(c=>
    [c,(c?country[c]||c:msg('全部'))+' '+ms.filter(m=>!c||c===m.country).length])),evo.region,'region')
  $('#at-metrics').innerHTML=evo.mode==='bars'?atSwitch(metricLabels,evo.bar,'metric'):
    evo.mode==='links'?'':atSwitch({total:msg('总参数'),active:msg('激活参数')},evo.key,'radius')
}
function emptyAtlas() {
  return `<div class="at-empty"><h3>${msg("当前范围内没有模型")}</h3><p>${msg("可向后移动时间轴，或清除国家和架构筛选。")}</p><button class="btn" data-at="clear">${msg("清除筛选")}</button></div>`
}
function activeModel(ms) {
  return ms.find(m=>m.id===evo.selected) || ms[0]
}
function atFacts(m) {
  const s=score(m)?.score
  return `<div class="at-identity">${logo(m,32)}<div><a href="#model/${safe(m.id)}">${safe(m.name)} ${ic('next',15)}</a><small>${safe(country[m.country]||m.country)} · ${date(m.date)}</small></div></div>
    <div class="at-facts">${val(msg('智能指数'),s??'—')}${val(msg('总参数'),params(m.total))}${val(msg('激活参数'),params(m.active))}${val(msg('最大上下文'),ctx(m.context))}${val(msg('总层数'),metricText(m,'layers'))}</div>
    ${compareBtn(m)}`
}
function highlightAtlas(m,popup=true) {
  if(!m)return
  $$('#evolution [data-at="pick"]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===m.id)))
  if($('#at-focus'))$('#at-focus').innerHTML=atFacts(m)
  const pop=$('.at-tooltip')
  const node=$('.at-scene .at-dot[aria-pressed="true"]')
  if(popup && pop && node && node.getBoundingClientRect && !evo.timer){
    const parent=pop.parentElement.getBoundingClientRect()
    const box=node.getBoundingClientRect()
    pop.textContent=`${m.name} · ${metricText(m,evo.key)} · AA ${score(m)?.score??'—'}`
    pop.hidden=false
    const half=pop.offsetWidth/2+6
    pop.style.left=Math.max(half,Math.min(parent.width-half,box.left+box.width/2-parent.left))+'px'
    pop.style.top=(box.top-parent.top>pop.offsetHeight+10 ? box.top-parent.top-pop.offsetHeight-7 : box.bottom-parent.top+7)+'px'
  }
  if($('#at-related'))$('#at-related').innerHTML=relatedModels(m,released().filter(regionFilter))
}
function atlasList(ms) {
  return `<div class="at-list-heading"><h2>${msg("已发布模型 ")}<small>${ms.length}</small></h2><span>${msg("按发布时间倒序")}</span></div>
    <div class="at-list">${ms.map(m=>`<button ${chartID(m.id)}><i style="background:${atlasInk(m)}"></i><span>${safe(m.name)}</span><small>${metricText(m,evo.key)}</small></button>`).join('')}</div>`
}
const atlasPlots = (ms,key,mode)=>mode==='size'?sizePlot(ms,key,window.innerWidth<=560):mapPlot(ms,key)
function drawAtlas() {
  const all=released()
  renderTime(all)
  const content=$('#at-content'), results=$('#at-results')
  const ms=atGroup(), m=activeModel(ms)
  results.innerHTML=''
  if(evo.mode==='links'){
    content.innerHTML=architectureMatrix(all.filter(regionFilter),ms)
    if(m)highlightAtlas(m)
    return
  }
  if(!ms.length){content.innerHTML=emptyAtlas();return}
  if(evo.mode==='bars'){
    content.innerHTML=bars(ms,evo.bar)
    return
  }
  const map=evo.mode==='map'
  const missing=ms.filter(m=>metricNumber(m,evo.key)==null)
  const unseen=map?ms.filter(m=>!atlasCenters[m.country]):[]
  const note=`${msg("圆面积表示")}${metricLabels[evo.key]}${msg("，颜色为 ")}${date(aa.date)}${msg(" 的 AA v")}${safe(aa.version)}${msg(" 评分。时间轴只回放收录模型的发布。")}`
  content.innerHTML=`<div class="at-scene">
      <div class="at-tooltip" hidden></div><div class="at-zoom"><button data-at="expand" aria-label="${msg("放大并播放图表")}">${ic('expand',18)}</button></div>
      ${atlasPlots(ms,evo.key,evo.mode)}
      <div class="at-caption">${atlasLegend()}<span>${map?msg('按发布国聚合 · 位置为示意'):msg('每个圆代表一个模型')}</span></div>
    </div>
    <div id="at-focus" aria-live="polite"></div>
    <p class="at-note at-method">${note}${missing.length?` ${missing.length}${msg(" 个模型缺少该参数，仅列于下方。")}`:''}${unseen.length?` ${unseen.length}${msg(" 个模型尚无地图定位。")}`:''}</p>`
  results.innerHTML=atlasList(ms)
  highlightAtlas(m,false)
}
function zoomAtlas() {
  const all=models.filter(regionFilter)
  const dates=[...new Set(all.map(m=>m.date))].sort()
  const list=dates.map(d=>{
    const ms=all.filter(m=>m.date<=d)
    const names=ms.filter(m=>m.date===d).map(m=>m.name).join('、')
    return {type:evolutionModes[evo.mode],title:date(d)+' · '+ms.length+msg(' 个模型'),
      html:atlasPlots(ms,evo.key,evo.mode),duration:1900,
      note:`${msg("新增 ")}${names}${msg("。圆面积表示")}${metricLabels[evo.key]}${msg("，颜色表示 AA v")}${aa.version}${msg(" 的当前得分，灰色为未评分。")}`}
  })
  const currentFrame=dates.filter(d=>dayIndex(d)<=evo.day).length-1
  if(list.length)openPlayer(list,Math.max(0,currentFrame))
}
