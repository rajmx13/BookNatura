import React from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Package,
  BookOpen,
  Bot,
  BarChart3,
  Download,
  Power
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  onShutdown?: () => void;
}

const SIDEBAR_PILL_TRANSITION = {
  type: 'spring',
  stiffness: 420,
  damping: 34,
  mass: 0.8,
} as const;

const TAP_TRANSITION = {
  duration: 0.12,
  ease: [0.22, 1, 0.36, 1],
} as const;

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab, onShutdown }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Produtos', icon: Package },
    { id: 'catalogs', label: 'Catálogos & Ciclos', icon: BookOpen },
    { id: 'crawler', label: 'Crawler & Coleta', icon: Bot },
    { id: 'statistics', label: 'Estatísticas', icon: BarChart3 },
    { id: 'export', label: 'Exportação & Backup', icon: Download },
  ];

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shrink-0 min-h-screen border-r border-slate-800">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-pink-600 to-rose-400 flex items-center justify-center shadow-lg shadow-pink-500/20 text-white font-bold text-lg">
          CI
        </div>
        <div>
          <h1 className="font-bold text-white text-base leading-tight">Catalogador</h1>
          <p className="text-xs text-pink-400 font-medium tracking-wide">Inteligente V2.2</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => setCurrentTab(item.id)}
              whileTap={{ scale: 0.98 }}
              transition={TAP_TRANSITION}
              className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'hover:bg-slate-800/60 hover:text-white text-slate-400'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-pill"
                  transition={SIDEBAR_PILL_TRANSITION}
                  className="absolute inset-0 rounded-xl bg-pink-600 shadow-lg shadow-pink-600/25"
                />
              )}
              <Icon className={`relative z-10 w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span className="relative z-10">{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 m-4 mb-2 rounded-xl bg-slate-800/50 border border-slate-700/50 text-xs text-slate-400">
        <div className="flex items-center gap-2 text-emerald-400 font-semibold mb-1">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          Fonte: Natura
        </div>
        <p className="truncate">BR Catálogos — Natura</p>
      </div>

      {/* Sair / Shutdown Button */}
      {onShutdown && (
        <div className="px-4 pb-4">
          <motion.button
            type="button"
            onClick={onShutdown}
            whileTap={{ scale: 0.98 }}
            transition={TAP_TRANSITION}
            className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/20 hover:border-rose-600 transition-colors shadow-sm group cursor-pointer"
            title="Encerrar aplicação e fechar terminal CMD"
          >
            <Power className="w-3.5 h-3.5 text-rose-400 group-hover:text-white transition-colors" />
            <span>Sair do Aplicativo</span>
          </motion.button>
        </div>
      )}
    </aside>
  );
};
