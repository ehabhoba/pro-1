
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div className={`bg-container border border-border-color rounded-xl p-6 ${className}`}>
      {children}
    </div>
  );
};