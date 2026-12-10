import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { AppViewId } from './LoginPage';
import { BrandLogo } from './BrandLogo';
import { Tactile3DButton } from './Tactile3DButton';

interface ObservatoryNavProps {
  activeView: AppViewId;
  onSelectView: (view: AppViewId) => void;
  onOpenOptions: () => void;
}

const TOP_VIEWS: { id: AppViewId; label: string }[] = [
  { id: 'constellation', label: 'Constellation' },
  { id: 'overview', label: 'Overview' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'hr-story', label: 'HR Story' },
  { id: 'report-generator', label: 'Report Studio' },
];

export const ObservatoryNav: React.FC<ObservatoryNavProps> = ({
  activeView,
  onSelectView,
  onOpenOptions,
}) => {
  return (
    <header className="sticky top-0 z-40 border-b border-[#D8C9FF]/12 bg-[#101024]/95 print:hidden">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-2.5 sm:px-6">
        {/* Zone 1: Generated Logo + Single-Line Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('constellation')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9B70FF]"
        >
          <BrandLogo size="sm" />
          <span className="font-serif text-lg font-semibold tracking-tight text-[#F5F0E8]">
            AttritionLens
          </span>
        </button>

        {/* Zone 2: 5 Concise Single-Line View Switchers */}
        <nav
          aria-label="Primary app views"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {TOP_VIEWS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9B70FF] ${
                  isActive
                    ? 'text-[#F5F0E8]'
                    : 'text-[#D8C9FF]/70 hover:text-[#F5F0E8]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#9B70FF]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action (3D Options Button) */}
        <div className="flex items-center shrink-0">
          <Tactile3DButton variant="violet" size="xs" onClick={onOpenOptions}>
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Options</span>
          </Tactile3DButton>
        </div>
      </div>
    </header>
  );
};
