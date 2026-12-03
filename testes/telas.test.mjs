// Testes visuais por seção contra contrato/prints/ (imagens remotas bloqueadas, reduced-motion ativo).
// Rodar: node --test testes/telas.test.mjs
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright';
import { iniciarServidor } from './helpers/servidor.mjs';
import { compararPng } from './helpers/png-diff.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PRINTS_DIR = path.join(ROOT, 'contrato', 'prints');
const REDES_EXTERNAS = /marianabovolon|googletagmanager|google-analytics|facebook|tiktok/;

const SECOES = [
  ['01-topo', 'header#topo'],
  ['02-manifesto', 'main > section.manifesto'],
  ['03-clube', '#clube'],
  ['04-good', 'section.good'],
  ['05-paper', 'section[aria-labelledby="quem"]'],
  ['06-marquee', 'div.marquee'],
  ['07-paper', 'section[aria-labelledby="vantagens"]'],
  ['08-cardapios', '#cardapios'],
  ['09-band', 'section[aria-labelledby="pessoas"]'],
  ['10-paper', 'section[aria-labelledby="paraquem"]'],
  ['11-paper', 'section[aria-labelledby="economia"]'],
  ['12-bonus', '#bonus'],
  ['13-plano', '#plano'],
  ['14-paper', 'section[aria-labelledby="economizando"]'],
  ['15-duvidas', '#duvidas'],
  ['16-footer', 'footer.footer'],
];

// Bases atualizadas na passada 3 apenas onde os Relatórios 1 e 3 explicam a mudança real.
const BASES_ATUALIZADAS = new Set([
  '1440-07-paper.png',
  '390-07-paper.png',
  '390-04-good.png',
  '390-08-cardapios.png',
  '1440-09-band.png',
  '390-09-band.png',
  '1440-12-bonus.png',
  '390-12-bonus.png',
]);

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

function toleranciaPara(nomeArquivo, largura) {
  if (BASES_ATUALIZADAS.has(nomeArquivo)) {
    return { maxDiffPct: 0.5, maxHeightDiff: 0 };
  }
  const ehMarquee = nomeArquivo.includes('06-marquee');
  if (largura === '1440') {
    return { maxDiffPct: ehMarquee ? 5.0 : 2.5, maxHeightDiff: 1 };
  }
  return { maxDiffPct: ehMarquee ? 9.0 : 4.5, maxHeightDiff: 3 };
}

describe('Telas — comparação por seção contra contrato/prints/', () => {
  test('desktop 1440 px: 16 seções + estados (aba cardápio 2 e FAQ aberta)', async () => {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.route(REDES_EXTERNAS, (route) => route.abort());
    await page.goto(servidor.url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    for (const [slug, seletor] of SECOES) {
      const arquivo = `1440-${slug}.png`;
      const base = fs.readFileSync(path.join(PRINTS_DIR, arquivo));
      const loc = page.locator(seletor);
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(80);
      const atual = await loc.screenshot();
      const { maxDiffPct, maxHeightDiff } = toleranciaPara(arquivo, '1440');
      const res = compararPng(base, atual, { channelTol: 20, maxHeightDiff });

      assert.equal(
        res.sizeMismatch,
        false,
        `${arquivo}: dimensões divergiram (base ${res.baseSize} × atual ${res.atualSize})`
      );
      assert.ok(
        res.diffPct <= maxDiffPct,
        `${arquivo}: diferença visual ${res.diffPct}% excedeu limite de ${maxDiffPct}%`
      );
    }

    // Estado: Aba Cardápio 2 ativa
    await page.locator('#t2').click();
    await page.waitForTimeout(80);
    const shotAba2 = await page.locator('#cardapios').screenshot();
    const resAba2 = compararPng(
      fs.readFileSync(path.join(PRINTS_DIR, '1440-estado-aba-cardapio-2.png')),
      shotAba2,
      { channelTol: 20, maxHeightDiff: 1 }
    );
    assert.equal(resAba2.sizeMismatch, false, `1440-estado-aba-cardapio-2: tamanho divergiu`);
    assert.ok(resAba2.diffPct <= 2.5, `1440-estado-aba-cardapio-2: diff ${resAba2.diffPct}% > 2.5%`);

    // Estado: FAQ 1ª pergunta aberta
    await page.locator('#duvidas .faq details summary').first().click();
    await page.waitForTimeout(120);
    const shotFaq = await page.locator('#duvidas').screenshot();
    const resFaq = compararPng(
      fs.readFileSync(path.join(PRINTS_DIR, '1440-estado-faq-aberta.png')),
      shotFaq,
      { channelTol: 20, maxHeightDiff: 1 }
    );
    assert.equal(resFaq.sizeMismatch, false, `1440-estado-faq-aberta: tamanho divergiu`);
    assert.ok(resFaq.diffPct <= 2.5, `1440-estado-faq-aberta: diff ${resFaq.diffPct}% > 2.5%`);

    await ctx.close();
  });

  test('celular 390 px: 16 seções', async () => {
    const ctx = await browser.newContext({
      ...devices['iPhone 13'],
      reducedMotion: 'reduce',
    });
    const page = await ctx.newPage();
    await page.route(REDES_EXTERNAS, (route) => route.abort());
    await page.goto(servidor.url, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);

    for (const [slug, seletor] of SECOES) {
      const arquivo = `390-${slug}.png`;
      const base = fs.readFileSync(path.join(PRINTS_DIR, arquivo));
      const loc = page.locator(seletor);
      await loc.scrollIntoViewIfNeeded();
      await page.waitForTimeout(80);
      const atual = await loc.screenshot();
      const { maxDiffPct, maxHeightDiff } = toleranciaPara(arquivo, '390');
      const res = compararPng(base, atual, { channelTol: 20, maxHeightDiff });

      assert.equal(
        res.sizeMismatch,
        false,
        `${arquivo}: dimensões divergiram (base ${res.baseSize} × atual ${res.atualSize})`
      );
      assert.ok(
        res.diffPct <= maxDiffPct,
        `${arquivo}: diferença visual ${res.diffPct}% excedeu limite de ${maxDiffPct}%`
      );
    }

    await ctx.close();
  });
});
