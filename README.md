# CATALOGADOR INTELIGENTE DE PRODUTOS (V2.2)

Aplicação corporativa para coleta, organização, armazenamento histórico, normalização, deduplicação, classificação automática, pesquisa e exportação de produtos encontrados em catálogos públicos da internet, iniciando pela fonte **BR Catálogos — Revista Natura**.

---

## 1. Princípio Fundamental de Arquitetura

O sistema separa estritamente a entidade canônica **PRODUTO** de suas aparições em catálogos (**CATALOG_PRODUCT**):

```
PRODUCT
 └── Produto X (Código: 92786, Nome: Água de Colônia infantil Mamãe e Bebê 100 ml)
      ├── CATALOG_PRODUCT → Ciclo 12/2026 (Pág. 155, Preço: R$ 106,90)
      ├── CATALOG_PRODUCT → Ciclo 13/2026 (Pág. 162, Preço: R$ 63,90 - Promoção)
      └── CATALOG_PRODUCT → Ciclo 14/2026 (Pág. 158, Preço: R$ 106,90)
```

Isso viabiliza a manutenção auditável de histórico de preço, promoções, descontos, variações e páginas ao longo do tempo sem criar registros duplicados.

---

## 2. Estrutura do Projeto

```
catalogador/
├── backend/               # FastAPI REST API com endpoints e schemas Pydantic
│   └── app/
│       ├── api/routers/   # Products, Catalogs, Categories, Brands, Crawler, Stats, Export
│       ├── schemas/       # Modelos Pydantic v2
│       └── main.py        # Aplicação FastAPI principal
├── crawler/               # Motor de Coleta e ETL Modular
│   ├── base.py            # BaseCrawler abstrato
│   ├── normalizer.py      # Normalização de texto, remoção de acentos e volumes
│   ├── deduplicator.py    # Algoritmo de deduplicação por código, url e nome
│   ├── classifier.py      # RuleClassifier e ClassificationProvider
│   ├── quality.py         # DataQualityScore (0 a 100 pts)
│   ├── runner.py          # Gerenciador de sessões, retomação e relatórios
│   ├── test.py            # Modo teste (amostra de 5 páginas)
│   └── sources/
│       └── brcatalogos/
│           └── natura.py  # Adaptador real documentado para Natura
├── database/              # Conexão e modelos SQLAlchemy 2.x
│   ├── connection.py      # Engine SQLite / PostgreSQL ready
│   └── models.py          # 14 tabelas relacionais completas
├── frontend/              # Interface Web React + TypeScript + Vite + Tailwind CSS
├── storage/               # Armazenamento local de imagens de produtos
├── tests/                 # Testes unitários e testes de regressão com fixtures reais
│   ├── fixtures/brcatalogos/ # Snapshots HTML reais da fonte
│   ├── test_crawler_natura.py
│   ├── test_normalizer.py
│   ├── test_classification.py
│   └── test_api.py
├── docs/
│   └── analise_fonte.md   # Documentação técnica completa da fonte analisada
├── scripts/
│   ├── init_db.py         # Inicialização e seed de tipos, marcas e linhas
│   └── backup_db.py       # Gerador de snapshots SQLite com timestamp
├── .env.example
├── requirements.txt
└── docker-compose.yml
```

---

## 3. Como Executar

### Opção A: Executável Instalador para Windows (.exe) [Recomendado]
O aplicativo pode ser distribuído como um único arquivo executável instalador que configura o atalho na Área de Trabalho e a Bandeja do Sistema (System Tray):
- **Instalador gerado:** `dist-electron\Catalogador-Inteligente-Instalador-2.1.0.exe`
- **Gerar novo executável:** Dê um duplo clique em **`compilar_executavel.bat`** ou execute `npm run dist`.
- **Recursos do Executável:**
  - Instalação limpa com ícone de alta resolução oficial.
  - Cria automaticamente atalho na **Área de Trabalho (Desktop)** e no **Menu Iniciar**.
  - Roda em segundo plano integrado à **Bandeja do Sistema (System Tray)**.
  - Ao clicar no botão `[X]`, a janela minimiza para a bandeja e exibe notificação.
  - Menu de contexto na bandeja para abrir, ocultar, verificar status e encerrar completamente.
  - Preserva os dados do banco SQLite `catalogador.db` em `%APPDATA%\Catalogador Inteligente\CatalogadorData\`.

---

### Opção B: Início Rápido em Modo de Desenvolvimento (Scripts .bat)
Basta dar um duplo clique em:
- **`iniciar_aplicativo.bat`**: Inicia o Backend, Frontend e abre automaticamente o navegador em `http://localhost:5173`.
- **`parar_aplicativo.bat`**: Encerra os serviços e libera as portas.

---

### Pré-requisitos
- Python 3.10+
- Node.js 18+

### 1. Inicializar o Ambiente Python
```bash
pip install -r requirements.txt
python scripts/init_db.py
```

### 2. Executar o Crawler
- **Modo Teste (5 páginas / 120 produtos):**
  ```bash
  python -m crawler.test
  ```
- **Coleta Completa (todas as 73 páginas / 1.746 produtos):**
  ```bash
  python -m crawler.runner --all
  ```
- **Retomar Sessão Interrompida:**
  ```bash
  python -m crawler.runner --resume <SESSION_ID>
  ```

### 3. Iniciar o Backend FastAPI
```bash
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --reload
```
Documentação interativa Swagger disponível em: `http://127.0.0.1:8000/docs`

### 4. Iniciar o Frontend React
```bash
cd frontend
npm install
npm run dev
```
Interface disponível em: `http://localhost:5173`

---

## 4. Testes Automatizados de Regressão

O projeto conta com testes unitários e de regressão utilizando as fixtures reais extraídas da fonte em `tests/fixtures/brcatalogos/`:

```bash
python -m pytest -v
```

---

## 5. Endpoints Principais da API

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/products` | Catálogo paginado com filtros avançados |
| `GET` | `/api/products/{id}` | Detalhes, histórico temporal de preços e aparições |
| `GET` | `/api/products/code/{code}` | Busca por código SKU Natura |
| `GET` | `/api/statistics` | Indicadores de qualidade, contadores e distribuições |
| `GET` | `/api/catalogs` | Edições e ciclos da revista com contagem |
| `POST` | `/api/crawler/start` | Dispara coleta completa em background |
| `POST` | `/api/crawler/test` | Dispara coleta de teste em background |
| `POST` | `/api/crawler/stop` | Pausa a coleta em andamento |
| `GET` | `/api/export/products.csv` | Exporta produtos filtrados para CSV |
| `GET` | `/api/export/products.xlsx` | Exporta produtos filtrados para Excel |
| `POST` | `/api/database/backup` | Gera snapshot do banco SQLite com timestamp |
