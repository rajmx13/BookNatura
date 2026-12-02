import React, { useEffect, useState } from 'react';
import { api, getMediaUrl } from '../api/client';
import { ProductDetail as ProductDetailType } from '../types';
import {
  ArrowLeft,
  Package,
  Calendar,
  BookOpen,
  Tag,
  Flame,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  ExternalLink,
  Sparkles,
  RotateCcw,
  Gift
} from 'lucide-react';
import { PriceHistoryChart } from '../components/PriceHistoryChart';

interface ProductDetailProps {
  productId: number;
  onBack: () => void;
  onSelectProduct: (id: number) => void;
}

export const ProductDetail: React.FC<ProductDetailProps> = ({ productId, onBack, onSelectProduct }) => {
  const [product, setProduct] = useState<ProductDetailType | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDetail = async () => {
      try {
        setLoading(true);
        const data = await api.getProductById(productId);
        setProduct(data);
      } catch (err) {
        console.error('Failed to load product:', err);
      } finally {
        setLoading(false);
      }
    };
    loadDetail();
  }, [productId]);

  if (loading || !product) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  const mainImg = product.images.find(img => img.is_main) || product.images[0];

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-pink-600 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar para o catálogo
      </button>

      {/* Main Details Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Product Images */}
        <div className="lg:col-span-5 space-y-4">
          <div className="relative aspect-[3/4] bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 flex items-center justify-center">
            {mainImg && (
              <img
                src={getMediaUrl(mainImg.local_path || mainImg.image_url_original)}
                alt={product.name_original}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.currentTarget as HTMLElement).style.display = 'none';
                  const fb = (e.currentTarget as HTMLElement).parentElement?.querySelector('.img-fallback');
                  if (fb) fb.classList.remove('hidden');
                }}
              />
            )}
            <div className={`img-fallback flex items-center justify-center ${mainImg ? 'hidden' : ''}`}>
              <Package className="w-16 h-16 text-slate-300" />
            </div>

            {product.is_promotion && (
              <span className="absolute top-4 left-4 bg-rose-500 text-white text-xs font-black uppercase px-3 py-1.5 rounded-full shadow-lg flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5" /> Promoção
              </span>
            )}

            <span className="absolute top-4 right-4 bg-emerald-500 text-white text-xs font-bold px-3 py-1 rounded-md shadow-sm">
              Qualidade {product.data_quality_score}/100
            </span>
          </div>

          {/* Thumbnails if multiple images */}
          {product.images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {product.images.map((img) => (
                <div key={img.id} className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0">
                  <img src={getMediaUrl(img.local_path || img.image_url_original)} alt="" className="w-full h-full object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Info & Price */}
        <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-pink-600">
              <span>{product.brand_name || 'Natura'}</span>
              {product.line_name && <span>· {product.line_name}</span>}
              {product.category_name && <span>· {product.category_name}</span>}
            </div>

            <h1 className="text-2xl lg:text-3xl font-extrabold text-slate-900 leading-tight">
              {product.name_original}
            </h1>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              {product.product_code && (
                <span className="bg-slate-100 text-slate-700 text-xs font-mono font-bold px-3 py-1 rounded-lg border border-slate-200">
                  Cód. {product.product_code}
                </span>
              )}
              {product.volume && (
                <span className="bg-blue-50 text-blue-700 text-xs font-bold px-3 py-1 rounded-lg border border-blue-200">
                  Volume: {product.volume}
                </span>
              )}
              {product.is_refill && (
                <span className="bg-purple-50 text-purple-700 text-xs font-bold px-3 py-1 rounded-lg border border-purple-200 flex items-center gap-1">
                  <RotateCcw className="w-3 h-3" /> Refil
                </span>
              )}
              {product.is_kit && (
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                  <Gift className="w-3 h-3" /> Kit
                </span>
              )}
            </div>

            {/* Description */}
            {product.description && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-slate-700 text-sm leading-relaxed">
                <h4 className="font-bold text-slate-900 mb-1">Descrição do Produto:</h4>
                <p>{product.description}</p>
              </div>
            )}
          </div>

          {/* Pricing Box */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-pink-50 to-rose-50 border border-pink-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-pink-700 uppercase tracking-wider">Preço Atual no Catálogo</span>
              <div className="flex items-baseline gap-3 mt-1">
                {product.promotional_price ? (
                  <>
                    <span className="text-3xl font-black text-rose-600">
                      R$ {product.promotional_price.toFixed(2).replace('.', ',')}
                    </span>
                    {product.current_price && (
                      <span className="text-sm text-slate-400 line-through">
                        R$ {product.current_price.toFixed(2).replace('.', ',')}
                      </span>
                    )}
                    {product.discount_percentage && (
                      <span className="text-xs font-extrabold bg-rose-600 text-white px-2 py-0.5 rounded-md">
                        -{product.discount_percentage}%
                      </span>
                    )}
                  </>
                ) : product.current_price ? (
                  <span className="text-3xl font-black text-slate-900">
                    R$ {product.current_price.toFixed(2).replace('.', ',')}
                  </span>
                ) : (
                  <span className="text-slate-500 font-semibold">Preço sob consulta</span>
                )}
              </div>
            </div>

            {product.source_url && (
              <a
                href={product.source_url}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 bg-white hover:bg-pink-600 hover:text-white text-pink-700 text-xs font-bold rounded-xl border border-pink-200 shadow-sm transition-all flex items-center gap-1.5 self-start sm:self-center"
              >
                Abrir na Fonte <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Price History Visual Curve Chart */}
      <PriceHistoryChart
        catalogAppearances={product.catalog_appearances}
        priceHistory={product.price_history}
        currentPrice={product.current_price}
        promotionalPrice={product.promotional_price}
        discountPercentage={product.discount_percentage}
        minHistoricalPrice={product.min_historical_price}
        maxHistoricalPrice={product.max_historical_price}
        avgHistoricalPrice={product.avg_historical_price}
      />

      {/* Historical Appearances & Price History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Catálogos / Ciclos */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Presença nos Catálogos & Ciclos</h3>
          </div>
          <p className="text-xs text-slate-500">
            Registro de aparições e páginas em cada edição da revista Natura.
          </p>

          <div className="divide-y divide-slate-100 text-xs">
            {product.catalog_appearances.length === 0 ? (
              <p className="py-4 text-slate-400">Nenhum histórico registrado.</p>
            ) : (
              product.catalog_appearances.map((app) => (
                <div key={app.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-800">{app.catalog_name}</span>
                    <div className="text-slate-400 text-[11px]">
                      {app.cycle && <span>Ciclo {app.cycle} · </span>}
                      {app.catalog_page && <span>Pág. {app.catalog_page}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    {app.promotional_price ? (
                      <div>
                        <span className="font-black text-rose-600">R$ {app.promotional_price.toFixed(2).replace('.', ',')}</span>
                        {app.price && <div className="text-[10px] text-slate-400 line-through">R$ {app.price.toFixed(2).replace('.', ',')}</div>}
                      </div>
                    ) : app.price ? (
                      <span className="font-bold text-slate-900">R$ {app.price.toFixed(2).replace('.', ',')}</span>
                    ) : (
                      <span className="text-slate-400">Não informado</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Histórico Temporal de Preços */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-base">Histórico de Variação de Preço</h3>
          </div>
          <p className="text-xs text-slate-500">
            Oscilações de valor coletadas entre edições promocionais e normais.
          </p>

          <div className="divide-y divide-slate-100 text-xs">
            {product.price_history.length === 0 ? (
              <p className="py-4 text-slate-400">Nenhum registro de preço.</p>
            ) : (
              product.price_history.map((pr) => (
                <div key={pr.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-medium text-slate-700">
                      {pr.catalog_name || 'Registro de Coleta'}
                    </span>
                    <div className="text-[10px] text-slate-400">
                      {new Date(pr.created_at).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                  <div className="font-bold text-slate-900">
                    {pr.promotional_price ? (
                      <span className="text-rose-600">R$ {pr.promotional_price.toFixed(2).replace('.', ',')}</span>
                    ) : pr.price ? (
                      <span>R$ {pr.price.toFixed(2).replace('.', ',')}</span>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Related Products */}
      {product.related_products && product.related_products.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-bold text-slate-900">Produtos Relacionados na Mesma Linha</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {product.related_products.map((rp) => (
              <div
                key={rp.id}
                onClick={() => onSelectProduct(rp.id)}
                className="group bg-white p-3 rounded-2xl border border-slate-200/80 hover:border-pink-300 hover:shadow-md cursor-pointer transition-all flex flex-col justify-between"
              >
                <div className="aspect-square bg-slate-100 rounded-xl overflow-hidden mb-2 relative flex items-center justify-center">
                  {rp.main_image_url && (
                    <img
                      src={getMediaUrl(rp.main_image_url)}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                        const fb = (e.currentTarget as HTMLElement).parentElement?.querySelector('.img-fallback');
                        if (fb) fb.classList.remove('hidden');
                      }}
                    />
                  )}
                  <div className={`img-fallback flex items-center justify-center ${rp.main_image_url ? 'hidden' : ''}`}>
                    <Package className="w-8 h-8 text-slate-300" />
                  </div>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-800 line-clamp-2">{rp.name_original}</h4>
                  <div className="text-xs font-bold text-pink-600 mt-1">
                    {rp.promotional_price ? `R$ ${rp.promotional_price.toFixed(2).replace('.', ',')}` : rp.current_price ? `R$ ${rp.current_price.toFixed(2).replace('.', ',')}` : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
