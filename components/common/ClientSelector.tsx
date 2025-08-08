
import React from 'react';
import { User } from '../../types';
import { ChevronDown } from 'lucide-react';

interface ClientSelectorProps {
  users: User[];
  selectedClientId: string | null;
  onSelectClient: (clientId: string | null) => void;
}

export const ClientSelector: React.FC<ClientSelectorProps> = ({ users, selectedClientId, onSelectClient }) => {
  const clientUsers = users.filter(u => u.role === 'client');

  const handleSelectionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    onSelectClient(value === 'all' ? null : value);
  };

  return (
    <div className="relative">
      <select
        value={selectedClientId || 'all'}
        onChange={handleSelectionChange}
        className="appearance-none bg-background border border-border-color rounded-lg py-2 ps-4 pe-10 text-sm font-semibold text-text-primary focus:outline-none focus:ring-2 focus:ring-primary-500 w-48"
      >
        <option value="all">كل العملاء</option>
        {clientUsers.map(user => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none" size={18} />
    </div>
  );
};