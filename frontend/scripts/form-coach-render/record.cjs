// node record.cjs <out dir> "<exercise name>" ...: plays each exercise's form coach in the dev server (port 5199) and
// writes <id>.glb (the lifter, kit and one rep of animation) and <id>.json (effort, breath, cables, hands per frame).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright')
const fs = require('fs'), path = require('path')
const [out, ...names] = process.argv.slice(2)
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await b.newPage({ viewport: { width: 600, height: 900 } })
  page.on('pageerror', e => console.log('pageerror', e.message))
  await page.route('**/form-coach/*.mp4', r => r.abort()) // an existing render must fall back to the live figure, which is what we record
  await page.goto('http://localhost:5199/#/library'); await page.getByText('Continue without account').click()
  for (const name of names) {
    await page.goto('http://localhost:5199/#/library'); await page.waitForTimeout(800)
    await page.fill('input[placeholder="Search…"]', name); await page.waitForTimeout(600)
    await page.locator('button', { hasText: new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first().click()
    await page.evaluate(() => { delete window.__formCoach })
    await page.locator('button', { hasText: /^Form coach/ }).first().click()
    await page.waitForFunction(() => window.__formCoach, null, { timeout: 30000 })
    await page.click('button[aria-label=Pause]')
    await page.addScriptTag({ type: 'module', url: '/scripts/form-coach-render/record-page.ts' }); await page.waitForFunction(() => window.__record)
    const r = await page.evaluate(() => window.__record(24))
    fs.mkdirSync(out, { recursive: true })
    fs.writeFileSync(path.join(out, r.meta.id + '.glb'), Buffer.from(r.glb, 'base64'))
    fs.writeFileSync(path.join(out, r.meta.id + '.json'), JSON.stringify(r.meta))
    console.log(name, r.meta.id, r.meta.frames, 'frames', Math.round(r.glb.length * 0.75 / 1024), 'KiB')
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape')
  }
  await b.close()
})()
