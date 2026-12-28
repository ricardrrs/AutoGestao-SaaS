import React, { useState } from 'react';
import { Transaction, TransactionCategory, TransactionStatus, TransactionType } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  Search,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Trash2,
  Edit2,
  DollarSign,
  PieChart,
} from 'lucide-react';

interface FinancialViewProps {
  transactions: Transaction[];
  onNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
  onToggleStatus: (tx: Transaction) => void;
}

export const FinancialView: React.FC<FinancialViewProps> = ({
  transactions,
  onNewTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onToggleStatus,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense' | 'pending'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Calculations
  const incomePaid = transactions
    .filter((t) => t.type === 'income' && t.status === 'paid')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  const expensePaid = transactions
    .filter((t) => t.type === 'expense' && t.status === 'paid')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  const netBalance = incomePaid - expensePaid;

  const incomePending = transactions
    .filter((t) => t.type === 'income' && t.status === 'pending')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  const expensePending = transactions
    .filter((t) => t.type === 'expense' && t.status === 'pending')
    .reduce((acc, t) => acc + (Number(t.amount) || 0), 0);

  // Category breakdown for expenses
  const expenseByCategory: Record<string, number> = {};
  transactions
    .filter((t) => t.type === 'expense' && t.status === 'paid')
    .forEach((t) => {
      expenseByCategory[t.category || 'outros'] = (expenseByCategory[t.category || 'outros'] || 0) + (Number(t.amount) || 0);
    });

  const filteredTransactions = transactions.filter((t) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      (t.description || '').toLowerCase().includes(q) ||
      (t.relatedWorkOrderId && String(t.relatedWorkOrderId).toLowerCase().includes(q)) ||
      (t.relatedMeasurementBulletinId && String(t.relatedMeasurementBulletinId).toLowerCase().includes(q)) ||
      (t.clientName && String(t.clientName).toLowerCase().includes(q)) ||
      (t.notes && String(t.notes).toLowerCase().includes(q));

    const matchesType =
      typeFilter === 'all'
        ? true
        : typeFilter === 'pending'
        ? t.status === 'pending'
        : t.type === typeFilter;

    const matchesCategory = categoryFilter === 'all' || t.category === categoryFilter;

    return matchesSearch && matchesType && matchesCategory;
  });

  const getCategoryLabel = (cat: TransactionCategory) => {
    switch (cat) {
      case 'servico_os': return 'Receita de OS';
      case 'orcamento_sinal': return 'Sinal de Orçamento';
      case 'insumos_materiais': return 'Insumos & Materiais';
      case 'salarios_equipe': return 'Mão de Obra / Equipe';
      case 'transporte_combustivel': return 'Transporte & Frotas';
      case 'ferramentas_maquinas': return 'Ferramental';
      case 'impostos': return 'Tributos & Impostos';
      case 'aluguel_fixo': return 'Custos Fixos / Galpão';
      case 'outros':
      default:
        return 'Outros';
    }
  };

  return (
    <div className="space-y-2">
      <div className="page-toolbar space-y-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-neutral-100">Controle Financeiro e Fluxo de Caixa</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Gestão autônoma de contas a pagar, a receber e conciliação por ordem de serviço
          </p>
        </div>
        <button
          onClick={onNewTransaction}
          className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-colors hover:bg-amber-400 shadow-sm shrink-0"
        >
          <Plus className="h-4 w-4" />
          Novo Lançamento
        </button>
      </div>
      </div>

      {/* Financial Summary Cards — ocultos no celular para priorizar listagem */}
      <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Saldo Real Liquidado</span>
            <DollarSign className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2">
            <span
              className={`font-mono text-2xl font-bold tabular-nums ${
                netBalance >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatCurrency(netBalance)}
            </span>
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Receitas Pagas (-) Despesas Pagas
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Total Recebido</span>
            <ArrowUpRight className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
              {formatCurrency(incomePaid)}
            </span>
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Entradas confirmadas no caixa
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Total Desembolsado</span>
            <ArrowDownRight className="h-4 w-4 text-red-400" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold text-red-400 tabular-nums">
              {formatCurrency(expensePaid)}
            </span>
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Custos de materiais, equipe e despesas
          </div>
        </div>

        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Contas a Receber (Pendente)</span>
            <DollarSign className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2">
            <span className="font-mono text-2xl font-bold text-cyan-400 tabular-nums">
              {formatCurrency(incomePending)}
            </span>
          </div>
          <div className="mt-2 text-xs text-neutral-400">
            Previsão futura a ser liquidada
          </div>
        </div>
      </div>

      {/* Category Cost Breakdown Box (DRE Resumido) */}
      {Object.keys(expenseByCategory).length > 0 && (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-neutral-100 flex items-center gap-2">
              <PieChart className="h-4 w-4 text-amber-400" />
              Distribuição de Despesas Operacionais Pagas
            </h3>
            <span className="text-xs text-neutral-400 font-mono">
              Total: {formatCurrency(expensePaid)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
            {Object.entries(expenseByCategory).map(([cat, amount]) => {
              const pct = expensePaid > 0 ? Math.round((amount / expensePaid) * 100) : 0;
              return (
                <div key={cat} className="p-3 rounded-lg bg-neutral-800/40 border border-neutral-800">
                  <span className="text-[10px] text-neutral-400 uppercase font-medium block truncate">
                    {getCategoryLabel(cat as any)}
                  </span>
                  <p className="font-mono text-sm font-bold text-neutral-200 mt-1 tabular-nums">
                    {formatCurrency(amount)}
                  </p>
                  <p className="text-[10px] text-neutral-500 mt-0.5">{pct}% do total</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter and Search Bar — compacto no mobile */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-2 sm:p-3 space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-500" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar lançamento, OS, BM..."
            className="w-full rounded-lg border border-neutral-700 bg-neutral-800/80 pl-9 pr-3 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none min-h-[44px]"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'income', label: 'Receitas' },
            { id: 'expense', label: 'Despesas' },
            { id: 'pending', label: 'Pendentes' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setTypeFilter(tab.id as any)}
              className={`px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
                typeFilter === tab.id
                  ? 'bg-neutral-800 text-amber-400 border border-neutral-700 font-semibold'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* High-density Transaction Table */}
      <div className="rounded-xl border border-neutral-800 bg-neutral-900 overflow-hidden shadow-sm">
        {filteredTransactions.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            Nenhum lançamento financeiro encontrado com os filtros selecionados.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-900 border-b border-neutral-800 text-neutral-400">
                <tr>
                  <th className="py-3 px-4 font-semibold w-24">Data</th>
                  <th className="py-3 px-4 font-semibold">Descrição do Lançamento</th>
                  <th className="py-3 px-4 font-semibold w-36">Categoria</th>
                  <th className="py-3 px-4 font-semibold w-24">Forma</th>
                  <th className="py-3 px-4 font-semibold w-28">Status</th>
                  <th className="py-3 px-4 font-semibold text-right w-32">Valor</th>
                  <th className="py-3 px-4 font-semibold text-right w-24">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/60">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-800/40 transition-colors">
                    {/* Date */}
                    <td className="py-3 px-4 font-mono text-neutral-400 whitespace-nowrap">
                      {formatDate(tx.date)}
                    </td>

                    {/* Description & OS link */}
                    <td className="py-3 px-4">
                      <div className="font-medium text-neutral-200">{tx.description}</div>
                      <div className="text-[11px] text-neutral-500 mt-0.5 flex items-center gap-2">
                        {tx.relatedWorkOrderId && (
                          <span className="font-mono text-amber-400/80">
                            OS: {tx.relatedWorkOrderId}
                          </span>
                        )}
                        {tx.notes && <span>{tx.notes}</span>}
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-3 px-4 text-neutral-400 whitespace-nowrap">
                      {getCategoryLabel(tx.category)}
                    </td>

                    {/* Method */}
                    <td className="py-3 px-4 text-neutral-400 uppercase text-[11px] whitespace-nowrap">
                      {tx.paymentMethod}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <button
                        onClick={() => onToggleStatus(tx)}
                        className={`flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded transition-colors ${
                          tx.status === 'paid'
                            ? 'text-emerald-400 hover:text-emerald-300'
                            : 'text-amber-400 hover:text-amber-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {tx.status === 'paid' ? 'Pago' : 'Pendente'}
                      </button>
                    </td>

                    {/* Amount */}
                    <td
                      className={`py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '-'} {formatCurrency(tx.amount)}
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => onEditTransaction(tx)}
                          title="Editar Lançamento"
                          className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Deseja excluir o lançamento "${tx.description}"?`)) {
                              onDeleteTransaction(tx.id);
                            }
                          }}
                          title="Excluir Lançamento"
                          className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
