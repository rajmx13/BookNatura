import React, { useState } from 'react';
import { api, getApiUrl } from '../api/client';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Database,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const Export: React.FC = () => {
  const [backupStatus, setBackupStatus] = useState<string | null>(null);
  const [loadingBackup, setLoadingBackup] = useState(false);

  const handleBackup = async () => {
    try {
      setLoadingBackup(true);
      setBackupStatus(null);
      const res = await api.backupDb();
      if (res.backup_path) {
        setBackupStatus(`Backup gerado com sucesso: ${res.backup_path}`);
      } else {
        setBackupStatus('Backup concluído com sucesso.');
      }
    } catch (err: any) {
      setBackupStatus(`Erro ao gerar backup: ${err.message}`);
    } finally {
      setLoadingBackup(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Exportação de Dados & Backup</h1>
        <p className="text-xs text-slate-500 mt-1">
          Exporte os produtos coletados para planilhas ou efetue backup snapshot do banco SQLite.
        </p>
      </div>

      {/* Export Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* CSV */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Planilha CSV</h3>
            <p className="text-xs text-slate-500 mt-1">
              Arquivo formatado em UTF-8 com separador ponto e vírgula (;), ideal para Excel em português.
            </p>
          </div>
          <a
            href={getApiUrl('/export/products.csv')}
            download="produtos_natura.csv"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md shadow-emerald-600/20 text-center flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" /> Baixar CSV
          </a>
        </div>

        {/* Excel XLSX */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Pasta de Trabalho Excel</h3>
            <p className="text-xs text-slate-500 mt-1">
              Arquivo binário nativo .XLSX com cabeçalhos formatados e tipagem de colunas.
            </p>
          </div>
          <a
            href={getApiUrl('/export/products.xlsx')}
            download="produtos_natura.xlsx"
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-600/20 text-center flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" /> Baixar Excel (.xlsx)
          </a>
        </div>

        {/* JSON */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Arquivo JSON</h3>
            <p className="text-xs text-slate-500 mt-1">
              Estrutura hierárquica completa em JSON para integrações com APIs ou migrações.
            </p>
          </div>
          <a
            href={getApiUrl('/export/products.json')}
            download="produtos_natura.json"
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs shadow-md shadow-purple-600/20 text-center flex items-center justify-center gap-2 transition-all"
          >
            <Download className="w-4 h-4" /> Baixar JSON
          </a>
        </div>
      </div>

      {/* Database Backup Section */}
      <div className="bg-white p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">Backup do Banco de Dados SQLite</h3>
            <p className="text-xs text-slate-500">
              Gera uma cópia instantânea com timestamp em <code>./data/backups/catalogador_backup_YYYYMMDD_HHMMSS.db</code>.
            </p>
          </div>
        </div>

        {backupStatus && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{backupStatus}</span>
          </div>
        )}

        <button
          onClick={handleBackup}
          disabled={loadingBackup}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-2"
        >
          {loadingBackup ? 'Gerando backup...' : 'Criar Novo Backup do Banco (.db)'}
        </button>
      </div>
    </div>
  );
};
