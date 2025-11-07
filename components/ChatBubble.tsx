import React from 'react';
import { Role } from '../types';

interface ChatBubbleProps {
  role: Role;
  text: string;
  isFreak: boolean;
}

export const ChatBubble: React.FC<ChatBubbleProps> = ({ role, text, isFreak }) => {
  const isUser = role === Role.User;

  const modelBubbleClass = isFreak 
    ? 'bg-fuchsia-900/40 text-fuchsia-100' 
    : 'bg-gray-800 text-gray-200';

  return (
    <div className={`flex items-end gap-2 animate-[fade-in-up_0.5s_ease-out] ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-md lg:max-w-lg px-4 py-3 rounded-lg ${isUser ? 'bg-cyan-900/60 text-white rounded-br-none' : `${modelBubbleClass} rounded-bl-none`}`}>
        <p className="text-sm whitespace-pre-wrap">{text}</p>
      </div>
    </div>
  );
};
