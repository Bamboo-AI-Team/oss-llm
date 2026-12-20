import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const url = 'https://oss-llm.zhuyue.io/'
const expected = readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8')
// Edge services may append a browser challenge script before </body>.
const core = html => html.substring(0, html.lastIndexOf('</script>\n<!-- Icons courtesy') + 9)
assert(core(expected).length > 100000)
for (let i = 0; i < 15; i++) {
  try {
    const response = await fetch(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(12000) })
    assert.equal(response.status, 200)
    assert.match(response.headers.get('content-type'), /text\/html/i)
    const html = await response.text()
    assert(core(html) === core(expected), 'Live HTML, data or scripts differ from the local build')
    console.log('Verified', url, '· HTTPS · public site · matching source and data')
    break
  } catch (error) {
    if (i === 14) throw error
    console.log('Waiting for deployment:', error.cause?.code ?? error.message)
    await new Promise(resolve => setTimeout(resolve, 8000))
  }
}
