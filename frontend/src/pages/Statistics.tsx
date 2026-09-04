import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { StatisticsData } from '../types';
import {
  BarChart3,
  TrendingUp,
  Package,
  Layers,
  Sparkles,
  PieChart,
  ShieldCheck
} from 'lucide-react';

export const Statistics: React.FC = () => {
  const [stats, setStats] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getStatistics()
      .then(setStats)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Estatísticas e Métricas da Base</h1>
        <p className="text-xs text-slate-500 mt-1">
          Análise quantitativa, distribuição de catálogo e integridade da base de produtos.
        </p>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="text-3xl font-black text-slate-900">{stats.total_products}</div>
          <div className="text-xs font-semibold text-slate-400 mt-1">Produtos Canônicos</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="text-3xl font-black text-pink-600">{stats.total_lines}</div>
          <div className="text-xs font-semibold text-slate-400 mt-1">Linhas Identificadas</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="text-3xl font-black text-indigo-600">{stats.total_categories}</div>
          <div className="text-xs font-semibold text-slate-400 mt-1">Categorias Mapeadas</div>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="text-3xl font-black text-emerald-600">{stats.average_quality_score}%</div>
          <div className="text-xs font-semibold text-slate-400 mt-1">Qualidade Geral dos Dados</div>
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Categories Bar Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">Produtos por Categoria</h3>
          </div>
          <div className="space-y-3">
            {stats.categories_distribution.map((cat, idx) => {
              const pct = Math.round((cat.count / stats.total_products) * 100);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>{cat.name}</span>
                    <span className="text-slate-500">{cat.count} itens ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-indigo-600 h-2.5 rounded-full"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Lines Bar Chart */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-pink-600" />
            <h3 className="font-bold text-slate-900 text-base">Produtos por Linha</h3>
          </div>
          <div className="space-y-3">
            {stats.lines_distribution.map((line, idx) => {
              const pct = Math.round((line.count / stats.total_products) * 100);
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>{line.name}</span>
                    <span className="text-slate-500">{line.count} itens ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-pink-600 h-2.5 rounded-full"
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
