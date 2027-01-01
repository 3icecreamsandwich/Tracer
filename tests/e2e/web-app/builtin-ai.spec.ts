import { expect,test,type BrowserContext,type Page } from '@playwright/test'
import { installCloudLibraryFixture } from '../fixtures/cloud-library'
test.skip(process.env.TRACER_TEST_BUILTIN!=='1','Requires the isolated real-gateway/PGlite harness')
const owner='00000000-0000-4000-8000-000000000001',setId='00000000-0000-4000-8000-000000000088'
const basePath=process.env.TRACER_TEST_BASE_PATH||'/'
async function fixture(context:BrowserContext,page:Page,scenario='recover', model?:string) {
 await fetch(`http://127.0.0.1:3203/fixture?reset=1&scenario=${scenario}`)
 const user={id:owner,email:'fixture@example.invalid',aud:'authenticated',role:'authenticated',app_metadata:{provider:'google'},user_metadata:{full_name:'Builtin Test'},created_at:'2026-01-01'}
 await context.addInitScript(({user,basePath})=>{
  if(!localStorage.getItem('builtin-initialized')){
   localStorage.setItem(`tracer:${basePath}:auth`,JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,user}))
   localStorage.setItem('builtin-initialized','1')
  }
 },{user,basePath})
 await context.route('**/auth/v1/**',route=>route.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" },json:user}))
 await context.route('**/rest/v1/**',route=>route.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" },json:route.request().url().includes('user_roles')?[{role:'student'}]:[]}))
 await context.route('**/api/web/credentials',route=>route.fulfill({ headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST, OPTIONS" },json:{openai:false,anthropic:false,gemini:false,ollama_cloud:false,openai_compat:false}}))
 const rows=new Map<string,any>()
 rows.set(`${owner}:preferences:app`,{owner_id:owner,kind:'preferences',id:'app',revision:1,deleted:false,payload:{aiMode:model?'byok':'builtin',defaultModelId:model??null,fallbackModelIds:[]}})
 rows.set(`${owner}:set:${setId}`,{owner_id:owner,kind:'set',id:setId,revision:1,deleted:false,payload:{id:setId,title:'Built-in water fixture',description:'Water is H2O.',terms:[{id:'t1',front:'Water',back:'H2O'}],folderId:null,createdAt:'2026-01-01',updatedAt:'2026-01-01'}})
 await installCloudLibraryFixture(context,owner,rows)
 await page.goto('first-run');await expect(page.getByRole('heading',{name:'Home',exact:true})).toBeVisible()
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message))
 return {rows,errors}
}
async function usage(page:Page) {
 return page.evaluate(async()=>{const response=await fetch('/api/ai/usage',{headers:{Authorization:'Bearer fixture-token'}});return response.json()})
}
function pdf() {
 const stream='BT /F1 12 Tf 72 720 Td (Water is H2O. Water is a chemical substance composed of hydrogen and oxygen. Study its properties and molecular formula.) Tj ET'
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
 let raw='%PDF-1.4\n',offsets=[0]
 objects.forEach((object,index)=>{offsets.push(Buffer.byteLength(raw));raw+=`${index+1} 0 obj\n${object}\nendobj\n`})
 const xref=Buffer.byteLength(raw)
 raw+=`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n ').join('\n')}\ntrailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
 return Buffer.from(raw)
}
test('public set chat uses Built-in AI without a personal default model', async ({context, page}) => {
 const {errors} = await fixture(context, page)
 const id = '00000000-0000-4000-8000-000000000099'
 await context.route('**/rest/v1/published_sets?**', route => route.fulfill({json: {
   id, title:'Public water', description:'Water is H2O.', publisher_name:'Teacher',
   publisher_username:null, publisher_is_dev:false, tags:[], allow_copying:true,
   card_count:1, terms:[{id:'card', front:'Water', back:'H2O'}],
   created_at:'2026-01-01', updated_at:'2026-01-01', icon_key:null, icon_tone:null,
 }}))
 await page.goto(`public-sets/${id}?mode=chat`)
 const chat = page.getByRole('region', {name:'Chat', exact:true})
 for (const width of [390, 1440]) {
   await page.setViewportSize({width, height:900})
   await expect(chat.locator('textarea')).toBeVisible()
   await expect.poll(async () => chat.evaluate(el => {
     const input = el.querySelector('textarea')!.getBoundingClientRect()
     const log = el.querySelector('[role=log]')!.getBoundingClientRect()
     return Math.max(Math.abs(input.left-log.left), Math.abs(input.right-log.right))
   })).toBeLessThan(1)
 }
 await chat.locator('textarea').fill('hi')
 await chat.getByRole('button',{name:'Send message'}).click()
 await expect(chat).toContainText('Water is H2O.')
 await expect(page.getByText('Default AI model required')).toHaveCount(0)
 await chat.locator('textarea').fill('Public draft')
 await chat.getByRole('link',{name:'Fullscreen'}).click()
 await expect(page.locator('.study-fullscreen-header')).toBeVisible()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await expect(page.locator('#chat-input')).toHaveValue('Public draft')
 await page.reload()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await expect(page.locator('#chat-input')).toHaveValue('Public draft')
 await page.getByRole('button',{name:'Back',exact:true}).click()
 await expect(page.getByRole('link',{name:'Fullscreen'})).toBeVisible()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await expect(page.locator('#chat-input')).toHaveValue('Public draft')
 await expect.poll(()=>usage(page)).toMatchObject({used:1,reserved:0})
 expect(errors).toEqual([])
})

test('no-key chat and Fact Check use the real gateway and share one account balance',async({context,page})=>{
 const {errors,rows}=await fixture(context,page)
 await page.goto('settings')
 await expect(page.getByRole('combobox',{name:'AI service'})).toHaveCount(0)
 await page.getByRole('button',{name:'Configure',exact:true}).click()
 await expect(page.getByRole('combobox',{name:'AI service'})).toContainText('Built-in AI')
 await page.getByRole('button',{name:'Close AI configuration',exact:true}).last().click()
 await expect(page.getByRole('region',{name:'AI',exact:true})).toContainText('65 of 65')
 await page.goto(`set/${setId}?mode=chat`)
 await page.locator('#chat-input').fill('What is water?')
 await page.getByRole('region',{name:'Chat',exact:true}).getByRole('button',{name:'Send message',exact:true}).click()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 expect(await usage(page)).toMatchObject({used:1,remaining:64,reserved:0})
 await page.goto(`set/${setId}/edit`);await page.getByRole('button',{name:'Fact Check',exact:true}).click()
 await expect(page.getByText('No corrections suggested.',{exact:true})).toBeVisible()
 expect(await usage(page)).toMatchObject({used:2,remaining:63})
 expect(errors).toEqual([])
})
test('no-key generation and written Practice grading use the gateway',async({context,page})=>{
 const {errors,rows}=await fixture(context,page)
 await page.goto('create/generate')
 await page.locator('#gen-title').fill('Generated water fixture')
 await page.locator('input[type=file]').setInputFiles({name:'water.pdf',mimeType:'application/pdf',buffer:pdf()})
 await page.getByRole('button',{name:'Generate',exact:true}).click()
 await expect.poll(() => errors, { timeout: 2000 }).toEqual([])
 await expect(page.getByRole('heading',{name:'Generated water fixture',exact:true})).toBeVisible()
 expect(await usage(page)).toMatchObject({used:1})
 await page.goto(`set/${setId}-learn?seed=1`)
 await page.getByRole('button',{name:'Practice settings'}).click()
 for(const name of ['Multiple choice','True / false']) {
  const button=page.getByRole('button',{name,exact:true});if(await button.count() && await button.getAttribute('aria-pressed')==='true')await button.click()
 }
 const written=page.getByRole('button',{name:'Written',exact:true});if(await written.getAttribute('aria-pressed')==='false')await written.click()
 await page.getByRole('button',{name:/Restart practice/i}).click()
 await page.locator('#fullscreen-written-answer').fill('H2O')
 await page.getByRole('button',{name:'Check',exact:true}).click()
 await expect(page.getByText('Correct',{exact:true})).toBeVisible()
 expect(await usage(page)).toMatchObject({used:2})
 expect(errors).toEqual([])
})
test('monthly exhaustion and interrupted output have explicit UI states',async({context,page})=>{
 await fixture(context,page,'partial')
 await page.goto(`set/${setId}?mode=chat`)
 await page.locator('#chat-input').fill('Test interruption')
 await page.getByRole('region',{name:'Chat',exact:true}).getByRole('button',{name:'Send message',exact:true}).click()
 await expect(page.getByRole('dialog')).toBeVisible()
 await page.getByRole('dialog').getByRole('button',{name:'Close',exact:true}).last().click()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 expect(await usage(page)).toMatchObject({used:1})
 await fetch('http://127.0.0.1:3203/fixture?scenario=quota')
 await page.goto('settings')
 await expect(page.getByRole('region',{name:'AI',exact:true})).toContainText('Monthly allowance used')
 await page.goto(`set/${setId}?mode=chat`);await page.locator('#chat-input').fill('Another question')
 await page.getByRole('region',{name:'Chat',exact:true}).getByRole('button',{name:'Send message',exact:true}).click()
 await expect(page.getByRole('dialog')).toContainText('65 built-in AI actions')
})

test('AI settings keep configuration in a modal and persist an explicit mode switch on a phone',async({context,page})=>{
 const {rows,errors}=await fixture(context,page)
 await page.setViewportSize({width:390,height:844})
 await page.goto('settings')
 await expect(page.getByRole('region',{name:'AI',exact:true})).toContainText('Built-in AI')
 await expect(page.getByRole('button',{name:'Add model',exact:true})).toHaveCount(0)
 await expect(page.getByRole('combobox',{name:'AI service'})).toHaveCount(0)
 const configure=page.getByRole('button',{name:'Configure',exact:true})
 await configure.click()
 const modal=page.getByRole('dialog',{name:'Configure',exact:true})
 await expect(modal).toBeVisible()
 await modal.getByText('Other settings',{exact:true}).click()
 await expect(modal.getByText('Page chat button',{exact:true})).toBeVisible()
 await expect(modal.getByText('Adds AI questions to practice. For Built-in AI, choose Start AI practice in Practice settings to use one action.',{exact:true})).toBeVisible()
 await modal.getByRole('combobox',{name:'AI service'}).click(); await page.getByRole('option',{name:'My API keys',exact:true}).click()
 await expect(modal.getByRole('button',{name:'Add model',exact:true})).toBeVisible()
 await expect(modal.getByText('Page chat button',{exact:true})).toHaveCount(1)
 await expect(modal.getByText('Adds AI questions to practice. For Built-in AI, choose Start AI practice in Practice settings to use one action.',{exact:true})).toBeVisible()
 await expect.poll(()=>rows.get(`${owner}:preferences:app`)?.payload?.aiMode).toBe('byok')
 await page.keyboard.press('Escape')
 await expect(modal).toHaveCount(0)
 await expect(configure).toBeFocused()
 await expect(page.getByRole('region',{name:'AI',exact:true})).toContainText('My API keys')
 await page.reload()
 await expect(page.getByRole('region',{name:'AI',exact:true})).toContainText('My API keys')
 await configure.click()
 await modal.getByRole('combobox',{name:'AI service'}).click(); await page.getByRole('option',{name:'Built-in AI',exact:true}).click()
 await expect.poll(()=>rows.get(`${owner}:preferences:app`)?.payload?.aiMode).toBe('builtin')
 await page.keyboard.press('Escape')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true)
 expect(errors).toEqual([])
})

test('Hybrid Practice spends one built-in action only when explicitly started',async({context,page})=>{
 const {rows,errors}=await fixture(context,page)
 await page.goto('settings');await page.getByRole('button',{name:'Configure',exact:true}).click()
 const modal=page.getByRole('dialog',{name:'Configure',exact:true})
 await modal.getByText('Other settings',{exact:true}).click()
 const hybrid=modal.getByRole('region',{name:'Practice',exact:true})
 await hybrid.getByRole('switch').click()
 await expect.poll(()=>rows.get(`${owner}:preferences:app`)?.payload?.learnHybridEnabled).toBe(true)
 await modal.getByRole('combobox',{name:'AI service'}).click(); await page.getByRole('option',{name:'My API keys',exact:true}).click()
 await expect(hybrid.getByRole('switch')).toBeChecked()
 await modal.getByRole('combobox',{name:'AI service'}).click(); await page.getByRole('option',{name:'Built-in AI',exact:true}).click()
 await expect(hybrid.getByRole('switch')).toBeChecked()
 await expect.poll(()=>rows.get(`${owner}:preferences:app`)?.payload?.aiMode).toBe('builtin')
 await expect(modal.getByRole('combobox',{name:'AI service'})).toBeEnabled()
 await page.keyboard.press('Escape')
 await page.goto(`set/${setId}-learn?seed=1`)
 await expect(page.locator('.tracer-practice-card')).toBeVisible()
 expect(await usage(page)).toMatchObject({used:0,reserved:0})
 const settings=page.getByRole('button',{name:'Practice settings'})
 await settings.click()
 await page.getByRole('button',{name:'Restart practice',exact:true}).click()
 await expect(page.locator('.tracer-practice-card')).toBeVisible()
 expect(await usage(page)).toMatchObject({used:0,reserved:0})
 await settings.click()
 await page.getByRole('button',{name:'Start AI practice (1 action)',exact:true}).click()
 await expect(page.getByText('Water: H2O',{exact:false})).toBeVisible()
 await expect.poll(()=>usage(page)).toMatchObject({used:1,reserved:0})
 await page.goto(`set/${setId}?mode=learn`)
 await expect(page.getByText('Water: H2O',{exact:false})).toBeVisible()
 // The paired surface resumes the same run, without charging a second action.
 await expect.poll(()=>usage(page)).toMatchObject({used:1,reserved:0})
 expect(errors).toEqual([])
})

test('page and set chat reveal words after the gateway finishes', async ({context, page}) => {
 await fixture(context, page)
 await page.goto(`set/${setId}?mode=chat`)
 for (const floating of [false, true]) {
  if (floating) await page.getByRole('button', {name:'Chat with Tracer Assistant'}).click()
  const panel = floating ? page.getByRole('dialog', {name:'Chat',exact:true}) : page.getByRole('region', {name:'Chat',exact:true})
  await panel.locator('textarea').fill('Explain water')
  await panel.evaluate(el => {
    const observer = new MutationObserver(() => {
      if (el.textContent?.includes('Water ') && !el.textContent.includes('Water is H2O.')) el.setAttribute('data-partial','yes')
    })
    observer.observe(el, {subtree:true, childList:true, characterData:true})
  })
  await panel.getByRole('button',{name:'Send message',exact:true}).click()
  await expect(panel).toContainText('Water is H2O.')
  await expect(panel).toHaveAttribute('data-partial','yes')
 }
})

test('phone model picker and provider controls', async ({context,page}) => {
 await fixture(context,page)
 await page.setViewportSize({width:390,height:844})
 await page.goto('settings')
 await page.getByRole('button',{name:'Configure',exact:true}).click()
 const modal=page.getByRole('dialog',{name:'Configure',exact:true})
 await modal.getByRole('combobox',{name:'AI service'}).click()
 await page.getByRole('option',{name:'My API keys',exact:true}).click()
 await modal.getByRole('button',{name:'About AI models'}).click()
 await expect(page.getByText(/Tracer tries models in order/)).toBeVisible()
 await page.keyboard.press('Escape')
 await expect(modal.getByRole('combobox')).toHaveCSS('cursor','pointer')
 await modal.getByText('Manage providers',{exact:true}).click()
 await expect(modal.getByLabel('OpenAI Compatible Base URL')).toBeVisible()
 await expect(modal.getByLabel('OpenAI Compatible Model ID')).toBeVisible()
 await modal.getByRole('button',{name:'Add model',exact:true}).click()
 const picker=page.getByRole('dialog',{name:'Add AI model'})
 await expect(picker.getByText('GitHub Models')).toHaveCount(0)
 const search=picker.getByPlaceholder('Search for models...')
 await search.fill('helium')
 await expect(picker.getByText('Gemini Helium')).toBeVisible()
 await search.fill('terra')
 await picker.getByText('GPT-6.1 Terra',{exact:true}).click()
 await expect(modal.getByText('Primary',{exact:true})).toBeVisible()
 await expect(modal.getByRole('button',{name:'Remove',exact:true}).locator('svg')).toBeVisible()
 expect(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
})

test('local image OCR generates a set without personal keys', async ({context,page}) => {
 await fixture(context,page)
 await page.goto('create/generate')
 const image = await page.evaluate(() => {
   const canvas = document.createElement('canvas')
   canvas.width = 1100
   canvas.height = 320
   const ctx = canvas.getContext('2d')!
   ctx.fillStyle = 'white'
   ctx.fillRect(0,0,1100,320)
   ctx.fillStyle = 'black'
   ctx.font = '38px Arial'
   ctx.fillText('Water is made of hydrogen and oxygen.',50,110)
   ctx.fillText('Water freezes at zero degrees Celsius.',50,200)
   return canvas.toDataURL().split(',')[1]!
 })
 await page.locator('#gen-title').fill('Local OCR fixture')
 await page.locator('input[type=file]').setInputFiles({name:'notes.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')})
 await page.getByRole('button',{name:'Generate',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Local OCR fixture',exact:true})).toBeVisible({timeout:35000})
 expect(await usage(page)).toMatchObject({used:1})
})

test('spaced repetition leaves room for ratings and offers a way out of empty filters', async ({context,page}) => {
 await fixture(context,page)
 for(const width of [1440,390]) {
   await page.setViewportSize({width,height:844})
   await page.goto(`set/${setId}-flashcards`)
   await expect(page.getByRole('group',{name:'Spaced repetition'})).toBeVisible()
   const ratings=page.locator('.smart-review-rating')
   await expect(ratings).toBeVisible()
   expect(await ratings.evaluate(el=>innerHeight-el.getBoundingClientRect().bottom)).toBeGreaterThanOrEqual(24)
   await page.getByRole('button',{name:'Review now (0)'}).click()
   await expect(page.locator('.review-empty-art svg')).toBeVisible()
   await expect(page.getByText("You don't have any unknown concepts. Good job!")).toBeVisible()
   await page.getByRole('button',{name:'All terms',exact:true}).click()
   await expect(ratings).toBeVisible()
 }
})

test('optional vision transcription sends a rendered PDF page only to the selected model', async ({context,page}) => {
 await fixture(context,page,'recover','gemini:gemini-3.8-flash')
 await context.route('**/api/web/credentials',route=>route.fulfill({json:{gemini:true}}))
 let images=0
 let usedTranscript=false
 await context.route('**/api/web/ai', async route=>{
   const {url,body}=route.request().postDataJSON()
   const visual=body.includes('image/jpeg')
   if(visual && url.includes('gemini-3.8-flash')) images++
   if(!visual && body.includes('Transcribed water notes')) usedTranscript=true
   const text=visual?'Transcribed water notes about hydrogen and oxygen.':'```study_guide_md\n# Water\nWater is H2O.\n```\n\n```flashcards_tsv\nWater\tH2O\n```'
   await route.fulfill({json:{candidates:[{content:{role:'model',parts:[{text}]},finishReason:'STOP'}]}})
 })
 await page.goto('create/generate')
 await page.locator('#gen-title').fill('Vision fixture')
 await page.locator('input[type=file]').setInputFiles({name:'notes.pdf',mimeType:'application/pdf',buffer:pdf()})
 const vision=page.getByRole('checkbox',{name:/Read handwriting/})
 await expect(vision).not.toBeChecked()
 await vision.check()
 await page.getByRole('button',{name:'Generate',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Vision fixture',exact:true})).toBeVisible()
 expect(images).toBe(1)
 expect(usedTranscript).toBe(true)
})

test('fullscreen keeps the current chat and draft with a date-only history entry', async ({context,page}) => {
 const {errors} = await fixture(context,page)
 await page.goto(`set/${setId}?mode=chat`)
 const input = page.locator('#chat-input')
 await input.fill('Explain water')
 await input.press('Enter')
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await page.getByRole('button',{name:'New chat',exact:true}).click()
 await page.getByRole('button',{name:'History',exact:true}).click()
 const entry = page.locator('.chat-history-entry')
 await expect(entry).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 await entry.click()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await input.fill('Follow up')
 await page.getByRole('link',{name:'Fullscreen',exact:true}).click()
 await expect(page).toHaveURL(/-chat\?conversation=/)
 await expect(input).toHaveValue('Follow up')
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await page.locator('.study-fullscreen-header').getByRole('button',{name:'History',exact:true}).click()
 const history = page.getByRole('dialog',{name:'History'})
 await expect(history.locator('li')).toHaveCount(1)
 for (const dark of [false,true]) {
   await page.evaluate(value => document.documentElement.classList.toggle('dark',value), dark)
   await expect(history).toHaveCSS('--tracer-modal-line', /color-mix/)
   await expect(history.locator('.chat-history-entry')).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
 }
 await expect(history).toContainText('Explain water')
 await expect(history).not.toContainText(/Built-in water fixture|\d+:\d+/)
 await history.getByRole('button',{name:'Close',exact:true}).click()
 await page.getByRole('button',{name:'Back',exact:true}).click()
 await expect(page).toHaveURL(/mode=chat/)
 await expect(input).toHaveValue('Follow up')
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await page.getByRole('link',{name:'Fullscreen',exact:true}).click()
 await expect(page).toHaveURL(/-chat\?conversation=/)
 await expect(page.locator('.study-fullscreen-header')).toBeVisible()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 await page.reload()
 await expect(page.getByRole('log')).toContainText('Water is H2O.')
 expect(await usage(page)).toMatchObject({used:1})
 expect(errors).toEqual([])
})
