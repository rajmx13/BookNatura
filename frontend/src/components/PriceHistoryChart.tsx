import React, { useState } from 'react';
import { CatalogAppearance, PriceHistory } from '../types';
import {
  TrendingDown,
  TrendingUp,
  Sparkles,
  Percent,
  Calendar,
  Info
} from 'lucide-react';

interface PriceChartProps {
  catalogAppearances?: CatalogAppearance[];
  priceHistory?: PriceHistory[];
  currentPrice?: number;
  promotionalPrice?: number;
  discountPercentage?: number;
  minHistoricalPrice?: number;
  maxHistoricalPrice?: number;
  avgHistoricalPrice?: number;
}

interface ChartPoint {
  label: string;
  cycle?: string;
  page?: string;
  regularPrice: number;
  promotionalPrice: number;
  isPromo: boolean;
  discount: number;
}

export const PriceHistoryChart: React.FC<PriceChartProps> = ({
  catalogAppearances = [],
  priceHistory = [],
  currentPrice,
  promotionalPrice,
  discountPercentage,
  minHistoricalPrice,
  maxHistoricalPrice,
  avgHistoricalPrice
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(0); // default show first point

  // 1. Build points from catalogAppearances and priceHistory
  const rawPoints: ChartPoint[] = [];

  if (catalogAppearances && catalogAppearances.length > 0) {
    catalogAppearances.forEach((app) => {
      const reg = app.price || currentPrice || 0;
      const promo = app.promotional_price || (app.price ? app.price : (promotionalPrice || reg));
      const isPromo = Boolean(promo && reg && promo < reg);
      const discount = app.discount_percentage || (reg > promo && reg > 0 ? Math.round(((reg - promo) / reg) * 100) : 0);

      if (reg > 0 || promo > 0) {
        rawPoints.push({
          label: app.cycle ? `Ciclo ${app.cycle}` : (app.catalog_name || 'Catálogo'),
          cycle: app.cycle,
          page: app.catalog_page,
          regularPrice: reg,
          promotionalPrice: promo,
          isPromo,
          discount
        });
      }
    });
  }

  // Fallback to price_history if catalog_appearances is empty
  if (rawPoints.length === 0 && priceHistory && priceHistory.length > 0) {
    priceHistory.forEach((pr) => {
      const reg = pr.price || currentPrice || 0;
      const promo = pr.promotional_price || (pr.price ? pr.price : (promotionalPrice || reg));
      const isPromo = Boolean(promo && reg && promo < reg);
      const discount = pr.discount_percentage || (reg > promo && reg > 0 ? Math.round(((reg - promo) / reg) * 100) : 0);

      if (reg > 0 || promo > 0) {
        rawPoints.push({
          label: pr.catalog_name || 'Registro Histórico',
          regularPrice: reg,
          promotionalPrice: promo,
          isPromo,
          discount
        });
      }
    });
  }

  // Fallback to currentPrice / promotionalPrice if both are empty
  if (rawPoints.length === 0 && (currentPrice || promotionalPrice)) {
    const reg = currentPrice || promotionalPrice || 0;
    const promo = promotionalPrice || reg;
    const isPromo = Boolean(promotionalPrice && currentPrice && promotionalPrice < currentPrice);
    const discount = discountPercentage || (reg > promo && reg > 0 ? Math.round(((reg - promo) / reg) * 100) : 0);
    rawPoints.push({
      label: 'Ciclo 05/2024',
      cycle: '05/2024',
      regularPrice: reg,
      promotionalPrice: promo,
      isPromo,
      discount
    });
  }

  // Order points chronologically
  const chronologicalPoints = [...rawPoints].reverse();

  if (chronologicalPoints.length === 0) {
    return (
      <div className="bg-slate-50 p-6 rounded-3xl text-center text-xs text-slate-400 border border-slate-200/80">
        Dados de histórico de preços insuficientes para gerar a curva gráfica.
      </div>
    );
  }

  // 2. Compute Analytical Metrics accurately
  const effectivePrices = chronologicalPoints
    .map((p) => p.promotionalPrice)
    .filter((p) => p > 0);
  const regularPrices = chronologicalPoints
    .map((p) => p.regularPrice)
    .filter((p) => p > 0);

  const candidateMins = [
    ...effectivePrices,
    ...(promotionalPrice != null && promotionalPrice > 0 ? [promotionalPrice] : []),
    ...(minHistoricalPrice != null && minHistoricalPrice > 0 ? [minHistoricalPrice] : [])
  ];
  const candidateMaxs = [
    ...regularPrices,
    ...(currentPrice != null && currentPrice > 0 ? [currentPrice] : []),
    ...(maxHistoricalPrice != null && maxHistoricalPrice > 0 ? [maxHistoricalPrice] : [])
  ];

  const minPrice = candidateMins.length > 0 ? Math.min(...candidateMins) : (currentPrice || 0);
  const maxPrice = candidateMaxs.length > 0 ? Math.max(...candidateMaxs) : (currentPrice || 0);
  const avgPrice = avgHistoricalPrice && avgHistoricalPrice > 0
    ? avgHistoricalPrice
    : (effectivePrices.length > 0 ? effectivePrices.reduce((a, b) => a + b, 0) / effectivePrices.length : minPrice);

  // Percentage variation
  let variation = 0;
  if (maxPrice > 0 && minPrice > 0 && maxPrice > minPrice) {
    variation = Math.round(((maxPrice - minPrice) / maxPrice) * 1000) / 10;
  } else if (discountPercentage) {
    variation = discountPercentage;
  }

  // 3. SVG Dimensions and scales
  const svgWidth = 700;
  const svgHeight = 250;
  const paddingLeft = 80;
  const paddingRight = 50;
  const paddingTop = 45;
  const paddingBottom = 45;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;

  const priceDiff = maxPrice - minPrice;
  const priceRange = priceDiff <= 0 ? (maxPrice * 0.2 || 10) : priceDiff;
  const yMin = Math.max(0, minPrice - priceRange * 0.25);
  const yMax = maxPrice + priceRange * 0.25;

  const isSinglePoint = chronologicalPoints.length === 1;

  const getX = (index: number) => {
    if (isSinglePoint) return paddingLeft + chartWidth / 2;
    return paddingLeft + (index / (chronologicalPoints.length - 1)) * chartWidth;
  };

  const getY = (val: number) => {
    const ratio = (val - yMin) / (yMax - yMin || 1);
    return svgHeight - paddingBottom - ratio * chartHeight;
  };

  // Coords for data points
  const pointsData = chronologicalPoints.map((p, idx) => ({
    index: idx,
    x: getX(idx),
    yNormal: getY(p.regularPrice),
    yPromo: getY(p.promotionalPrice),
    point: p
  }));

  // Build continuous lines & areas
  let normalPath = '';
  let promoPath = '';
  let promoAreaPath = '';

  if (isSinglePoint) {
    const p = pointsData[0];
    const leftX = paddingLeft;
    const rightX = svgWidth - paddingRight;
    const bottomY = svgHeight - paddingBottom;

    normalPath = `M ${leftX} ${p.yNormal} L ${rightX} ${p.yNormal}`;
    promoPath = `M ${leftX} ${p.yPromo} L ${rightX} ${p.yPromo}`;
    promoAreaPath = `M ${leftX} ${p.yPromo} L ${rightX} ${p.yPromo} L ${rightX} ${bottomY} L ${leftX} ${bottomY} Z`;
  } else {
    normalPath = pointsData.reduce((acc, c, idx) => {
      return idx === 0 ? `M ${c.x} ${c.yNormal}` : `${acc} L ${c.x} ${c.yNormal}`;
    }, '');

    promoPath = pointsData.reduce((acc, c, idx) => {
      return idx === 0 ? `M ${c.x} ${c.yPromo}` : `${acc} L ${c.x} ${c.yPromo}`;
    }, '');

    const first = pointsData[0];
    const last = pointsData[pointsData.length - 1];
    const bottomY = svgHeight - paddingBottom;
    promoAreaPath = `${promoPath} L ${last.x} ${bottomY} L ${first.x} ${bottomY} Z`;
  }

  // Active point: hovered takes priority, then clicked selection
  const activeIdx = hoveredIndex !== null ? hoveredIndex : selectedIndex;
  const activeItem = activeIdx !== null && activeIdx < pointsData.length ? pointsData[activeIdx] : null;

  // Mouse move handler on SVG to track closest point reliably
  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = ((e.clientX - rect.left) / rect.width) * svgWidth;
    let closestIdx = 0;
    let minDiff = Infinity;
    pointsData.forEach((d, idx) => {
      const diff = Math.abs(d.x - mouseX);
      if (diff < minDiff) {
        minDiff = diff;
        closestIdx = idx;
      }
    });
    setHoveredIndex(closestIdx);
  };

  const yMaxCoord = getY(maxPrice);
  const yMinCoord = getY(minPrice);
  const yAvgCoord = getY(avgPrice);
  const hasDistinctPrices = maxPrice > minPrice + 0.05;
  const showAvgLine = hasDistinctPrices && Math.abs(yMaxCoord - yAvgCoord) > 26 && Math.abs(yMinCoord - yAvgCoord) > 26;

  // Check if tooltip should flip downwards
  const shouldFlipDown = activeItem && Math.min(activeItem.yNormal, activeItem.yPromo) < 95;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm space-y-6">
      {/* Header & Legend */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-600 flex items-center justify-center font-bold shadow-xs">
              <TrendingDown className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-900 text-lg">Curva Histórica de Variação de Preços</h3>
              <p className="text-xs text-slate-500">
                Trajetória comparativa entre preço de catálogo regular e preços promocionais praticados
              </p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 bg-slate-50 px-4 py-2.5 rounded-2xl border border-slate-100 text-xs font-semibold">
          {/* Preço Normal (Linha cinza/azul) */}
          <div className="flex items-center gap-2 text-slate-700">
            <span className="w-4 h-0.5 bg-blue-500 rounded-full inline-block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 -ml-3.5 border-2 border-white shadow-xs"></span>
            <span className="ml-1.5 font-bold text-slate-700">Preço Normal (Catálogo)</span>
          </div>

          {/* Preço Promocional (Linha verde esmeralda com área) */}
          <div className="flex items-center gap-2 text-emerald-700">
            <div className="relative flex items-center">
              <span className="w-4 h-2 bg-emerald-100 rounded-sm inline-block"></span>
              <span className="absolute top-1/2 left-0 w-4 h-0.5 bg-emerald-600 -translate-y-1/2"></span>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 -ml-3 border-2 border-white shadow-xs"></span>
            </div>
            <span className="ml-1.5 font-bold text-emerald-700">Preço Promocional (Oferta)</span>
          </div>
        </div>
      </div>

      {/* Analytical Metrics Panel: 4 Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Menor Preço Histórico */}
        <div className="bg-gradient-to-br from-emerald-50/80 to-emerald-50/20 border border-emerald-200/90 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider">Menor Preço Histórico</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shadow-xs">
              <TrendingDown className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-emerald-700 tracking-tight">
              R$ {minPrice.toFixed(2).replace('.', ',')}
            </div>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">
              Melhor oportunidade registrada
            </p>
          </div>
        </div>

        {/* 2. Maior Preço Histórico */}
        <div className="bg-gradient-to-br from-blue-50/80 to-blue-50/20 border border-blue-200/90 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Maior Preço Histórico</span>
            <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shadow-xs">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-blue-900 tracking-tight">
              R$ {maxPrice.toFixed(2).replace('.', ',')}
            </div>
            <p className="text-[11px] text-blue-600 font-semibold mt-0.5">
              Preço teto de catálogo
            </p>
          </div>
        </div>

        {/* 3. Preço Médio */}
        <div className="bg-gradient-to-br from-indigo-50/80 to-indigo-50/20 border border-indigo-200/90 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider">Preço Médio</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-black text-indigo-900 tracking-tight">
              R$ {avgPrice.toFixed(2).replace('.', ',')}
            </div>
            <p className="text-[11px] text-indigo-600 font-semibold mt-0.5">
              Média observada nos ciclos
            </p>
          </div>
        </div>

        {/* 4. Variação Percentual */}
        <div className="bg-gradient-to-br from-amber-50/80 to-rose-50/20 border border-amber-200/90 rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Variação Percentual</span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shadow-xs">
              <Percent className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-amber-900 tracking-tight">
                {variation > 0 ? `-${variation.toFixed(1).replace('.', ',')}%` : '0,0%'}
              </span>
              {variation > 0 && (
                <span className="text-[10px] font-black uppercase bg-rose-500 text-white px-2 py-0.5 rounded-md shadow-xs">
                  Economia
                </span>
              )}
            </div>
            <p className="text-[11px] text-amber-700 font-semibold mt-0.5">
              {variation > 0 ? `Diferença entre maior e menor preço` : 'Preço estável'}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive SVG Chart Container with Floating Hover Tooltip */}
      <div className="relative bg-slate-50/50 rounded-2xl p-4 border border-slate-200/70 overflow-visible">
        {/* Floating Tooltip positioned over the active hovered point */}
        {activeItem && (
          <div
            className={`absolute z-30 pointer-events-none transition-all duration-150 ease-out -translate-x-1/2 ${
              shouldFlipDown ? 'translate-y-3 mt-4' : '-translate-y-full mb-3'
            } bg-slate-900/95 backdrop-blur-md text-white px-4 py-3.5 rounded-2xl shadow-2xl border border-slate-700 min-w-[230px]`}
            style={{
              left: `${(activeItem.x / svgWidth) * 100}%`,
              top: `${(Math.min(activeItem.yNormal, activeItem.yPromo) / svgHeight) * 100}%`
            }}
          >
            {/* Tooltip Down or Up Arrow */}
            <div
              className={`absolute left-1/2 ${
                shouldFlipDown ? '-top-1.5 border-l border-t' : '-bottom-1.5 border-r border-b'
              } -translate-x-1/2 w-3 h-3 bg-slate-900 rotate-45 border-slate-700`}
            />

            {/* Ciclo / Edição Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2 mb-2">
              <div className="flex items-center gap-1.5 text-pink-400 font-extrabold text-xs">
                <Calendar className="w-3.5 h-3.5" />
                <span>{activeItem.point.label}</span>
              </div>
              {activeItem.point.page && (
                <span className="text-[10px] font-semibold text-slate-300 bg-slate-800 px-2 py-0.5 rounded-md">
                  Página {activeItem.point.page}
                </span>
              )}
            </div>

            {/* Details */}
            <div className="space-y-1.5 text-xs">
              {/* Preço Normal */}
              <div className="flex items-center justify-between gap-3 text-slate-300">
                <span className="flex items-center gap-1.5 text-[11px]">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  Preço Original:
                </span>
                <span className={`font-bold ${activeItem.point.isPromo ? 'line-through text-slate-400' : 'text-slate-100'}`}>
                  R$ {activeItem.point.regularPrice.toFixed(2).replace('.', ',')}
                </span>
              </div>

              {/* Preço Promocional */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  Preço Promocional:
                </span>
                <span className="font-extrabold text-emerald-400 text-sm">
                  R$ {activeItem.point.promotionalPrice.toFixed(2).replace('.', ',')}
                </span>
              </div>

              {/* Porcentagem de Economia */}
              {activeItem.point.discount > 0 && (
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/80 text-[11px]">
                  <span className="text-rose-400 font-bold">Porcentagem de Economia:</span>
                  <span className="bg-rose-500/20 text-rose-300 font-black px-2 py-0.5 rounded-md border border-rose-500/30">
                    -{activeItem.point.discount}% OFF
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SVG Curve with interactive mouse listeners */}
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto min-w-[580px] overflow-visible cursor-crosshair select-none"
            onMouseMove={handleSvgMouseMove}
            onMouseLeave={() => setHoveredIndex(null)}
          >
            <defs>
              {/* Área Sombreada Verde Esmeralda */}
              <linearGradient id="emeraldAreaGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                <stop offset="85%" stopColor="#10b981" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>

              {/* Linha Normal (Cinza Azulado) */}
              <linearGradient id="normalLineGradient" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid lines & Y Axis values */}
            {/* Max Price Line */}
            <line
              x1={paddingLeft}
              y1={yMaxCoord}
              x2={svgWidth - paddingRight}
              y2={yMaxCoord}
              stroke="#cbd5e1"
              strokeDasharray="4 4"
              strokeWidth="1"
            />
            <text
              x={paddingLeft - 10}
              y={yMaxCoord + 4}
              fill="#475569"
              fontSize="11"
              textAnchor="end"
              fontWeight="700"
            >
              R$ {maxPrice.toFixed(2).replace('.', ',')}
            </text>

            {/* Avg Price Line (only when distinctly positioned) */}
            {showAvgLine && (
              <>
                <line
                  x1={paddingLeft}
                  y1={yAvgCoord}
                  x2={svgWidth - paddingRight}
                  y2={yAvgCoord}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 10}
                  y={yAvgCoord + 4}
                  fill="#94a3b8"
                  fontSize="10"
                  textAnchor="end"
                  fontWeight="600"
                >
                  Média R$ {avgPrice.toFixed(0)}
                </text>
              </>
            )}

            {/* Min Price Line (if different from maxPrice) */}
            {hasDistinctPrices && (
              <>
                <line
                  x1={paddingLeft}
                  y1={yMinCoord}
                  x2={svgWidth - paddingRight}
                  y2={yMinCoord}
                  stroke="#cbd5e1"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={paddingLeft - 10}
                  y={yMinCoord + 4}
                  fill="#059669"
                  fontSize="11"
                  textAnchor="end"
                  fontWeight="700"
                >
                  R$ {minPrice.toFixed(2).replace('.', ',')}
                </text>
              </>
            )}

            {/* 1. Área Sombreada Verde Esmeralda (sob Preço Promocional) */}
            {promoAreaPath && (
              <path
                d={promoAreaPath}
                fill="url(#emeraldAreaGradient)"
                className="transition-all duration-300"
              />
            )}

            {/* 2. Trajetória Preço Normal (Linha Cinza/Azul) */}
            {normalPath && (
              <path
                d={normalPath}
                fill="none"
                stroke="url(#normalLineGradient)"
                strokeWidth={isSinglePoint ? '2' : '2.5'}
                strokeDasharray={isSinglePoint ? '5 5' : 'none'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* 3. Trajetória Preço Promocional (Linha Verde Esmeralda) */}
            {promoPath && (
              <path
                d={promoPath}
                fill="none"
                stroke="#10b981"
                strokeWidth={isSinglePoint ? '2.5' : '3'}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Hover Crosshair Vertical Line */}
            {activeItem && (
              <line
                x1={activeItem.x}
                y1={paddingTop - 15}
                x2={activeItem.x}
                y2={svgHeight - paddingBottom}
                stroke="#64748b"
                strokeDasharray="3 3"
                strokeWidth="1.5"
              />
            )}

            {/* Interactive Data Points & Hover Targets */}
            {pointsData.map((d) => {
              const isActive = activeIdx === d.index;
              return (
                <g key={d.index} className="cursor-pointer" onClick={() => setSelectedIndex(d.index)}>
                  {/* Invisible wide vertical hover strip with pointerEvents="all" */}
                  <rect
                    x={d.x - 40}
                    y={paddingTop - 15}
                    width={80}
                    height={svgHeight - paddingTop - paddingBottom + 35}
                    fill="#ffffff"
                    fillOpacity={0.001}
                    style={{ pointerEvents: 'all' }}
                    onMouseEnter={() => setHoveredIndex(d.index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                  />

                  {/* Marker on Preço Normal (Azul/Cinza) */}
                  <circle
                    cx={d.x}
                    cy={d.yNormal}
                    r={isActive ? 6.5 : 4.5}
                    fill="#3b82f6"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-transform duration-150"
                  />

                  {/* Marker on Preço Promocional (Verde Esmeralda) */}
                  {d.point.isPromo && (
                    <circle
                      cx={d.x}
                      cy={d.yPromo}
                      r={isActive ? 12 : 9}
                      fill="#10b981"
                      fillOpacity={isActive ? 0.4 : 0.25}
                      className="animate-pulse"
                    />
                  )}
                  <circle
                    cx={d.x}
                    cy={d.yPromo}
                    r={isActive ? 7 : 5}
                    fill="#10b981"
                    stroke="#ffffff"
                    strokeWidth="2"
                    className="transition-transform duration-150"
                  />

                  {/* X Axis Cycle Label */}
                  <text
                    x={d.x}
                    y={svgHeight - paddingBottom + 22}
                    fill={isActive ? '#db2777' : '#475569'}
                    fontSize="11"
                    textAnchor="middle"
                    fontWeight={isActive ? '800' : '600'}
                  >
                    {d.point.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Instructions Footer */}
        <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2 px-2">
          <span className="flex items-center gap-1">
            <Info className="w-3.5 h-3.5 text-slate-400" />
            Passe o mouse ou clique sobre o ciclo para visualizar o tooltip flutuante detalhado de preços e economia.
          </span>
          <span className="font-semibold text-slate-500">
            {chronologicalPoints.length} {chronologicalPoints.length === 1 ? 'edição registrada' : 'edições registradas'}
          </span>
        </div>
      </div>
    </div>
  );
};
