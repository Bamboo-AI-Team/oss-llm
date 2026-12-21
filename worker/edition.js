import {discover} from './discover.js'
import {edit} from './editor.js'
import opening from '../src/trending.json' with {type:'json'}

// The SQLite-backed Durable Object has one writer. All storage operations below
// are synchronous, including the final uniqueness check after network I/O.
export function editions(sql){
  sql.exec('CREATE TABLE IF NOT EXISTS checks (day TEXT PRIMARY KEY, checked TEXT NOT NULL, stories TEXT)')
  function feed(){
    const checkedAt=Array.from(sql.exec('SELECT checked FROM checks ORDER BY day DESC LIMIT 1'))[0]?.checked??null
    const issues=Array.from(sql.exec('SELECT day,stories FROM checks WHERE stories IS NOT NULL ORDER BY day DESC LIMIT 30'),
      ({day,stories})=>({date:day,stories:JSON.parse(stories)}))
    return {checkedAt,issues}
  }
  async function refresh(env,now,request=fetch){
    const checked=now.toISOString(),day=checked.slice(0,10)
    if(Array.from(sql.exec('SELECT 1 FROM checks WHERE day=?',day)).length)return
    const {candidates,errors}=await discover(env,now,request)
    if(errors.length)console.warn('Unavailable sources',errors)
    if(!candidates.length&&errors.length)throw Error('Incomplete scan. Retry before recording a quiet day.')
    const previous=feed().issues.flatMap(i=>i.stories).concat(opening)
    const stories=await edit(env.AI,candidates,previous)
    if(!stories.length&&errors.length)throw Error('Partial scan with no publishable stories')
    sql.exec('INSERT OR IGNORE INTO checks(day,checked,stories) VALUES (?,?,?)',
      day,checked,stories.length?JSON.stringify(stories):null)
  }
  return {feed,refresh}
}
