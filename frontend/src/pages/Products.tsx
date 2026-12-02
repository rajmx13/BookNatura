import React, { useState, useEffect } from 'react';
import { api, getMediaUrl } from '../api/client';
import { ProductListItem, PaginatedProducts } from '../types';
import {
  Search,
  LayoutGrid,
  List,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gift,
  RotateCcw,
  Sparkles,
  ExternalLink,
  Tag,
  ShieldCheck,
  AlertCircle,
  Package
} from 'lucide-react';

interface ProductsProps {
  initialFilters?: Record<string, any>;
  onSelectProduct: (productId: number) => void;
}

export const Products: React.FC<ProductsProps> = ({ initialFilters = {}, onSelectProduct }) => {
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [productsData, setProductsData] = useState<PaginatedProducts | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialFilters.category || '');
  const [selectedLine, setSelectedLine] = useState(initialFilters.line || '');
  const [filterCycle, setFilterCycle] = useState(initialFilters.cycle || '');
  const [filterPromo, setFilterPromo] = useState<boolean | undefined>(initialFilters.promotion);
  const [filterKit, setFilterKit] = useState<boolean | undefined>(initialFilters.kit);
  const [filterRefill, setFilterRefill] = useState<boolean | undefined>(initialFilters.refill);
  const [filterQuality, setFilterQuality] = useState(initialFilters.quality || '');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('asc');

  // Metadata dropdowns
  const [categories, setCategories] = useState<any[]>([]);
  const [lines, setLines] = useState<any[]>([]);

  useEffect(() => {
    api.getCategories().then(setCategories).catch(console.error);
    api.getLines().then(setLines).catch(console.error);
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const res = await api.getProducts({
        search,
        category: selectedCategory,
        line: selectedLine,
        cycle: filterCycle,
        promotion: filterPromo,
        kit: filterKit,
        refill: filterRefill,
        quality: filterQuality,
        page,
        limit: 24,
        sort: sortBy,
        order: sortOrder
      });
      setProductsData(res);
    } catch (err) {
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [page, search, selectedCategory, selectedLine, filterCycle, filterPromo, filterKit, filterRefill, filterQuality, sortBy, sortOrder]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadProducts();
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedLine('');
    setFilterCycle('');
    setFilterPromo(undefined);
    setFilterKit(undefined);
    setFilterRefill(undefined);
    setFilterQuality('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Catálogo de Produtos</h1>
          <p className="text-xs text-slate-500 mt-1">
            {productsData ? `${productsData.total.toLocaleString('pt-BR')} produtos cadastrados` : 'Carregando...'}
          </p>
        </div>

        {/* View Switcher and Sorting */}
        <div className="flex items-center gap-3">
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split('-');
              setSortBy(sb);
              setSortOrder(so);
              setPage(1);
            }}
            className="text-xs font-semibold bg-slate-50 border border-slate-200 text-slate-700 rounded-xl px-3 py-2 outline-none focus:border-pink-500"
          >
            <option value="name-asc">Nome (A a Z)</option>
            <option value="name-desc">Nome (Z a A)</option>
            <option value="price-asc">Menor Preço</option>
            <option value="price-desc">Maior Preço</option>
            <option value="quality-desc">Maior Qualidade</option>
          </select>

          <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'grid' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Modo Grid"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'table' ? 'bg-white text-pink-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Modo Tabela"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome, código ou descrição..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-pink-500 focus:bg-white transition-all text-slate-800"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-pink-600 hover:bg-pink-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-pink-600/20 transition-all"
          >
            Buscar
          </button>
        </form>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <span className="font-semibold text-slate-500 flex items-center gap-1 mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Filtros:
          </span>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => { setSelectedCategory(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 font-medium outline-none"
          >
            <option value="">Todas Categorias</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>{c.name} ({c.product_count})</option>
            ))}
          </select>

          {/* Line Dropdown */}
          <select
            value={selectedLine}
            onChange={(e) => { setSelectedLine(e.target.value); setPage(1); }}
            className="bg-slate-50 border border-slate-200 text-slate-700 rounded-lg px-2.5 py-1.5 font-medium outline-none"
          >
            <option value="">Todas Linhas</option>
            {lines.map((l) => (
              <option key={l.id} value={l.name}>{l.name} ({l.product_count})</option>
            ))}
          </select>

          {/* Quick Toggle Buttons */}
          <button
            onClick={() => { setFilterPromo(filterPromo ? undefined : true); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 transition-all ${
              filterPromo ? 'bg-amber-500 text-white border-amber-500 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5" /> Promoção
          </button>

          <button
            onClick={() => { setFilterKit(filterKit ? undefined : true); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 transition-all ${
              filterKit ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Gift className="w-3.5 h-3.5" /> Kits
          </button>

          <button
            onClick={() => { setFilterRefill(filterRefill ? undefined : true); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 transition-all ${
              filterRefill ? 'bg-purple-600 text-white border-purple-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" /> Refis
          </button>

          <button
            onClick={() => { setFilterQuality(filterQuality === 'flagged' ? '' : 'flagged'); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 transition-all ${
              filterQuality === 'flagged' ? 'bg-rose-600 text-white border-rose-600 shadow-sm' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" /> Qualidade &lt; 70
          </button>

          {filterCycle && (
            <button
              onClick={() => { setFilterCycle(''); setPage(1); }}
              className="px-3 py-1.5 rounded-lg border font-semibold flex items-center gap-1 transition-all bg-sky-600 text-white border-sky-600 shadow-sm"
            >
              Ciclo {filterCycle} <span className="ml-1 text-[10px]">✕</span>
            </button>
          )}

          {(selectedCategory || selectedLine || filterCycle || filterPromo !== undefined || filterKit !== undefined || filterRefill !== undefined || filterQuality) && (
            <button
              onClick={clearFilters}
              className="text-pink-600 font-semibold hover:underline ml-2"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      </div>

      {/* Content Area: Grid or Table */}
      {loading ? (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-600"></div>
        </div>
      ) : !productsData || productsData.items.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl text-center border border-slate-200/80">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700">Nenhum produto encontrado</h3>
          <p className="text-xs text-slate-500 mt-1">Tente ajustar os filtros ou a busca.</p>
        </div>
      ) : viewMode === 'grid' ? (
        /* GRID MODE */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {productsData.items.map((prod) => (
            <div
              key={prod.id}
              onClick={() => onSelectProduct(prod.id)}
              className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:border-pink-300 transition-all cursor-pointer flex flex-col justify-between"
            >
              {/* Image Container */}
              <div className="relative aspect-[3/4] bg-slate-100 overflow-hidden flex items-center justify-center">
                {prod.main_image_url && (
                  <img
                    src={getMediaUrl(prod.main_image_url)}
                    alt={prod.name_original}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                      const fb = (e.currentTarget as HTMLElement).parentElement?.querySelector('.img-fallback');
                      if (fb) fb.classList.remove('hidden');
                    }}
                  />
                )}
                <div className={`img-fallback flex items-center justify-center ${prod.main_image_url ? 'hidden' : ''}`}>
                  <Package className="w-12 h-12 text-slate-300" />
                </div>

                {/* Promo Badge */}
                {prod.is_promotion && (
                  <span className="absolute top-3 left-3 bg-rose-500 text-white text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full shadow-md flex items-center gap-1">
                    <Flame className="w-3 h-3" /> Promoção
                  </span>
                )}

                {/* Score Badge */}
                <span className={`absolute top-3 right-3 text-[10px] font-bold px-2 py-0.5 rounded-md shadow-sm border ${
                  prod.data_quality_score >= 70 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  Score {prod.data_quality_score}
                </span>
              </div>

              {/* Product Info */}
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    <span>{prod.line_name || 'Natura'}</span>
                    {prod.volume && <span>· {prod.volume}</span>}
                  </div>
                  <h3 className="font-bold text-slate-800 text-sm leading-snug line-clamp-2 group-hover:text-pink-600 transition-colors">
                    {prod.name_original}
                  </h3>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    {prod.is_promotion && prod.current_price ? (
                      <div className="space-y-0.5">
                        <span className="text-xs text-slate-400 line-through">
                          R$ {prod.current_price.toFixed(2).replace('.', ',')}
                        </span>
                        <div className="text-lg font-black text-rose-600">
                          R$ {prod.promotional_price?.toFixed(2).replace('.', ',')}
                        </div>
                      </div>
                    ) : prod.current_price ? (
                      <div className="text-lg font-black text-slate-900">
                        R$ {prod.current_price.toFixed(2).replace('.', ',')}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 font-medium">Consulte catálogo</span>
                    )}
                  </div>

                  <div className="text-right text-[11px] text-slate-400 font-medium">
                    {prod.product_code && <div>Cód. {prod.product_code}</div>}
                    {prod.catalog_page && <div>Pág. {prod.catalog_page}</div>}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE MODE */
        <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-600 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3 w-14">Img</th>
                  <th className="p-3">Código</th>
                  <th className="p-3">Produto</th>
                  <th className="p-3">Linha</th>
                  <th className="p-3">Categoria</th>
                  <th className="p-3">Tipo</th>
                  <th className="p-3">Preço</th>
                  <th className="p-3">Ciclo</th>
                  <th className="p-3">Pág</th>
                  <th className="p-3 text-center">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {productsData.items.map((prod) => (
                  <tr
                    key={prod.id}
                    onClick={() => onSelectProduct(prod.id)}
                    className="hover:bg-pink-50/50 cursor-pointer transition-colors"
                  >
                    <td className="p-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 flex items-center justify-center">
                        {prod.main_image_url && (
                          <img
                            src={getMediaUrl(prod.main_image_url)}
                            alt=""
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLElement).style.display = 'none';
                              const fb = (e.currentTarget as HTMLElement).parentElement?.querySelector('.img-fallback');
                              if (fb) fb.classList.remove('hidden');
                            }}
                          />
                        )}
                        <div className={`img-fallback flex items-center justify-center ${prod.main_image_url ? 'hidden' : ''}`}>
                          <Package className="w-4 h-4 text-slate-400" />
                        </div>
                      </div>
                    </td>
                    <td className="p-3 font-mono font-semibold text-slate-900">{prod.product_code || '—'}</td>
                    <td className="p-3 font-semibold text-slate-900 max-w-xs truncate">{prod.name_original}</td>
                    <td className="p-3 font-medium">{prod.line_name || '—'}</td>
                    <td className="p-3 font-medium">{prod.category_name || '—'}</td>
                    <td className="p-3">
                      <span className="capitalize px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {prod.product_type}
                      </span>
                    </td>
                    <td className="p-3 font-bold text-slate-900">
                      {prod.promotional_price ? (
                        <span className="text-rose-600 font-black">R$ {prod.promotional_price.toFixed(2).replace('.', ',')}</span>
                      ) : prod.current_price ? (
                        `R$ ${prod.current_price.toFixed(2).replace('.', ',')}`
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="p-3 text-slate-500 font-medium">{prod.cycle || '—'}</td>
                    <td className="p-3 text-slate-500 font-medium">{prod.catalog_page || '—'}</td>
                    <td className="p-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        prod.data_quality_score >= 70 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {prod.data_quality_score}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Footer */}
      {productsData && productsData.total_pages > 1 && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm text-xs font-semibold text-slate-600">
          <div>
            Página <span className="font-bold text-slate-900">{productsData.page}</span> de{' '}
            <span className="font-bold text-slate-900">{productsData.total_pages}</span> ({productsData.total.toLocaleString('pt-BR')} itens)
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 py-1 bg-pink-50 text-pink-700 rounded-lg border border-pink-200">
              {page}
            </span>
            <button
              disabled={page >= productsData.total_pages}
              onClick={() => setPage((p) => Math.min(p + 1, productsData.total_pages))}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
