// Testes de jornada ponta a ponta em 390 (celular) e 1440 (desktop).
// Rodar: node --test testes/jornadas.test.mjs
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright';
import { iniciarServidor } from './helpers/servidor.mjs';

const CHECKOUT_CAKTO = 'https://pay.cakto.com.br/ij3ekbu_416993';
const REDES_EXTERNAS = /marianabovolon|googletagmanager|google-analytics|facebook|tiktok/;

const PERFIS = [
  {
    nome: '390 (celular)',
    contextOptions: { ...devices['iPhone 13'] },
  },
  {
    nome: '1440 (desktop)',
    contextOptions: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  },
];

let servidor;
let browser;

before(async () => {
  servidor = await iniciarServidor(0);
  browser = await chromium.launch();
});

after(async () => {
  if (browser) await browser.close();
  if (servidor) await servidor.fechar();
});

for (const perfil of PERFIS) {
  describe(`Jornadas — ${perfil.nome}`, () => {
    test('abrir página sem erros, rolar até o plano e clicar em "Comece agora" levando à Cakto', async () => {
      const ctx = await browser.newContext(perfil.contextOptions);
      const page = await ctx.newPage();
      const erros = [];
      let destinoCheckout = null;

      page.on('console', (m) => {
        if (m.type() !== 'error') return;
        const url = m.location()?.url || '';
        if (REDES_EXTERNAS.test(url) && m.text().includes('ERR_FAILED')) return;
        erros.push(`${m.text()}${url ? ` (${url})` : ''}`);
      });
      page.on('pageerror', (e) => erros.push(String(e)));

      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.route('https://pay.cakto.com.br/**', (route) => {
        destinoCheckout = route.request().url();
        return route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>Checkout Cakto</h1>' });
      });

      await page.goto(servidor.url, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);

      const ctaPlano = page.locator('#plano .plan__cta');
      await ctaPlano.scrollIntoViewIfNeeded();
      assert.equal(await ctaPlano.textContent(), 'Comece agora');
      assert.equal(await ctaPlano.getAttribute('href'), CHECKOUT_CAKTO);

      await Promise.all([
        page.waitForURL(CHECKOUT_CAKTO),
        ctaPlano.click(),
      ]);

      assert.equal(destinoCheckout, CHECKOUT_CAKTO);
      assert.equal(page.url(), CHECKOUT_CAKTO);
      assert.deepEqual(erros, [], `Erros no console: ${erros.join('; ')}`);

      await ctx.close();
    });

    test('trocar de aba de cardápio com clique e com setas do teclado', async () => {
      const ctx = await browser.newContext(perfil.contextOptions);
      const page = await ctx.newPage();
      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.goto(servidor.url, { waitUntil: 'networkidle' });

      const secao = page.locator('#cardapios');
      await secao.scrollIntoViewIfNeeded();

      // Estado inicial: aba 1 selecionada
      assert.equal(await page.locator('#t1').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#p1').isVisible(), true);
      assert.equal(await page.locator('#p2').isVisible(), false);

      // Troca por clique para Cardápio 2
      await page.locator('#t2').click();
      assert.equal(await page.locator('#t2').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#t1').getAttribute('aria-selected'), 'false');
      assert.equal(await page.locator('#p2').isVisible(), true);
      assert.equal(await page.locator('#p1').isVisible(), false);
      assert.ok(await page.locator('#p2').evaluate((el) => el.classList.contains('is-in')));

      // Troca por teclado: ArrowRight -> Cardápio 3
      await page.locator('#t2').focus();
      await page.keyboard.press('ArrowRight');
      assert.equal(await page.locator('#t3').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#p3').isVisible(), true);
      assert.equal(await page.evaluate(() => document.activeElement?.id), 't3');

      // ArrowLeft -> volta para Cardápio 2
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.locator('#t2').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#p2').isVisible(), true);

      // End -> Bônus saladas (#t10 / #p10)
      await page.keyboard.press('End');
      assert.equal(await page.locator('#t10').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#p10').isVisible(), true);

      // Home -> Cardápio 1 (#t1 / #p1)
      await page.keyboard.press('Home');
      assert.equal(await page.locator('#t1').getAttribute('aria-selected'), 'true');
      assert.equal(await page.locator('#p1').isVisible(), true);

      await ctx.close();
    });

    test('abrir e fechar uma dúvida no FAQ', async () => {
      const ctx = await browser.newContext(perfil.contextOptions);
      const page = await ctx.newPage();
      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.goto(servidor.url, { waitUntil: 'networkidle' });

      const primeira = page.locator('#duvidas .faq details').first();
      const summary = primeira.locator('summary');
      const resposta = primeira.locator('p');

      await primeira.scrollIntoViewIfNeeded();
      assert.equal(await primeira.evaluate((d) => d.open), false);

      await summary.click();
      await page.waitForTimeout(380);
      assert.equal(await primeira.evaluate((d) => d.open), true);
      assert.ok((await resposta.boundingBox()).height > 20, 'resposta do FAQ deveria estar visível e aberta');

      await summary.click();
      await page.waitForTimeout(380);
      assert.equal(await primeira.evaluate((d) => d.open), false);

      await ctx.close();
    });

    test('navegar o carrossel de depoimentos até o fim e validar fallback-print.svg', async () => {
      const ctx = await browser.newContext({ ...perfil.contextOptions, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.goto(servidor.url, { waitUntil: 'networkidle' });

      const secao = page.locator('section[aria-labelledby="pessoas"]');
      const badges = page.locator('#badges');
      const prevBtn = page.locator('.arrows button[data-dir="-1"]');
      const nextBtn = page.locator('.arrows button[data-dir="1"]');

      await secao.scrollIntoViewIfNeeded();
      await page.waitForTimeout(200);

      assert.equal(await prevBtn.isDisabled(), true, 'seta anterior deve iniciar desabilitada');
      assert.equal(await nextBtn.isDisabled(), false, 'seta próxima deve iniciar habilitada');

      let cliques = 0;
      while (!(await nextBtn.isDisabled()) && cliques < 20) {
        const antes = await badges.evaluate((el) => el.scrollLeft);
        await nextBtn.click();
        await page.waitForTimeout(120);
        const depois = await badges.evaluate((el) => el.scrollLeft);
        assert.ok(depois > antes, `scrollLeft deveria avançar no clique ${cliques + 1}`);
        cliques++;
      }

      assert.ok(cliques >= 1, 'carrossel deveria exigir ao menos 1 avanço');
      assert.equal(await nextBtn.isDisabled(), true, 'seta próxima deve desabilitar no fim');
      assert.equal(await prevBtn.isDisabled(), false, 'seta anterior deve habilitar após avançar');

      // Conferir que imagens de fallback dos crachás usam images/fallback-print.svg carregado
      const fallbacks = await page.evaluate(() =>
        Array.from(document.querySelectorAll('.badge__photo.is-fallback img.img-fallback__img')).map((img) => ({
          src: img.getAttribute('src'),
          ok: img.complete && img.naturalWidth > 0,
        }))
      );
      assert.equal(fallbacks.length, 8, 'todos os 8 crachás deveriam ter fallback ativo ao chegar ao fim');
      assert.ok(
        fallbacks.every((f) => f.src === 'images/fallback-print.svg' && f.ok),
        'todos os crachás deveriam carregar images/fallback-print.svg sem erro'
      );

      await ctx.close();
    });

    test('com "reduzir movimento" ligado, nenhum elemento visível fica com opacidade 0', async () => {
      const ctx = await browser.newContext({ ...perfil.contextOptions, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.goto(servidor.url, { waitUntil: 'networkidle' });

      const invisiveis = await page.evaluate(() => {
        const alvos = document.querySelectorAll(
          'header *, main section, main h2, main h3, main p, main .card, main .pile li, main .panel, main .world, main .tabs, main .tabpanel:not([hidden]), main .badge, main .quote, main .tile, main .plan, main .faq details, footer, footer *'
        );
        const problemas = [];
        for (const el of alvos) {
          if (el.closest('[hidden]') || el.closest('noscript') || el.closest('svg')) continue;
          if (el.tagName === 'P' && el.closest('details:not([open])')) continue;
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          if (parseFloat(style.opacity) === 0) {
            problemas.push(`${el.tagName}.${el.className}`);
          }
        }
        return problemas;
      });

      assert.deepEqual(invisiveis, [], `Elementos com opacidade 0 em reduced-motion: ${invisiveis.join(', ')}`);
      await ctx.close();
    });

    test('sem JavaScript, nenhum conteúdo fica escondido e o painel inicial mantém contraste', async () => {
      const ctx = await browser.newContext({ ...perfil.contextOptions, javaScriptEnabled: false });
      const page = await ctx.newPage();
      await page.route(REDES_EXTERNAS, (route) => route.abort());
      await page.goto(servidor.url, { waitUntil: 'networkidle' });

      const estado = await page.evaluate(() => {
        const temJs = document.documentElement.classList.contains('js');
        const alvos = document.querySelectorAll(
          '.hero h1 .h1-line, .hero__badge, .hero__sub, .hero__cta, .hero__checks, .cards .card, .pile li, .panel, .world, .tabs, .badge, .quote, .tile, .plan, .faq details, .footer__mark span, .arch'
        );
        const escondidos = [];
        for (const el of alvos) {
          const style = getComputedStyle(el);
          if (parseFloat(style.opacity) === 0) escondidos.push(`opacity:0 em ${el.tagName}.${el.className}`);
          if (style.clipPath && style.clipPath.includes('100%')) escondidos.push(`clipPath em ${el.tagName}.${el.className}`);
        }
        const p1 = getComputedStyle(document.getElementById('p1'));
        return { temJs, escondidos, p1Bg: p1.backgroundColor, p1Color: p1.color };
      });

      assert.equal(estado.temJs, false, '<html> não deve receber classe js quando JS está desligado');
      assert.deepEqual(estado.escondidos, [], `Conteúdo escondido sem JS: ${estado.escondidos.join(', ')}`);
      assert.equal(estado.p1Bg, 'rgb(240, 84, 143)', '#p1 precisa manter fundo rosa (--pink) sem JS');
      assert.equal(estado.p1Color, 'rgb(255, 255, 255)', '#p1 precisa manter texto branco sem JS');

      await ctx.close();
    });
  });
}
