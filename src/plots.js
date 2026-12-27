// One fill scale across all dates. Only scores tied to this exact checkpoint qualify.
const atlasScale = [
  [0, '< 20', '#9587ff'], [20, '20–29', '#50acff'], [30, '30–34', '#20d2dd'],
  [35, '35–39', '#53ebb0'], [40, '≥ 40', '#ffc35b']
]
const missingInk = '#8192ac'
const atlasInk = m => {
  const s = score(m)?.score
  return s == null ? missingInk : atlasScale.filter(row => row[0] <= s).at(-1)?.[2] || missingInk
}
const atlasLegend = () => `<div class="at-key"><b>AA v${safe(aa.version)}</b>${[...atlasScale,[null,msg('暂无评分'),missingInk]].map(([,label,ink])=>`<span><i style="background:${ink}"></i>${label}</span>`).join('')}</div>`

// Geographic anchors represent countries, not offices or data centers.
const atlasCenters = {US:[-100,38], FR:[2,46], CN:[104,35]}
const makeMetricLabels=()=>({context:msg('最大上下文'),total:msg('总参数'),active:msg('激活参数'),layers:msg('总层数')})
let metricLabels=makeMetricLabels()
const metricNumber = (m, key) => key==='layers' && m.stack?.unit && m.stack.unit!==msg('层') ? null : Number.isFinite(m[key]) ? m[key] : null
const metricText = (m, key) => m[key] == null ? '—' : key === 'layers'
  ? safe(m.layers)+(typeof m.layers === 'number'?' '+(m.stack?.unit||msg('层')):'')
  : key === 'context' ? ctx(m.context) : params(m[key])
const highFirst = key => (a,b) => (metricNumber(b,key)??-1)-(metricNumber(a,key)??-1) || b.date.localeCompare(a.date)
const atlasUnit = key => key === 'context' ? 'tokens' : key === 'layers' ? msg('层') : msg('参数')
const chartID = (id,action='pick') => `data-at="${action}" data-id="${safe(id)}"`

function bars(ms, key, shortlist=false) {
  const peak = Math.max(0,...ms.map(m=>metricNumber(m,key)??0))
  const items = shortlist ? ms : [...ms].sort(highFirst(key))
  const rows = items.map(m=>{
    const n = metricNumber(m,key)
    const w = peak && n != null ? n/peak*100 : 0
    return `<a class="at-bar" href="#model/${safe(m.id)}" aria-label="${safe(m.name)}${bilingual("，",", ")}${metricLabels[key]} ${n==null && m[key]==null?msg('未披露'):metricText(m,key)}">
      <span>${safe(m.name)}</span><i class="${n==null?'na':''}"><b style="width:${w}%"></b></i>
      <strong title="${n!=null && key==='context'?fmt(n)+' tokens':metricText(m,key)}">${metricText(m,key)}</strong></a>`
  }).join('')
  const notes = []
  if (key==='context') notes.push(msg('按 token 计，1K 为 1,024，1M 为 1,048,576。'))
  if (key==='active') notes.push(msg('采用模型卡的单 token 激活量，预填充与解码不同时取解码值。'))
  if (items.some(m=>m[key]!=null && metricNumber(m,key)==null)) notes.push(msg('子层和模块仅列原值，不与完整层混排。'))
  if (items.some(m=>m[key]==null)) notes.push(msg('横线表示未核实。'))
  return `<section class="at-bars" data-metric="${key}"><div class="at-axis"><h3>${metricLabels[key]}</h3><span>${peak?'0 – '+(key==='context'?fmt(peak)+' tokens':key==='layers'?peak+msg(' 层'):params(peak)):msg('无可比数据')}</span></div>${rows}
    ${notes.length?`<p class="at-note">${notes.join('')}</p>`:''}</section>`
}
function shortlistPlots(ms) {
  return `<div class="at-short">${Object.keys(metricLabels).map(k=>bars(ms,k,true)).join('')}</div>`
}

// Search tangent positions around the existing circles. Collision padding expands the hit
// target, never the visible area. Radii always use the same square-root scale across time.
function countryPack(list, key, maxRadius) {
  const peak = Math.max(1,...models.map(m=>metricNumber(m,key)??0))
  const placed=[]
  for (const m of [...list].sort(highFirst(key))) {
    const n = metricNumber(m,key)
    if (n == null) continue
    const r=maxRadius*Math.sqrt(n/peak)
    const pad=Math.max(9,r+2.4)
    let best=Infinity, x=0, y=0
    for(const anchor of placed) {
      for(let s=0;s<48;s++) {
        const a=s*Math.PI/24
        const u=anchor.x+(anchor.pad+pad+.01)*Math.cos(a)
        const v=anchor.y+(anchor.pad+pad+.01)*Math.sin(a)
        const penalty=u*u+1.36*v*v
        if(penalty>=best || placed.some(o=>Math.hypot(o.x-u,o.y-v)<o.pad+pad))continue
        best=penalty
        x=u
        y=v
      }
    }
    placed.push({m,x,y,r,pad})
  }
  if(!placed.length)return []
  for(const axis of ['x','y']){
    const shift=(Math.min(...placed.map(p=>p[axis]-p.pad))+Math.max(...placed.map(p=>p[axis]+p.pad)))/2
    for(const p of placed)p[axis]-=shift
  }
  return placed
}
const shortModel = m=>pretty(m).replace(/ (0813|1214)$/,'').replace('DeepSeek ','DS ').replace('Mistral 5 ','M5 ').replace('Nemotron ','Nem. ').replace('Amazon ','')
const fix2 = n=>Number(n.toFixed(2))
function bubbleNode(m,x,y,r,key,withLabels=false) {
  const fill=atlasInk(m), s=score(m)?.score
  const title=`${safe(m.name)} · ${metricText(m,key)} · ${s==null?msg('暂无评分'):'AA '+s}`
  const label=shortModel(m)
  const showName=withLabels&&r>34&&label.length<r*.24
  const content = showName?`<text y="-3" font-size="${fix2(Math.min(21,r*.28,r*2.5/label.length))}">${safe(label)}</text>`:''
  const value = withLabels?metricText(m,key):(s??'')
  const size=Math.min(withLabels?19:20,r*1.48/Math.max(1,String(value).length*.59))
  return `<g role="button" tabindex="0" aria-label="${title}" class="at-dot" ${chartID(m.id)} transform="translate(${fix2(x)} ${fix2(y)})" style="color:${fill}">
    <circle r="${fix2(Math.max(9,r+2))}" fill="transparent"/>
    <circle class="at-halo" r="${fix2(r+2)}" stroke="${fill}" stroke-width="3" fill="none" opacity="0"/>
    <circle class="at-disc" r="${fix2(r)}" fill="${fill}" stroke="#fff" stroke-opacity=".32" stroke-width="1"/>
    <circle r="${fix2(r)}" fill="url(#at-sheen)" pointer-events="none"/>
    <g fill="#061936" font-weight="700" pointer-events="none" text-anchor="middle">${content}${size>=11&&r>12?`<text y="${fix2(showName?size*1.05:size*.35)}" font-size="${fix2(size)}">${value}</text>`:''}</g>
  </g>`
}
const atlasDefs = `<defs>
  <radialGradient id="at-ocean" cx=".52" cy=".28" r=".78"><stop stop-color="#103868"/><stop offset="1" stop-color="#06122a"/></radialGradient>
  <radialGradient id="at-sheen" cx=".33" cy=".2" r=".88"><stop stop-color="#fff" stop-opacity=".34"/><stop offset=".56" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#042f71" stop-opacity=".19"/></radialGradient>
</defs>`
function atlasBase(width,height,content,title) {
  return `<svg class="at-plot" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="group" aria-label="${title}" font-family="Inter,Arial,sans-serif">${atlasDefs}
    <rect width="100%" height="100%" fill="url(#at-ocean)"/>${content}</svg>`
}
function mapPlot(ms,key) {
  const grid=Array.from({length:11},(_,i)=>`M${100+i*90} 0v460`).join('')+
    Array.from({length:5},(_,i)=>`M0 ${11+i*90}h1100`).join('')
  let shapes=`<path d="${grid}" stroke="#80b7ff" stroke-opacity=".12" stroke-dasharray="3 7" fill="none"/>
   <path d="${landDots}" fill="none" stroke="#578bca" stroke-opacity=".57" stroke-linecap="round" stroke-width="3.1" stroke-dasharray=".1 4.9"/>`
  for (const [code,[lon,lat]] of Object.entries(atlasCenters)) {
    const group=ms.filter(m=>m.country===code)
    if (!group.length) continue
    const cx=550+lon*3, cy=281-lat*3
    const pack=countryPack(group,key,47)
    const low=pack.length?Math.max(...pack.map(p=>p.y+p.r)):6
    const labelY=Math.max(cy+low+31,code==='FR'?234:302)
    shapes+=`<g transform="translate(${cx} ${cy})">
      <path d="M0 ${fix2(low+4)}V${fix2(labelY-cy-16)}" stroke="#94c4ff" stroke-width="1.4" stroke-dasharray="3 3"/>
      <g transform="translate(0 ${fix2(labelY-cy)})" class="at-label" ${chartID(code,"region")} aria-hidden="true">
        <rect x="-54" y="-18" width="108" height="36" rx="18" fill="#071b37" stroke="#4985cd"/>
        <text y="6" text-anchor="middle" fill="#e8f5ff" font-size="17" font-weight="600">${code}  ·  ${group.length}</text>
      </g>${pack.map(p=>bubbleNode(p.m,p.x,p.y,p.r,key)).join('')}</g>`
  }
  return atlasBase(1100,460,shapes,msg('按发布国家分组的模型气泡地图'))
}

// Keep each row centered. Layout uses explicit radii, never a minimum data value.
function sizePlot(ms,key,narrow=false) {
  const width=narrow?530:1100
  const peak=Math.max(1,...models.map(m=>metricNumber(m,key)??0))
  const groups=[[]]
  const maxRadius=narrow?64:92
  for(const m of [...ms].sort(highFirst(key))) {
    const n=metricNumber(m,key)
    if(n==null)continue
    const r=maxRadius*Math.sqrt(n/peak), slot=Math.max(r,14)+8
    let row=groups.at(-1)
    if(row.reduce((a,b)=>a+2*b.slot,0)+2*slot>width-28)groups.push(row=[])
    row.push({m,r,slot})
  }
  let y=20, nodes=''
  for(const row of groups){
    let x=width/2-row.reduce((sum,p)=>sum+p.slot,0)
    const mid=Math.max(18,...row.map(p=>p.slot))
    for(const {m,r,slot} of row){
      nodes+=bubbleNode(m,x+slot,y+mid,r,key,true)
      x+=slot*2
    }
    y+=2*mid
  }
  return atlasBase(width,y+20,nodes,msg('按参数量从大到小排列的模型气泡'))
}
