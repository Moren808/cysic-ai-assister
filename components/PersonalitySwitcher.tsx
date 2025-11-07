import React from 'react';

interface FreakModeToggleProps {
  isFreak: boolean;
  onToggle: () => void;
  disabled: boolean;
}

export const FreakModeToggle: React.FC<FreakModeToggleProps> = ({ isFreak, onToggle, disabled }) => {
  const toggleClasses = `
    w-14 h-8 flex items-center rounded-full p-1 duration-300 ease-in-out
    relative
    ${isFreak ? 'bg-fuchsia-500/50' : 'bg-gray-800'}
    ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer border border-gray-700'}
  `;
  const dotClasses = `
    bg-white w-6 h-6 rounded-full shadow-md transform duration-300 ease-in-out
    ${isFreak ? 'translate-x-6' : ''}
  `;

  return (
    <div className="mt-4 md:mt-8 flex items-center space-x-4">
      <span className={`font-bold text-sm tracking-widest transition-colors ${isFreak || disabled ? 'text-gray-600' : 'text-cyan-400'}`}>BRO</span>
      <button onClick={onToggle} disabled={disabled} className={toggleClasses} aria-label="Toggle Freak Mode">
        <div className={dotClasses} />
      </button>
      <span className={`font-bold text-sm tracking-widest transition-colors ${isFreak && !disabled ? 'text-fuchsia-400' : 'text-gray-600'}`}>FREAK</span>
    </div>
  );
};