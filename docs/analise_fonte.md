# ANÁLISE DA FONTE

## 1. Identificação

* **Nome da fonte:** BR Catálogos — Natura
* **URL principal:** `https://brcatalogos.com.br/revista-natura/produtos`
* **Data da análise:** 2026-09-03
* **Ambiente de Testes / Evidências:** `tests/fixtures/brcatalogos/`

---

## 2. Estrutura Geral

* **Tecnologia aparente:** Next.js (App Router) com Server-Side Rendering (SSR) e Tailwind CSS. Os scripts de suporte incluem bundles estáticos (`/_next/static/...`) e carregamento de estado via RSC (`self.__next_f.push`).
* **HTML:** Todo o conteúdo inicial dos produtos (cards, nomes, imagens, preços, códigos, páginas e ciclos) é integralmente pré-renderizado no servidor e disponibilizado no HTML inicial recebido na resposta HTTP.
* **JavaScript:** O JavaScript da página executa hidratação React e filtragem client-side na interface do usuário (ex.: filtro de preços e checkbox de promoções), mas o catálogo completo está presente via paginação SSR nativa na URL.
* **Paginação:** Implementada via Query String (`?page=N`), onde cada página carrega 24 cards renderizados no DOM HTML inicial (com exceção da última página, que contém os produtos residuais).
* **Carregamento Dinâmico:** Não é estritamente necessário executar JavaScript com headless browser para coletar os produtos, uma vez que o SSR entrega o markup completo e válido.
* **Possíveis APIs / JSON:** Além do HTML completo, as páginas individuais possuem dados estruturados Schema.org em formato JSON-LD (`@type: Product` e `@type: BreadcrumbList`), contendo `sku`, `name`, `description`, `image`, `brand` e `offers`.
* **Estrutura de Navegação:**
  * Hub de produtos: `/revista-natura/produtos`
  * Páginas numeradas: `/revista-natura/produtos?page={N}`
  * Página individual de produto: `/revista-natura/produtos/{slug}-{code}`
  * Páginas de catálogo de revista: `/revista-natura/ciclo-{ciclo}/pagina-{pagina}`

---

## 3. Paginação

* **Quantidade de páginas encontrada:** 73 páginas.
* **Quantidade total de produtos informada:** 1.746 produtos.
* **Método utilizado para descobrir:**
  1. No DOM da página principal existe um contador de resultados explícito:
     ```html
     <div class="search_resultCount__H_7Z3">1746 produtos</div>
     ```
  2. O componente de navegação de paginação:
     ```html
     <nav aria-label="Produtos Natura" class="search_pagination__FLyaP">
       <span aria-current="page" class="search_pageItem__9pdZ1 search_pageActive__m_sjE">1</span>
       <a aria-label="Página 2" class="search_pageItem__9pdZ1" href="/revista-natura/produtos?page=2">2</a>
       <span aria-hidden="true" class="search_pageEllipsis__IQKdR">…</span>
       <a aria-label="Página 73" class="search_pageItem__9pdZ1" href="/revista-natura/produtos?page=73">73</a>
       <a aria-label="Próxima" class="search_pageItem__9pdZ1" href="/revista-natura/produtos?page=2">...</a>
     </nav>
     ```
  3. Validação matemática:
     * Páginas 1 a 72 contêm 24 produtos cada = 72 * 24 = 1.728 produtos.
     * Página 73 (última página) contém exatamente 18 produtos no DOM: 1.728 + 18 = 1.746 produtos.
  4. O crawler descobre a quantidade de páginas dinamicamente inspecionando:
     * O elemento `<nav aria-label*="Produtos Natura"]` ou que contenha classe `search_pagination` e lendo o link numérico de maior valor.
     * O elemento que contenha a contagem de produtos (`search_resultCount`) e calculando `ceil(total / produtos_por_pagina)`.
* **Estrutura dos links:** `https://brcatalogos.com.br/revista-natura/produtos?page={numero}`
* **Se existe página inicial:** Sim, `/revista-natura/produtos` equivale a `?page=1`.
* **Se existe página final:** Sim, `?page=73`.
* **Se existe paginação dinâmica:** O crawler deve calcular a última página via leitura da barra de paginação e do totalizador para se adaptar automaticamente caso o catálogo passe para 80 ou 50 páginas.

---

## 4. Estrutura do Produto (Cards de Listagem)

Seletores reais documentados da árvore DOM:

* **Container do Produto:**
  * Tag: `<a class="ProductSearchCard_card__jn__f" title="..." href="...">`
  * Seletor CSS resiliente: `a[class*="ProductSearchCard_card__"]`
* **Seletor do Nome:**
  * Tag: `<div class="ProductSearchCard_cardTitle__uKoXX" title="...">...</div>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_cardTitle__"]` ou atributo `title` do card `<a>`.
* **Seletor do Código e Página:**
  * Tag: `<span class="ProductSearchCard_cardSub__2rxxM">Cód. 92786 · Pág. 158</span>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_cardSub__"]`
  * Regex de extração do código: `r"C[óo]d\.?\s*(\d+)"`
  * Regex de extração da página: `r"P[áa]g\.?\s*(\d+)"`
* **Seletor da Imagem:**
  * Tag: `<div class="ProductSearchCard_cardImg__6VdzU"><img class="ProductSearchCard_img___39Fh" ... src="..." srcSet="..." />`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_cardImg__"] img`
* **Seletor do Preço Normal:**
  * Tag: `<span class="ProductSearchCard_price__eb7Bc">R$ 106,90</span>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_price__"]:not([class*="priceDe"])`
* **Seletor do Preço Original (em promoção):**
  * Tag: `<span class="ProductSearchCard_priceDe__MNjQO">R$ 106,90</span>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_priceDe__"]`
* **Seletor da Tag / Badge de Promoção:**
  * Tag: `<span class="ProductSearchCard_badgePromo__gJ9o2">Promoção</span>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_badgePromo__"]`
* **Seletor do Catálogo / Ciclo:**
  * Tag: `<span class="ProductSearchCard_cardCat___Yykg" title="Revista Natura Ciclo 14/2026">Revista Natura Ciclo 14/2026</span>`
  * Seletor CSS resiliente: `[class*="ProductSearchCard_cardCat__"]`
  * Regex de extração de ciclo e ano: `r"Ciclo\s*(\d+)[\s/]+(\d{4})"`
* **Seletor do Link do Produto:**
  * Atributo `href` do próprio elemento `a[class*="ProductSearchCard_card__"]` (ex.: `/revista-natura/produtos/agua-de-colonia-infantil-0-a-3-anos-mamae-e-bebe-100-ml-92786`).

---

## 5. Página Individual

* **URL:** `https://brcatalogos.com.br/revista-natura/produtos/{slug}-{codigo}`
* **Estrutura e Conteúdo Extra:**
  * **Título H1:** `<h1 class="productPages_title__...">{Nome do Produto}</h1>`
  * **Breadcrumbs:** `<nav aria-label="Caminho de navegação">` com estrutura `Início / Natura / Produtos / {Nome}`.
  * **JSON-LD Schema.org:** Bloco `<script type="application/ld+json">` contendo:
    * `sku`: Código exato do produto (ex.: "92786").
    * `name`: Nome do produto.
    * `description`: Descrição detalhada do produto e indicações de uso.
    * `image`: Array contendo URLs de alta resolução (tanto a foto do produto quanto o recorte da página do catálogo).
    * `offers`: `price`, `priceCurrency` ("BRL"), `validFrom`, `priceValidUntil`.
  * **Tabela de Histórico de Preços:**
    * Tag: `<table class="productPages_priceHistoryTable__jyKZV">`
    * Colunas: `Catálogo` | `Página` | `Preço`
    * Linhas contêm links para cada ciclo anterior (ex.: `Revista Natura Ciclo 14/2026` -> Pág 158 -> R$ 106,90; `Revista Natura Ciclo 13/2026` -> Pág 162 -> <s>R$ 106,90</s> R$ 63,90).
    * Isso viabiliza a extração do **histórico real retroativo de preços e ciclos** diretamente para a tabela `prices` e `catalog_products`!
  * **Lista de Especificações / Fatos:**
    * Tag: `<ul class="productPages_factsList___Uz0O">`
    * Itens de tamanho/volume: `Tamanho/capacidade: 100 ml`
    * Frequência: `Presente em 6 ciclos dos catálogos Natura`
    * Faixa histórica: `Preço já variou de R$ 63,90 a R$ 106,90 nos catálogos`

---

## 6. Imagens

* **URL da Imagem:**
  * Padrão CDN: `https://cdn.brcatalogos.com.br/o/.../{codigo}-{codigo}.webp?exp=...&sig=...`
  * Imagem da página do catálogo: `https://cdn.brcatalogos.com.br/o/.../{pagina}.webp?exp=...&sig=...`
* **Formato:** WebP (com fallback / processamento para JPEG/PNG via Pillow).
* **Tamanho e Proporção:** Aspect ratio adaptativo (`aspect-[3/4]`), com resoluções de 128w a 1536w geradas via Next/Image.
* **Imagem Principal:** Primeira imagem do card ou `image[0]` no JSON-LD do produto.
* **Imagens Adicionais:** `image[1]` no JSON-LD (recorte da página correspondente da revista).
* **Lazy loading:** SIM (`loading="lazy"`, `decoding="async"`).
* **Srcset:** SIM (disponível com múltiplos tamanhos de 128w até 1536w).

---

## 7. Código do Produto

* **Onde aparece:**
  1. No card da listagem dentro de `.ProductSearchCard_cardSub__...` no formato `Cód. 92786 · Pág. 158`.
  2. No final do slug da URL: `/revista-natura/produtos/agua-de-colonia-infantil-0-a-3-anos-mamae-e-bebe-100-ml-92786`.
  3. No JSON-LD da página individual no campo `"sku": "92786"`.
* **Formato:** Numérico sequencial Natura de 4 a 7 dígitos (ex.: `92786`, `133589`, `209238`).
* **Regra de validação:** `^\d{4,7}$`. Se ausente no card, pode ser extraído do final da URL com `url.rstrip('/').split('-')[-1]`.

---

## 8. Preços

* **Formato:** `R$ 106,90` (Moeda brasileira BRL com vírgula para decimais).
* **Preço Normal:** Extraído do texto do seletor `[class*="ProductSearchCard_price__"]`.
* **Preço Original (De):** Extraído de `[class*="ProductSearchCard_priceDe__"]`.
* **Preço Promocional (Por):** Quando existe `priceDe`, o `price` representa o valor promocional e `priceDe` é o valor normal sem desconto.
* **Desconto:** Calculado com precisão: `round(((preco_normal - preco_promo) / preco_normal) * 100, 1)`.
* **Histórico Retroativo:** A tabela `.productPages_priceHistoryTable__jyKZV` na página do produto registra os preços de ciclos anteriores, incluindo preços riscados `<s>` e preços promocionais destacados `<strong>`.

---

## 9. Categoria e Subcategoria

* **Categorias observadas no menu principal:** Beleza, Cuidados Diários, Perfumaria, Infantil, Cabelos, Rosto, Corpo e Banho, Maquiagem.
* **Como identificar:**
  1. Breadcrumbs na página individual: `<ol class="brc-breadcrumb">`.
  2. JSON-LD `BreadcrumbList`.
  3. Análise semântica do título e descrição do produto através do `RuleClassifier` (palavras-chave como "Colônia", "Shampoo", "Batom", "Hidratante", "Sabonete").

---

## 10. Marca e Linha

* **Marca:** "Natura" (identificada no breadcrumb, título da página, JSON-LD `brand.name`).
* **Linhas observadas:** Mamãe e Bebê, Chronos, Tododia, Ekos, Essencial, Kaiak, Una, Faces, Humor, Homem, Aquarela, Kriska, Luna, Biografia, Ilía, Sr N, Fotoequilíbrio, Plant, Lumina.
* **Como identificar:** Reconhecimento por dicionário de linhas conhecidas da Natura combinado com extração de entidades no título original do produto.

---

## 11. Kit, Combo, Refil, Presente e Promoção

* **KIT:** Identificado pela palavra "Kit" no título/descrição ou contendo múltiplos itens.
* **COMBO:** Identificado pela palavra "Combo" ou "Conjunto" no título.
* **REFIL:** Identificado pela palavra "Refil" no título.
* **PRESENTE:** Identificado pela palavra "Presente" ou "Estojo" no título.
* **PROMOÇÃO:** Identificado pelo badge `.ProductSearchCard_badgePromo__...`, presença de `.ProductSearchCard_priceDe__...` ou `is_promotion = True`.
* **LANÇAMENTO:** Identificado pela palavra "Lançamento" ou "Novo" no título/badges.

---

## 12. Catálogo e Ciclo

* **Como identificar o catálogo:** No card de produto: `Revista Natura Ciclo 14/2026`. Nome padronizado: `Revista Natura`.
* **Como identificar o ciclo:** Regex `r"Ciclo\s*(\d+)"` -> Ciclo `14`.
* **Como identificar o ano:** Regex `r"/(\d{4})"` -> Ano `2026`.
* **Como identificar a página do catálogo:** No card: `Pág. 158`. Na tabela de histórico da página individual: coluna `Página` (ex.: `158`, `162`, `155`).

---

## 13. Dados JSON

* **JSON-LD:** Presente em todas as páginas de produto (`@type: Product`, `@type: BreadcrumbList`).
* **RSC Payload:** Próprio do Next.js via scripts `self.__next_f.push([...])`.
* **Endpoints Internos:** Todas as páginas respondem diretamente via SSR com GET simples com headers de navegador comuns. Não há barreiras de tokens temporários ou criptografia de payload.

---

## 14. Estratégia de Coleta

* **Estratégia Escolhida:** **HTTPX / Requests com BeautifulSoup4 + lxml (Parsing HTML + JSON-LD)**.
* **Justificativa:**
  * O servidor brcatalogos entrega 100% do DOM com os dados pré-renderizados (SSR).
  * Consumo de memória ~95% menor do que iniciar instâncias do Chromium com Playwright.
  * Velocidade ~25x superior (permite coletar as 73 páginas de listagem em menos de 1 minuto respeitando rate limiting).
  * O Playwright é mantido na arquitetura como componente opcional/fallback configurável caso novas fontes com renderização puramente SPA no client-side sejam adicionadas.

---

## 15. Quantidade de Requisições

* **Número de páginas de listagem:** 73 páginas.
* **Produtos por página de listagem:** 24 (18 na página final).
* **Total de produtos únicos encontrados:** 1.746 produtos.
* **Número de páginas individuais:** 1.746 (coletadas progressivamente ou em background).
* **Número de imagens:** ~1.746 imagens principais + 1.746 imagens de contexto de página.
* **Requisições de listagem:** 73 requisições HTTP (coleta primária de toda a base).

---

## 16. Riscos e Mitigações

* **Alteração de hashes nas classes do Next.js (ex.: `ProductSearchCard_card__jn__f`):**
  * *Mitigação:* Usar seletores por prefixo CSS (`a[class*="ProductSearchCard_card__"]`) ou busca por atributos semânticos (`href*="/revista-natura/produtos/"`).
* **Rate Limiting:**
  * *Mitigação:* Implementação de `REQUEST_DELAY` configurável (padrão 0.5s a 1.0s), headers consistentes de navegador e retries automáticos com exponential backoff.
* **Páginas Vazias ou com Erro:**
  * *Mitigação:* Tabela `crawl_pages` e `crawl_errors` registrando status HTTP, com capacidade de reprocessar páginas falhas sem reiniciar a coleta do zero.

---

## 17. Limitações

* A listagem de produtos fornece: Nome, Código, Preço atual, Preço anterior (se em promoção), Imagem do produto, Ciclo atual, Página do catálogo atual e Link para o produto.
* A composição de kits e descrição detalhada de ingredientes só é obtida abrindo a página individual do produto.

---

## 18. Evidências

Arquivos reais obtidos e armazenados em `tests/fixtures/brcatalogos/`:
* `homepage.html` (329 KB)
* `page_01.html` (329 KB)
* `page_middle.html` (329 KB)
* `page_last.html` (275 KB)
* `product_sample.html` (200 KB)
