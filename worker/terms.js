// Only use the two anonymous publication surfaces. Never forward cookies, tokens,
// caller-supplied paths or unpublished catalogue entries.
export async function releasedTerms(request=fetch){
  const read=async path=>{
    const res=await request('https://bamboo-ai.study/'+path,{
      redirect:'error',credentials:'omit',signal:AbortSignal.timeout(9000),headers:{Accept:'application/json'}
    })
    if(!res.ok || !res.headers.get('content-type')?.includes('application/json'))throw Error('Term source unavailable')
    return res.json()
  }
  const [{cards},catalogue]=await Promise.all([
    read('content-assets/term-cards.json'),read('api/content/discovery')
  ])
  const {topics,role,internal,paid}=catalogue
  if(role!=='external_user'||internal!==false||paid!==false||!Array.isArray(cards)||
    !Array.isArray(topics)||!topics.every(t=>t && typeof t.slug==='string'))throw Error('Unrecognized Bamboo catalogue')
  const released=new Set(topics.filter(t=>t.released!==false).map(t=>t.slug))
  const text=value=>typeof value==='string' && value.trim() && value.length<=2000
  const publicCards=[]
  for(const c of cards){
    if(!c || !released.has(c.topicSlug) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.topicSlug))continue
    const {zh,en,aliases,topicSlug,descriptionZh,descriptionEn}=c
    if(![zh,en,descriptionZh,descriptionEn].every(text))continue
    publicCards.push({zh,en,aliases:Array.isArray(aliases)?aliases.filter(text):[],topicSlug,descriptionZh,descriptionEn})
  }
  return {cards:publicCards}
}

export async function termsResponse(request){
  const key=new Request(new URL('/api/terms',request.url))
  const cache=caches.default
  const saved=await cache.match(key)
  if(saved)return saved
  try{
    const result=Response.json(await releasedTerms(),{
      headers:{'Cache-Control':'public, max-age=600','X-Content-Type-Options':'nosniff'}
    })
    await cache.put(key,result.clone())
    return result
  }catch{
    return Response.json({error:'terms_unavailable'},{status:503})
  }
}
