import React from 'react';

interface CreatureButtonProps {
  isRecording: boolean;
  isFreak: boolean;
  onClick: () => void;
}

export const CreatureButton: React.FC<CreatureButtonProps> = ({ isRecording, isFreak, onClick }) => {
  
  const theme = {
    ring: isFreak ? 'border-fuchsia-500' : 'border-cyan-400',
    glow: isFreak ? 'shadow-[0_0_15px_rgba(217,70,239,0.8)]' : 'shadow-[0_0_15px_rgba(34,211,238,0.8)]',
    hoverRing: isFreak ? 'hover:border-fuchsia-400' : 'hover:border-cyan-300',
    text: isFreak ? 'text-fuchsia-400' : 'text-cyan-400',
  };

  const recordingTheme = {
    ring: 'border-red-500',
    glow: 'shadow-[0_0_15px_rgba(239,68,68,0.8)]',
    hoverRing: 'hover:border-red-400',
    text: 'text-red-400',
  };

  const currentTheme = isRecording ? recordingTheme : theme;

  const buttonText = isRecording
    ? 'END SESSION'
    : isFreak
    ? 'UNLEASH'
    : 'CONNECT';

  return (
    <div className="relative flex items-center justify-center w-36 h-36 md:w-48 md:h-48">
      <div className={`absolute w-full h-full rounded-full border-2 ${currentTheme.ring} ${isRecording ? 'animate-pulse' : ''} opacity-30`}></div>
      <div className={`absolute w-11/12 h-11/12 rounded-full border ${currentTheme.ring} ${isRecording ? 'animate-pulse delay-150' : ''} opacity-20`}></div>
      
      <button 
        onClick={onClick} 
        className={`
          w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center 
          bg-black/80 backdrop-blur-sm
          border-2 ${currentTheme.ring} 
          font-bold text-xl md:text-2xl tracking-widest
          transition-all duration-300 ease-in-out
          ${currentTheme.text}
          ${currentTheme.glow}
          ${currentTheme.hoverRing}
          focus:outline-none
        `}
        aria-label={isRecording ? 'End session' : 'Start session'}
      >
        {buttonText}
      </button>
    </div>
  );
};