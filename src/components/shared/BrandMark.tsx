import React from 'react';
import { InstitutionSettings } from '../../types/ppdb';

interface BrandMarkProps {
  settings: InstitutionSettings;
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  settings,
  size = 'md',
  inverted = false,
}) => {
  const boxClass =
    size === 'sm'
      ? 'h-8 w-8 rounded-lg text-xs'
      : size === 'lg'
      ? 'h-12 w-12 rounded-xl text-base'
      : 'h-9 w-9 rounded-lg text-sm';

  if (settings.logoDataUrl) {
    return (
      <img
        src={settings.logoDataUrl}
        alt={`Logo ${settings.institutionName}`}
        className={`${boxClass} object-cover border border-slate-200/60 bg-white shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${boxClass} flex items-center justify-center font-bold tracking-tight shrink-0 border`}
      style={{
        backgroundColor: inverted ? 'rgba(212, 183, 124, 0.16)' : settings.primaryColor,
        borderColor: inverted ? 'rgba(212, 183, 124, 0.4)' : 'rgba(212, 183, 124, 0.35)',
        color: settings.accentColor,
      }}
      aria-hidden="true"
    >
      {(settings.logoInitials || 'SK').slice(0, 2).toUpperCase()}
    </div>
  );
};
