# Relatório — Passada 3 (Testes e Assets) · Clube Drica

- **Branch base:** `gemini/passada-2` (`fcdb023`)
- **Branch entregue:** `gemini/entrega`
- **Escopo:** travar comportamento e visual com testes automatizados (Playwright + `node:test`, `package.json` mínimo só com `playwright` como `devDependency` e `npm test`), criar e ligar todos os assets finais da marca (OG, ícones e fallback de depoimento), remover `images/green-energy-*.png` após substituição e auditar imagens locais quanto a resolução e recorte, sem redesenhar nem alterar nada intocável.

---

## 1. Testes criados e resultado de `npm test`

### Estrutura criada (`package.json` mínimo + `testes/`)
- `package.json`: mínimo, sem framework pesado, apenas `"playwright": "^1.65.2"` em `devDependencies` e script `"test": "node --test testes/*.test.mjs"`.
- `.gitignore`: ignora `node_modules/`, `saida/` e `cacada/`.
- `testes/helpers/servidor.mjs`: servidor HTTP estático em Node puro (sobe em porta local efêmera no `before()` e fecha no `after()`, sem processos residuais).
- `testes/helpers/png-diff.mjs`: decodificador e comparador PNG em Node puro (`node:zlib`), sem dependências extras.

| Grupo / Arquivo | O que cobre | Resultado |
|---|---|---|
| **Regras + Unidade** (`testes/regras.test.mjs`) | Mantém os **10 testes de contrato originais** (8 links Cakto idênticos, preços Plano Gold, 10 itens do plano, 10 abas/painéis, 7 dúvidas no FAQ, 5 pixels/analytics no `<head>`, ordem das 11 seções, frases-chave, links legais/e-mail, 3 fontes locais) + **2 regras da passada 3** (ícones novos ligados em `index.html` e `404.html`, `green-energy-*.png` removido, `og-clube-drica.jpg` ≤ 200 KB, `404.html` sem pixels) + **4 testes de unidade** direto sobre funções puras dos módulos da passada 2 (`counters.js`: formatação `"20.000"`, `"1000"`, `"10"` e clamp `[0,1]`; `tabs.js`: teclado `ArrowRight`/`ArrowLeft`/`Home`/`End` com wrap; `carousel.js`: estado `disabled` das setas no início/meio/fim/sem overflow; `media-fallback.js`: `images/fallback-print.svg` nos crachás e resolução de título). | **16/16 verdes** (`~130 ms`) |
| **Jornadas ponta a ponta** (`testes/jornadas.test.mjs`) | Executado em **390 px (iPhone 13)** e **1440 px (desktop)** (6 testes × 2 viewports = 12 testes): (1) abrir página sem erros no console/pageerror, rolar até `#plano`, clicar em `"Comece agora"` e validar navegação para `https://pay.cakto.com.br/ij3ekbu_416993`; (2) trocar aba de cardápio por clique e teclado (`ArrowRight`, `ArrowLeft`, `End`, `Home`); (3) abrir e fechar dúvida no FAQ; (4) navegar o carrossel `#badges` até o fim conferindo `disabled` nas setas e carregamento real de `images/fallback-print.svg` nos 8 crachás; (5) com `prefers-reduced-motion: reduce`, nenhum elemento visível com `opacity: 0`; (6) sem JavaScript (`javaScriptEnabled: false`), nenhum conteúdo escondido e `#p1` com fundo rosa e texto branco. | **12/12 verdes** (`~16,7 s`) |
| **Telas por seção** (`testes/telas.test.mjs`) | Comparação visual por seção contra `contrato/prints/` com imagens remotas bloqueadas e `reducedMotion: 'reduce'`: **16 seções + 2 estados** (`1440-estado-aba-cardapio-2.png`, `1440-estado-faq-aberta.png`) em **1440 px** e **16 seções** em **390 px** (**34 capturas**). | **2/2 suítes (34/34 capturas) verdes** (`~34,5 s`) |

### Saída final de `npm test`
```text
ℹ tests 30
ℹ suites 3
ℹ pass 30
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
```

### Validação complementar
- `node --test testes/regras.test.mjs`: **16/16 verdes** (`0` falhas).
- `JANELAS=1440x900,1366x768,390 node ferramentas/cacar.mjs http://127.0.0.1:8080`:
  - `1440x900`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · CLS 0 · erros 0`
  - `1366x768`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 0 · variantes de botão 5 · quase alinhados 6 · CLS 0 · erros 0`
  - `390`: `piscando 0 · sobrepostos 30 · cobertos 0 · cortados 7 · variantes de botão 6 · quase alinhados 0 · CLS 0 · erros 0`

---

## 2. Prova de que cada grupo de teste falha quando deveria

Cada grupo foi testado com uma mutação proposital no código de produção, rodando o teste correspondente para confirmar o código de saída `1` e a mensagem exata, e restaurando o arquivo imediatamente via `git checkout --`:

| # | Grupo testado | Mutação proposital aplicada | Código de saída | Falha observada (exata) |
|---|---|---|---|---|
| 1 | **Regras de contrato** (`testes/regras.test.mjs`) | Alterado `4x de R$ 5,77` para `4x de R$ 9,99` em `index.html` | `1` (1 falha) | `✖ preços do Plano Gold` — `AssertionError: The input did not match the regular expression /4x de R\$ 5,77/` |
| 2 | **Unidade dos módulos JS** (`testes/regras.test.mjs`) | Removido `toLocaleString('pt-BR')` em `assets/js/counters.js` e travado `ArrowRight` em `assets/js/tabs.js` | `1` (2 falhas) | `✖ unidade: counters.js formata "20.000", "1000" e "10" e limita progresso em [0, 1]` e `✖ unidade: tabs.js calcula navegação por teclado (ArrowRight, ArrowLeft, Home, End)` |
| 3 | **Jornadas ponta a ponta** (`testes/jornadas.test.mjs`) | Desativado `ArrowRight` (`return -1`) em `assets/js/tabs.js` | `1` (2 falhas: 390 e 1440) | `✖ trocar de aba de cardápio com clique e com setas do teclado` em `Jornadas — 390 (celular)` e em `Jornadas — 1440 (desktop)` |
| 4 | **Telas por seção** (`testes/telas.test.mjs`) | Alterado token `--blue:#3C6CF0;` para `--blue:#111111;` em `assets/css/base.css` | `1` (2 falhas: 1440 e 390) | `1440-01-topo.png: diferença visual 53.121% excedeu limite de 2.5%` e `390-01-topo.png: diferença visual 57.95% excedeu limite de 4.5%` |

### Bases atualizadas em `contrato/prints/` (apenas onde os relatórios explicam a diferença)
Das **34 imagens** em `contrato/prints/`, **26 permaneceram intocadas** (exatamente como vieram de `gemini/entrada`). Apenas **8 bases** foram atualizadas por mudanças documentadas nos relatórios anteriores e nesta passada:

| Arquivo atualizado em `contrato/prints/` | Justificativa nos relatórios |
|---|---|
| `1440-07-paper.png` e `390-07-paper.png` | `RELATORIO-1.md` (Tarefa 1): fallback visual de marca nas 2 imagens externas quebradas em `#vantagens`. |
| `390-04-good.png` | `RELATORIO-1.md` (Bug #6): remoção da altura fixa duplicada de `.pile li` no celular (+16 CSS px). |
| `390-08-cardapios.png` | `RELATORIO-1.md` (Bug #2): `padding-top: 6px` em `.tabs` no celular para não cortar o topo da aba ativa (+7 CSS px). |
| `1440-09-band.png` e `390-09-band.png` | `RELATORIO-1.md` (Tarefa 1 + Bug #3 `scroll-padding-inline` e seta `←` desabilitada + Bug #8 folga vertical de hover nos `.badges`) + Passada 3 (`images/fallback-print.svg` nos crachás). |
| `1440-12-bonus.png` e `390-12-bonus.png` | `RELATORIO-1.md` (Tarefa 1): fallback visual de marca nas 4 capas de e-books externas em `#bonus`. |

---

## 3. Assets criados, integrados e limpeza de legados

Todos os assets seguem rigorosamente `contrato/tokens.md` (estética 100% chapada, sem sombra, sem gradiente, sem foto de pessoa, sem logo de terceiros, sem "Mariana Bovolon"):

| Arquivo criado | Dimensão / Peso | Onde entrou | Estilo aplicado | Print de evidência |
|---|---|---|---|---|
| `images/og-clube-drica.jpg` | `1200 × 630` · **74,1 KB** (≤ 200 KB) | `<meta property="og:image">` e `<meta name="twitter:image">` em `index.html` (com `og:image:width` e `og:image:height`) | Fundo azul `#3C6CF0` quadriculado (64 px), wordmark `"Drica"` em `Bagel Fat One`, `"TRANSFORME A SUA ALIMENTAÇÃO"` em `Archivo 900` (112%, caixa alta), estrela rosa `#F0548F` e flor coral `#FC5430`, sem preço nem texto pequeno. | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/favicon.svg` | `512 × 512` vetorial (`2,4 KB`) | `<link rel="icon" type="image/svg+xml">` em `index.html` e `404.html` | Círculo `#3C6CF0` sobre fundo transparente, glifo `"D"` extraído direto de `bagel-wordmark.woff2` em `#FFFFFF` + estrelinha rosa `#F0548F` (`#i-star`). | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/favicon-32.png` | `32 × 32` · `1,3 KB` | `<link rel="icon" sizes="32x32">` em `index.html` e `404.html` | Renderizado do `favicon.svg` com transparência fora do círculo. | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/apple-touch-icon.png` | `180 × 180` · `7,7 KB` | `<link rel="apple-touch-icon" sizes="180x180">` em `index.html` e `404.html` | Renderizado do `favicon.svg` com transparência fora do círculo. | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/icon-192.png` | `192 × 192` · `8,3 KB` | `<link rel="icon" sizes="192x192">` em `index.html` e `404.html` | Renderizado do `favicon.svg` com transparência fora do círculo. | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/icon-512.png` | `512 × 512` · `22,6 KB` | `<link rel="icon" sizes="512x512">` em `index.html` e `404.html` | Renderizado do `favicon.svg` com transparência fora do círculo. | `prints-passada-3/depois-assets-og-e-icones.png` |
| `images/fallback-print.svg` | `473 × 1024` vetorial (`22,6 KB`) | `assets/js/media-fallback.js` + `assets/css/components.css` (substituindo o bloco provisório da passada 1 nos 8 crachás `.badge__photo` de `#pessoas`) | Cartão rosa `#F0548F` liso com aspas grandes brancas e `"Depoimento de aluna"` em `Urbanist` (contornos extraídos de `urbanist-latin.woff2`), centrado para o recorte real do crachá em 1440 e 390. | `prints-passada-3/depois-1440-fallback-print.png` e `prints-passada-3/depois-390-fallback-print.png` |

### Remoção dos ícones antigos
- Somente **após** ligar os novos ícones em `index.html` e `404.html` (`5772918`), foram apagados `images/green-energy-150x150.png` e `images/green-energy-300x300.png` (`e110bf4`). Zero referências restantes no repositório (travado também por `testes/regras.test.mjs`).

---

## 4. Auditoria das imagens locais (resolução e recorte)

Foram medidas no Chromium todas as imagens locais servidas pelo repositório (`images/praticidade.webp`, `images/praticidade-768.webp`, `images/eu-magra.webp`) nos dois viewports principais:

| Arquivo | Dimensão natural | Onde aparece | Tamanho renderizado (1440 px) | Razão natural/render (1440) | Tamanho renderizado (390 px) | Recorte / Diagnóstico |
|---|---|---|---|---|---|---|
| `images/praticidade.webp` (`+ praticidade-768.webp`) | `1024 × 683` (`768 × 512`) | `.hero__photo img` | `1440 × 560` (e ~`1613 × 627` com parallax `scale(1.12)`) | **0,71×** largura (**abaixo de 2×**, precisaria de `2880 × 1120`) | `390 × 300` (`2,63×` largura / `2,28×` altura usando `1024w`) | No celular (`390 × 300`), o aspecto `1.3` expõe na base a barra preta de navegação do Instagram contida na colagem original (`../contrato/prints/390-01-topo.png`). |
| `images/eu-magra.webp` | `940 × 788` | `.arch img` (Manifesto) | `832 × 697` efetivos (`400 × 420` visíveis da metade direita) | **1,13×** (**abaixo de 2×**, precisaria de `1664 × 1394`) | `554 × 465` efetivos (`1,70×`) | Recorte limpo sobre a metade direita da foto em arco (`../contrato/prints/1440-02-manifesto.png`). |
| `images/eu-magra.webp` | `940 × 788` | `.panel__photo img` (Quem é) | `564 × 473` | **1,67×** (**abaixo de 2×**, precisaria de `1128 × 946`) | `314 × 263` (**2,99×**, acima de 2×) | Recorte limpo exibindo o antes e depois completo (`../contrato/prints/1440-05-paper.png`). |

**Por que não foi aplicado upscale artificial nem troca da foto:**
- As duas imagens são fotos de pessoas reais (fora do escopo de geração do Gemini e intocáveis quanto a troca de foto).
- Um upscale sintético (interpolação Lanczos de `1024→2880` ou `940→1664`) não cria nitidez real e multiplicaria o peso em bytes no celular (canal principal do produto), além de alterar `praticidade.webp` para cortar a barra do Instagram mudar os prints contratuais `01-topo` já levantados como pergunta no `RELATORIO-1.md`.

---

## 5. Perguntas para o Bruno (não aplicado para respeitar o contrato)

1. **Fotos locais em alta resolução (`images/praticidade.webp` e `images/eu-magra.webp`):** como ambas estão abaixo de 2× no desktop (`1024 × 683` em slot `1440 × 560` e `940 × 788` em slot efetivo `832 × 697` / `564 × 473`), ao enviar os arquivos reais da Seção 4 a cliente pode fornecer o hero em pelo menos **2880 × 1120** (sem a barra inferior do Instagram visível em `../contrato/prints/390-01-topo.png`) e a foto da Adriana em pelo menos **1664 × 1394**?

---

## 6. Commits desta passada (`gemini/passada-2..gemini/entrega`)

1. `63a21ce` — `chore: adicionar package.json mínimo com playwright e .gitignore`
2. `4bc2fa3` — `feat: criar assets finais da marca (OG, ícones e fallback de depoimento)`
3. `5772918` — `feat: ligar novos ícones, og:image e fallback-print.svg nos crachás de depoimento`
4. `e110bf4` — `chore: remover ícones antigos green-energy-*.png após substituição`
5. `f0b090f` — `test: expor funções puras dos módulos JS e ampliar regras.test.mjs com unidade e assets`
6. `1a5eeec` — `test: adicionar testes de jornadas ponta a ponta em 390 e 1440`
7. `f1d07ad` — `test: adicionar comparação visual por seção e atualizar 8 bases explicadas nos relatórios`
8. *(próximo commit)* — `docs: entregar RELATORIO-3.md e prints de evidência da passada 3`
