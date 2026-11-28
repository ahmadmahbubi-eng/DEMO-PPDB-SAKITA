import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Shield, UserCheck } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import { RoleId } from '../../types/ppdb';
import { BrandMark } from '../shared/BrandMark';

interface StaffLoginViewProps {
  onBack: () => void;
  onEnterAdmin: () => void;
  onEnterPublicRegistration: () => void;
}

const STAFF_ROLES: RoleId[] = [
  'super_admin',
  'admin_lembaga',
  'panitia_ppdb',
  'tim_seleksi',
  'bendahara',
  'pimpinan',
  'pendaftar',
];

export const StaffLoginView: React.FC<StaffLoginViewProps> = ({
  onBack,
  onEnterAdmin,
  onEnterPublicRegistration,
}) => {
  const { settings, switchDemoRole, session } = usePpdb();
  const [selectedRole, setSelectedRole] = useState<RoleId>(
    session.role === 'pendaftar' ? 'super_admin' : session.role
  );

  const activeDef = ROLE_DEFINITIONS[selectedRole];

  const handleProceed = (e: React.FormEvent) => {
    e.preventDefault();
    switchDemoRole(selectedRole);
    if (selectedRole === 'pendaftar') {
      onEnterPublicRegistration();
    } else {
      onEnterAdmin();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </button>
          <span className="text-xs font-semibold text-amber-700">MODE DEMO · RBAC</span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
          {/* Left Identity Panel */}
          <div
            className="lg:col-span-5 p-8 text-white flex flex-col justify-between gap-8"
            style={{ backgroundColor: settings.primaryColor }}
          >
            <div className="space-y-4">
              <BrandMark settings={settings} size="lg" inverted />
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-[#D4B77C]">
                  SAKITA PPDB · Smart Admission System
                </p>
                <h1 className="text-2xl font-bold tracking-tight">
                  Portal Panitia &amp; Administrator
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  {settings.institutionName}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-6 border-t border-white/15 text-xs text-slate-300 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <Shield className="h-4 w-4 text-[#D4B77C] shrink-0 mt-0.5" />
                <p>
                  <strong>Transparansi Mode Demo:</strong> Halaman ini mensimulasikan hak akses
                  berbasis peran (RBAC) secara lokal. Autentikasi produksi (Supabase Auth &amp; RLS)
                  disiapkan pada lapisan arsitektur namun belum diaktifkan pada tahap demonstrasi.
                </p>
              </div>
            </div>
          </div>

          {/* Right Role Selector */}
          <form onSubmit={handleProceed} className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Pilih Peran Pengguna Simulasi
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Uji pembatasan menu sidebar dan izin aksi berdasarkan 7 peran RBAC yang tersedia.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {STAFF_ROLES.map((roleId) => {
                const def = ROLE_DEFINITIONS[roleId];
                const isSelected = selectedRole === roleId;
                return (
                  <button
                    key={roleId}
                    type="button"
                    onClick={() => setSelectedRole(roleId)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{def.label}</span>
                      {isSelected && <UserCheck className="h-4 w-4 text-[#D4B77C] shrink-0" />}
                    </div>
                    <p
                      className={`text-[11px] mt-1 line-clamp-2 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {def.allowedMenus.length > 0
                        ? `${def.allowedMenus.length} modul dashboard`
                        : 'Portal formulir publik'}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
              <p className="text-xs font-semibold text-slate-900">
                Kewenangan Peran: {activeDef.label}
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">{activeDef.description}</p>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white rounded-lg cursor-pointer transition-opacity hover:opacity-95"
              style={{ backgroundColor: settings.primaryColor }}
            >
              {selectedRole === 'pendaftar'
                ? 'Buka Formulir Pendaftaran Publik'
                : `Masuk Dashboard sebagai ${activeDef.label}`}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
