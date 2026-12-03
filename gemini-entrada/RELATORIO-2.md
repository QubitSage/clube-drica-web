# Relatório — Passada 2 (Refatoração e Limpeza) · Clube Drica

- **Branch base:** `gemini/passada-1` (`3baa245`)
- **Branch entregue:** `gemini/passada-2`
- **Escopo:** separar CSS e JS inline do `index.html` em `assets/css/` e `assets/js/` sem bundler nem dependências novas, remover código morto e duplicado, eliminar `!important`, padronizar tokens de `contrato/tokens.md`, garantir dono único por estado e substituir `setTimeout` fixo por sincronização por evento (`transitionend` / `IntersectionObserver`), mantendo **0 pixels de diferença** no que a usuária vê.

---

## 1. Antes × Depois em números

| Métrica | Antes (`gemini/passada-1`) | Depois (`gemini/passada-2`) | Diferença |
|---|---:|---:|---:|
| **Linhas em `index.html`** | 1.066 | 483 | −583 (−54,7%) |
| **Linhas totais (HTML + CSS + JS)** | 1.066 (1 arquivo) | 1.351 (11 arquivos) | +285 (formatação legível em módulos) |
| **Arquivos acima de 300 linhas** | 1 (`index.html`: 1.066) | 1 (`index.html`: 483; todos os CSS/JS ≤ 188) | 0 arquivos CSS/JS > 300 linhas |
| **Regras CSS duplicadas (seletores exatos no mesmo contexto)** | 20 | 0 | −20 (−100%) |
| **Seletores CSS individuais repetidos no mesmo contexto** | 35 (36 extras) | 11 (12 extras, apenas delays de entrada e reset/foco) | −24 (−68,6%) |
| **Ocorrências de `!important`** | 13 | 0 | −13 (−100%) |
| **Valores hex soltos fora de `:root` no CSS** | 5 de estilo + 14 `#000` em `mask` | 0 *(4 `%23` permanecem em `data:image/svg+xml` de `.hand`)* | −19 (−100%) |
| **Valores hex soltos no HTML (`fill`/`stroke` de SVG)** | 47 | 0 | −47 (−100%) |
| **Estilos inline `style="..."` no `<body>`** | 34 | 2 *(apenas os `<noscript>` intocáveis de GTM e Meta Pixel)* | −32 (−94,1%) |
| **Classes / keyframes CSS mortos** | 5 (`.btn--blue`, `.sr`, `.stk--spark`, `.good .lead`, `@keyframes bob`) | 0 | −5 (−100%) |
| **Símbolos SVG (`<symbol>`) sem uso** | 0 *(todos os 8 auditados e em uso)* | 0 | Mantidos os 8 em uso |
| **Ocorrências de `setTimeout` no JS** | 1 (`1600 + i*80` ms na revelação) | 0 *(limpeza via `transitionend`/`transitioncancel`)* | −1 (−100%) |
| **Tamanho de `index.html` (HTTP local)** | 89.578 B | 44.641 B | −44.937 B (−50,2%) |
| **Tamanho transferido total — Desktop 1440 px (recursos locais, sem gzip)** | 348.857 B | 351.743 B | +2.886 B (+0,8%) |
| **Tamanho transferido total — Celular 390 px (recursos locais, sem gzip)** | 321.765 B | 324.651 B | +2.886 B (+0,9%) |
| **Código (HTML + CSS + JS) bruto / gzip-6** | 88.512 B / 22.181 B | 92.464 B / 25.988 B | +3.952 B / +3.807 B |

> **Sobre o tamanho transferido:** sem bundler nem minificador (conforme regra do briefing), o total bruto na primeira carga subiu 2,89 KB (+0,8%), resultado da formatação legível dos 6 módulos JS e do fallback progressivo em `faq.js` para navegadores sem `interpolate-size`. Em contrapartida, o HTML inicial caiu pela metade (−50,2%) e CSS/JS passaram a ser cacheáveis separadamente pelo navegador.

---

## 2. Nova estrutura de arquivos

Todos os módulos em `assets/css/` e `assets/js/` ficaram bem abaixo de 300 linhas, sem bundler e sem dependências novas:

### `assets/css/` (carregados em ordem de cascata, após `<script>` de classe `js` e `<link rel="preload">` das 3 fontes)

| Arquivo | Linhas | Bytes | Responsabilidade |
|---|---:|---:|---|
| `assets/css/base.css` | 66 | 6.561 | `@font-face`, `:root` unificado (tokens de `contrato/tokens.md` + 3 tokens de apoio `--sky`, `--lime-soft`, `--paper-tint` e raios `--r-pill`, `--r-badge`, `--r-box`, `--r-inner`), reset, fundos, vieiras, tipografia e utilitários de espaçamento |
| `assets/css/components.css` | 188 | 15.161 | Botões, pílulas, adesivos, cartões (`--card-tilt`), monte de pílulas (`--pile-tilt`), painel, letreiro, abas-pasta e painéis `[data-c]`, crachás/setas, depoimentos, tiles/fallback de imagem, planos e FAQ |
| `assets/css/sections.css` | 116 | 6.761 | Header/nav/hero, manifesto lima, faixa azul, painel lima, rodapé e breakpoints (`1100px` e `760px`) |
| `assets/css/motion.css` | 114 | 6.636 | Foco visível (`:focus-visible`), estados hover/active, animações e entradas `.js .rv` encapsuladas em `@media (prefers-reduced-motion: no-preference)`, e ajuste sem `!important` em `@media (prefers-reduced-motion: reduce)` |

### `assets/js/` (carregados com `defer`, cada estado com um único dono)

| Arquivo | Linhas | Bytes | Estado / responsabilidade única |
|---|---:|---:|---|
| `assets/js/tabs.js` | 66 | 2.255 | **Aba ativa (`#cardapios`):** clique, teclado (`ArrowLeft`, `ArrowRight`, `Home`, `End`), rolagem da barra no celular e entrada escalonada `--i` |
| `assets/js/carousel.js` | 31 | 1.046 | **Carrossel de depoimentos (`#badges`):** navegação por setas e sincronização de `disabled` em `scroll` e `resize` |
| `assets/js/faq.js` | 48 | 1.566 | **FAQ (`#duvidas`):** no-op em browsers com `interpolate-size: allow-keywords` (animação nativa CSS) e fallback suave via Web Animations API nos demais |
| `assets/js/counters.js` | 51 | 1.534 | **Contadores (`[data-count]`):** `IntersectionObserver` dedicado (antes era disparado em dois lugares), respeito a `prefers-reduced-motion`, clamp `[0, 1]` e liberação de `minWidth` |
| `assets/js/media-fallback.js` | 47 | 1.591 | **Fallback de imagens externas:** escuta `error` e trata `dataset.broken` capturado no `<head>` antes do `defer` |
| `assets/js/reveal.js` | 141 | 4.712 | **Revelação na rolagem e ambiente:** marca `.rv`, mede `--len` de SVGs, revela via `IntersectionObserver`, limpa `.rv`/`.in` via `transitionend` / `transitioncancel` (sem `setTimeout`), duplica letreiro `.marquee` e aplica parallax leve no hero |

### Ordem de carregamento preservada no `<head>`
1. Micro-script inline crítico antes do CSS: adiciona classe `js` em `<html>` e registra captura precoce de erro de `<img>` (sem flash de conteúdo e mantendo a regra de que sem JS nada fica escondido).
2. `<link rel="preload">` das 3 fontes locais (`archivo-latin.woff2`, `urbanist-latin.woff2`, `bagel-wordmark.woff2`).
3. Os 5 pixels/analytics intocáveis (GA, Ads, GTM, Meta, TikTok).
4. Os 4 arquivos CSS em `assets/css/` (`base`, `components`, `sections`, `motion`).
5. Os 6 arquivos JS em `assets/js/` com `defer` antes de `</body>`.

---

## 3. Bugs achados e corrigidos à parte (`fix:`)

1. **`fix: definir cores dos painéis de cardápio no CSS para manter contraste sem JS` (`81626c4`)**
   - **Problema encontrado:** o CSS de `.tabpanel` definia `color: var(--white)` sem nenhuma cor de fundo; quem pintava o fundo rosa do `#p1` era `paint()` em JavaScript. Com JavaScript desabilitado, o Cardápio 1 ficava com texto branco sobre fundo transparente no papel branco (`#FCFCFC`), completamente ilegível — violando a regra de que sem JS nada fica escondido.
   - **Correção:** movidas as 5 cores de `.tabpanel[data-c="0".."4"]` para o CSS usando os tokens `--pink`, `--lilac`, `--lime` (`color: var(--ink)`), `--blue` e `--coral`, removendo `paint()` do JS. Sem JS, `#p1` agora renderiza com `rgb(240, 84, 143)` (`--pink`) e texto branco legível.

2. **`fix: pré-carregar fonte bagel-wordmark no head para evitar pulo no wordmark` (`d917002`)**
   - **Problema encontrado:** diferentemente de `archivo-latin.woff2` e `urbanist-latin.woff2` (e diferentemente de `404.html`, que já pré-carregava as três), `bagel-wordmark.woff2` não tinha `<link rel="preload">` no `<head>` de `index.html`, deixando o wordmark "Drica" no topo sujeito a FOUT na primeira pintura.
   - **Correção:** adicionado `<link rel="preload" href="assets/fonts/bagel-wordmark.woff2" as="font" type="font/woff2" crossorigin>` no `<head>`.

*(Nota técnica adicional resolvida na refatoração de `reveal.js`: ao trocar `setTimeout` por `transitionend`, detectou-se que os 5 adesivos `.headline .stk--star` possuem `animation: spin` contínua sobre `transform`, o que impede o disparo de `transitionend` nessa propriedade. O listener agora aguarda `opacity` quando `animationName !== 'none'` e `transform` nos demais elementos, zerando 100% dos `.rv` pendentes após a rolagem.)*

---

## 4. Validação executada

### Testes de regra do contrato (`node --test testes/regras.test.mjs`)
- **10/10 verdes** em todos os commits intermediários e no estado final (0 falhas).

### Comparação visual pixel-a-pixel (Playwright Chromium, `prefers-reduced-motion: reduce`, servidor local `http://127.0.0.1:8080`)
Comparação entre o baseline da `gemini/passada-1` e o estado final da `gemini/passada-2`:

| Captura | Dimensão | Diferença de pixel |
|---|---|---|
| Página inteira — Desktop 1440 px | `1440 × 16114` | **0 pixels** (`EXACT 0px`) |
| Página inteira — Celular 390 px | `390 × 17882` | **0 pixels** (`EXACT 0px`) |
| Estado — Aba Cardápio 2 ativa (`#cardapios`) | `1440 × 957` | **0 pixels** (`EXACT 0px`) |
| Estado — FAQ 1ª pergunta aberta (`#duvidas`) | `1440 × 1047` | **0 pixels** (`EXACT 0px`) |

### Verificações funcionais adicionais
- **Console / PageError:** **0 erros** em 1440 px, 390 px e modo com movimento ativo.
- **Sem JavaScript (`java_script_enabled=False`):** `hiddenCount: 0` em 1440 e 390 px; `#p1` com fundo `rgb(240, 84, 143)` e texto `rgb(255, 255, 255)`.
- **Modo com movimento (`prefers-reduced-motion: no-preference`):**
  - Hero revelado (`heroIn: true`), todos os `.rv` limpos via `transitionend` após rolagem (`stillRv: 0`).
  - Contadores concluídos nos valores exatos (`20.000`, `1000`, `10`) e `minWidth` liberado.
  - Abas com teclado (`ArrowRight` → `t2`, `End` → `t10`, `Home` → `t1`).
  - Carrossel de depoimentos atualizando estado `disabled` das setas nos limites.
  - Hover sem `!important`: `.pile li:hover` aplica `matrix(1.08, 0, 0, 1.08, 0, 0)` e `.card:hover` aplica `matrix(1.03, 0, 0, 1.03, 0, -14)`.

### Detectores visuais (`JANELAS=1440x900,1366x768,390 node ferramentas/cacar.mjs`)
Resultado idêntico ao baseline da `gemini/passada-1` (CLS 0 e 0 erros em todas as janelas):
- `1440x900`: piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · **CLS 0 · erros 0**
- `1366x768`: piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · **CLS 0 · erros 0**
- `390`: piscando 0 · sobrepostos 30 · cobertos 0 · cortados 7 · variantes de botão 6 · quase alinhados 0 · **CLS 0 · erros 0**

---

## 5. Commits desta passada (`gemini/passada-1..gemini/passada-2`)

1. `81626c4` — `fix: definir cores dos painéis de cardápio no CSS para manter contraste sem JS`
2. `d917002` — `fix: pré-carregar fonte bagel-wordmark no head para evitar pulo no wordmark`
3. `0851b90` — `refactor: extrair CSS inline de index.html para arquivos modulares em assets/css/`
4. `6f7ef79` — `refactor: remover código morto, duplicações CSS, !important e hex soltos`
5. `2187fcb` — `refactor: substituir hex e estilos inline repetidos no HTML por classes de tokens`
6. `7291ba4` — `refactor: extrair JS para módulos em assets/js/ com dono único por estado e transitionend`
7. *(próximo commit)* — `docs: entregar RELATORIO-2.md com métricas antes x depois e bugs corrigidos`

---

## 6. Perguntas / pontos fora do escopo

Nenhuma alteração de identidade visual, textos, preços, link de checkout, pixels ou ordem de seções foi necessária nesta passada.
