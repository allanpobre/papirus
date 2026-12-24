// Desenha public/imagem-do-link.jpg e public/imagem-da-mesa.jpg (1200×630): o que aparece quando alguém manda o link do
// Papirus, ou o convite para a mesa, numa conversa.
// Uso: node scripts/imagem-do-link.mjs   (servidor de pé em localhost:5179; PW_CHROMIUM_PATH aponta para um Chromium instalado)
import { statSync } from 'node:fs'
import { chromium } from '@playwright/test'

const navegador = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {})
const page = await navegador.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' })
await page.goto('http://localhost:5179/')
await page.locator('h1').waitFor()
await page.evaluate(async () => {
  const { OZ_MAP } = await import('/src/model/sampleOzMap.ts')
  document.body.innerHTML = `
  <style>
    body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #0f1522; }
    .c { position: relative; width: 1200px; height: 630px; overflow: hidden; background: radial-gradient(900px 620px at 0 0, #35548f, #172036 55%, #0f1522); color: #f4efe4; font-family: 'Instrument Sans Variable', sans-serif; }
    .map { position: absolute; right: -190px; top: 52px; width: 720px; transform: rotate(4deg); border: 10px solid #f7ead2; border-radius: 10px; box-shadow: 0 30px 60px rgb(0 0 0 / .5); }
    .fade { position: absolute; inset: 0; background: linear-gradient(90deg, #1c2a49 40%, transparent 58%); }
    .t { position: absolute; left: 70px; top: 0; bottom: 0; width: 640px; display: flex; flex-direction: column; justify-content: center; }
    .b { display: flex; align-items: center; gap: 20px; font: 400 50px 'Young Serif', serif; color: #f2c14e; }
    h1 { margin: 34px 0 26px; font: 400 68px/1.14 'Young Serif', serif; letter-spacing: -.01em; }
    p { margin: 0; font-size: 31px; line-height: 1.35; color: #dbe0ea; }
  </style>
  <div class="c">
    <img class="map" src="${OZ_MAP}" alt="">
    <div class="fade"></div>
    <div class="t">
      <div class="b"><svg width="66" height="66" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#f2c14e"/><rect x="10" y="9" width="12" height="15" fill="#172036"/><rect x="7.5" y="6.5" width="17" height="4.6" rx="2.3" fill="#172036" stroke="#f2c14e" stroke-width="1.1"/><rect x="7.5" y="21.2" width="17" height="4.6" rx="2.3" fill="#172036" stroke="#f2c14e" stroke-width="1.1"/><path d="M12.5 14.4h7M12.5 17.6h5" stroke="#f2c14e" stroke-width="1.5" stroke-linecap="round"/></svg>Papirus</div>
      <h1>Escreva o livro.<br>Crie o mundo.<br>Jogue na mesa.</h1>
      <p>Tudo no mesmo caderno.<br>Grátis e em português.</p>
    </div>
  </div>`
  await document.fonts.ready
  await document.querySelector('.map').decode()
})
await page.waitForTimeout(400)
await page.screenshot({ path: 'public/imagem-do-link.jpg', type: 'jpeg', quality: 86 })

await page.evaluate(() => {
  document.querySelector('h1').innerHTML = 'A mesa está<br>te chamando.'
  document.querySelector('p').innerHTML = 'Escolha o seu personagem<br>e jogue pelo celular.'
  // O d20 de frente: seis pontas, a face do 20 no meio e as vizinhas em volta.
  const v = ['300,20 542,160 542,440 300,580 58,440 58,160', '300,150 438,390 162,390']
  const linhas = ['300,20 300,150', '58,160 300,150', '542,160 300,150', '58,160 162,390', '542,160 438,390', '58,440 162,390', '542,440 438,390', '300,580 162,390', '300,580 438,390']
  document.querySelector('.map').outerHTML = `<svg style="position:absolute;right:40px;top:35px;transform:rotate(8deg);filter:drop-shadow(0 26px 40px rgb(0 0 0 / .5))" width="540" height="560" viewBox="40 0 520 600">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffdc85"/><stop offset="1" stop-color="#d99a2b"/></linearGradient></defs>
    <polygon points="${v[0]}" fill="url(#g)" stroke="#fbe7b2" stroke-width="8" stroke-linejoin="round"/>
    <polygon points="${v[1]}" fill="#ffe7a8"/>
    ${linhas.map((l) => `<polyline points="${l}" fill="none" stroke="#8a5c12" stroke-width="5"/>`).join('')}
    <polygon points="${v[1]}" fill="none" stroke="#8a5c12" stroke-width="5" stroke-linejoin="round"/>
    <text x="300" y="352" text-anchor="middle" font-family="Young Serif" font-size="104" fill="#172036">20</text></svg>`
  document.querySelector('.fade').remove()
})
await page.waitForTimeout(200)
await page.screenshot({ path: 'public/imagem-da-mesa.jpg', type: 'jpeg', quality: 86 })
await navegador.close()
// Acima de uns 300 KB, algumas conversas mostram o link sem a imagem.
for (const f of ['public/imagem-do-link.jpg', 'public/imagem-da-mesa.jpg']) console.log(`${f}: ${Math.round(statSync(f).size / 1024)} KB`)
