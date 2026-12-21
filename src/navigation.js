function modal(title,content){
 stopPosters()
 panel.innerHTML=`<div class="dialoghead"><h2>${title}</h2><button class="icon" data-action="close" aria-label="${msg("关闭")}">${ic('x',22)}</button></div>${content}`
 if(!panel.open)panel.showModal()
}
function current(){
 const [name,id]=location.hash.slice(1).split('/')
 return {name:name||'home',id}
}
function route(){
 closeTerm()
 stopPosters();drag=null;overAction=false
 atlasTimer()
 if(viewer.open)viewer.close();if(panel.open)panel.close()
 const {name,id}=current()
 const pg=navs[name]?name:'home'
 header(pg)
 document.title= (name==='model'&&getM(id)?getM(id).name:name==='compare'?msg('模型对比'):navs[pg])+' · OpenAtlas'
 steps=0
 if(name==='model'&&getM(id))modelPage(getM(id))
 else if(name==='compare')comparePage()
 else if(name==='trending')trendingPage(id)
 else if(name==='rank')ranks()
 else if(name==='arch')architecture(getA(id)||arch[0])
 else if(name==='evolution')evolutionPage(id)
 else if(name==='log')logPage()
 else home()
 tray()
 annotateTerms()
 window.scrollTo(0,name==='home'?backY:0)
 const active=$('.sidenav .current')
 if(active&&window.innerWidth<800)active.parentNode.scrollLeft=active.offsetLeft-45
}
function toggleCompare(id){
 if(compare.includes(id))compare=compare.filter(k=>k!==id)
 else if(compare.length<4)compare.push(id)
 else return toast(msg('最多对比 4 个模型，请先移除一个。'))
 syncCompare()
}
function syncCompare(){
 storage('compare',compare)
 if(current().name==='compare'){comparePage();annotateTerms()}
 else $$('.addcompare').forEach(e=>e.outerHTML=compareBtn(getM(e.dataset.compare)))
 tray()
}
document.addEventListener('click',e=>{
 if(e.target===panel){const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}
 const b=e.target.closest('button,a')
 if(!b)return
 const d=b.dataset
 if(b.matches('a[href^="#"]')){
   if(current().name==='home')backY=scrollY
   if(b.matches('nav a,.brand'))backY=0
   if(b.hash===location.hash)window.scrollTo(0,0)
 }
 if(d.lang)return switchLanguage(d.lang)
 if(d.action==='theme'){
   let html=document.documentElement
   html.dataset.theme=html.dataset.theme==='dark'?'light':'dark'
   storage('theme',html.dataset.theme);header(navs[current().name]?current().name:'home')
 }
 if(d.slide!=null)goSlide(+d.slide)
 if(d.action==='method')modal(msg('关于 OpenAtlas'),`<div class="method">${method()}</div>`)
 if(d.action==='filter')filterModal()
 if(d.action==='close')panel.close()
 if(d.action==='clearFilters'||d.filter){
   if(d.filter){if(d.value)filters[d.filter]=d.value;else delete filters[d.filter]}
   else filters={}
   const y=panel.scrollTop
   filterModal();panel.scrollTop=y;results()
 }
 if(d.remove){delete filters[d.remove];results()}
 if(d.action==='reset'){query='';filters={};home()}
 if(d.layout){layout=d.layout;storage('layout',layout);home()}
 if(d.save){
   if(saved.includes(d.save)) saved=saved.filter(i=>i!==d.save)
   else {saved.push(d.save);toast(msg('已收藏，可在筛选中选择「只看收藏」'))}
   storage('saved',saved)
   if(filters.kept&&$('#results'))results()
   else b.outerHTML=saveBtn(getM(d.save))
 }
 if(d.compare)toggleCompare(d.compare)
 if(d.action==='clearCompare'){compare=[];syncCompare()}
 if(d.scope){rankScope=d.scope;ranks()}
 if(d.step!=null){
   steps=+d.step;$$('[data-step]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.step===steps)))
   $('.stepnote').innerHTML=inlineMath((getA(current().id)||arch[0]).steps[steps].detail)
   annotateTerms()
 }
})
document.addEventListener('input',e=>{if(e.target.id==='contextDial')labChange(getA(current().id)||arch[0]);if(e.target.id==='budget')budgetResult();if(e.target.type==='search'){query=e.target.value;results()}})
document.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='sort'){sortBy=value;results()}
 if(id==='rankSort'){sortRank=value;ranks()}
 if(id==='pick'&&value)toggleCompare(value)
 if(['bits','cap'].includes(id))recalc()
})
document.addEventListener('keydown',e=>{
 if(viewer.open)return
 if(e.key==='/'&&!e.metaKey&&!e.ctrlKey&&!panel.open&&!e.target.matches('input,select')&&$('.search input')){e.preventDefault();$('.search input').focus()}
})

