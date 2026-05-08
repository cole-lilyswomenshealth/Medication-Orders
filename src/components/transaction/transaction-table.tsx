'use client';

import { useState } from 'react';
import { Eye, ChevronDown } from 'lucide-react';
import { InvoiceDetailDialog } from '@/components/invoice/invoice-detail-dialog';
import { NPAssignment } from '@/components/transaction/np-assignment';
import { 
  TableCell, 
  TableHead, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataSentButtons } from '@/components/invoice/data-sent-buttons';
import { DataSentUpdate } from '@/types/invoice';
import { 
  formatCurrency, 
  formatDate, 
  formatDateTime,
  formatDateTimeShort
} from '@/lib/utils';

interface Transaction {
  id: string;
  mx_payment_id: number;
  amount: number;
  transaction_date: string;
  status: string;
  mx_invoice_number?: number;
  customer_name?: string;
  auth_code?: string;
  reference_number?: string;
  card_type?: string;
  card_last4?: string;
  transaction_type?: string;
  source?: string;
  created_at: string;
  ordered_by_provider?: boolean;
  ordered_by_provider_at?: string;
  order_saved?: boolean;
  order_saved_at?: string;
  assigned_np?: string | null;
  is_new_sale?: boolean;
  commission_amount?: number | null;
  invoice?: {
    id: string;
    mx_invoice_id: number;
    invoice_number: number;
    customer_name?: string;
    total_amount: number;
    invoice_date?: string;
    data_sent_status?: string;
    ordered_by_provider_at?: string;
    order_saved?: boolean;
    order_saved_at?: string;
  } | null;
}

interface TransactionTableProps {
  transactions: Transaction[];
  onUpdateDataSent?: (update: DataSentUpdate) => void;
  onRefresh?: () => void;
  loading?: boolean;
  isNP?: boolean;
}

export function TransactionTable({ 
  transactions, 
  onUpdateDataSent,
  onRefresh,
  loading = false,
  isNP = false
}: TransactionTableProps) {
  const [updatingRecords, setUpdatingRecords] = useState<Set<string>>(new Set());
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  
  const handleNPAssignment = async (transactionId: string, assignedNP: string | null, isNewSale: boolean) => {
    try {
      const response = await fetch('/api/transactions/assign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transaction_id: transactionId,
          assigned_np: assignedNP,
          is_new_sale: isNewSale
        })
      });

      if (!response.ok) {
        throw new Error('Failed to update NP assignment');
      }

      // Refresh transactions data
      if (onRefresh) {
        onRefresh();
      }
    } catch (error) {
      console.error('Failed to update NP assignment:', error);
    }
  };
  
  const handleUpdateDataSent = async (update: DataSentUpdate) => {
    if (!onUpdateDataSent) return;
    
    const recordId = update.invoice_id || update.transaction_id || '';
    setUpdatingRecords(prev => new Set(prev).add(recordId));
    try {
      await onUpdateDataSent(update);
    } catch (error) {
      console.error('Failed to update data sent status:', error);
    } finally {
      setUpdatingRecords(prev => {
        const newSet = new Set(prev);
        newSet.delete(recordId);
        return newSet;
      });
    }
  };

  const handleViewInvoice = (invoiceId: number) => {
    setSelectedInvoiceId(invoiceId);
    setDialogOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'settled':
        return 'bg-blue-100 text-blue-800';
      case 'declined':
        return 'bg-red-100 text-red-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };


  if (loading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 rounded animate-pulse" />
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No transactions found</p>
      </div>
    );
  }

  return (
    <>
      <table className="w-full caption-bottom text-sm table-fixed">
        <thead>
          <tr className="border-b">
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[3%]">#</TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[10%]">Customer</TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[7%]">Amount</TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[7%]">Status</TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[7%]">Source</TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[7%]">Date</TableHead>
            {isNP && (
              <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[10%]">Assign NP</TableHead>
            )}
            {isNP && (
              <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[6%]">New Sale</TableHead>
            )}
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[9%]">
              <div>Order Saved</div>
              <div>By Nurse</div>
            </TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[10%]">
              <div>Date/Time</div>
              <div>Saved</div>
            </TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[10%]">
              <div>Ordered by</div>
              <div>Provider</div>
            </TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[10%]">
              <div>Date/Time</div>
              <div>Ordered</div>
            </TableHead>
            <TableHead className="text-center sticky top-0 bg-muted z-10 border-b w-[6%]">
              <div className="flex flex-col items-center justify-center">
                <div>View</div>
                <div>Invoice</div>
              </div>
            </TableHead>
          </tr>
        </thead>
        <tbody className="[&_tr:last-child]:border-0">
          {transactions.map((transaction, index) => (
            <TableRow key={transaction.id} className="hover:bg-muted/60 transition-colors">
              <TableCell className="text-center">
                <div className="text-sm font-medium text-muted-foreground">
                  {index + 1}
                </div>
              </TableCell>
              
              <TableCell className="text-center">
                <div className="text-sm font-medium text-muted-foreground break-words">
                  {transaction.customer_name || transaction.invoice?.customer_name || 'N/A'}
                </div>
              </TableCell>
              
              <TableCell className="text-center">
                <div className="font-medium">
                  {formatCurrency(transaction.amount)}
                </div>
              </TableCell>
              
              <TableCell className="text-center">
                <Badge className={getStatusColor(transaction.status)}>
                  {transaction.status}
                </Badge>
              </TableCell>
              
              <TableCell className="text-center">
                <Badge variant="outline" className="text-xs">
                  {transaction.source || 'N/A'}
                </Badge>
              </TableCell>
              
              <TableCell className="text-center">
                <div className="text-sm">
                  {formatDate(transaction.transaction_date)}
                </div>
              </TableCell>
              
              {isNP && (
                <TableCell className="text-center">
                  <div className="flex justify-center">
                    <NPAssignment
                      transactionId={transaction.id}
                      currentNP={transaction.assigned_np}
                      isNewSale={transaction.is_new_sale}
                      onUpdate={handleNPAssignment}
                    />
                  </div>
                </TableCell>
              )}
              
              {isNP && (
                <TableCell className="text-center">
                  <div className="text-xs font-medium">
                    {transaction.is_new_sale ? (
                      <span className="text-green-600">✓</span>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </div>
                </TableCell>
              )}
              
              <TableCell className="text-center">
                {onUpdateDataSent ? (
                  (() => {
                    const isDeclined = transaction.status.toLowerCase() === 'declined';
                    
                    // For declined transactions, always show "NO" as plain text regardless of invoice
                    if (isDeclined) {
                      return (
                        <div className="flex justify-center">
                          <div className="w-[80px] h-6 flex items-center justify-between px-3 rounded-md border border-input bg-background">
                            <span className="text-xs font-medium text-red-600">
                              NO
                            </span>
                            <ChevronDown className="h-4 w-4 opacity-50 text-red-600" />
                          </div>
                        </div>
                      );
                    }
                    
                    // For transactions with invoices, use invoice order_saved status
                    if (transaction.invoice) {
                      const currentStatus = transaction.invoice.order_saved === true ? 'yes' : transaction.invoice.order_saved === false ? 'no' : 'pending';
                      return (
                        <div className="flex justify-center">
                          <DataSentButtons
                            invoiceId={transaction.invoice.id}
                            currentStatus={currentStatus}
                            onUpdateStatus={handleUpdateDataSent}
                            disabled={updatingRecords.has(transaction.invoice.id)}
                            fieldType="order_saved"
                          />
                        </div>
                      );
                    }
                    
                    // For transactions without invoices, use transaction order_saved status
                    const currentStatus = transaction.order_saved === true ? 'yes' : transaction.order_saved === false ? 'no' : 'pending';
                    
                    return (
                      <div className="flex justify-center">
                        <DataSentButtons
                          transactionId={transaction.id}
                          currentStatus={currentStatus}
                          onUpdateStatus={handleUpdateDataSent}
                          disabled={updatingRecords.has(transaction.id)}
                          fieldType="order_saved"
                        />
                      </div>
                    );
                  })()
                ) : (
                  <span className="text-xs text-muted-foreground">N/A</span>
                )}
              </TableCell>
              
              <TableCell className="text-center">
                <div className="text-xs text-muted-foreground">
                  {transaction.status.toLowerCase() === 'declined' 
                    ? formatDateTimeShort(transaction.transaction_date)
                    : transaction.invoice?.order_saved_at 
                    ? formatDateTimeShort(transaction.invoice.order_saved_at)
                    : transaction.order_saved_at 
                    ? formatDateTimeShort(transaction.order_saved_at)
                    : 'N/A'
                  }
                </div>
              </TableCell>
              
              <TableCell className="text-center">
                {onUpdateDataSent ? (
                  (() => {
                    const isDeclined = transaction.status.toLowerCase() === 'declined';
                    
                    // For declined transactions, always show "NO" as plain text regardless of invoice
                    if (isDeclined) {
                      return (
                        <div className="flex justify-center">
                          <div className="w-[80px] h-6 flex items-center justify-between px-3 rounded-md border border-input bg-background">
                            <span className="text-xs font-medium text-red-600">
                              NO
                            </span>
                            <ChevronDown className="h-4 w-4 opacity-50 text-red-600" />
                          </div>
                        </div>
                      );
                    }
                    
                    // For non-declined transactions with invoices, use invoice status
                    if (transaction.invoice) {
                      return (
                        <div className="flex justify-center">
                          <DataSentButtons
                            invoiceId={transaction.invoice.id}
                            currentStatus={transaction.invoice.data_sent_status as 'pending' | 'yes' | 'no'}
                            onUpdateStatus={handleUpdateDataSent}
                            disabled={updatingRecords.has(transaction.invoice.id)}
                          />
                        </div>
                      );
                    }
                    
                    // For non-declined transactions without invoices, use transaction status
                    const currentStatus = transaction.ordered_by_provider ? 'yes' : 'pending';
                    
                    return (
                      <div className="flex justify-center">
                        <DataSentButtons
                          transactionId={transaction.id}
                          currentStatus={currentStatus}
                          onUpdateStatus={handleUpdateDataSent}
                          disabled={updatingRecords.has(transaction.id)}
                        />
                      </div>
                    );
                  })()
                ) : (
                  <span className="text-xs text-muted-foreground">N/A</span>
                )}
              </TableCell>
              
              <TableCell className="text-center">
                <div className="text-xs text-muted-foreground">
                  {transaction.status.toLowerCase() === 'declined' 
                    ? formatDateTimeShort(transaction.transaction_date)
                    : transaction.invoice?.ordered_by_provider_at 
                    ? formatDateTimeShort(transaction.invoice.ordered_by_provider_at)
                    : transaction.ordered_by_provider_at 
                    ? formatDateTimeShort(transaction.ordered_by_provider_at)
                    : 'N/A'
                  }
                </div>
              </TableCell>
              
              <TableCell className="text-center">
                <div className="flex items-center justify-center">
                  {transaction.invoice?.mx_invoice_id && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewInvoice(transaction.invoice!.mx_invoice_id)}
                      className="h-8 w-8 p-0"
                      title="View Invoice Details"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </tbody>
      </table>
      
      {selectedInvoiceId && (
        <InvoiceDetailDialog
          invoiceId={selectedInvoiceId}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          onUpdateDataSent={onUpdateDataSent}
        />
      )}
    </>
  );
}