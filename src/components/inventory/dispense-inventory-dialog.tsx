'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Minus } from 'lucide-react';

interface DispenseInventoryDialogProps {
  productId: string;
  productName: string;
  sku: string;
  currentQuantity: number;
  onSuccess?: () => void;
}

export function DispenseInventoryDialog({
  productId,
  productName,
  sku,
  currentQuantity,
  onSuccess
}: DispenseInventoryDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    quantity: '',
    patientName: '',
    notes: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const quantity = parseInt(formData.quantity);
    if (quantity > currentQuantity) {
      alert(`Cannot dispense ${quantity} units. Only ${currentQuantity} available.`);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/inventory/dispense', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_id: productId,
          quantity: quantity,
          patient_name: formData.patientName || null,
          notes: formData.notes || null
        })
      });

      if (!response.ok) {
        throw new Error('Failed to dispense inventory');
      }

      // Reset form and close dialog
      setFormData({
        quantity: '',
        patientName: '',
        notes: ''
      });
      setOpen(false);
      
      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error dispensing inventory:', error);
      alert('Failed to dispense inventory');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" disabled={currentQuantity === 0}>
          <Minus className="h-4 w-4 mr-1" />
          Dispense
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Dispense Inventory</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label className="text-sm font-medium">Product</Label>
            <p className="text-sm text-muted-foreground">{productName} ({sku})</p>
            <p className="text-sm text-muted-foreground">Available: {currentQuantity} units</p>
          </div>

          <div>
            <Label htmlFor="quantity">Quantity to Dispense *</Label>
            <Input
              id="quantity"
              type="number"
              min="1"
              max={currentQuantity}
              required
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="patientName">Patient Name *</Label>
            <Input
              id="patientName"
              type="text"
              required
              value={formData.patientName}
              onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Input
              id="notes"
              type="text"
              placeholder="Optional notes..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Dispensing...' : 'Dispense'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
