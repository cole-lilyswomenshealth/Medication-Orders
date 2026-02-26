// Inventory Management Types

export interface InventoryProduct {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  unit_of_measure: string;
  cost_per_unit: number;
  reorder_point: number;
  reorder_quantity: number;
  supplier_name?: string;
  supplier_contact?: string;
  requires_expiration_tracking: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryStock {
  id: string;
  product_id: string;
  quantity_on_hand: number;
  location: string;
  lot_number?: string;
  expiration_date?: string;
  received_date?: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryTransaction {
  id: string;
  product_id: string;
  stock_id?: string;
  transaction_type: 'received' | 'dispensed' | 'adjusted' | 'expired' | 'returned' | 'damaged';
  quantity_change: number;
  quantity_before: number;
  quantity_after: number;
  unit_cost?: number;
  total_value?: number;
  transaction_date: string;
  performed_by?: string;
  related_patient_name?: string;
  related_transaction_id?: string;
  related_invoice_id?: string;
  notes?: string;
  created_at: string;
}

export interface InventoryCurrentStock {
  product_id: string;
  sku: string;
  product_name: string;
  category: string;
  unit_of_measure: string;
  cost_per_unit: number;
  reorder_point: number;
  reorder_quantity: number;
  total_quantity: number;
  total_value: number;
  stock_status: 'in_stock' | 'low_stock' | 'out_of_stock';
  nearest_expiration?: string;
  is_active: boolean;
}

export interface InventoryExpiringSoon {
  product_id: string;
  sku: string;
  product_name: string;
  category: string;
  quantity_on_hand: number;
  lot_number?: string;
  expiration_date: string;
  location: string;
  days_until_expiration: number;
}

export type ProductCategory = 
  | 'medications'
  | 'supplies'
  | 'equipment'
  | 'other';

export type TransactionType = 
  | 'received'
  | 'dispensed'
  | 'adjusted'
  | 'expired'
  | 'returned'
  | 'damaged';
