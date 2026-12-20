function art(index,key){
 const svg=heroArt(getM(highlights[index].id),index)
 return svg.replace(/(id="|url\(#|href="#)([\w-]+)/g,'$1'+key+'-$2')
}
function hero(){
 return highlights.map((h,i)=>{
 const m=getM(h.id)
 return `<div class="frame" style="transform:translateX(${offset(i)*100}%)" ${i===slide?'':'inert aria-hidden="true"'}>
 ${art(i,'hero'+i)}
 <button class="watch" data-view="hero" aria-label="播放并放大 ${safe(h.title)} 海报">${ic('play',16)}</button>
 <div class="herotext"><div class="eyebrow">${ic('star',17)} 本周焦点 <i></i> ${safe(h.label)}</div>
 <h1>${safe(h.title)}</h1><p>${safe(h.text)}</p>
 <div class="heroactions"><a class="btn white" href="#model/${m.id}">查看模型</a><a class="textbtn" href="${i===0?'#rank':'#arch/'+m.arch[0]}">${ic(i===0?'chart':'diagram',16)}${i===0?'对比闭源旗舰':'拆解架构'}</a></div></div></div>`
 }).join('')+`<div class="carousel">${highlights.map((x,i)=>`<button class="dot ${slide===i?'active':''}" data-slide="${i}" aria-label="${safe(x.title)}" aria-pressed="${slide===i}"></button>`).join('')}<button class="round" aria-label="上一个焦点" data-dir="-1">${ic('prev',18)}</button><button class="round" aria-label="下一个焦点" data-dir="1">${ic('next',18)}</button></div>`
}
const wrap=(i,n)=>(i%n+n)%n
function offset(i){
 const n=highlights.length,k=wrap(i-slide,n)
 return k>n/2?k-n:k
}
const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
function goSlide(index,distance=0){
 const before=slide,frames=$$('.hero .frame')
 slide=wrap(index,highlights.length)
 if(!frames.length)return
 const direction=offset(before)
 frames.forEach((el,i)=>{
  const end=offset(i),start=end-direction
  el.inert=i!==slide
  if(el.inert)el.setAttribute('aria-hidden','true');else el.removeAttribute('aria-hidden')
  el.style.transform=`translateX(${end*100}%)`
  if(!reduced()&&el.animate&&(Math.abs(end)<=1||i===before)){
   el.getAnimations?.().forEach(a=>a.cancel())
   el.animate([{transform:`translateX(calc(${start*100}% + ${distance}px))`},{transform:el.style.transform}],{duration:290,easing:'cubic-bezier(.22,.72,.24,1)'})
  }
 })
 $$('.dot').forEach((b,i)=>{b.classList.toggle('active',i===slide);b.setAttribute('aria-pressed',String(i===slide))})
}
let drag,ignoreClick=0
main.addEventListener('dragstart',e=>{if(e.target.closest('.hero'))e.preventDefault()})
main.addEventListener('pointerdown',e=>{
 const hero=e.target.closest('.hero')
 if(!hero||e.button!==0||!e.isPrimary)return
 drag={hero,id:e.pointerId,x:e.clientX,y:e.clientY,start:e.timeStamp,dx:0}
})
main.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return
 const x=e.clientX-drag.x,y=e.clientY-drag.y
 if(!drag.dx){
  if(Math.max(Math.abs(x),Math.abs(y))<7)return
  if(Math.abs(x)<Math.abs(y)*1.1){drag=null;return}
  drag.hero.setPointerCapture(e.pointerId)
  drag.hero.classList.add('dragging')
 }
 drag.dx=Math.sign(x)*Math.min(drag.hero.clientWidth,Math.abs(x))
 $$('.frame').forEach((el,i)=>{el.style.transform=`translateX(calc(${100*offset(i)}% + ${drag.dx}px))`})
})
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return
 const {dx,start,hero}=drag
 drag=null;hero.classList.remove('dragging')
 if(!dx)return
 ignoreClick=performance.now()+350
 const change=e.type==='pointerup'&&(Math.abs(dx)>Math.min(65,hero.clientWidth*.15)||(Math.abs(dx)>20&&e.timeStamp-start<320))
 goSlide(slide-(change?Math.sign(dx):0),dx)
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])main.addEventListener(type,endDrag)
main.addEventListener('keydown',e=>{
 if(e.target.closest('.hero')&&['ArrowLeft','ArrowRight'].includes(e.key)){
 e.preventDefault();goSlide(slide+(e.key==='ArrowRight'?1:-1));$('.dot.active').focus({preventScroll:true})
 }
})

