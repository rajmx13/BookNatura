import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { StatisticsData } from '../types';
import {
  Package,
  Gift,
  Flame,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  BookOpen,
  ArrowUpRight,
  TrendingUp,
  Clock
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string, filter?: Record<string, any>) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = async () => {
    try {
      setLoading(true);
      const data = await api.getStatistics();
      setStats(data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  const kpis = [
    {
      title: 'Total de Produtos',
      value: stats.total_products,
      desc: 'Base canônica histórica',
      icon: Package,
      color: 'from-blue-600 to-indigo-600',
      action: () => onNavigate('products')
    },
    {
      title: 'Promoções Ativas',
      value: stats.total_promotions,
      desc: 'Itens com preço promocional',
      icon: Flame,
      color: 'from-amber-500 to-rose-500',
      action: () => onNavigate('products', { promotion: true })
    },
    {
      title: 'Kits & Combos',
      value: stats.total_kits + stats.total_combos,
      desc: `${stats.total_kits} kits · ${stats.total_combos} combos`,
      icon: Gift,
      color: 'from-emerald-500 to-teal-600',
      action: () => onNavigate('products', { kit: true })
    },
    {
      title: 'Refis Econômicos',
      value: stats.total_refills,
      desc: 'Itens de reposição sustentável',
      icon: RotateCcw,
      color: 'from-purple-600 to-pink-600',
      action: () => onNavigate('products', { refill: true })
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-8 text-white shadow-xl">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/20 text-pink-300 text-xs font-semibold border border-pink-500/30">
              <Sparkles className="w-3.5 h-3.5" /> Natura Ciclo Atual
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight">Catalogador Inteligente</h1>
            <p className="text-slate-300 max-w-xl text-sm">
              Base de dados histórica contendo {stats.total_products.toLocaleString('pt-BR')} produtos coletados da revista Natura, com separação canônica entre produto e aparições nos ciclos.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => onNavigate('products')}
              className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-semibold text-sm shadow-lg shadow-pink-600/30 transition-all flex items-center gap-2"
            >
              Ver Produtos <ArrowUpRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('crawler')}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700 transition-all"
            >
              Gerenciar Coleta
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              onClick={kpi.action}
              className="group bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-pink-300 transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-semibold text-slate-500">{kpi.title}</span>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${kpi.color} flex items-center justify-center text-white shadow-md`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <div>
                <div className="text-3xl font-black text-slate-900 group-hover:text-pink-600 transition-colors">
                  {kpi.value.toLocaleString('pt-BR')}
                </div>
                <div className="text-xs text-slate-400 mt-1 font-medium">{kpi.desc}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quality and Latest Crawl Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Data Quality Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                Qualidade da Base
              </h3>
              <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                Auditável
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Pontuação com pesos para código, nome, imagem, preço, categoria e catálogo.
            </p>

            <div className="text-center my-4">
              <div className="text-5xl font-black text-slate-900">
                {stats.average_quality_score}<span className="text-2xl text-slate-400 font-semibold">%</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">Pontuação Média Geral</p>
            </div>

            <div className="space-y-2 mt-6 text-xs">
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Alta Qualidade (≥70 pts):</span>
                <span className="text-emerald-600 font-bold">{stats.quality_high_count}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Revisão Sugerida (&lt;70 pts):</span>
                <span className="text-amber-600 font-bold">{stats.quality_flagged_count}</span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Com Imagem Registrada:</span>
                <span className="text-blue-600 font-bold">{stats.products_with_images_count}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Categories Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              Principais Categorias
            </h3>
            <p className="text-xs text-slate-500 mb-4">Distribuição taxonômica dos produtos</p>

            <div className="space-y-3">
              {stats.categories_distribution.slice(0, 5).map((cat, idx) => {
                const pct = Math.round((cat.count / stats.total_products) * 100);
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700">
                      <span>{cat.name}</span>
                      <span className="text-slate-500">{cat.count} ({pct}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-600 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.max(pct, 5)}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Lines Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-800 mb-2 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pink-500" />
              Linhas Natura Mais Populares
            </h3>
            <p className="text-xs text-slate-500 mb-4">Classificação automática por linha</p>

            <div className="space-y-2.5">
              {stats.lines_distribution.slice(0, 6).map((line, idx) => (
                <div
                  key={idx}
                  onClick={() => onNavigate('products', { line: line.name })}
                  className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer text-xs font-medium text-slate-700 transition-colors"
                >
                  <span className="font-semibold text-slate-800">{line.name}</span>
                  <span className="bg-pink-50 text-pink-700 font-bold px-2 py-0.5 rounded-md border border-pink-200">
                    {line.count} itens
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
