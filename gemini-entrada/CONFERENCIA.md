# Conferência da volta do Gemini · Clube Drica (etapa 5, parte B)

Conferido em 04/12/2026 na branch `gemini/entrega` contra `gemini/entrada`.

**Veredito: ACEITO.** Segue para a revisão final.

- `npm test`: 28/30. As 2 falhas são de print (`1440-07-paper` 2,0% e `390-04-good` 0,58%, limite 0,5%): a primeira é o substituto das fotos externas de marianabovolon.com.br (bloqueadas aqui, como no contrato) e a segunda é a correção das pílulas (bug 6 do relatório 1). As duas mudanças estão nos relatórios.
- Texto, preços, checkout e Pixel iguais; página rolada inteira em 1440 sem erro no console.
- Depende de rede externa: com marianabovolon.com.br fora do ar, os depoimentos e crachás aparecem como blocos de marca (fallback), sem imagem quebrada.

## Fica para o Bruno
- Fotos dos depoimentos e crachás ainda vêm de marianabovolon.com.br (site de terceiros). Para o portfólio é melhor ter as imagens no próprio repositório.
- Hero com ícones do Instagram nas bordas; FAQ com 2 perguntas iguais; rodapé "Copyright © 2025 Inc."; fotos em resolução abaixo de 2× no desktop.
- `CNAME` aponta para www.biofocobr.com.
