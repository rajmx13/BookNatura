import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { Products } from './pages/Products';
import { ProductDetail } from './pages/ProductDetail';
import { Catalogs } from './pages/Catalogs';
import { CrawlerManager } from './pages/CrawlerManager';
import { Statistics } from './pages/Statistics';
import { Export } from './pages/Export';

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [productFilters, setProductFilters] = useState<Record<string, any>>({});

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

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Sidebar */}
      <Sidebar
        currentTab={selectedProductId ? 'products' : currentTab}
        setCurrentTab={(tab) => {
          setSelectedProductId(null);
          setCurrentTab(tab);
        }}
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

          <div className="text-xs font-semibold text-slate-500">
            Versão 2.1 · SQLite Histórico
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
    </div>
  );
};
