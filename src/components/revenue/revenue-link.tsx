'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { DollarSign } from 'lucide-react';

export function RevenueLink() {
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAccess();
  }, []);

  const checkAccess = async () => {
    try {
      const response = await fetch('/api/revenue/check-access');
      const data = await response.json();
      console.log('Revenue access check:', data);
      setHasAccess(data.hasAccess);
    } catch (error) {
      console.error('Failed to check revenue access:', error);
    } finally {
      setLoading(false);
    }
  };

  console.log('RevenueLink render:', { loading, hasAccess });

  if (loading || !hasAccess) {
    return null;
  }

  return (
    <a href="/revenue" target="_blank" rel="noopener noreferrer">
      <Button variant="outline" className="gap-2">
        <DollarSign className="h-4 w-4" />
        Revenue Tracker
      </Button>
    </a>
  );
}
