'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { formatCurrency, formatDate } from '@/lib/utils';

interface RevenueStats {
  np_name: string;
  total_sales: number;
  commission_amount: number;
  transaction_count: number;
  paid_commission: number;
  unpaid_commission: number;
}

interface Transaction {
  id: string;
  mx_payment_id: number;
  amount: number;
  commissionable_sales: number;
  commissionable_items: string[];
  transaction_date: string;
  customer_name: string;
  is_new_sale: boolean;
  commission_amount: number;
  commission_paid: boolean;
  assigned_np: string;
}

export default function RevenuePage() {
  const [stats, setStats] = useState<RevenueStats[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [selectedNP, setSelectedNP] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    // Default to current month
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  const [loading, setLoading] = useState(true);
  const [commissionRate, setCommissionRate] = useState<number>(0.10);
  const [editingRate, setEditingRate] = useState<boolean>(false);
  const [tempRate, setTempRate] = useState<string>('');

  useEffect(() => {
    loadRevenueData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth]);

  useEffect(() => {
    // Filter transactions locally when NP filter changes
    if (selectedNP === 'all') {
      setTransactions(allTransactions);
    } else {
      setTransactions(allTransactions.filter(tx => tx.assigned_np === selectedNP));
    }
  }, [selectedNP, allTransactions]);

  const loadRevenueData = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/revenue?np=all&month=${selectedMonth}`);
      const data = await response.json();
      
      if (data.success) {
        setStats(data.stats);
        setAllTransactions(data.transactions);
        setTransactions(data.transactions);
        setCommissionRate(data.commission_rate || 0.10);
      }
    } catch (error) {
      console.error('Failed to load revenue data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateRate = async (newRate: number) => {
    try {
      const response = await fetch('/api/revenue/update-rate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ commission_rate: newRate })
      });

      if (response.ok) {
        // Calculate start of current month
        const now = new Date();
        const startOfMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
        
        // Recalculate all commissions from current month onwards
        const recalcResponse = await fetch('/api/revenue/recalculate-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ start_date: startOfMonth })
        });

        if (recalcResponse.ok) {
          const recalcData = await recalcResponse.json();
          console.log('Recalculated:', recalcData);
        }
        
        // Update the rate immediately in UI
        setCommissionRate(newRate);
        setEditingRate(false);
        
        // Reload data
        await loadRevenueData();
      }
    } catch (error) {
      console.error('Failed to update commission rate:', error);
    }
  };

  // Generate month options (last 12 months)
  const getMonthOptions = () => {
    const options = [];
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = date.toLocaleDateString('en-US', { year: 'numeric', month: 'long' });
      options.push({ value, label });
    }
    return options;
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Revenue Tracker</h1>
        <p className="text-muted-foreground">Track NP sales and commissions</p>
      </div>

      {/* Filters */}
      <div className="mb-6 flex gap-4 items-end">
        <div>
          <label className="block text-sm font-medium mb-1">Month</label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-4 py-2 border rounded-md"
          >
            {getMonthOptions().map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-1">Commission Rate</label>
          {editingRate ? (
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={tempRate}
                onChange={(e) => setTempRate(e.target.value)}
                className="w-20 px-2 py-2 border rounded text-right"
                autoFocus
              />
              <span className="text-sm">%</span>
              <button
                onClick={() => {
                  const rate = parseFloat(tempRate) / 100;
                  if (!isNaN(rate) && rate >= 0 && rate <= 1) {
                    handleUpdateRate(rate);
                  }
                }}
                className="px-3 py-2 text-sm bg-green-600 text-white rounded hover:bg-green-700"
              >
                Save
              </button>
              <button
                onClick={() => setEditingRate(false)}
                className="px-3 py-2 text-sm border rounded hover:bg-muted"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                setEditingRate(true);
                setTempRate((commissionRate * 100).toFixed(1));
              }}
              className="px-4 py-2 border rounded hover:bg-muted font-semibold"
            >
              {(commissionRate * 100).toFixed(1)}%
            </button>
          )}
        </div>
      </div>

      {/* Monthly Commission Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {stats.map((stat) => (
          <Card key={stat.np_name} className="p-6">
            <h2 className="text-xl font-semibold mb-4">{stat.np_name}</h2>
            
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Sales:</span>
                <span className="font-semibold">{formatCurrency(stat.total_sales)}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Commission:</span>
                <span className="font-semibold text-green-600 text-2xl">{formatCurrency(stat.commission_amount)}</span>
              </div>
              
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transactions:</span>
                <span className="font-semibold">{stat.transaction_count}</span>
              </div>
            </div>
          </Card>
        ))}
      </div>
      
      {/* Total Commission Card */}
      <Card className="p-6 mb-8 bg-muted/50">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Total Commission - {getMonthOptions().find(m => m.value === selectedMonth)?.label}</h2>
            <div className="text-sm text-muted-foreground mt-1">
              {stats.reduce((sum, s) => sum + s.transaction_count, 0)} total transactions
            </div>
          </div>
          <div className="text-3xl font-bold text-green-600">
            {formatCurrency(stats.reduce((sum, s) => sum + s.commission_amount, 0))}
          </div>
        </div>
      </Card>

      {/* Transaction Details Filter */}
      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">Filter Transactions by NP</label>
        <select
          value={selectedNP}
          onChange={(e) => setSelectedNP(e.target.value)}
          className="px-4 py-2 border rounded-md"
        >
          <option value="all">All NPs</option>
          <option value="Kristi Phillips">Kristi Phillips</option>
          <option value="Margaret Stribling">Margaret Stribling</option>
        </select>
      </div>

      {/* Transactions Table */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Commission Transactions</h2>
        
        <div className="overflow-auto" style={{ maxHeight: '85vh' }}>
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th className="text-left py-3 px-4">Date</th>
                <th className="text-left py-3 px-4">Customer</th>
                <th className="text-left py-3 px-4">Commissionable Items</th>
                <th className="text-right py-3 px-4">Sales Amount</th>
                <th className="text-center py-3 px-4">New Sale</th>
                <th className="text-right py-3 px-4">Commission</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => (
                <tr key={tx.id} className="border-b hover:bg-muted/50">
                  <td className="py-3 px-4">{formatDate(tx.transaction_date)}</td>
                  <td className="py-3 px-4">{tx.customer_name}</td>
                  <td className="py-3 px-4">
                    {tx.commissionable_items.length > 0 ? (
                      <div className="text-sm">
                        {tx.commissionable_items.map((item, idx) => (
                          <div key={idx} className="text-muted-foreground">{item}</div>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-sm">No items</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">{formatCurrency(tx.commissionable_sales)}</td>
                  <td className="py-3 px-4 text-center">
                    {tx.is_new_sale ? (
                      <Badge className="bg-green-100 text-green-800">New</Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-green-600">
                    {formatCurrency(tx.commission_amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 bg-muted/50">
                <td colSpan={5} className="py-3 px-4 text-right font-bold">
                  Total Commission:
                </td>
                <td className="py-3 px-4 text-right font-bold text-green-600 text-lg">
                  {formatCurrency(transactions.reduce((sum, tx) => sum + tx.commission_amount, 0))}
                </td>
              </tr>
            </tfoot>
          </table>
          
          {transactions.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No commission transactions found
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
