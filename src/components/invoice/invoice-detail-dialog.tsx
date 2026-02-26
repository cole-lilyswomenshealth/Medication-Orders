'use client';

import { useState, useEffect } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
import * as VisuallyHidden from '@radix-ui/react-visually-hidden';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { DataSentButtons } from '@/components/invoice/data-sent-buttons';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency, formatDate } from '@/lib/utils';
import { DataSentUpdate } from '@/types/invoice';

interface InvoiceDetailDialogProps {
  invoiceId: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdateDataSent?: (update: DataSentUpdate) => void;
}

export function InvoiceDetailDialog({ 
  invoiceId, 
  open, 
  onOpenChange,
  onUpdateDataSent 
}: InvoiceDetailDialogProps) {
  const [invoice, setInvoice] = useState<{
    customer_name?: string;
    invoice_date?: string;
    id: string;
    order_saved?: boolean;
    data_sent_status?: string;
    items?: Array<{
      id?: string;
      product_name?: string;
      quantity?: number;
      unit_price?: number;
      discount_amount?: number;
      total_amount?: number;
      is_commissionable?: boolean;
    }>;
    subtotal_amount?: number;
    total_amount?: number;
    tax_amount?: number;
    paid_amount?: number;
    balance?: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open && invoiceId) {
      fetchInvoiceDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, invoiceId]);

  const fetchInvoiceDetail = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/invoices/${invoiceId}`);
      if (response.ok) {
        const data = await response.json();
        setInvoice(data);
      }
    } catch (error) {
      console.error('Failed to fetch invoice:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateDataSent = async (update: DataSentUpdate) => {
    if (onUpdateDataSent) {
      await onUpdateDataSent(update);
      // Close dialog after successful update
      onOpenChange(false);
    }
  };

  const handleCommissionableChange = async (item: { id?: string; product_name?: string; is_commissionable?: boolean }, index: number, isCommissionable: boolean) => {
    // If item doesn't have an ID, we need to save it first
    if (!item.id) {
      console.error('Item does not have an ID - cannot update commissionable status');
      return;
    }

    const itemId = item.id;
    setUpdatingItems(prev => new Set(prev).add(itemId));
    
    try {
      const response = await fetch(`/api/invoice-items/${itemId}/commissionable`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_commissionable: isCommissionable })
      });

      if (!response.ok) {
        throw new Error('Failed to update commissionable status');
      }

      // Update local state
      setInvoice(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          items: prev.items?.map((itm, idx) => 
            idx === index 
              ? { ...itm, is_commissionable: isCommissionable }
              : itm
          )
        };
      });

      // Trigger commission recalculation for this invoice
      // Call recalculate endpoint with the invoice ID
      if (invoice?.id) {
        await fetch('/api/invoices/recalculate-commission', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoice_id: invoice.id })
        });
      }
    } catch (error) {
      console.error('Failed to update commissionable status:', error);
    } finally {
      setUpdatingItems(prev => {
        const newSet = new Set(prev);
        newSet.delete(itemId);
        return newSet;
      });
    }
  };

  const handleSyncItems = async () => {
    if (!invoice) return;
    
    setLoading(true);
    try {
      const response = await fetch('/api/sync-invoice-items', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invoiceId })
      });

      if (!response.ok) {
        throw new Error('Failed to sync items');
      }

      // Reload invoice data
      await fetchInvoiceDetail();
    } catch (error) {
      console.error('Failed to sync items:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !invoice) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <VisuallyHidden.Root>
            <DialogTitle>Loading Invoice Details</DialogTitle>
          </VisuallyHidden.Root>
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <VisuallyHidden.Root>
          <DialogTitle>
            Invoice Details for {invoice.customer_name || 'Customer'}
          </DialogTitle>
        </VisuallyHidden.Root>
        <div className="space-y-6 p-4">
          {/* GameDay Logo Only */}
          <div className="flex justify-center">
            <div className="flex items-center gap-2">
              <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-xl">G</span>
              </div>
              <div>
                <div className="text-xl font-bold">
                  <span className="text-red-600">GAMEDAY</span>
                </div>
                <div className="text-sm text-muted-foreground font-medium">MEN&apos;S HEALTH</div>
              </div>
            </div>
          </div>

          {/* Customer Section */}
          <div className="bg-muted p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm font-bold">
                    {invoice.customer_name?.charAt(0) || 'C'}
                  </span>
                </div>
                <div>
                  <div className="font-semibold">{invoice.customer_name || 'N/A'}</div>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4" />
                  <div>
                    <div><span className="text-muted-foreground">Invoice Date:</span> {invoice.invoice_date ? formatDate(invoice.invoice_date) : 'N/A'}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Ordered by Provider Section */}
          {onUpdateDataSent && (
            <div className="bg-muted p-4 rounded-lg">
              <div className="flex items-center justify-center gap-12">
                <div className="flex items-center gap-4">
                  <h3 className="font-semibold">Order Saved?</h3>
                  <div>
                    <DataSentButtons 
                      invoiceId={invoice.id}
                      currentStatus={invoice.order_saved === true ? 'yes' : invoice.order_saved === false ? 'no' : 'pending'}
                      onUpdateStatus={handleUpdateDataSent}
                      size="lg"
                      fieldType="order_saved"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <h3 className="font-semibold">Ordered by Provider?</h3>
                  <div>
                    <DataSentButtons 
                      invoiceId={invoice.id}
                      currentStatus={invoice.data_sent_status as 'pending' | 'yes' | 'no'}
                      onUpdateStatus={handleUpdateDataSent}
                      size="lg"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Items Section */}
          <div>
            <div className="bg-muted p-3 rounded-t-lg">
              <h3 className="font-semibold flex items-center gap-2">
                <span>≡</span>
                ITEMS
              </h3>
            </div>
            
            <div className="border rounded-b-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr className="text-sm">
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Item</th>
                    <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Quantity</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Unit Price</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Unit Discount</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">Item Total</th>
                    <th className="px-4 py-3 text-center font-medium text-muted-foreground">Commissionable</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items && Array.isArray(invoice.items) && invoice.items.length > 0 ? (
                    invoice.items.map((item, index: number) => (
                      <tr key={item.id || index} className="border-t">
                        <td className="px-4 py-3 text-sm">{item.product_name || `Item ${index + 1}`}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{item.product_name || 'Healthcare Product'}</td>
                        <td className="px-4 py-3 text-sm text-center">{item.quantity || 1}</td>
                        <td className="px-4 py-3 text-sm text-right">{formatCurrency(item.unit_price || 0)}</td>
                        <td className="px-4 py-3 text-sm text-right">({formatCurrency(item.discount_amount || 0)})</td>
                        <td className="px-4 py-3 text-sm text-right font-medium">{formatCurrency(item.total_amount || 0)}</td>
                        <td className="px-4 py-3 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <Checkbox
                              checked={item.is_commissionable === true}
                              onCheckedChange={(checked) => handleCommissionableChange(item, index, checked as boolean)}
                              disabled={!item.id || updatingItems.has(item.id || '')}
                              className="h-4 w-4"
                            />
                            {!item.id && (
                              <div className="text-xs text-red-500">Not synced</div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="px-4 py-3 text-sm text-center text-muted-foreground">No items available</td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Totals */}
              <div className="bg-muted/50 px-4 py-3 border-t">
                <div className="flex justify-end">
                  <div className="w-64 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(Number(invoice.subtotal_amount) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Total:</span>
                      <span>{formatCurrency(Number(invoice.total_amount) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Admin Fee:</span>
                      <span>{formatCurrency(Number(invoice.tax_amount) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold">
                      <span>Amount Paid:</span>
                      <span>{formatCurrency(Number(invoice.paid_amount) || 0)}</span>
                    </div>
                    <div className="flex justify-between text-sm font-semibold">
                      <span>Balance (USD):</span>
                      <span>{formatCurrency(Number(invoice.balance) || 0)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
