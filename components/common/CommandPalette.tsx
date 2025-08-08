
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search } from 'lucide-react';
import { Command } from '../../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  commands: Command[];
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, commands }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      setSearchTerm('');
    }
  }, [isOpen]);

  const filteredCommands = useMemo(() => {
    if (!searchTerm) {
      return commands;
    }
    const lowerCaseSearch = searchTerm.toLowerCase();
    return commands.filter(cmd => 
        cmd.title.toLowerCase().includes(lowerCaseSearch) ||
        cmd.category.toLowerCase().includes(lowerCaseSearch) ||
        cmd.keywords?.toLowerCase().includes(lowerCaseSearch)
    );
  }, [searchTerm, commands]);

  useEffect(() => {
    setActiveIndex(0);
    resultsRef.current = [];
  }, [filteredCommands]);

  useEffect(() => {
      const ref = resultsRef.current[activeIndex];
      if (ref) {
        ref.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
        });
      }
  }, [activeIndex]);
  
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % filteredCommands.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[activeIndex]) {
        executeCommand(filteredCommands[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };
  
  const executeCommand = (command: Command) => {
    command.action();
    onClose();
  }

  if (!isOpen) {
    return null;
  }

  const groupedCommands = filteredCommands.reduce((acc, cmd) => {
    (acc[cmd.category] = acc[cmd.category] || []).push(cmd);
    return acc;
  }, {} as Record<string, Command[]>);

  let commandIndex = -1;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-start justify-center pt-[15vh]" onClick={onClose}>
      <div 
        className="bg-container border border-border-color rounded-xl w-full max-w-2xl mx-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="relative border-b border-border-color">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-text-secondary" size={20} />
          <input
            ref={inputRef}
            type="text"
            placeholder="اكتب أمراً أو ابحث..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-transparent p-4 text-text-primary text-base focus:outline-none !ps-12"
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto">
          {Object.entries(groupedCommands).length > 0 ? (
            Object.entries(groupedCommands).map(([category, cmds]) => (
              <div key={category} className="p-2">
                <h3 className="text-xs font-semibold text-text-secondary px-2 mb-1">{category}</h3>
                <ul>
                  {cmds.map((cmd) => {
                    commandIndex++;
                    const isActive = commandIndex === activeIndex;
                    return (
                        <li key={cmd.id}>
                            <button
                            ref={el => { if (el) resultsRef.current[commandIndex] = el; }}
                            onClick={() => executeCommand(cmd)}
                            className={`flex items-center gap-3 w-full p-2.5 text-sm text-right rounded-lg transition-colors ${isActive ? 'bg-primary-600 text-white' : 'text-text-primary hover:bg-gray-700/50'}`}
                            >
                            <div className="flex-shrink-0 w-5 h-5 flex items-center justify-center">{cmd.icon}</div>
                            <span>{cmd.title}</span>
                            </button>
                        </li>
                    );
                  })}
                </ul>
              </div>
            ))
          ) : (
            <p className="p-8 text-center text-text-secondary">لا توجد أوامر مطابقة.</p>
          )}
        </div>
      </div>
    </div>
  );
};
