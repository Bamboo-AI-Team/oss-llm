import {DurableObject} from 'cloudflare:workers'
import {termsResponse} from './terms.js'
import {editions} from './edition.js'

export class Newsroom extends DurableObject {
  constructor(ctx,env){
    super(ctx,env)
    this.archive=editions(ctx.storage.sql)
  }
  async refresh(timestamp){
    await this.archive.refresh(this.env,new Date(timestamp))
  }
  async feed(){
    return this.archive.feed()
  }
}

const newsroom=env=>env.NEWSROOM.getByName('openatlas')
export default {
  async fetch(request,env){
    const path=new URL(request.url).pathname
    if(path!=='/api/trending' && path!=='/api/terms')return new Response(null,{status:404})
    if(request.method!=='GET')return new Response(null,{status:405,headers:{Allow:'GET'}})
    if(path==='/api/terms')return termsResponse(request)
    return Response.json(await newsroom(env).feed(),{
      headers:{'Cache-Control':'public, max-age=120','X-Content-Type-Options':'nosniff'}
    })
  },
  async scheduled(controller,env){
    await newsroom(env).refresh(controller.scheduledTime)
  }
}
