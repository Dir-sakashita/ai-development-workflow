'use client';

import { useState, useEffect } from 'react';

type TransactionType = 'income' | 'expense';

interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  category: string;
  amount: number;
  description?: string;
}

type Tab = 'overview' | 'history' | 'breakdown';

const EXPENSE_CATEGORIES = ['食費', '交通費', '娯楽', '光熱費', '家賃', 'その他'];
const INCOME_CATEGORIES = ['給与', '副業', 'その他'];

const CATEGORY_COLORS: { [key: string]: string } = {
  '食費': '#FF6384',
  '交通費': '#36A2EB',
  '娯楽': '#FFCE56',
  '光熱費': '#4BC0C0',
  '家賃': '#9966FF',
  'その他': '#FF9F40',
  '給与': '#4CAF50',
  '副業': '#2196F3',
};

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>('history');
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('budgetTransactions');
      if (saved) {
        return JSON.parse(saved);
      }
    }
    return [];
  });
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [newTransaction, setNewTransaction] = useState<Partial<Transaction>>({
    type: 'expense',
    category: '食費',
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    if (transactions.length > 0 || localStorage.getItem('budgetTransactions')) {
      localStorage.setItem('budgetTransactions', JSON.stringify(transactions));
    }
  }, [transactions]);

  const filteredTransactions = transactions.filter((t) => {
    return t.date.startsWith(selectedMonth);
  });

  const totalIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const addTransaction = () => {
    if (newTransaction.amount && newTransaction.category && newTransaction.date) {
      const transaction: Transaction = {
        id: Date.now().toString(),
        date: newTransaction.date,
        type: newTransaction.type as TransactionType,
        category: newTransaction.category,
        amount: Number(newTransaction.amount),
        description: newTransaction.description,
      };
      setTransactions([...transactions, transaction]);
      setNewTransaction({
        type: 'expense',
        category: '食費',
        date: new Date().toISOString().split('T')[0],
      });
      setIsAddingTransaction(false);
    }
  };

  const deleteTransaction = (id: string) => {
    setTransactions(transactions.filter((t) => t.id !== id));
    setEditingTransactionId(null);
  };

  const updateTransaction = (id: string, updates: Partial<Transaction>) => {
    setTransactions(
      transactions.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    setEditingTransactionId(null);
  };

  const getCategoryBreakdown = (type: TransactionType) => {
    const categoryTotals: { [key: string]: number } = {};
    filteredTransactions
      .filter((t) => t.type === type)
      .forEach((t) => {
        categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
      });
    return categoryTotals;
  };

  const renderPieChart = (data: { [key: string]: number }, total: number) => {
    if (total === 0) {
      return (
        <div className="flex items-center justify-center h-64 text-gray-400">
          データがありません
        </div>
      );
    }

    const entries = Object.entries(data);
    let currentAngle = -90;

    return (
      <div className="relative w-64 h-64 mx-auto">
        <svg viewBox="0 0 200 200" className="transform">
          {entries.map(([category, amount], index) => {
            const percentage = (amount / total) * 100;
            const angle = (percentage / 100) * 360;
            const startAngle = currentAngle;
            const endAngle = currentAngle + angle;
            currentAngle = endAngle;

            const startRad = (startAngle * Math.PI) / 180;
            const endRad = (endAngle * Math.PI) / 180;

            const x1 = 100 + 80 * Math.cos(startRad);
            const y1 = 100 + 80 * Math.sin(startRad);
            const x2 = 100 + 80 * Math.cos(endRad);
            const y2 = 100 + 80 * Math.sin(endRad);

            const largeArc = angle > 180 ? 1 : 0;

            return (
              <path
                key={category}
                d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`}
                fill={CATEGORY_COLORS[category] || '#999'}
                stroke="white"
                strokeWidth="2"
              />
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold mb-2">家計簿アプリ</h1>
          <p className="text-gray-600">収入と支出を記録して、家計を管理しましょう</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
              activeTab === 'overview'
                ? 'bg-white shadow-md text-gray-900'
                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
          >
            📊 概要
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
              activeTab === 'history'
                ? 'bg-white shadow-md text-gray-900'
                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
          >
            📋 取引履歴
          </button>
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-colors ${
              activeTab === 'breakdown'
                ? 'bg-white shadow-md text-gray-900'
                : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
            }`}
          >
            📈 カテゴリ内訳
          </button>
        </div>

        {/* Month Selector */}
        <div className="mb-6">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border rounded-lg"
          />
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold mb-4">資産残高</h2>
              <div className="text-4xl font-bold text-blue-600">
                ¥{balance.toLocaleString()}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-2 text-green-600">収入</h3>
                <div className="text-3xl font-bold">¥{totalIncome.toLocaleString()}</div>
              </div>
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold mb-2 text-red-600">支出</h3>
                <div className="text-3xl font-bold">¥{totalExpense.toLocaleString()}</div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold mb-4">新しい取引を追加</h2>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <button
                    onClick={() =>
                      setNewTransaction({ ...newTransaction, type: 'expense', category: '食費' })
                    }
                    className={`flex-1 py-2 rounded-lg font-medium ${
                      newTransaction.type === 'expense'
                        ? 'bg-red-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    支出
                  </button>
                  <button
                    onClick={() =>
                      setNewTransaction({ ...newTransaction, type: 'income', category: '給与' })
                    }
                    className={`flex-1 py-2 rounded-lg font-medium ${
                      newTransaction.type === 'income'
                        ? 'bg-green-500 text-white'
                        : 'bg-gray-200 text-gray-600'
                    }`}
                  >
                    収入
                  </button>
                </div>
                <input
                  type="date"
                  value={newTransaction.date}
                  onChange={(e) => setNewTransaction({ ...newTransaction, date: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg"
                />
                <select
                  value={newTransaction.category}
                  onChange={(e) =>
                    setNewTransaction({ ...newTransaction, category: e.target.value })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                >
                  {(newTransaction.type === 'expense'
                    ? EXPENSE_CATEGORIES
                    : INCOME_CATEGORIES
                  ).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  placeholder="金額"
                  value={newTransaction.amount || ''}
                  onChange={(e) =>
                    setNewTransaction({ ...newTransaction, amount: Number(e.target.value) })
                  }
                  className="w-full px-4 py-2 border rounded-lg"
                />
                <button
                  onClick={addTransaction}
                  className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  追加
                </button>
              </div>
            </div>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">取引履歴</h2>
            {filteredTransactions.length === 0 ? (
              <p className="text-gray-500 text-center py-8">取引がありません</p>
            ) : (
              <div className="space-y-3">
                {filteredTransactions
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((transaction) => (
                    <div
                      key={transaction.id}
                      className="border rounded-lg p-4 hover:bg-gray-50"
                    >
                      {editingTransactionId === transaction.id ? (
                        <div className="space-y-3">
                          <input
                            type="date"
                            defaultValue={transaction.date}
                            onChange={(e) =>
                              updateTransaction(transaction.id, { date: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded"
                          />
                          <select
                            defaultValue={transaction.category}
                            onChange={(e) =>
                              updateTransaction(transaction.id, { category: e.target.value })
                            }
                            className="w-full px-3 py-2 border rounded"
                          >
                            {(transaction.type === 'expense'
                              ? EXPENSE_CATEGORIES
                              : INCOME_CATEGORIES
                            ).map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                          <input
                            type="number"
                            defaultValue={transaction.amount}
                            onChange={(e) =>
                              updateTransaction(transaction.id, { amount: Number(e.target.value) })
                            }
                            className="w-full px-3 py-2 border rounded"
                          />
                          <button
                            onClick={() => setEditingTransactionId(null)}
                            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                          >
                            完了
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <span
                                className={`text-2xl font-bold ${
                                  transaction.type === 'income'
                                    ? 'text-green-600'
                                    : 'text-red-600'
                                }`}
                              >
                                {transaction.type === 'income' ? '+' : '-'}
                                ¥{transaction.amount.toLocaleString()}
                              </span>
                              <span className="px-3 py-1 bg-gray-100 rounded text-sm">
                                {transaction.category}
                              </span>
                            </div>
                            <div className="text-sm text-gray-500 mt-1">{transaction.date}</div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setEditingTransactionId(transaction.id)}
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                />
                              </svg>
                            </button>
                            <button
                              onClick={() => deleteTransaction(transaction.id)}
                              className="p-2 text-white bg-red-500 hover:bg-red-600 rounded"
                            >
                              <svg
                                className="w-5 h-5"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Breakdown Tab */}
        {activeTab === 'breakdown' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold mb-6">支出内訳</h2>
              {totalExpense > 0 ? (
                <>
                  {renderPieChart(getCategoryBreakdown('expense'), totalExpense)}
                  <div className="mt-6 space-y-2">
                    {Object.entries(getCategoryBreakdown('expense'))
                      .sort((a, b) => b[1] - a[1])
                      .map(([category, amount]) => (
                        <div
                          key={category}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="w-4 h-4 rounded"
                              style={{ backgroundColor: CATEGORY_COLORS[category] }}
                            />
                            <span className="font-medium">{category}</span>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">¥{amount.toLocaleString()}</div>
                            <div className="text-sm text-gray-500">
                              {((amount / totalExpense) * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <p className="text-gray-500 text-center py-8">支出データがありません</p>
              )}
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-bold mb-6">収入内訳</h2>
              {totalIncome > 0 ? (
                <>
                  {renderPieChart(getCategoryBreakdown('income'), totalIncome)}
                  <div className="mt-6 space-y-2">
                    {Object.entries(getCategoryBreakdown('income'))
                      .sort((a, b) => b[1] - a[1])
                      .map(([category, amount]) => (
                        <div
                          key={category}
                          className="flex items-center justify-between p-3 bg-gray-50 rounded"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className="w-4 h-4 rounded"
                              style={{ backgroundColor: CATEGORY_COLORS[category] }}
                            />
                            <span className="font-medium">{category}</span>
                          </div>
                          <div className="text-right">
                            <div className="font-bold">¥{amount.toLocaleString()}</div>
                            <div className="text-sm text-gray-500">
                              {((amount / totalIncome) * 100).toFixed(1)}%
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <p className="text-gray-500 text-center py-8">収入データがありません</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
