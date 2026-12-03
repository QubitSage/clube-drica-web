// Testes de regra do contrato (etapa 5) e unidade dos módulos JS (passada 3).
// Rodar: node --test testes/regras.test.mjs
// Travam o que não pode mudar: checkout, preços, plano, cardápios, dúvidas, pixels, ordem das seções,
// assets finais e lógica pura extraída na passada 2.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const rootUrl = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', rootUrl), 'utf8');
const html404 = readFileSync(new URL('404.html', rootUrl), 'utf8');
const texto = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function carregarModuloJs(relPath) {
  const code = readFileSync(new URL(relPath, rootUrl), 'utf8');
  const sandbox = { globalThis: {} };
  vm.runInNewContext(code, sandbox, { filename: relPath });
  return sandbox.globalThis.ClubeDrica;
}

test('todos os botões de compra vão para o mesmo checkout Cakto', () => {
  const links = html.match(/https:\/\/pay\.cakto\.com\.br\/[a-z0-9_]+/g) || [];
  assert.equal(links.length, 8);
  assert.deepEqual([...new Set(links)], ['https://pay.cakto.com.br/ij3ekbu_416993']);
});

test('preços do Plano Gold', () => {
  assert.match(texto, /De R\$ 97,00 por apenas/);
  assert.match(texto, /4x de R\$ 5,77/);
  assert.match(texto, /ou R\$ 19,60 à vista/);
  assert.match(texto, /Garantia incondicional de 7 dias/);
});

test('Plano Gold tem os 10 itens', () => {
  const plano = html.slice(html.indexOf('id="plano"'));
  const ul = plano.match(/<ul class="plan__rows">([\s\S]*?)<\/ul>/);
  assert.ok(ul, 'lista do plano não encontrada');
  assert.equal((ul[1].match(/<li>/g) || []).length, 10);
});

test('10 abas de cardápio (8 cardápios + 2 bônus)', () => {
  assert.equal((html.match(/role="tab"/g) || []).length, 10);
  assert.equal((html.match(/role="tabpanel"/g) || []).length, 10);
});

test('7 dúvidas no FAQ', () => {
  assert.equal((html.match(/<details/g) || []).length, 7);
});

test('pixels e analytics continuam no head (IDs a confirmar com o cliente, não remover)', () => {
  for (const id of ['G-Y64D7ERVPM', 'AW-16875532386', 'GTM-PQL5GGF', '2999795973667393', 'D21CC1RC77U0KS93QQKG']) {
    assert.ok(html.includes(id), `faltou ${id}`);
  }
});

test('ordem das seções', () => {
  const ordem = ['topo', 'clube', 'quem', 'vantagens', 'cardapios', 'pessoas', 'paraquem', 'economia', 'bonus', 'plano', 'duvidas'];
  const pos = ordem.map(id => html.indexOf(`id="${id}"`));
  pos.forEach((p, i) => assert.ok(p > -1, `seção #${ordem[i]} sumiu`));
  assert.deepEqual([...pos].sort((a, b) => a - b), pos);
});

test('frases-chave da oferta', () => {
  assert.ok(html.includes('aria-label="Transforme a sua alimentação"'), 'título do hero mudou');
  for (const f of ['cozinhando apenas', 'Quem é Adriana Silveira', 'Economize mais de R$ 1000', 'Plano Gold']) {
    assert.ok(texto.includes(f), `faltou "${f}"`);
  }
});

test('links legais e contato', () => {
  assert.ok(html.includes('mailto:adrianasilveira@hotmail.com'));
  assert.equal((html.match(/docs\.google\.com\/document\/d\//g) || []).length, 2);
});

test('fontes servidas do repositório', () => {
  for (const f of ['archivo-latin.woff2', 'urbanist-latin.woff2', 'bagel-wordmark.woff2']) assert.ok(html.includes(f));
});

// --- Regras de assets finais (passada 3) ---

test('ícones novos ligados, green-energy removido e OG ≤ 200 KB', () => {
  assert.ok(!html.includes('green-energy'), 'index.html ainda referencia green-energy');
  assert.ok(!html404.includes('green-energy'), '404.html ainda referencia green-energy');
  assert.ok(!existsSync(new URL('images/green-energy-150x150.png', rootUrl)));
  assert.ok(!existsSync(new URL('images/green-energy-300x300.png', rootUrl)));

  for (const asset of [
    'images/favicon.svg',
    'images/favicon-32.png',
    'images/apple-touch-icon.png',
    'images/icon-192.png',
    'images/icon-512.png',
    'images/fallback-print.svg',
    'images/og-clube-drica.jpg',
  ]) {
    assert.ok(existsSync(new URL(asset, rootUrl)), `faltou asset ${asset}`);
  }

  for (const icon of ['images/favicon.svg', 'images/favicon-32.png', 'images/apple-touch-icon.png']) {
    assert.ok(html.includes(icon), `index.html não referencia ${icon}`);
    assert.ok(html404.includes(icon), `404.html não referencia ${icon}`);
  }

  assert.ok(html.includes('property="og:image" content="https://www.biofocobr.com/images/og-clube-drica.jpg"'));
  assert.ok(html.includes('name="twitter:image" content="https://www.biofocobr.com/images/og-clube-drica.jpg"'));

  const ogSize = statSync(new URL('images/og-clube-drica.jpg', rootUrl)).size;
  assert.ok(ogSize > 0 && ogSize <= 200 * 1024, `og-clube-drica.jpg excedeu 200 KB (${ogSize} B)`);
});

test('página 404 existe sem pixels de anúncio', () => {
  assert.ok(html404.includes('Página não'));
  assert.ok(html404.includes('Voltar para o início'));
  assert.ok(!html404.includes('<script'), '404.html não deve conter scripts de anúncio');
});

// --- Unidade dos módulos JS extraídos na passada 2 ---

test('unidade: counters.js formata "20.000", "1000" e "10" e limita progresso em [0, 1]', () => {
  const { formatCounterValue, computeCounterProgress } = carregarModuloJs('assets/js/counters.js');
  assert.equal(formatCounterValue(20000, 20000), '20.000');
  assert.equal(formatCounterValue(20000, 12345.6), '12.346');
  assert.equal(formatCounterValue(1000, 1000), '1000');
  assert.equal(formatCounterValue(10, 9.6), '10');
  assert.equal(computeCounterProgress(90, 100, 1100), 0);
  assert.equal(computeCounterProgress(650, 100, 1100), 0.5);
  assert.equal(computeCounterProgress(5000, 100, 1100), 1);
});

test('unidade: tabs.js calcula navegação por teclado (ArrowRight, ArrowLeft, Home, End)', () => {
  const { getNextTabIndex } = carregarModuloJs('assets/js/tabs.js');
  assert.equal(getNextTabIndex('ArrowRight', 0, 10), 1);
  assert.equal(getNextTabIndex('ArrowRight', 9, 10), 0);
  assert.equal(getNextTabIndex('ArrowLeft', 0, 10), 9);
  assert.equal(getNextTabIndex('ArrowLeft', 4, 10), 3);
  assert.equal(getNextTabIndex('Home', 6, 10), 0);
  assert.equal(getNextTabIndex('End', 1, 10), 9);
  assert.equal(getNextTabIndex('Enter', 2, 10), -1);
});

test('unidade: carousel.js calcula estado disabled das setas no início, meio, fim e sem overflow', () => {
  const { getCarouselArrowState } = carregarModuloJs('assets/js/carousel.js');
  assert.deepEqual({ ...getCarouselArrowState(0, 1000, 2200) }, { prevDisabled: true, nextDisabled: false });
  assert.deepEqual({ ...getCarouselArrowState(500, 1000, 2200) }, { prevDisabled: false, nextDisabled: false });
  assert.deepEqual({ ...getCarouselArrowState(1199, 1000, 2200) }, { prevDisabled: false, nextDisabled: true });
  assert.deepEqual({ ...getCarouselArrowState(0, 1000, 1000) }, { prevDisabled: true, nextDisabled: true });
});

test('unidade: media-fallback.js usa images/fallback-print.svg nos crachás e resolve título do fallback', () => {
  const { BADGE_FALLBACK_SRC, resolveFallbackTitle } = carregarModuloJs('assets/js/media-fallback.js');
  assert.equal(BADGE_FALLBACK_SRC, 'images/fallback-print.svg');
  assert.equal(resolveFallbackTitle('  E-book Air Fryer  ', 'Capa'), 'E-book Air Fryer');
  assert.equal(resolveFallbackTitle('', 'Saladas para a semana'), 'Saladas para a semana');
  assert.equal(resolveFallbackTitle(null, undefined), '');
});
