import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { CrawlerStatus } from '../types';
import {
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Bot,
  AlertTriangle,
  Clock,
  CheckCircle2,
  RefreshCw,
  Layers,
  FileSpreadsheet,
  Image as ImageIcon,
  CalendarClock,
  HardDrive
} from 'lucide-react';

export const CrawlerManager: React.FC = () => {
  const [status, setStatus] = useState<CrawlerStatus | null>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [errors, setErrors] = useState<any[]>([]);
  const [loadingAction, setLoadingAction] = useState(false);
  const [checkingCycle, setCheckingCycle] = useState(false);
  const [cycleCheckResult, setCycleCheckResult] = useState<any>(null);

  // Scheduler and Images state
  const [schedulerState, setSchedulerState] = useState<any>(null);
  const [imagesState, setImagesState] = useState<any>(null);
  const [downloadingImages, setDownloadingImages] = useState(false);

  const fetchState = async () => {
    try {
      const [st, sess, errs, sched, imgs] = await Promise.all([
        api.getCrawlerStatus(),
        api.getCrawlerSessions(),
        api.getCrawlerErrors(),
        api.getSchedulerStatus().catch(() => null),
        api.getImagesStatus().catch(() => null)
      ]);
      setStatus(st);
      setSessions(sess);
      setErrors(errs);
      if (sched) setSchedulerState(sched);
      if (imgs) {
        setImagesState(imgs);
        setDownloadingImages(imgs.is_downloading);
      }
    } catch (e) {
      console.error('Error fetching crawler status:', e);
    }
  };

  const handleCheckCycle = async () => {
    setCheckingCycle(true);
    try {
      const res = await api.checkNewCycle();
      setCycleCheckResult(res);
    } catch (e: any) {
      alert(e.message || 'Erro ao checar novo ciclo.');
    } finally {
      setCheckingCycle(false);
    }
  };

  const handleDownloadImages = async () => {
    try {
      setDownloadingImages(true);
      await api.startImageDownload();
      await fetchState();
    } catch (e: any) {
      alert(e.message || 'Erro ao iniciar download de imagens.');
    }
  };

  const handleToggleScheduler = async () => {
    try {
      const newAuto = !schedulerState?.auto_crawl;
      const res = await api.toggleScheduler(true, newAuto);
      setSchedulerState((prev: any) => ({ ...prev, auto_crawl: res.auto_crawl }));
    } catch (e: any) {
      alert(e.message || 'Erro ao alternar agendador.');
    }
  };

  useEffect(() => {
    fetchState();
    const interval = setInterval(fetchState, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleStart = async () => {
    setLoadingAction(true);
    try {
      await api.startCrawler();
      await fetchState();
    } catch (e: any) {
      alert(e.message || 'Erro ao iniciar coleta.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleTest = async () => {
    setLoadingAction(true);
    try {
      await api.testCrawler();
      await fetchState();
    } catch (e: any) {
      alert(e.message || 'Erro ao iniciar teste.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStop = async () => {
    setLoadingAction(true);
    try {
      await api.stopCrawler();
      await fetchState();
    } catch (e: any) {
      alert(e.message || 'Erro ao parar crawler.');
    } finally {
      setLoadingAction(false);
    }
  };

  const handleResume = async () => {
    setLoadingAction(true);
    try {
      await api.resumeCrawler();
      await fetchState();
    } catch (e: any) {
      alert(e.message || 'Erro ao retomar crawler.');
    } finally {
      setLoadingAction(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-pink-600">
            <Bot className="w-4 h-4" /> Motor de Coleta & ETL
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">Gerenciador do Crawler</h1>
          <p className="text-xs text-slate-500">
            Coleta automatizada, normalização, deduplicação e cálculo de Data Quality Score.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          {status?.is_running ? (
            <button
              onClick={handleStop}
              disabled={loadingAction}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md transition-all flex items-center gap-2"
            >
              <Pause className="w-4 h-4" /> Pausar Coleta
            </button>
          ) : (
            <>
              <button
                onClick={handleCheckCycle}
                disabled={checkingCycle || loadingAction}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                title="Checa a página inicial da fonte em 0.5s para saber se há um novo ciclo antes de coletar tudo"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingCycle ? 'animate-spin' : ''}`} />
                {checkingCycle ? 'Verificando...' : 'Verificar Novo Ciclo (1 seg)'}
              </button>
              <button
                onClick={handleStart}
                disabled={loadingAction}
                className="px-5 py-2.5 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-bold text-xs shadow-lg shadow-pink-600/20 transition-all flex items-center gap-2"
              >
                <Play className="w-4 h-4" /> Iniciar Coleta Completa (73 Págs)
              </button>
              <button
                onClick={handleTest}
                disabled={loadingAction}
                className="px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold text-xs transition-all flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" /> Modo Teste (5 Págs)
              </button>
              <button
                onClick={handleResume}
                disabled={loadingAction}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 font-bold text-xs transition-all flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retomar Sessão
              </button>
            </>
          )}
        </div>
      </div>

      {/* Cycle Check Notification Banner */}
      {cycleCheckResult && (
        <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-semibold ${
          cycleCheckResult.has_new_cycle
            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
            : 'bg-blue-50 border-blue-200 text-blue-900'
        }`}>
          <div className="flex items-center gap-3">
            {cycleCheckResult.has_new_cycle ? (
              <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
            )}
            <div>
              <span className="font-bold text-sm block">{cycleCheckResult.message}</span>
              <span className="text-[11px] opacity-80">
                Ciclo na sua base: {cycleCheckResult.current_db_cycle} · Ciclo no site: {cycleCheckResult.source_cycle}
              </span>
            </div>
          </div>
          {cycleCheckResult.has_new_cycle && (
            <button
              onClick={handleStart}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md transition-all"
            >
              Coletar Ciclo {cycleCheckResult.source_cycle} Agora
            </button>
          )}
        </div>
      )}

      {/* Real-time Status Card */}
      {status && (
        <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`w-3 h-3 rounded-full ${status.is_running ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`}></span>
              <h3 className="font-bold text-slate-900 text-base">
                Status da Sessão: {status.is_running ? 'Em Execução' : 'Pronto / Aguardando'}
              </h3>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Sessão #{status.current_session_id || '—'}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Progresso das Páginas: {status.pages_processed} de {status.total_pages}</span>
              <span>{status.progress_percentage}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-gradient-to-r from-pink-500 to-indigo-600 h-3 rounded-full transition-all duration-300"
                style={{ width: `${Math.min(status.progress_percentage, 100)}%` }}
              ></div>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4 pt-4 border-t border-slate-100 text-center">
            <div className="p-3 bg-slate-50 rounded-xl">
              <div className="text-2xl font-black text-slate-900">{status.products_found}</div>
              <div className="text-[11px] font-semibold text-slate-400 mt-0.5">Encontrados</div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl">
              <div className="text-2xl font-black text-emerald-600">{status.products_new}</div>
              <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">Novos</div>
            </div>
            <div className="p-3 bg-blue-50 text-blue-800 rounded-xl">
              <div className="text-2xl font-black text-blue-600">{status.products_updated}</div>
              <div className="text-[11px] font-semibold text-blue-700 mt-0.5">Atualizados</div>
            </div>
            <div className="p-3 bg-purple-50 text-purple-800 rounded-xl">
              <div className="text-2xl font-black text-purple-600">{status.products_duplicated}</div>
              <div className="text-[11px] font-semibold text-purple-700 mt-0.5">Deduplicados</div>
            </div>
            <div className="p-3 bg-rose-50 text-rose-800 rounded-xl">
              <div className="text-2xl font-black text-rose-600">{status.errors}</div>
              <div className="text-[11px] font-semibold text-rose-700 mt-0.5">Erros</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl">
              <div className="text-2xl font-black text-slate-900">
                {Math.round(status.duration_seconds)}s
              </div>
              <div className="text-[11px] font-semibold text-slate-400 mt-0.5">Duração</div>
            </div>
          </div>
        </div>
      )}

      {/* Automation & Image Storage Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scheduler Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Agendador Automático Diário</h3>
                  <p className="text-[11px] text-slate-500">Checagem periódica a cada 12 horas</p>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                schedulerState?.enabled ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
              }`}>
                {schedulerState?.enabled ? 'Ativo' : 'Pausado'}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              O backend checa a fonte em segundo plano. Se detectar um ciclo novo (ex: Ciclo 15), ele atualiza o catálogo automaticamente sem intervenção manual.
            </p>

            <div className="mt-4 p-3 bg-slate-50 rounded-xl space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Última checagem:</span>
                <span className="font-semibold text-slate-800">
                  {schedulerState?.last_check ? new Date(schedulerState.last_check).toLocaleString('pt-BR') : 'Aguardando'}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Coleta 100% autônoma:</span>
                <span className={`font-bold ${schedulerState?.auto_crawl ? 'text-emerald-600' : 'text-slate-500'}`}>
                  {schedulerState?.auto_crawl ? 'Habilitada (Atualiza sozinho)' : 'Apenas avisar'}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              onClick={handleToggleScheduler}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold transition-all"
            >
              {schedulerState?.auto_crawl ? 'Desativar Coleta Automática' : 'Ativar Coleta Automática'}
            </button>
            <button
              onClick={handleCheckCycle}
              disabled={checkingCycle}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md transition-all flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingCycle ? 'animate-spin' : ''}`} />
              Checar Agora
            </button>
          </div>
        </div>

        {/* Local Images Storage Card */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-pink-50 text-pink-600 flex items-center justify-center">
                  <HardDrive className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Armazenamento Local de Imagens</h3>
                  <p className="text-[11px] text-slate-500">Pasta <code>./storage/products/</code></p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-pink-50 text-pink-700 border border-pink-200">
                {imagesState?.downloaded || 0} / {imagesState?.total || 0}
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Baixa fisicamente todas as fotos dos produtos da CDN para o seu computador com cálculo de hash SHA-256, tornando a base 100% autônoma e imune a remoções na web.
            </p>

            <div className="mt-4 p-3 bg-slate-50 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Imagens Baixadas:</span>
                <span className="font-bold text-emerald-600">{imagesState?.downloaded || 0}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Pendentes de Download:</span>
                <span className="font-bold text-amber-600">{imagesState?.pending || 0}</span>
              </div>
              {imagesState?.is_downloading && (
                <div className="pt-1">
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Baixando em lote...</span>
                    <span>{imagesState.current_progress.processed} de {imagesState.current_progress.total}</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-pink-600 h-2 rounded-full transition-all"
                      style={{
                        width: `${imagesState.current_progress.total > 0 ? Math.round((imagesState.current_progress.processed / imagesState.current_progress.total) * 100) : 0}%`
                      }}
                    ></div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={handleDownloadImages}
              disabled={downloadingImages || imagesState?.is_downloading}
              className="w-full py-2.5 bg-pink-600 hover:bg-pink-700 disabled:bg-slate-300 text-white rounded-xl text-xs font-bold shadow-md shadow-pink-600/20 transition-all flex items-center justify-center gap-2"
            >
              <ImageIcon className="w-4 h-4" />
              {downloadingImages || imagesState?.is_downloading ? 'Baixando Imagens em Segundo Plano...' : 'Baixar Todas Imagens Localmente'}
            </button>
          </div>
        </div>
      </div>

      {/* History of Crawl Sessions */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-base">Histórico de Sessões de Coleta</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-bold border-b border-slate-100">
              <tr>
                <th className="p-3">ID</th>
                <th className="p-3">Início</th>
                <th className="p-3">Status</th>
                <th className="p-3">Páginas</th>
                <th className="p-3">Encontrados</th>
                <th className="p-3">Novos</th>
                <th className="p-3">Deduplicados</th>
                <th className="p-3">Erros</th>
                <th className="p-3">Tempo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sessions.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="p-3 font-bold text-slate-800">#{s.id}</td>
                  <td className="p-3 text-slate-500">
                    {new Date(s.started_at).toLocaleString('pt-BR')}
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                      s.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {s.status}
                    </span>
                  </td>
                  <td className="p-3 font-semibold">{s.pages_processed}/{s.total_pages}</td>
                  <td className="p-3 font-bold text-slate-900">{s.products_found}</td>
                  <td className="p-3 text-emerald-600 font-bold">{s.products_new}</td>
                  <td className="p-3 text-purple-600 font-bold">{s.products_duplicated}</td>
                  <td className="p-3 text-rose-600 font-bold">{s.errors}</td>
                  <td className="p-3 font-medium text-slate-500">{Math.round(s.duration_seconds)}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
