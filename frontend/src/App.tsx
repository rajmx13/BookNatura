import React, { useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Products } from './pages/Products';
import { ProductDetail } from './pages/ProductDetail';
import { Catalogs } from './pages/Catalogs';
import { CrawlerManager } from './pages/CrawlerManager';
import { Statistics } from './pages/Statistics';
import { Export } from './pages/Export';
import { api } from './api/client';
import { Power, CheckCircle2 } from 'lucide-react';

export const App: React.FC = () => {
  const isLocalDesktop =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      !!(window as any).electronAPI?.isElectron ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1');

  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [productFilters, setProductFilters] = useState<Record<string, any>>({});
  const [showShutdownConfirm, setShowShutdownConfirm] = useState(false);
  const [isShuttingDown, setIsShuttingDown] = useState(false);
  const [shutdownSuccess, setShutdownSuccess] = useState(false);

  const handleNavigate = (tab: string, filters: Record<string, any> = {}) => {
    setProductFilters(filters);
    setSelectedProductId(null);
    setCurrentTab(tab);
  };

  const handleSelectProduct = (productId: number) => {
    setSelectedProductId(productId);
  };

  const handleBackToProducts = () => {
    setSelectedProductId(null);
  };

  const handleSelectCycle = (cycle: string) => {
    handleNavigate('products', { cycle });
  };

  const handleConfirmShutdown = async () => {
    setIsShuttingDown(true);

    // Se estiver executando no Electron, encerra a aplicacao de forma nativa e completa
    if ((window as any).electronAPI?.quitApp) {
      setTimeout(() => {
        (window as any).electronAPI.quitApp();
      }, 500);
      return;
    }

    try {
      await api.shutdownSystem();
    } catch (err) {
      console.warn('Servidores recebendo comando de encerramento...', err);
    }
    setShutdownSuccess(true);
    setIsShuttingDown(false);

    // Tentar fechar a janela/aba automaticamente no navegador
    try {
      window.close();
      setTimeout(() => {
        window.open('', '_self');
        window.close();
      }, 300);
    } catch (e) {
      console.log('Fechamento da aba restrito pelo navegador:', e);
    }
  };

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <Sidebar
        currentTab={selectedProductId ? 'products' : currentTab}
        setCurrentTab={(tab) => {
          setSelectedProductId(null);
          setCurrentTab(tab);
        }}
        onShutdown={isLocalDesktop ? () => setShowShutdownConfirm(true) : undefined}
      />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200/80 px-8 flex items-center justify-between sticky top-0 z-30 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-pink-600 bg-pink-50 px-2.5 py-1 rounded-full border border-pink-200">
              BR Catálogos — Natura
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-600">
              {selectedProductId
                ? 'Detalhes do Produto'
                : currentTab === 'dashboard'
                ? 'Painel Geral'
                : currentTab === 'products'
                ? 'Catálogo de Produtos'
                : currentTab === 'catalogs'
                ? 'Catálogos e Ciclos'
                : currentTab === 'crawler'
                ? 'Coleta & ETL'
                : currentTab === 'statistics'
                ? 'Estatísticas'
                : 'Exportação'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-xs font-semibold text-slate-500">
              Versão 2.1 · SQLite Histórico
            </div>
            {isLocalDesktop && (
              <button
                onClick={() => setShowShutdownConfirm(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-colors shadow-sm cursor-pointer"
                title="Encerrar serviços e fechar aplicação"
              >
                <Power className="w-3.5 h-3.5" />
                <span>Sair</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Container */}
        <div className="p-8 max-w-7xl w-full mx-auto flex-1">
          {selectedProductId ? (
            <ProductDetail
              productId={selectedProductId}
              onBack={handleBackToProducts}
              onSelectProduct={handleSelectProduct}
            />
          ) : (
            <>
              {currentTab === 'dashboard' && <Dashboard onNavigate={handleNavigate} />}
              {currentTab === 'products' && (
                <Products
                  initialFilters={productFilters}
                  onSelectProduct={handleSelectProduct}
                />
              )}
              {currentTab === 'catalogs' && <Catalogs onSelectCycle={handleSelectCycle} />}
              {currentTab === 'crawler' && <CrawlerManager />}
              {currentTab === 'statistics' && <Statistics />}
              {currentTab === 'export' && <Export />}
            </>
          )}
        </div>
      </main>

      {/* Confirmation Modal */}
      {showShutdownConfirm && !shutdownSuccess && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-200">
            <div className="flex items-center gap-3 mb-4 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center">
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Encerrar Aplicação</h3>
                <p className="text-xs text-slate-500">Confirmação de fechamento</p>
              </div>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Deseja realmente sair? Isso encerrará os servidores locais e <strong>fechará as telas de terminal (CMD)</strong> do Backend e Frontend.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setShowShutdownConfirm(false)}
                disabled={isShuttingDown}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmShutdown}
                disabled={isShuttingDown}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 flex items-center gap-2 transition-all cursor-pointer"
              >
                {isShuttingDown ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Encerrando...</span>
                  </>
                ) : (
                  <>
                    <Power className="w-3.5 h-3.5" />
                    <span>Sim, Sair e Fechar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shutdown Completed Screen */}
      {shutdownSuccess && (
        <div className="fixed inset-0 bg-slate-950 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl text-white">
            <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold mb-2">Aplicação Encerrada</h2>
            <p className="text-sm text-slate-400 mb-6">
              Os servidores e as telas de terminal (CMD) foram finalizados com sucesso.
            </p>
            <p className="text-xs text-slate-500 mb-6">
              Se o seu navegador bloqueou o fechamento automático da aba, basta clicar no botão abaixo ou fechar a aba manualmente.
            </p>
            <button
              onClick={() => {
                window.close();
                window.open('', '_self');
                window.close();
              }}
              className="w-full py-3 px-4 bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold rounded-xl transition-all shadow-lg shadow-rose-600/20 cursor-pointer"
            >
              Fechar Esta Aba Agora
            </button>
          </div>
        </div>
      )}
    </div>
    </MotionConfig>
  );
};
