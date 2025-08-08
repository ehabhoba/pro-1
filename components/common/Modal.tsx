
import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
      <div className="bg-container border border-border-color rounded-xl w-full max-w-2xl mx-4">
        <div className="flex justify-between items-center p-4 border-b border-border-color">
          <h3 className="font-bold text-text-primary text-lg">{title}</h3>
          <button onClick={onClose} className="text-text-secondary hover:text-white">
            <X size={24} />
          </button>
        </div>
        <div className="p-6">
          {children}
        </div>
      </div>
    </div>
  );
};