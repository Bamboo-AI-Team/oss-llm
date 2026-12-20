const viewer=document.createElement('dialog')
viewer.id='viewer'
viewer.setAttribute('aria-labelledby','viewTitle')
document.body.appendChild(viewer)
let frames=[],frameNo=0,playing=false,clock,stage,canvas,scale=1,tx=0,ty=0,lastTap,gesture
const fingers=new Map()
function controls(action,label,icon){
 return `<button data-tool="${action}" aria-label="${label}" title="${label}">${ic(icon,21)}</button>`
}
function openPlayer(list,num=0){
 stopPosters()
 frames=list;frameNo=num;lastTap=null
 viewer.classList.toggle('walkthrough',!!list[0].tab)
 const chapters=list[0].tab?`<div class="bp-chapters">${list.map((f,i)=>`<button data-chapter="${i}">${safe(f.tab)}</button>`).join('')}</div>`:''
 viewer.innerHTML=`<div class="vhead"><div><small id="viewIndex"></small><h2 id="viewTitle"></h2></div>${controls('close',msg('关闭'),'x')}</div>
 ${chapters}<div class="stage"><div class="canvas"></div></div>
 <div class="vnotes"><div id="viewNote"></div><div id="viewMath"></div></div>
 <div class="vtools">${list.length>1?controls('prev',msg('上一步'),'prev'):''}${controls('play',msg('播放'),'play')}${list.length>1?controls('next',msg('下一步'),'next'):''}
 <i></i>${controls('out',msg('缩小'),'minus')}<button data-tool="reset" title="${msg("恢复原始大小")}" aria-label="${msg("恢复原始大小")}">100%</button>${controls('in',msg('放大'),'plus')}</div>`
 stage=$('#viewer .stage');canvas=$('#viewer .canvas')
 viewer.showModal()
 viewer.querySelector('button').focus({preventScroll:true})
 stage.addEventListener('pointerdown',touchStart)
 stage.addEventListener('pointermove',touchMove)
 for(const t of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(t,touchEnd)
 stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(scale*Math.exp(-e.deltaY*.003),point(e))},{passive:false})
 showFrame(0,!reduced())
}
function play(value){
 clearTimeout(clock);playing=value
 viewer.classList.toggle('paused',!value)
 const btn=viewer.querySelector('[data-tool="play"]')
 btn.innerHTML=ic(value?'pause':'play',21)
 btn.title=value?msg('暂停'):msg('播放');btn.setAttribute('aria-label',btn.title)
 if(value&&frames.length>1)clock=setTimeout(()=>showFrame(1,true),frames[frameNo].duration||5400)
}
function showFrame(dir,autoplay=false){
 frameNo=wrap(frameNo+dir,frames.length)
 const f=frames[frameNo]
 $('#viewIndex').textContent=f.type+(frames.length>1?'　'+(frameNo+1)+' / '+frames.length:'')
 $('#viewTitle').textContent=f.title
 $('#viewNote').innerHTML=inlineMath(f.note||'')
 $('#viewMath').innerHTML=f.math?displayMath(f.math):''
 if(f.tab){
   const link=f.guide?`<a href="#arch/${f.guide}" class="external">${safe(getA(f.guide).name)} · ${msg('架构图谱')} ↗</a>`:''
   $('#viewNote').insertAdjacentHTML('beforeend',' '+link)
   $$('#viewer [data-chapter]').forEach((btn,i)=>{
     btn.setAttribute('aria-pressed',String(i===frameNo))
     if(i===frameNo){
       const bar=btn.parentElement
       bar.scrollLeft=btn.offsetLeft-(bar.clientWidth-btn.offsetWidth)/2
     }
   })
 }
 $('#viewer .vnotes').scrollTop=0
 canvas.innerHTML=f.html
 stage.classList.toggle('poster',!!f.poster)
 pose(1,0,0);play(autoplay)
}
function pose(z,x,y){
 scale=Math.max(1,Math.min(6,z))
 const w=Math.max(0,(canvas.offsetWidth*scale-stage.clientWidth)/2)
 const h=Math.max(0,(canvas.offsetHeight*scale-stage.clientHeight)/2)
 tx=Math.min(w,Math.max(-w,x));ty=Math.min(h,Math.max(-h,y))
 canvas.style.transform=`translate3d(${tx}px,${ty}px,0) scale(${scale})`
 viewer.querySelector('[data-tool="reset"]').textContent=Math.round(scale*100)+'%'
 stage.style.cursor=scale>1?'grab':'zoom-in'
}
function point(e){
 const rect=stage.getBoundingClientRect()
 return {x:e.clientX-rect.left-rect.width/2,y:e.clientY-rect.top-rect.height/2}
}
function zoomAt(z,p={x:0,y:0},to=p){
 const ratio=Math.min(6,Math.max(1,z))/scale
 play(false)
 pose(z,to.x-(p.x-tx)*ratio,to.y-(p.y-ty)*ratio)
}
function pair(){
 const [a,b]=fingers.values()
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
}
function touchStart(e){
 if(e.button||fingers.size>=2)return
 stage.setPointerCapture(e.pointerId)
 const p=point(e)
 fingers.set(e.pointerId,p)
 if(fingers.size===2){gesture={pair:pair(),moved:true};lastTap=null;play(false)}
 else gesture={start:p,x:tx,y:ty,t:e.timeStamp}
}
function touchMove(e){
 if(!fingers.has(e.pointerId))return
 const p=point(e)
 fingers.set(e.pointerId,p)
 if(fingers.size===2){
  const a=gesture.pair,b=pair()
  zoomAt(scale*b.d/a.d,a,b);gesture.pair=b
 }else{
  const dx=p.x-gesture.start.x,dy=p.y-gesture.start.y
  if(Math.hypot(dx,dy)>6)gesture.moved=true
  if(scale>1&&gesture.moved){play(false);pose(scale,gesture.x+dx,gesture.y+dy)}
 }
}
function touchEnd(e){
 if(!fingers.has(e.pointerId))return
 fingers.delete(e.pointerId)
 if(fingers.size){gesture={start:[...fingers.values()][0],x:tx,y:ty,moved:true,multi:true};return}
 if(e.type!=='pointerup'||!gesture||gesture.multi)return
 const p=point(e),dx=p.x-gesture.start.x,dy=p.y-gesture.start.y
 if(gesture.moved){
  if(scale===1&&frames.length>1&&Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy))showFrame(dx<0?1:-1)
 }else if(lastTap&&e.timeStamp-lastTap.t<330&&Math.hypot(p.x-lastTap.x,p.y-lastTap.y)<35){
  zoomAt(scale>1?1:2.5,p);lastTap=null
 }else lastTap={...p,t:e.timeStamp}
}
const commands={close:()=>viewer.close(),prev:()=>showFrame(-1),next:()=>showFrame(1),play:()=>play(!playing),in:()=>zoomAt(scale*1.5),out:()=>zoomAt(scale/1.5),reset:()=>pose(1,0,0)}
viewer.addEventListener('click',e=>{
 const tool=e.target.closest('button')?.dataset.tool
 const chapter=e.target.closest('[data-chapter]')
 if(chapter)return showFrame(Number(chapter.dataset.chapter)-frameNo)
 if(e.target.closest('a[href^="#arch/"]'))viewer.close()
 if(tool)commands[tool]()
 if(e.target===viewer)viewer.close()
})
viewer.addEventListener('keydown',e=>{
 const cmd={ArrowLeft:'prev',ArrowRight:'next','+':'in','=':'in','-':'out','0':'reset'}[e.key]
 if(cmd){e.preventDefault();commands[cmd]()}
})
viewer.addEventListener('close',()=>{if(viewer.open)return;clearTimeout(clock);fingers.clear();frames=[];viewer.replaceChildren();schedulePosters()})
window.addEventListener('resize',()=>{if(viewer.open)pose(scale,tx,ty)})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&viewer.open)play(false)})
function explain(a,start){
 openPlayer(a.steps.map((step,i)=>({type:a.name+msg(' · 机制演示'),title:step.label,html:processSVG(a.id,i),note:step.detail,math:a.math})),start)
}
function chartFrames(target){
 const group=target.closest('.module,#dialOut,.tablebox')||target.parentElement
 const rows=target.matches('.rankscore')?[target]:[...group.querySelectorAll('.rankbar,.taskrow,.meter')]
 return rows.map(el=>{
  const copy=el.cloneNode(true)
  copy.querySelectorAll('a').forEach(a=>a.replaceWith(a.textContent))
  const rect=el.closest('tr')
  const title=rect?.querySelector('.rankname div')?.firstChild?.textContent||group.querySelector('h3')?.textContent||msg('指标对比')
  const legend=group.querySelector('.legend')?.outerHTML||''
  return {type:msg('数据图表'),title,html:`<div class="chartview">${legend}${copy.outerHTML}</div>`,note:el.closest('#dialOut')?.querySelector('.note')?.textContent||''}
 })
}
main.addEventListener('click',e=>{
 const t=e.target,hero=t.closest('.hero'),ctrl=t.closest('[data-dir]')
 if(hero&&e.detail&&performance.now()<ignoreClick){e.preventDefault();e.stopPropagation();return}
 if(ctrl){goSlide(slide+Number(ctrl.dataset.dir));return}
 const trigger=t.closest('[data-view]'),kind=trigger?.dataset.view
 if(hero&&(kind==='hero'||!t.closest('button,a,.carousel'))){
  openPlayer(highlights.map((h,i)=>({type:msg('本周焦点'),title:h.title,html:art(i,'full'+i),note:h.text,poster:true,duration:posterInterval})),slide)
 }else if(kind==='pipeline'){
   const level=Number($('[data-level][aria-pressed=true]')?.dataset.level)
   const list=modelFrames(getM(current().id),trigger.hasAttribute('data-from-layer')?level:-1)
   const start=trigger.hasAttribute('data-from-layer')?list.findIndex(f=>f.positions.includes(level)):0
   openPlayer(list,Math.max(0,start))
 }
 else if(kind==='mix'){
  const m=getM(current().id)
  openPlayer(m.mix.map(([name,n],i)=>({type:m.name+msg(' · 层数占比'),title:name+' · '+n+msg(' 层'),html:`<div class="mixview" data-part="${i}">${trigger.innerHTML}</div>`,note:msg('该类型占 ')+(100*n/m.mix.reduce((s,r)=>s+r[1],0)).toFixed(1)+'%。',math:'\\frac{'+n+'}{'+m.mix.reduce((s,r)=>s+r[1],0)+'}'})))
 }else if(kind==='logo'){
  e.preventDefault();e.stopPropagation()
  openPlayer([{type:msg('模型标志'),title:trigger.dataset.title,html:`<div class="logoview">${trigger.innerHTML}</div>`,note:msg('双击或双指缩放，放大后可拖动查看。')}])
 }else if(t.closest('.diagram')&&!t.matches('.diagram > span')){
  explain(getA(current().id)||arch[0],+t.closest('.diagram').dataset.step)
 }else if(!t.closest('a,button')&&t.closest('.rankbar,.meter,.taskrow,.rankscore')){
  const row=t.closest('.rankbar,.meter,.taskrow,.rankscore')
  const group=row.closest('.module,#dialOut,.tablebox')||row.parentElement
  openPlayer(chartFrames(row),Math.max(0,[...group.querySelectorAll('.rankbar,.taskrow,.meter')].indexOf(row)))
 }
})
main.addEventListener('keydown',e=>{
 if(e.target.matches('[role="button"][data-view]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click()}
})


if('scrollRestoration' in history)history.scrollRestoration='manual'
window.addEventListener('hashchange',route)
route()

