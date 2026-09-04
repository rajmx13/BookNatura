import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { BookOpen, Calendar, ArrowRight, Layers } from 'lucide-react';

interface CatalogsProps {
  onSelectCycle: (cycle: string) => void;
}

export const Catalogs: React.FC<CatalogsProps> = ({ onSelectCycle }) => {
  const [catalogs, setCatalogs] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getCatalogs(), api.getCycles()])
      .then(([cats, cycs]) => {
        setCatalogs(cats);
        setCycles(cycs);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Catálogos & Ciclos Registrados</h1>
        <p className="text-xs text-slate-500 mt-1">
          Navegue pelas edições e ciclos históricos da Revista Natura.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {catalogs.map((cat) => (
          <div
            key={cat.id}
            className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm hover:shadow-md hover:border-pink-300 transition-all flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="p-2.5 rounded-xl bg-pink-50 text-pink-600">
                  <BookOpen className="w-5 h-5" />
                </span>
                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                  Ano {cat.year || 2026}
                </span>
              </div>
              <h3 className="font-extrabold text-slate-900 text-lg leading-snug">{cat.name}</h3>
              <p className="text-xs text-slate-500 mt-1">
                Ciclo {cat.cycle || 'Atual'}
              </p>
            </div>

            <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 font-medium">Produtos no Ciclo</span>
                <div className="text-xl font-black text-slate-900">{cat.product_count}</div>
              </div>

              <button
                onClick={() => cat.cycle && onSelectCycle(cat.cycle)}
                className="px-4 py-2 bg-pink-600 hover:bg-pink-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-md shadow-pink-600/20"
              >
                Ver Produtos <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
