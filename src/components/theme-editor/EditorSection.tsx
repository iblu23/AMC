import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface EditorSectionProps {
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export default function EditorSection({
  title,
  icon,
  defaultOpen = false,
  children,
}: EditorSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border border-gray-700/50 rounded-xl overflow-hidden bg-gray-900/50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-800/50 transition-colors"
      >
        <span className="text-blue-400">{icon}</span>
        <span className="flex-1 text-sm font-semibold text-gray-200">{title}</span>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-500" />
        )}
      </button>
      {isOpen && <div className="px-4 pb-4 space-y-4 border-t border-gray-700/30">{children}</div>}
    </div>
  );
}
