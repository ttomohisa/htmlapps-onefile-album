// After building, run with Playwright installed: node scripts/verify-ux.cjs [html] [chromium|webkit|firefox] [1360,390] [ja-JP]
'use strict'
const fs = require('node:fs'), path=require('node:path'), {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const { chromium, webkit, firefox }=require('playwright')
async function run(check, options) {
  const [,,html='dist/index.html',engine='chromium',sizes='1360,390',locale='ja-JP']=process.argv
  const browser=await ({chromium,webkit,firefox})[engine].launch()
  let bad=0
  for(const width of sizes.split(',').map(Number)){
    const mobile=width<=480
    const ctx=await browser.newContext({locale,viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile&&engine!=='firefox',acceptDownloads:true, ...options})
    const p=await ctx.newPage()
    p.setDefaultTimeout(6000)
    const $=s=>typeof s==='string'?p.locator(s):s
    const tap=async s=>mobile?await $(s).tap():await $(s).click()
    const errors=[]
    p.on('pageerror',err=>errors.push(err.message))
    const pause=(ms=310)=>p.waitForTimeout(ms)
    const pointer=async(x,y)=>mobile?await p.touchscreen.tap(x,y):await p.mouse.click(x,y)
    const checkHit=async(s,x=0.5,y=0.5)=> {
      const hit=await $(s).evaluate((el,[x,y])=>{
        const r=el.getBoundingClientRect(),px=r.left+x*r.width,py=r.top+y*r.height
        const at=document.elementFromPoint(px,py)
        return {ok:el.contains(at),name:el.getAttribute('aria-label')||el.id,hit:(at?.closest('button,.node-card')||at)?.getAttribute('aria-label')||at?.id||at?.tagName,x:px,y:py}
      },[x,y])
      assert(hit.ok,JSON.stringify(hit))
      return hit
    }
    try{
      await p.goto(pathToFileURL(path.resolve(html)).href,{timeout:30000})
      await pause(560)
      await check({$,p,width,mobile,tap,pointer,pause,checkHit,locale,assert,fs,path,pathToFileURL,ctx})
      assert.deepEqual(errors,[])
      console.log('PASS',engine,width,locale)
    }catch(e){
      console.error('FAIL',engine,width,locale,e.stack?.slice(0,830),...errors.slice(-2))
      bad++
    }finally{await ctx.close()}
  }
  await browser.close()
  if(bad) process.exitCode=1
}

run(async({p,$,tap,pause,mobile,locale,assert,fs,path,pathToFileURL,ctx})=>{
  const image=async()=>Buffer.from(await p.evaluate(()=>{
    const c=document.createElement('canvas');c.width=120;c.height=80
    const ctx=c.getContext('2d');ctx.fillStyle='purple';ctx.fillRect(10,10,80,40)
    return c.toDataURL('image/png').split(',')[1]
  }),'base64')
  const png=(name,buffer)=>({name,mimeType:'image/png',buffer})
  const good=png('valid.png',await image())
  const bad=png('broken.png',Buffer.from('damaged image'))
  await $('#fileInput').setInputFiles([png('zero.png',Buffer.alloc(0)),bad,good])
  await pause(1460)
  const message=$('#appConfirmDialog')
  assert(await message.isVisible(),'User can review failed images before continuing')
  const startsInJapanese=locale.toLowerCase().startsWith('ja')
  assert.equal(await $('#appConfirmClose').getAttribute('aria-label'),startsInJapanese?'閉じる':'Close')
  const errors=await message.innerText()
  for(const name of ['zero.png','broken.png'])assert(errors.includes(name),errors)
  await tap('#appConfirmOk')
  await pause(710)
  await tap('#goArrangeButton')
  await pause()
  const checkLanguage=async ja=>{
    assert.equal(await $('html').getAttribute('lang'),ja?'ja':'en')
    assert.equal(await $('#journeyNav').getAttribute('aria-label'),ja?'作成の流れ':'Album creation steps')
    assert.equal(await $('#autoSortSelect').getAttribute('aria-label'),ja?'自動並び替え':'Sort automatically')
  }
  await checkLanguage(startsInJapanese)
  await tap('#languageButton')
  await checkLanguage(!startsInJapanese)
  if(!mobile){
    for(let i=0;i<6;i++){
      await p.keyboard.press('Tab')
      await pause(200)
      const result=await p.evaluate(()=>{
        const e=document.activeElement,r=e.getBoundingClientRect()
        const y=r.top+3
        return {name:e.id||e.textContent.trim(),ok:e.contains(document.elementFromPoint(r.x+r.width/2,y))}
      })
      assert(result.ok,result.name)
    }
  }
  await tap(mobile?'button[data-mobile-tab="export"]':'button[data-journey-target="export"]')
  await pause()
  const file=p.waitForEvent('download',{timeout:18000})
  await tap('#exportButton')
  const download=await file
  const tmp=path.join(require('os').tmpdir(),'album-'+require('crypto').randomUUID()+'.html')
  try{
    await download.saveAs(tmp)
    const data=fs.readFileSync(tmp,'utf8')
    assert(!data.includes('broken.png')&&!data.includes('zero.png'))
    assert(data.includes(good.buffer.toString('base64')))
    const album=await ctx.newPage()
    await album.goto(pathToFileURL(tmp).href)
    await album.waitForFunction(()=>[...document.images].some(img=>img.naturalWidth>0),null,{timeout:7000})
    await album.close()
  }finally{fs.rmSync(tmp,{force:true})}
})
