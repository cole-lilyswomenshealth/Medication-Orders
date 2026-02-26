'use client';

import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Package, AlertTriangle, TrendingDown } from 'lucide-react';
import { InventoryCurrentStock } from '@/types/inventory';
import { ReceiveInventoryDialog } from '@/components/inventory/receive-inventory-dialog';
import { DispenseInventoryDialog } from '@/components/inventory/dispense-inventory-dialog';
import { TransactionHistoryDialog } from '@/components/inventory/transaction-history-dialog';
import { AddProductDialog } from '@/components/inventory/add-product-dialog';
import { EditProductDialog } from '@/components/inventory/edit-product-dialog';
import { formatCurrency } from '@/lib/utils';

export default function InventoryPage() {
  const [inventory, setInventory] = useState<InventoryCurrentStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [hideZeroQuantity, setHideZeroQuantity] = useState(true);
  const [stats, setStats] = useState({
    totalProducts: 0,
    totalValue: 0,
    lowStockCount: 0,
    outOfStockCount: 0
  });

  useEffect(() => {
    loadInventory();
  }, []);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/inventory');
      if (response.ok) {
        const data = await response.json();
        setInventory(data.inventory || []);
        setStats(data.stats || stats);
      }
    } catch (error) {
      console.error('Failed to load inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in_stock':
        return 'bg-green-100 text-green-800';
      case 'low_stock':
        return 'bg-yellow-100 text-yellow-800';
      case 'out_of_stock':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'in_stock':
        return 'In Stock';
      case 'low_stock':
        return 'Low Stock';
      case 'out_of_stock':
        return 'Out of Stock';
      default:
        return status;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">Loading inventory...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Inventory Management</h1>
          <p className="text-muted-foreground">Track and manage your medical supplies</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={hideZeroQuantity ? "default" : "outline"}
            onClick={() => setHideZeroQuantity(!hideZeroQuantity)}
          >
            {hideZeroQuantity ? 'Show All' : 'Hide Zero Stock'}
          </Button>
          <AddProductDialog onSuccess={loadInventory} />
        </div>
      </div>

      {/* Inventory Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted">
              <tr>
                <th className="text-left p-4">Product Name</th>
                <th className="text-center p-4">Category</th>
                <th className="text-center p-4">Quantity</th>
                <th className="text-center p-4">Unit</th>
                <th className="text-center p-4">Cost/Unit</th>
                <th className="text-center p-4">Total Value</th>
                <th className="text-center p-4">Status</th>
                <th className="text-center p-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {inventory.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center p-8 text-muted-foreground">
                    No inventory items found. Add your first product to get started.
                  </td>
                </tr>
              ) : (
                inventory
                  .filter(item => !hideZeroQuantity || item.total_quantity > 0)
                  .map((item) => (
                  <tr key={item.product_id} className="border-b hover:bg-muted/50">
                    <td className="p-4 font-medium">{item.product_name}</td>
                    <td className="p-4 text-center">
                      <Badge variant="outline">{item.category}</Badge>
                    </td>
                    <td className="p-4 text-center font-medium">{item.total_quantity}</td>
                    <td className="p-4 text-center">{item.unit_of_measure}</td>
                    <td className="p-4 text-center">{formatCurrency(item.cost_per_unit)}</td>
                    <td className="p-4 text-center font-medium">{formatCurrency(item.total_value)}</td>
                    <td className="p-4 text-center">
                      <Badge className={getStatusColor(item.stock_status)}>
                        {getStatusLabel(item.stock_status)}
                      </Badge>
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex gap-2 justify-center flex-wrap">
                        <EditProductDialog
                          productId={item.product_id}
                          currentData={{
                            sku: item.sku,
                            name: item.product_name,
                            category: item.category,
                            unit_of_measure: item.unit_of_measure,
                            cost_per_unit: item.cost_per_unit,
                            reorder_point: item.reorder_point,
                            reorder_quantity: item.reorder_quantity
                          }}
                          onSuccess={loadInventory}
                        />
                        <ReceiveInventoryDialog
                          productId={item.product_id}
                          productName={item.product_name}
                          sku={item.sku}
                          requiresExpiration={true}
                          onSuccess={loadInventory}
                        />
                        <DispenseInventoryDialog
                          productId={item.product_id}
                          productName={item.product_name}
                          sku={item.sku}
                          currentQuantity={item.total_quantity}
                          onSuccess={loadInventory}
                        />
                        <TransactionHistoryDialog
                          productId={item.product_id}
                          productName={item.product_name}
                          sku={item.sku}
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
