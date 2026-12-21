// Both locales are bundled so file:// use has no network dependency.
const dictionary=JSON.parse(document.querySelector('#atlas-en').textContent)
const data=JSON.parse(document.querySelector('#atlas-data').textContent)
function preferredLanguage(saved, browser) {
  if(saved==='zh'||saved==='en')return saved
  const preferences=browser?.languages?.length?browser.languages:[browser?.language]
  for(const tag of preferences){
    const lang=String(tag).toLowerCase().split(/[-_]/)[0]
    if(lang==='zh'||lang==='en')return lang
  }
  return 'en'
}
let locale=preferredLanguage(storage('language'),window.navigator)
const bilingual=(zh,en)=>locale==='zh'?zh:en
const msg=value=>locale==='en'&&Object.hasOwn(dictionary,value)?dictionary[value]:value
function localize(value){
  if(typeof value==='string')return msg(value)
  if(Array.isArray(value))return value.map(localize)
  if(value && typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,localize(v)]))
  return value
}
let english
function localizedData(){
  return locale==='zh'?data:(english??=localize(data))
}
let {models,aa,arch,highlights,history:updates,updated}=localizedData()
function languageControl(){
  document.documentElement.setAttribute('lang',bilingual('zh-CN','en'))
  $('.brand').setAttribute('aria-label',bilingual('OpenAtlas 首页','OpenAtlas home'))
  $('meta[name="description"]').setAttribute('content',bilingual('对比开放权重大模型的架构、评测与部署成本，辅助推理与训练选型。','Explore open-weight LLMs for inference and training. Compare architectures, benchmarks and deployment costs.'))
  return `<div class="langpicker" role="group" aria-label="${bilingual('语言','Language')}"><button data-lang="zh" lang="zh-CN" aria-pressed="${locale==='zh'}" title="简体中文">中文</button><button data-lang="en" lang="en" aria-pressed="${locale==='en'}" title="English">EN</button></div>`
}
function switchLanguage(next){
  if(!['zh','en'].includes(next))return
  storage('language',next)
  if(next===locale)return
  const y=scrollY, step=steps, layer=$('[data-level][aria-pressed="true"]')?.dataset.level
  const controls=['bits','cap','budget','contextDial'].map(id=>[id,$('#'+id)?.value])
  const running=evo.timer!=null
  locale=next
  ;({models,aa,arch,highlights,history:updates}=localizedData())
  country=makeCountry()
  navs=makeNavs()
  filterOpts=makeFilterOpts()
  specs=makeSpecs()
  metricLabels=makeMetricLabels()
  evolutionModes=makeEvolutionModes()
  $('#toast').classList.remove('on')
  route()
  if(layer!=null)selectLayer(getM(current().id),Number(layer))
  if(step && current().name==='arch'){
    steps=step
    $$('[data-step]').forEach(el=>el.setAttribute('aria-pressed',String(+el.dataset.step===step)))
    $('.stepnote').innerHTML=inlineMath((getA(current().id)||arch[0]).steps[step].detail)
  }
  for(const [id,v] of controls){
    if(v==null)continue
    const el=$('#'+id)
    if(el.tagName==='SELECT'){
      el.querySelectorAll('option').forEach(o=>{o.selected=o.value===v})
    }else el.value=v
  }
  if($('#calcResult'))recalc()
  if($('#budget'))budgetResult()
  if($('#contextDial'))labChange(getA(current().id)||arch[0])
  annotateTerms()
  if(running && $('#at-play'))startEvolution()
  $('[data-lang="'+locale+'"]').focus({preventScroll:true})
  window.scrollTo(0,y)
}
