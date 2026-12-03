# Relatório — Passada 1 (Clube Drica)

- **Branch base:** `gemini/entrada` (`91360f2`)
- **Branch entregue:** `gemini/passada-1`
- **Validação final:**
  - `node --test testes/regras.test.mjs`: **10/10 verdes** (`0` falhas).
  - `ferramentas/cacar.mjs` em `http://127.0.0.1:8080` (`1440x900`, `1366x768`, `390`):
    - `1440x900`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · CLS 0 · erros 0`
    - `1366x768`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · CLS 0 · erros 0`
    - `390`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 7 · variantes de botão 6 · quase alinhados 0 · CLS 0 · erros 0`
  - Teste com domínio `marianabovolon.com.br` bloqueado (`page.route(/marianabovolon/, r => r.abort())`) em 1440 e 390: **16/16 imagens externas convertidas em fallback visual**, **0 imagens quebradas visíveis**, **CLS 0**, **0 erros no console** (exceto o bloqueio simulado do domínio externo).
  - Auditoria interativa em 1440 (com CPU 4× mais lenta via CDP `Emulation.setCPUThrottlingRate`) e 390: **0 erros**, todos os estados (parallax, abas mouse/teclado, setas do carrossel, contadores, FAQ, pílulas, cartões) validados.

---

## 1. Tarefas implementadas (Seção 3 — em ordem)

| # | Tarefa | Commit | Critério cumprido | Evidência (print) |
|---|---|---|---|---|
| 1 | **Fallback para imagens externas quebradas** (`marianabovolon.com.br`) em `#vantagens`, `#cardapios` (abas bônus `#p9`/`#p10`), `#pessoas` (`.badge`) e `#bonus` | `dbf7183` | Com `/marianabovolon/` abortado via Playwright em 1440 e 390: 16/16 imagens exibem substituto no estilo da marca (bloco rosa do mesmo tamanho nos crachás `.badge` enquanto `images/fallback-print.svg` não nasce na passada 3; bloco na cor do cartão com o título já existente nas capas, vantagens e módulos bônus), 0 imagens quebradas visíveis, CLS = `0`, URLs originais e textos intocados. Listener em fase de captura no `<head>` garante que falhas precoces (antes do script final) não se percam. | Antes: `../contrato/prints/1440-07-paper.png`, `../contrato/prints/1440-09-band.png`, `../contrato/prints/1440-12-bonus.png`<br>Depois: `prints-passada-1/depois-1440-t1-vantagens.png`, `prints-passada-1/depois-1440-t1-cardapios-t9.png`, `prints-passada-1/depois-1440-t1-pessoas.png`, `prints-passada-1/depois-1440-t1-bonus.png`, `prints-passada-1/depois-390-t1-vantagens.png`, `prints-passada-1/depois-390-t1-cardapios-t9.png`, `prints-passada-1/depois-390-t1-pessoas.png`, `prints-passada-1/depois-390-t1-bonus.png` |
| 2 | **Metatags de compartilhamento** (`og:*` e `twitter:card`) em `index.html` | `67035f7` | Adicionadas `og:type=website`, `og:locale=pt_BR`, `og:url=https://www.biofocobr.com/` (domínio do `CNAME`), `og:title`, `og:description`, `og:image=https://www.biofocobr.com/images/og-clube-drica.jpg`, `twitter:card=summary_large_image` (+ `twitter:title`, `twitter:description`, `twitter:image`). `<title>` e `<meta name="description">` originais mantidos intactos e validados por inspeção do HTML. | Inspeção do `<head>` de `index.html` (linhas 7–18) e 10/10 testes de regra verdes. |
| 3 | **Página `404.html`** na raiz | `261970f` | Criada `404.html` usando os mesmos tokens de `contrato/tokens.md`, fontes locais do repo (`Archivo`, `Urbanist`, `Bagel Fat One`), wordmark "Drica", título "Página não encontrada" em Archivo 900 e botão rosa "Voltar para o início" apontando para `/`, sem nenhum pixel de anúncio (`0` `<script>`). Validada em 1440 e 390 com `0` erros no console, 3 fontes carregadas, sem rolagem horizontal e navegação confirmada para `/`. | `prints-passada-1/depois-1440-t3-404.png`, `prints-passada-1/depois-390-t3-404.png` |
| 4 | **Caça de bugs com detectores e auditoria de usuária** (1440, 1366, 390 e CPU 4× mais lenta) | `a5b26fa` … `1b5be64` | Rodado `ferramentas/cacar.mjs` em `http://127.0.0.1:8080`, auditados todos os achados da linha de base e fluxos interativos; 9 bugs corrigidos na causa (1 commit por bug) e demais achados dos detectores confirmados no print como propositais (seção 3 abaixo). | Tabela completa nas seções 2 e 3 abaixo. |

---

## 2. Tabela de bugs corrigidos

| # | Onde | O que a usuária via | Causa | Correção (na causa) | Commit | Print antes × depois |
|---|---|---|---|---|---|---|
| 1 | `#topo` — `.hero__photo img` (desktop) | Ao carregar a página no desktop, a foto das marmitas ficava em `scale(1)`; no 1º pixel de rolagem, dava um salto brusco de +12% de zoom (`matrix(1.12, …, -26.208)`). | O script de parallax só aplicava `transform` dentro do listener de `scroll`, sem calcular a posição inicial no carregamento. | Extraída função `updateParallax()` chamada imediatamente na inicialização (e em `scroll`/`resize`). Transform agora vai de `-26.544px` para `-26.208px` nos primeiros 10px de scroll (zero salto). | `a5b26fa` | Estado inicial estático idêntico em `../contrato/prints/1440-01-topo.png` (com `reduced-motion`); sem salto no scroll em movimento normal. |
| 2 | `#cardapios` — `.tabs` / `.tab[aria-selected="true"]` (celular ≤ 760px) | No celular (390px), a aba selecionada (`CARDÁPIO 1`, `BÔNUS CAFÉ`, etc.) tinha os 6px do topo cortados em linha reta, perdendo o arredondamento e a altura elevada de aba-pasta. | No desktop `.tabs` tem `padding: 8px 18px 0` para comportar `margin-top: -8px`, mas em `@media (max-width:760px)` `.tabs` recebeu `padding: 0 12px`, fazendo o `overflow-x: auto` recortar os `-6px` superiores. | Ajustado `.tabs { padding: 6px 12px 0 }` em `@media (max-width:760px)`. | `22c2f16` | Antes: `../contrato/prints/390-08-cardapios.png`<br>Depois: `prints-passada-1/depois-390-bug-abas-topo.png` |
| 3 | `#pessoas` — `.arrows button` e `.badges` (1440 e 390) | As setas `←` e `→` do carrossel de depoimentos nunca desabilitavam no início nem no fim (pareciam botões quebrados quando já estava no limite), e o 1º crachá nascia encostado na borda esquerda (`scrollLeft: 32`) comendo o `--side`. | Não havia sincronização de `disabled` com `scrollLeft`/`maxScroll`, nem `scroll-padding-inline: var(--side)` no container `.badges` com `scroll-snap-type: x mandatory`. | Adicionado `scroll-padding-inline: var(--side)` em `.badges` (`scrollLeft` inicia em `0` respeitando `--side`), função `syncArrows()` ligada a `scroll`/`resize` e inicialização desabilitando `←`/`→` nos limites com feedback visual `:disabled`, e respeito a `prefers-reduced-motion` no `scrollBy`. | `77ddb66` | Antes: `../contrato/prints/1440-09-band.png`<br>Depois: `prints-passada-1/depois-1440-bug-badges-hover-setas.png` |
| 4 | `#cardapios` — navegação por teclado em `[role="tab"]` | Navegar nas abas com `ArrowLeft`/`ArrowRight` trocava o painel sem a animação `.is-in` (que só rodava no `click`), `Home`/`End` não funcionavam e, no celular, selecionar uma aba fora da área visível não rolava `.tabs` horizontalmente. | A animação `.is-in` estava em um listener separado apenas de `click`, e `select()` não ajustava `scrollLeft` de `.tabs` nem tratava `Home`/`End`. | Unificada animação `animatePanel()` dentro de `select(t, focus)`, adicionado suporte a `Home` e `End` (WAI-ARIA Tabs) e rolagem horizontal suave (respeitando `reduced-motion`) apenas no container `.tabs` sem mover o scroll vertical da página. | `039e8c0` | Validado em auditoria interativa (`tabKeyResult.p2HasIsIn: true`, `activeId: "t2"`). |
| 5 | `#clube` e `#paraquem` — `.cards .card` (celular ≤ 760px) | No celular, os cartões entravam na tela com rotação de desktop (`-2.5deg` / `+2deg + translateY(14px)`) e, 1,6s depois, davam um salto súbito de 14px para `-1.5deg` / `+1.5deg`. | As regras `.js .cards .card.rv.in:nth-child(odd/even)` e `prefers-reduced-motion` apareciam depois do `@media (max-width:760px)` com ângulos de desktop; quando `show()` removia `.rv.in` após 1600ms, voltava para o ângulo mobile. | Adicionadas regras `@media (max-width:760px)` para `.js .cards .card.rv.in` e `@media (prefers-reduced-motion:reduce) and (max-width:760px)` usando os mesmos `-1.5deg` / `1.5deg` do mobile. | `a7285d0` | Comprovado por matriz CSS antes (`translateY 13.98px -> -0.03px`) × depois (`0px -> 0px`, matriz idêntica). |
| 6 | `.good` — `.pile li` (celular ≤ 760px) | No celular, as pílulas de duas linhas ("Cardápios planejados com listas de compras" e "Suporte direto com a Dra. Adriana Silveira") ficavam comprimidas com altura fixa `44px` e `padding-block: 0`. | Dentro do mesmo `@media (max-width:760px)`, uma segunda declaração `.pile li { height: 44px; padding: 0 20px; … }` sobrescrevia a regra 14 linhas acima (`height: auto; min-height: 44px; padding: 10px 20px`). | Removida a sobrescrita duplicada, mantendo `height: auto; min-height: 44px; padding: 10px 20px; font-size: 14px; margin: 0 -2px` sem tocar nas rotações propositais. | `843374b` | Antes: `../contrato/prints/390-04-good.png`<br>Depois: `prints-passada-1/depois-390-bug-pilulas.png` |
| 7 | Todos os 7 botões `a.btn` (1440, 1366 e 390) | O detector acusava 7 botões "cortados" (`visivel 171×48`, `conteudo 171×97` — exatamente o dobro da altura). | `.btn::before` usava `transform: translateY(102%)` dentro de `.btn { overflow: hidden }`, dobrando o `scrollHeight` interno do botão. | Substituído por `transform: scaleY(0); transform-origin: bottom` -> `scaleY(1)` no hover (mesmo preenchimento sólido de baixo para cima, padrão igual ao `.plan__cta::before`). Zerou `cortados` em 1440 e 1366 (`7 -> 0`). | `fc1f9a8` | Detector `cacar.mjs`: `cortados 7 -> 0` em 1440 e 1366; `14 -> 7` em 390. |
| 8 | `#pessoas` — `.badge:hover` dentro de `.badges` (desktop) | Ao passar o mouse sobre um crachá no desktop, a subida (`translateY(-8px) rotate(-1.5deg)`) cortava ~6px do topo/canto superior do crachá. | `.badges` tem `overflow-x: auto` (que implica clip vertical) com apenas `padding-top: 6px`, menor que o deslocamento do hover. | Aumentado `padding` vertical de `.badges` para `16px var(--side) 12px` compensando `-10px` em `margin-top` (`calc(var(--s-block) - 10px)`), mantendo a posição de repouso idêntica ao contrato. | `49da789` | Depois (hover ativo no crachá 01 sem corte): `prints-passada-1/depois-1440-bug-badges-hover-setas.png` |
| 9 | `#pessoas` e `#economia` — contadores `[data-count]` (CPU lenta / resize) | Se `requestAnimationFrame` entregasse timestamp anterior ao `t0` de `performance.now()`, `k` podia ficar negativo no 1º frame; além disso, `minWidth` inline em `px` ficava preso após o fim da animação, dificultando redimensionamento/rotação de tela. | `Math.min(1, (t - t0) / d)` sem piso `0` e sem limpar `n.style.minWidth` ao concluir. | Aplicado `Math.max(0, Math.min(1, (t - t0) / d))` e `n.style.minWidth = ''` ao atingir `k >= 1`. Validado com CPU 4× mais lenta (`20.000`, `1000`, `10` exatos). | `1b5be64` | Validado em auditoria CPU 4× lenta (`minWidth: ""`, textos finais exatos). |

---

## 3. Achados dos detectores (`ferramentas/cacar.mjs`) — classificação completa

### `cortados` (0 em 1440 e 1366; 7 em 390)
- **Corrigidos (7 itens em todas as larguras):** os 7 botões `a.btn` deixaram de ter `scrollHeight` dobrado (Bug #7).
- **Propositais (7 itens apenas em 390):** `button#t4.tab` até `button#t10.tab` aparecem como `foraDaTela` porque a barra `.tabs` possui 10 abas em carrossel horizontal rolável (`overflow-x: auto`) no celular (`prints-passada-1/depois-390-bug-abas-topo.png`).

### `sobrepostos` (30 em 1440, 1366 e 390)
Todos os 30 itens restantes foram confirmados nos prints e via DOM como **propositais ou artefatos de bounding-box recortada por `overflow: hidden` / `::details-content`**:
- `svg` × `img` na seção manifesto (`.manifesto__wave` por trás da foto em arco `.arch`): **proposital** (`../contrato/prints/1440-02-manifesto.png`).
- `img` (`.arch img` com `height: 166%`) × `span.hand "METODOLOGIA DE PREPARO"`: **artefato de `getBoundingClientRect()`** — visualmente recortado por `.arch { overflow: hidden }` (`../contrato/prints/1440-02-manifesto.png`).
- `p` × `summary` (e `p` × `p`) no FAQ (`#duvidas`): **artefato do detector** — `<details>` fechado usa `::details-content { block-size: 0; overflow: hidden }`, mantendo o `<p>` oculto visualmente (`../contrato/prints/1440-15-duvidas.png`, `cobertos: 0`).
- `svg` (`.card__shape` decorativo com `opacity: .22/.28` atrás do texto) × `h3` / `p` / `li` / `a.plan__cta` / `p.plan__stat`: **proposital** (`../contrato/prints/1440-03-clube.png`, `1440-10-paper.png`, `1440-11-paper.png`, `1440-13-plano.png`, `1440-14-paper.png`).
- Em 390, `svg.card__shape` de `#paraquem` × `h2#economia`: **artefato de `getBoundingClientRect()`** — os SVGs estão visualmente recortados dentro de `.card { overflow: hidden }` (`../contrato/prints/390-10-paper.png` e `390-11-paper.png`).
- Em 1366, `span.hand "ROTINA ORGANIZADA"` × `span.hand "NÃO PRECISA PERDER HORAS"`: **artefato de `<span>` inline quebrado em múltiplas linhas** dentro do mesmo `<p class="statement">` (`getBoundingClientRect()` engloba a caixa inteira da linha).

### `quaseAlinhados` (6 em 1440 e 1366; 0 em 390)
- `p.lead` ("No Clube você encontra..."): dois `<b>` inline em linhas diferentes de texto centralizado com `left` a 2px — **proposital / falso positivo**.
- 5 cards de `#paraquem` (`span.card__num` × `svg.card__shape`, diferença de 1px): `.card` tem `padding-left: 26px` e `.card__shape` está centralizado em `left: 11%; width: 78%` (~27px em 248px) — **proposital**.

### `botoes` (5 variantes em 1440/1366; 6 em 390)
- Abas inativas (52px / 46px mobile), aba ativa mais alta (60px / 52px mobile — aba-pasta proposital), CTA principal `.btn--pink` (48px), CTA do topo `.btn--white` (40px / 36px mobile), setas redondas `.arrows button` (44px) e ajuste de fonte do CTA do hero no celular (13px). Todas **propositais** do contrato.

### `piscando`, `cobertos`, `CLS`, `erros`
- `piscando`: **0** em todas as janelas.
- `cobertos`: **0** em todas as janelas.
- `CLS`: **0** em todas as janelas.
- `erros`: **0** em todas as janelas (servido via HTTP local `http://127.0.0.1:8080`).

---

## 4. O que ficou dependendo da Seção 4 (Bruno / cliente)

Nada disso foi inventado ou alterado nesta passada; todos seguem bloqueando o lançamento:
- [ ] **Imagens próprias da Adriana:** substituir as 16 URLs ainda apontando para `marianabovolon.com.br` (8 prints DEPO1–8, 4 capas de e-books em `#bonus`, 2 imagens em `#vantagens`, 2 imagens de módulos bônus em `#cardapios`) por arquivos hospedados em `images/`.
- [ ] **IDs de pixel e analytics:** confirmar se Facebook `2999795973667393`, GA `G-Y64D7ERVPM`, Ads `AW-16875532386`, GTM `GTM-PQL5GGF` e TikTok `D21CC1RC77U0KS93QQKG` são da Adriana ou devem ser trocados.
- [ ] **ID do vídeo de amostra no YouTube** (seção fora até chegar).
- [ ] **Logo oficial** (hoje usa o wordmark "Drica" provisório).
- [ ] **Fotos das 3 alunas** dos depoimentos de texto (Mariana, Juliana, Amanda).
- [ ] **Número de alunas:** divergência entre "+ de 20.000" (hero/depoimentos/plano) e "mais de 15.000" na bio (Marmita Express).
- [ ] **Nomes dos cardápios 1 a 7** (hoje genéricos; apenas o 8 tem descrição própria).
- [ ] **Conta Cakto:** confirmar que `https://pay.cakto.com.br/ij3ekbu_416993` é o checkout correto da Adriana.
- [ ] **Domínio (`CNAME`):** confirmar `www.biofocobr.com` e DNS no GitHub Pages antes de publicar (usado também em `og:url` e `og:image`).
- [ ] **Assets planejados para a passada 3:** `images/fallback-print.svg` (substituirá o bloco rosa provisório nos crachás de depoimento quando o domínio externo falhar) e `images/og-clube-drica.jpg` (referenciado em `og:image` / `twitter:image`).

---

## 5. Perguntas (não aplicado por tocar em texto, visual ou conteúdo)

1. **FAQ com duas perguntas praticamente iguais (`#duvidas`):** existem as perguntas *"Por quanto tempo tenho acesso?"* e *"Quanto tempo de acesso tenho à plataforma?"*, ambas com exatamente a mesma resposta (*"O acesso para essa turma do Clube Drica é vitalício."*). Devemos manter as duas (como no site original) ou consolidar em uma só? (Ref.: `../contrato/prints/1440-15-duvidas.png`)
2. **Texto de copyright no rodapé:** hoje consta *"Copyright © 2025 Inc. Todos os direitos reservados. Adriana Silveira Cursos."* — devemos remover `"Inc."` e/ou atualizar o ano? (Ref.: `../contrato/prints/390-16-footer.png`)
3. **Imagem do hero (`images/praticidade.webp`):** a colagem atual contém ícones de interface do Instagram (lupa, coração, barra inferior de navegação) nas bordas das fotos laterais. Vai ser substituída por uma foto limpa junto com as imagens da seção 4? (Ref.: `../contrato/prints/390-01-topo.png`)
4. **Sobreposição intencional no monte de pílulas no celular (`#good`):** mesmo após corrigir a altura fixa de `.pile li` (Bug #6), a rotação de `-4deg` + `translateY(-6px)` da 5ª pílula lilás encosta na última linha da 4ª pílula coral (*"PARA VOCÊ OU PARA TODA A FAMÍLIA"*), vindo do estilo original de "monte empilhado". Deseja manter esse empilhamento apertado ou aumentar levemente o `row-gap` do `.pile` no celular em uma próxima rodada? (Ref.: `prints-passada-1/depois-390-bug-pilulas.png`)
