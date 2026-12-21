import test from 'node:test'
import assert from 'node:assert/strict'
import {releasedTerms} from '../worker/terms.js'

const publicCard={zh:'术语',en:'Term',aliases:['AB'],topicSlug:'example',
  descriptionZh:'社区提供的示例定义',descriptionEn:'Example definition'}
function fixture(overrides={}){
  return async (url,init)=>{
    assert.equal(init.credentials,'omit')
    assert.equal(init.redirect,'error')
    assert.deepEqual(init.headers,{Accept:'application/json'})
    if(url==='https://bamboo-ai.study/api/content/discovery'){
      return Response.json({role:'external_user',internal:false,paid:false,
        topics:[{slug:'example',locked:true},{slug:'draft',released:false},{slug:'../foreign'}],...overrides})
    }
    assert.equal(url,'https://bamboo-ai.study/content-assets/term-cards.json')
    return Response.json({cards:[
      {...publicCard,aliases:['AB',{extra:'surprise'}],body:'never forward this'},
      null,{...publicCard,topicSlug:'draft'},{...publicCard,topicSlug:'retired'},
      {...publicCard,topicSlug:'../foreign'},{...publicCard,descriptionZh:{hidden:true}}
    ]})
  }
}

test('only glossary fields with published topics appear, leaving lesson access to Bamboo',async()=>{
  assert.deepEqual(await releasedTerms(fixture()),{cards:[publicCard]})
})
test('reject login pages, private contexts, bad catalogue rows and outages',async()=>{
  for(const bad of [{paid:true},{internal:true},{role:'internal_admin'},{topics:[{}]}]){
    await assert.rejects(releasedTerms(fixture(bad)))
  }
  await assert.rejects(releasedTerms(async()=>new Response('<html>Login</html>')))
  await assert.rejects(releasedTerms(async()=>new Response('',{status:503})))
})
