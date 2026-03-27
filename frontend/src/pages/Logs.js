import { useState, useEffect } from 'react';
import { ArrowsClockwise, MagnifyingGlass, ClipboardText } from '@phosphor-icons/react';
import api from '../api';

const ACAO_COLOR = (acao = '') => {
  if (acao.includes('mapeamento')) return 'bg-[#7c3aed]/10 text-[#a78bfa] border-[#7c3aed]/20';
  if (acao.includes('troca')) return 'bg-[#ec4899]/10 text-[#ec4899] border-[#ec4899]/20';
  if (acao.includes('erro')) return 'bg-red-500/10 text-red-400 border-red-500/20';
  return 'bg-[#64748b]/10 text-[#94a3b8] border-white/10';
};

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [contas, setContas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ conta_id: '', acao: '' });

  const load = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: 100 });
      if (filters.conta_id) params.append('conta_id', filters.conta_id);
      if (filters.acao) params.append('acao', filters.acao);
      const [lr, cr] = await Promise.all([api.get(`/api/logs?${params}`), api.get('/api/contas')]);
      setLogs(lr.data);
      setContas(cr.data);
    } finally { setLoading(false); }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, []);

  return (
    <div className="p-6 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Logs de Atividade</h1>
          <p className="text-[#64748b] text-sm mt-1">Histórico completo de operações do sistema</p>
        </div>
        <button data-testid="btn-refresh-logs" onClick={load}
          className="flex items-center gap-2 px-4 py-2 bg-[#1a1a2e] border border-white/5 text-[#94a3b8] hover:text-white rounded-lg text-sm transition-all">
          <ArrowsClockwise size={15} className={loading ? 'animate-spin' : ''} />
          Atualizar
        </button>
      </div>

      {/* Filters */}
      <div className="bg-[#1a1a2e] border border-white/5 rounded-xl p-5 mb-6">
        <div className="flex flex-wrap gap-4 items-end">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs text-[#64748b] mb-2 uppercase tracking-wider">Conta</label>
            <select data-testid="filter-conta" value={filters.conta_id} onChange={e => setFilters({ ...filters, conta_id: e.target.value })}
              className="w-full bg-[#0f0f11] border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:border-[#7c3aed] outline-none">
              <option value="">Todas as contas</option>
              {contas.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="block text-xs text-[#64748b] mb-2 uppercase tracking-wider">Ação</label>
            <input data-testid="filter-acao" value={filters.acao} onChange={e => setFilters({ ...filters, acao: e.target.value })}
              placeholder="Filtrar por ação..." className="w-full bg-[#0f0f11] border border-white/10 rounded-lg px-3 py-2 text-white text-sm placeholder-[#4a5568] focus:border-[#7c3aed] outline-none" />
          </div>
          <button data-testid="btn-apply-filter" onClick={load}
            className="flex items-center gap-2 bg-gradient-to-r from-[#7c3aed] to-[#ec4899] text-white text-sm font-medium rounded-lg px-5 py-2 hover:opacity-90 transition-opacity">
            <MagnifyingGlass size={14} weight="bold" />Filtrar
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#1a1a2e] border border-white/5 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-[#64748b]">Carregando logs...</div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center">
            <ClipboardText size={40} weight="duotone" className="text-[#64748b] mx-auto mb-3" />
            <p className="text-[#64748b] text-sm">Nenhum log encontrado.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="table-logs">
              <thead>
                <tr className="border-b border-white/5">
                  {['Data/Hora', 'Líder', 'Ação', 'Conta', 'Detalhes'].map(h => (
                    <th key={h} className="text-left px-5 py-3 text-xs uppercase tracking-wider text-[#64748b]">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {logs.map((l, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4 text-sm text-[#64748b] whitespace-nowrap">
                      {new Date(l.created_at).toLocaleString('pt-BR')}
                    </td>
                    <td className="px-5 py-4 text-sm text-[#94a3b8]">{l.lider_nome || '—'}</td>
                    <td className="px-5 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium border ${ACAO_COLOR(l.acao)}`}>{l.acao}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-[#94a3b8]">{l.conta_id || '—'}</td>
                    <td className="px-5 py-4 text-sm text-[#64748b] max-w-xs truncate" title={l.detalhes}>{l.detalhes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-3 border-t border-white/5 text-xs text-[#64748b]">{logs.length} registro(s) encontrado(s)</div>
          </div>
        )}
      </div>
    </div>
  );
}
