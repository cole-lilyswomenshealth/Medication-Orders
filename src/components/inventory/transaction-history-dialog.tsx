'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { History } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

interface Transaction {
  id: string;
  transaction_type: string;
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  transaction_date: string;
  performed_by?: string;
  related_patient_name?: string;
  notes?: string;
}

interface TransactionHistoryDialogProps {
  productId: string;
  productName: string;
  sku: string;
}

export function TransactionHistoryDialog({
  productId,
  productName,
  sku
}: TransactionHistoryDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    if (open) {
      loadTransactions();
    }
  }, [open]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/inventory/transactions?product_id=${productId}`);
      if (response.ok) {
        const data = await response.json();
        setTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'received':
        return 'bg-green-100 text-green-800';
      case 'dispensed':
        return 'bg-blue-100 text-blue-800';
      case 'adjusted':
        return 'bg-yellow-100 text-yellow-800';
      case 'expired':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          <History className="h-4 w-4 mr-1" />
          History
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transaction History</DialogTitle>
          <p className="text-sm text-muted-foreground">{productName} ({sku})</p>
        </DialogHeader>
        
        {loading ? (
          <div className="text-center py-8">Loading...</div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No transactions found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted">
                <tr>
                  <th className="text-left p-3">Date</th>
                  <th className="text-left p-3">Type</th>
                  <th className="text-right p-3">Change</th>
                  <th className="text-right p-3">Before</th>
                  <th className="text-right p-3">After</th>
                  <th className="text-left p-3">Patient</th>
                  <th className="text-left p-3">Notes</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="border-b hover:bg-muted/50">
                    <td className="p-3 whitespace-nowrap">
                      {formatDateTime(transaction.transaction_date)}
                    </td>
                    <td className="p-3">
                      <Badge className={getTypeColor(transaction.transaction_type)}>
                        {getTypeLabel(transaction.transaction_type)}
                      </Badge>
                    </td>
                    <td className={`p-3 text-right font-medium ${
                      transaction.quantity_change > 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {transaction.quantity_change > 0 ? '+' : ''}{transaction.quantity_change}
                    </td>
                    <td className="p-3 text-right">{transaction.quantity_before}</td>
                    <td className="p-3 text-right">{transaction.quantity_after}</td>
                    <td className="p-3">{transaction.related_patient_name || '-'}</td>
                    <td className="p-3 text-muted-foreground">{transaction.notes || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
