import React, { memo, useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { api } from '../api/client';
import { StatisticsData } from '../types';
import {
  Package,
  Gift,
  Flame,
  Sparkles,
  ShieldCheck,
  RotateCcw,
  ArrowUpRight,
  TrendingUp,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (tab: string, filter?: Record<string, any>) => void;
}

interface KpiItem {
  title: string;
  value: number;
  desc: string;
  icon: LucideIcon;
  action: () => void;
}

const ORGANIC_EASE = [0.22, 1, 0.36, 1] as const;

const CARD_SPRING = {
  type: 'spring',
  stiffness: 500,
  damping: 32,
  mass: 0.7,
} as const;

const BUTTON_TAP_TRANSITION = {
  duration: 0.12,
  ease: ORGANIC_EASE,
} as const;

const CONTAINER_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
    },
  },
};

const createSectionVariants = (prefersReducedMotion: boolean): Variants => ({
  hidden: {
    opacity: 0,
    y: prefersReducedMotion ? 0 : 10,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.36,
      ease: ORGANIC_EASE,
    },
  },
});

const DashboardSkeleton: React.FC = memo(() => (
  <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Carregando painel">
    <div className="h-44 rounded-3xl bg-slate-200/80" />
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-36 rounded-2xl bg-white border border-slate-200/75 p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-9 w-9 rounded-xl bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-8 w-20 rounded bg-slate-200" />
            <div className="h-3 w-32 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-80 rounded-2xl bg-white border border-slate-200/75 p-6 space-y-4">
          <div className="h-5 w-40 rounded bg-slate-200" />
          <div className="h-3 w-52 rounded bg-slate-100" />
          <div className="space-y-3 pt-4">
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
            <div className="h-4 w-4/6 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  </div>
));

DashboardSkeleton.displayName = 'DashboardSkeleton';

const KpiCard: React.FC<{ item: KpiItem }> = memo(({ item }) => {
  const Icon = item.icon;
  return (
    <motion.button
      type="button"
      onClick={item.action}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.985 }}
      transition={CARD_SPRING}
      className="group text-left bg-white p-6 rounded-2xl border border-slate-200/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-pink-300/80 transition-colors transition-shadow cursor-pointer flex flex-col justify-between"
    >
      <div className="flex items-center justify-between mb-4 w-full">
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-slate-400">
          {item.title}
        </span>
        <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-600 group-hover:bg-pink-50/80 group-hover:border-pink-200 group-hover:text-pink-600 flex items-center justify-center transition-colors">
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <div className="text-3xl font-bold tracking-tight tabular-nums text-slate-900 group-hover:text-pink-600 transition-colors">
          {item.value.toLocaleString('pt-BR')}
        </div>
        <div className="text-xs text-slate-500 mt-1 font-medium">{item.desc}</div>
      </div>
    </motion.button>
  );
});

KpiCard.displayName = 'KpiCard';

const CategoryBarRow: React.FC<{
  name: string;
  count: number;
  pct: number;
  index: number;
}> = memo(({ name, count, pct, index }) => {
  const ratio = Math.max(pct, 5) / 100;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs font-semibold text-slate-700">
        <span className="truncate pr-2">{name}</span>
        <span className="text-slate-500 tabular-nums shrink-0">
          {count.toLocaleString('pt-BR')} ({pct}%)
        </span>
      </div>
      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
        <motion.div
          className="bg-indigo-600 h-2 rounded-full origin-left"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={{
            duration: 0.55,
            delay: 0.12 + index * 0.04,
            ease: ORGANIC_EASE,
          }}
        />
      </div>
    </div>
  );
});

CategoryBarRow.displayName = 'CategoryBarRow';

const PopularLineRow: React.FC<{
  name: string;
  count: number;
  onSelect: (lineName: string) => void;
}> = memo(({ name, count, onSelect }) => (
  <motion.button
    type="button"
    onClick={() => onSelect(name)}
    whileTap={{ scale: 0.99 }}
    transition={BUTTON_TAP_TRANSITION}
    className="group w-full flex items-center justify-between px-3 py-2 rounded-xl hover:bg-slate-50 cursor-pointer text-xs font-medium text-slate-700 transition-colors text-left"
  >
    <span className="font-semibold text-slate-800 group-hover:text-slate-950 truncate pr-2">
      {name}
    </span>
    <span className="flex items-center gap-1.5 shrink-0">
      <span className="bg-pink-50 text-pink-700 font-bold tabular-nums px-2 py-0.5 rounded-md border border-pink-200/80">
        {count.toLocaleString('pt-BR')} itens
      </span>
      <ChevronRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-pink-500 group-hover:translate-x-0.5 transition-transform transition-colors" />
    </span>
  </motion.button>
));

PopularLineRow.displayName = 'PopularLineRow';

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<StatisticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const prefersReducedMotion = Boolean(useReducedMotion());

  useEffect(() => {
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

    loadStats();
  }, []);

  const sectionVariants = useMemo(
    () => createSectionVariants(prefersReducedMotion),
    [prefersReducedMotion]
  );

  const kpis = useMemo<KpiItem[]>(() => {
    if (!stats) return [];
    return [
      {
        title: 'Total de Produtos',
        value: stats.total_products,
        desc: 'Base canônica histórica',
        icon: Package,
        action: () => onNavigate('products'),
      },
      {
        title: 'Promoções Ativas',
        value: stats.total_promotions,
        desc: 'Itens com preço promocional',
        icon: Flame,
        action: () => onNavigate('products', { promotion: true }),
      },
      {
        title: 'Kits & Combos',
        value: stats.total_kits + stats.total_combos,
        desc: `${stats.total_kits} kits · ${stats.total_combos} combos`,
        icon: Gift,
        action: () => onNavigate('products', { kit: true }),
      },
      {
        title: 'Refis Econômicos',
        value: stats.total_refills,
        desc: 'Itens de reposição sustentável',
        icon: RotateCcw,
        action: () => onNavigate('products', { refill: true }),
      },
    ];
  }, [stats, onNavigate]);

  const handleSelectLine = useMemo(
    () => (lineName: string) => onNavigate('products', { line: lineName }),
    [onNavigate]
  );

  if (loading || !stats) {
    return <DashboardSkeleton />;
  }

  const qualityRatio = Math.min(Math.max(stats.average_quality_score / 100, 0), 1);

  return (
    <motion.div
      className="space-y-6"
      variants={CONTAINER_VARIANTS}
      initial="hidden"
      animate="visible"
    >
      {/* Header Banner */}
      <motion.section
        variants={sectionVariants}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-8 text-white shadow-xl ring-1 ring-inset ring-white/10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-pink-500/15 blur-3xl"
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-500/15 text-pink-300 text-xs font-semibold border border-pink-400/25">
              <Sparkles className="w-3.5 h-3.5" /> Natura Ciclo Atual
            </span>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Catalogador Inteligente
            </h1>
            <p className="text-slate-300 max-w-xl text-sm leading-relaxed">
              Base de dados histórica contendo{' '}
              <span className="font-semibold text-white tabular-nums">
                {stats.total_products.toLocaleString('pt-BR')}
              </span>{' '}
              produtos coletados da revista Natura, com separação canônica entre produto e aparições nos ciclos.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <motion.button
              type="button"
              onClick={() => onNavigate('products')}
              whileTap={{ scale: 0.97 }}
              transition={BUTTON_TAP_TRANSITION}
              className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-semibold text-sm shadow-lg shadow-pink-600/25 transition-colors flex items-center gap-2 cursor-pointer"
            >
              Ver Produtos <ArrowUpRight className="w-4 h-4" />
            </motion.button>
            <motion.button
              type="button"
              onClick={() => onNavigate('crawler')}
              whileTap={{ scale: 0.97 }}
              transition={BUTTON_TAP_TRANSITION}
              className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-100 font-semibold text-sm border border-white/15 transition-colors cursor-pointer"
            >
              Gerenciar Coleta
            </motion.button>
          </div>
        </div>
      </motion.section>

      {/* KPI Cards */}
      <motion.section
        variants={sectionVariants}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
      >
        {kpis.map((kpi) => (
          <KpiCard key={kpi.title} item={kpi} />
        ))}
      </motion.section>

      {/* Quality and Distribution Cards */}
      <motion.section
        variants={sectionVariants}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        {/* Data Quality Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                Qualidade da Base
              </h3>
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/80">
                Auditável
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-6">
              Pontuação com pesos para código, nome, imagem, preço, categoria e catálogo.
            </p>

            <div className="my-4 space-y-3">
              <div className="flex items-baseline justify-between">
                <div className="text-5xl font-extrabold tracking-tight tabular-nums text-slate-900">
                  {stats.average_quality_score}
                  <span className="text-2xl text-slate-400 font-semibold ml-0.5">%</span>
                </div>
                <span className="text-xs font-medium text-slate-500">Média Geral</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <motion.div
                  className="bg-emerald-500 h-2 rounded-full origin-left"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: qualityRatio }}
                  transition={{ duration: 0.6, delay: 0.1, ease: ORGANIC_EASE }}
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-4 mt-4 border-t border-slate-100 text-xs">
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Alta Qualidade (≥70 pts):</span>
                <span className="text-emerald-600 font-bold tabular-nums">
                  {stats.quality_high_count.toLocaleString('pt-BR')}
                </span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Revisão Sugerida (&lt;70 pts):</span>
                <span className="text-amber-600 font-bold tabular-nums">
                  {stats.quality_flagged_count.toLocaleString('pt-BR')}
                </span>
              </div>
              <div className="flex justify-between font-medium">
                <span className="text-slate-600">Com Imagem Registrada:</span>
                <span className="text-blue-600 font-bold tabular-nums">
                  {stats.products_with_images_count.toLocaleString('pt-BR')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Categories Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 mb-1.5 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-500" />
              Principais Categorias
            </h3>
            <p className="text-xs text-slate-500 mb-5">Distribuição taxonômica dos produtos</p>

            <div className="space-y-3.5">
              {stats.categories_distribution.slice(0, 5).map((cat, idx) => {
                const pct = Math.round((cat.count / stats.total_products) * 100);
                return (
                  <CategoryBarRow
                    key={cat.name}
                    name={cat.name}
                    count={cat.count}
                    pct={pct}
                    index={idx}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Lines Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/75 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-slate-900 mb-1.5 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-pink-500" />
              Linhas Natura Mais Populares
            </h3>
            <p className="text-xs text-slate-500 mb-4">Classificação automática por linha</p>

            <div className="space-y-1">
              {stats.lines_distribution.slice(0, 6).map((line) => (
                <PopularLineRow
                  key={line.name}
                  name={line.name}
                  count={line.count}
                  onSelect={handleSelectLine}
                />
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
};
