import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { InstitutionSettings } from '../../types/ppdb';
import { BrandMark } from './BrandMark';

interface SakitaBrandingFooterProps {
  settings: InstitutionSettings;
  variant?: 'public' | 'admin';
  onStartRegistration?: () => void;
  onOpenStatusCheck?: () => void;
  onOpenStaffLogin?: () => void;
}

const SEKOLAH_AI_KITA_URL = 'https://sekolahaikita.my.id';

export const SakitaBrandingFooter: React.FC<SakitaBrandingFooterProps> = ({
  settings,
  variant = 'public',
  onStartRegistration,
  onOpenStatusCheck,
  onOpenStaffLogin,
}) => {
  if (variant === 'admin') {
    return (
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5 text-xs">
            <p className="font-bold text-slate-900">
              SAKITA PPDB <span className="font-normal text-slate-400">·</span>{' '}
              <span className="font-medium text-slate-600">Part of SAKITA Digital Suite</span>
            </p>
            <p className="text-slate-500">
              Developed by <span className="font-semibold text-slate-700">SEKOLAH AI KITA</span>
              <span className="mx-1.5 text-slate-300">·</span>
              <a
                href={SEKOLAH_AI_KITA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono-tabular text-slate-700 hover:text-slate-950 underline underline-offset-4"
              >
                www.sekolahaikita.my.id
              </a>
            </p>
          </div>

          <a
            href={SEKOLAH_AI_KITA_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-900 hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            Pelajari Cara Membuat Aplikasi Ini
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className="text-slate-300 border-t border-white/10"
      style={{ backgroundColor: '#071120' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        {/* Top Row: Institution Info & Portal Quick Links */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-8 border-b border-white/10">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5 text-white font-semibold">
              <BrandMark settings={settings} size="sm" inverted />
              <span>{settings.institutionName}</span>
            </div>
            <p className="text-xs text-slate-400">
              Portal Resmi Penerimaan Peserta Didik Baru TP {settings.academicYear} ·{' '}
              {settings.tagline}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium">
            {onStartRegistration && (
              <button
                type="button"
                onClick={onStartRegistration}
                className="text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Formulir PPDB
              </button>
            )}
            {onOpenStatusCheck && (
              <button
                type="button"
                onClick={onOpenStatusCheck}
                className="text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Cek Status
              </button>
            )}
            {onOpenStaffLogin && (
              <button
                type="button"
                onClick={onOpenStaffLogin}
                className="text-[#D4B77C] hover:underline cursor-pointer font-semibold whitespace-nowrap"
              >
                Login Panitia
              </button>
            )}
          </div>
        </div>

        {/* Bottom Row: SAKITA Digital Suite Branding & CTA */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-10">
            <div className="space-y-1">
              <p className="text-base font-bold tracking-tight text-white">SAKITA PPDB</p>
              <p className="text-xs font-medium text-[#D4B77C]">Part of SAKITA Digital Suite</p>
            </div>

            <div className="space-y-1 sm:border-l sm:border-white/10 sm:pl-8">
              <p className="text-xs text-slate-400">Developed by</p>
              <p className="text-sm font-semibold text-white tracking-wide">SEKOLAH AI KITA</p>
              <a
                href={SEKOLAH_AI_KITA_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-xs font-mono-tabular text-slate-300 hover:text-[#D4B77C] underline underline-offset-4 transition-colors"
              >
                www.sekolahaikita.my.id
              </a>
            </div>
          </div>

          <div className="shrink-0">
            <a
              href={SEKOLAH_AI_KITA_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-lg transition-transform duration-150 hover:-translate-y-0.5 whitespace-nowrap"
              style={{
                backgroundColor: settings.accentColor || '#D4B77C',
                color: settings.primaryColor || '#0B192E',
              }}
            >
              Pelajari Cara Membuat Aplikasi Ini
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
