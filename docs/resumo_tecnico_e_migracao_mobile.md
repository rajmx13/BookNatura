# Resumo Técnico e Plano de Migração Mobile
**Projeto:** Catalogador Inteligente de Produtos (V2.2)  
**Data:** 11/09/2026  
**Objetivo:** Documentar as funcionalidades, stack de tecnologias, arquitetura atual e o roteiro de viabilidade técnica para compilação e publicação nativa na **Google Play Store (Android)** e **Apple App Store (iOS)**.

---

## 1. Visão Geral e Finalidade

O **Catalogador Inteligente** é uma aplicação voltada para coleta automatizada (web crawler/scraping), normalização, auditoria de qualidade, classificação e análise histórica de preços e catálogos da revista **Natura** (via BR Catálogos).

### Princípio Canônico de Modelagem:
O sistema separa de forma estrita:
- **`Product` (Entidade Canônica):** Código SKU, nome original, nome normalizado, marca, linha, categoria, subcategoria, tipo de produto, volume, características (refil, kit, combo, presente) e índice de qualidade dos dados.
- **`CatalogProduct` e `Price` (Instância Temporal):** Rastreia as aparições em cada ciclo/ano, número da página da revista, preço regular, preço promocional e percentual de desconto.

---

## 2. Funcionalidades Principais

1. **Dashboard & KPIs:**
   - Contadores consolidados: total de produtos únicos, promoções ativas, kits & combos e refis sustentáveis.
   - Acesso rápido a filtros pré-definidos.

2. **Catálogo de Produtos:**
   - Busca textual instantânea por nome, SKU ou descrição.
   - Filtros combinados: Categoria, Linha, Tipo, Promoção, Kit, Combo, Refil e Score de Qualidade.
   - Alternância de visualização: Grade de Cards Visuais ou Tabela Analítica.
   - Ordenação dinâmica e paginação.

3. **Detalhes do Produto & Gráfico Histórico de Preços:**
   - Ficha técnica completa e galeria de fotos.
   - **Gráfico Temporal Interativo (SVG Nativo):** Exibe a flutuação do preço ciclo a ciclo, preço mínimo histórico, preço médio, preço máximo e promoções.
   - Histórico auditável de aparições em catálogos passados e atuais com número de página.

4. **Catálogos & Ciclos:**
   - Navegação por edições, anos e ciclos de revistas da Natura com contagem de produtos associados.

5. **Motor de Coleta, ETL & Crawler Manager:**
   - Web crawler assíncrono modular (BeautifulSoup, lxml, Requests/HTTPX).
   - Agendador automático em background (`CycleScheduler`) para detecção periódica de novos ciclos/revistas.
   - Pipeline de ETL:
     - **Normalizador de Texto e Volumes (`ProductNormalizer`):** Padronização de nomes e unidades.
     - **Classificador Baseado em Regras (`RuleClassifier`):** Classificação automática por palavras-chave.
     - **Deduplicador (`ProductDeduplicator`):** Prevenção de duplicidade por SKU, URLs e nomes.
     - **Avaliador de Qualidade (`DataQualityScorer`):** Pontuação de completude cadastral (0 a 100).
   - Gerenciador de download de imagens em cache local (`storage/`).
   - Monitoramento com controle de sessões, pausa, retomação e reprocessamento de erros.

6. **Estatísticas & Análise:**
   - Distribuições por linha, categoria, status e nível de qualidade.

7. **Exportação & Backups:**
   - Exportação em **Excel (.xlsx)**, **CSV** e **JSON**.
   - Geração de snapshots com timestamp do banco de dados SQLite.

---

## 3. Stack Tecnológica Atual

| Camada | Tecnologias / Bibliotecas |
|---|---|
| **Frontend** | React 18.3, TypeScript 5.4, Vite 5.2, Tailwind CSS 3.4, Lucide React, SVG Nativo (gráficos) |
| **Backend API** | Python 3.10+, FastAPI 0.110+, Uvicorn 0.28+, Pydantic v2.6+ |
| **Banco de Dados** | SQLite 3.x (arquivo local `catalogador.db`) via SQLAlchemy 2.0+ |
| **Crawler & Scraping** | BeautifulSoup4 4.12+, lxml 5.1+, Requests 2.31+, HTTPX 0.27+ |
| **Processamento e Análise** | Pillow (PIL) 10.2+, Pandas 2.0+, OpenPyXL 3.1+ |
| **Desktop Wrapper** | Electron 33.2+, PyInstaller (binário Windows) |

---

## 4. Arquitetura Atual

A aplicação opera atualmente no modelo **Monólito Local Desacoplado para Desktop**:
- O **Electron** gerencia a janela e a bandeja do sistema (Tray), além de iniciar o executável do backend FastAPI via `child_process.spawn`.
- O **FastAPI** roda em `http://127.0.0.1:8000`.
- O banco SQLite (`catalogador.db`) e o diretório de imagens (`storage/`) ficam gravados localmente no disco do usuário.

---

## 5. Avaliação para Compilação e Publicação Mobile (Android e iOS)

### Desafios da Arquitetura Atual no Dispositivo Móvel:
1. **Incompatibilidade do Runtime Python:**
   - O iOS (App Store) proíbe expressamente subprocessos de servidores locais e compiladores JIT.
   - No Android, embora existam wrappers como Chaquopy/Kivy, manter Uvicorn, Pandas e BeautifulSoup rodando dentro de um smartphone drena a bateria, consome memória excessiva e o sistema operacional encerra o processo em segundo plano.
2. **Centralização dos Dados:**
   - Cada usuário móvel não deve rodar um crawler individual no aparelho. Os dados dos ciclos e preços devem ser processados centralizadamente na nuvem e consumidos pelos celulares via API REST.
3. **Interface Desktop:**
   - A barra lateral fixa (`Sidebar`) e as tabelas largas precisam de adaptação para layouts verticais móveis (375px a 430px).

---

## 6. Roteiro Passo a Passo para Publicação Mobile

```
[Passo 1: Nuvem]           [Passo 2: UI Mobile]         [Passo 3: Capacitor]       [Passo 4: Lojas]
FastAPI + DB Central  ──►  Bottom Bar + Drawer   ──►   Android Studio & Xcode ──► Play Store & App Store
```

### Passo 1: Desacoplar o Backend e Hospedar na Nuvem
- **Deploy da API:** Subir a pasta `backend/` e `crawler/` em um serviço de nuvem (Render, Railway, Fly.io, AWS ou DigitalOcean).
- **Banco Central:** Migrar o SQLite para PostgreSQL gerenciado (ou manter SQLite em volume persistente na VPS). O SQLAlchemy já está pronto para isso via `DATABASE_URL`.
- **Armazenamento de Imagens:** Migrar o diretório `storage/` para um bucket S3/Cloudflare R2 com CDN.
- **Crawler Automatizado:** O crawler passa a rodar em background no servidor periodicamente, mantendo o banco de dados sempre atualizado para todos os aplicativos móveis.

### Passo 2: Adaptação do Frontend (Mobile-First)
- Substituir a `Sidebar` desktop por uma **Barra de Navegação Inferior (Bottom Navigation Bar)**.
- Adicionar gavetas retráteis (**Bottom Sheets**) para os filtros avançados.
- Adaptar o grid de produtos para lista vertical com rolagem infinita.
- Adaptar o gráfico SVG de preços para telas estreitas (largura 100% com gestos de toque).
- Remover botões desktop locais (ex: botão de "Encerrar Servidor").

### Passo 3: Envelopamento Nativo com Capacitor (Recomendado)
O **Capacitor** permite transformar o frontend React existente em aplicativo nativo sem precisar reescrever o código do zero:
```bash
cd frontend
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
npx cap init "Catalogador Natura" "com.seunome.catnatura"
npm run build
npx cap add android
npx cap add ios
```
- Dá acesso a recursos nativos do aparelho (Notificações push de novos ciclos, Compartilhamento no WhatsApp, Splash screen e Status bar).

### Passo 4: Requisitos de Publicação nas Lojas

#### Google Play Store (Android):
1. Taxa única de US$ 25 no Google Play Console.
2. Cumprir a exigência de **teste fechado com pelo menos 12 a 20 testadores por 14 dias** (política para novas contas).
3. Gerar o pacote assinado `.aab` (Android App Bundle) via Android Studio.

#### Apple App Store (iOS):
1. Assinatura anual de US$ 99/ano no Apple Developer Program.
2. Necessário um computador **Mac (macOS)** com **Xcode** para compilar e assinar o pacote `.ipa`.
3. **Atenção Crítica de Revisão (Direitos de Marca):** O aplicativo não pode se passar por aplicativo oficial da Natura. Deve ser intitulado como *"Guia de Catálogos e Preços - Consultoria"* ou similar, contendo aviso explícito (*disclaimer*) de que não possui vínculo oficial com a Natura Cosméticos S.A.
4. Obrigatório possuir página pública com **Política de Privacidade (LGPD/GDPR)**.
