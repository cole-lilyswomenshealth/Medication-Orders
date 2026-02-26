'use client';

import { useState } from 'react';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger
} from '@/components/ui/select';
import { DataSentUpdate } from '@/types/invoice';

interface DataSentButtonsProps {
  invoiceId?: string;
  transactionId?: string;
  currentStatus: 'pending' | 'yes' | 'no';
  onUpdateStatus: (update: DataSentUpdate) => void;
  disabled?: boolean;
  size?: 'sm' | 'lg';
  fieldType?: 'data_sent' | 'order_saved';
}

export function DataSentButtons({ 
  invoiceId, 
  transactionId,
  currentStatus, 
  onUpdateStatus, 
  disabled = false,
  size = 'sm',
  fieldType = 'data_sent'
}: DataSentButtonsProps) {
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusUpdate = async (status: string) => {
    if (isUpdating || disabled) return;
    
    setIsUpdating(true);
    try {
      await onUpdateStatus({
        invoice_id: invoiceId,
        transaction_id: transactionId,
        status: status as 'yes' | 'no',
        notes: undefined,
        field_type: fieldType
      });
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const getDisplayValue = () => {
    switch (currentStatus) {
      case 'yes':
        return 'YES';
      case 'no':
        return 'NO';
      case 'pending':
      default:
        return 'Select';
    }
  };

  const getDisplayColor = () => {
    switch (currentStatus) {
      case 'yes':
        return 'text-green-600';
      case 'no':
        return 'text-red-600';
      case 'pending':
      default:
        return 'text-gray-500';
    }
  };

  const getSizeClasses = () => {
    if (size === 'lg') {
      return {
        trigger: 'w-[140px] h-10 text-base font-semibold',
        item: 'text-base'
      };
    }
    return {
      trigger: 'w-[80px] h-6 text-xs font-medium',
      item: 'text-xs'
    };
  };

  const sizeClasses = getSizeClasses();

  return (
    <Select
      value={currentStatus === 'pending' ? '' : currentStatus}
      onValueChange={handleStatusUpdate}
      disabled={isUpdating || disabled}
    >
      <SelectTrigger className={`${sizeClasses.trigger} ${getDisplayColor()}`}>
        <span className={size === 'lg' ? 'font-semibold' : 'font-medium'}>{getDisplayValue()}</span>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="yes" className={`text-green-600 ${sizeClasses.item}`}>
          <span className={size === 'lg' ? 'font-semibold' : 'font-medium'}>YES</span>
        </SelectItem>
        <SelectItem value="no" className={`text-red-600 ${sizeClasses.item}`}>
          <span className={size === 'lg' ? 'font-semibold' : 'font-medium'}>NO</span>
        </SelectItem>
        <SelectItem value="clear" className={`text-gray-500 ${sizeClasses.item}`}>
          <span className={size === 'lg' ? 'font-semibold' : 'font-medium'}>CLEAR</span>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}