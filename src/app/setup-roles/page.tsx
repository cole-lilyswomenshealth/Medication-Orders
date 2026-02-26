'use client';

import { useUser } from '@clerk/nextjs';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export default function SetupRolesPage() {
  const { user } = useUser();
  const [message, setMessage] = useState('');

  const updateRole = async () => {
    if (!user) return;

    try {
      const response = await fetch('/api/setup-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_user_id: user.id,
          email: user.primaryEmailAddress?.emailAddress
        })
      });

      const data = await response.json();
      setMessage(data.message || 'Role updated successfully!');
    } catch (error) {
      setMessage('Failed to update role');
    }
  };

  if (!user) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto py-8">
      <Card className="p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Setup User Role</h1>
        
        <div className="space-y-4">
          <div>
            <strong>Your Clerk ID:</strong> {user.id}
          </div>
          <div>
            <strong>Your Email:</strong> {user.primaryEmailAddress?.emailAddress}
          </div>
          
          <Button onClick={updateRole}>
            Update My Role in Database
          </Button>
          
          {message && (
            <div className="p-4 bg-green-100 text-green-800 rounded">
              {message}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
