'use client';

import { useState } from 'react';

interface NPAssignmentProps {
  transactionId: string;
  currentNP?: string | null;
  isNewSale?: boolean;
  onUpdate: (transactionId: string, assignedNP: string | null, isNewSale: boolean) => void;
  disabled?: boolean;
}

export function NPAssignment({ 
  transactionId, 
  currentNP, 
  isNewSale = false,
  onUpdate, 
  disabled = false 
}: NPAssignmentProps) {
  const [updating, setUpdating] = useState(false);

  const handleNPChange = async (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (updating || disabled) return;
    
    setUpdating(true);
    try {
      const newNP = value === 'none' ? null : value;
      // Automatically mark as new sale if NP is assigned, otherwise false
      const isNewSale = newNP !== null;
      await onUpdate(transactionId, newNP, isNewSale);
    } catch (error) {
      console.error('NP change error:', error);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={currentNP || 'none'}
        onChange={handleNPChange}
        disabled={updating || disabled}
        className="w-[140px] h-8 text-xs border rounded-md px-2 bg-background"
      >
        <option value="none">None</option>
        <option value="Kristi Phillips">Kristi Phillips</option>
        <option value="Margaret Stribling">Margaret Stribling</option>
      </select>
    </div>
  );
}
