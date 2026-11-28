import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileCheck2,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ADMIN_MENU_LABELS, ROLE_DEFINITIONS, hasMenuAccess } from '../../data/rbac';
import { AdminMenuKey, RoleId } from '../../types/ppdb';
import { BrandMark } from '../shared/BrandMark';
import { SakitaBrandingFooter } from '../shared/SakitaBrandingFooter';

interface AdminLayoutProps {
  activeMenu: AdminMenuKey;
  onSelectMenu: (menu: AdminMenuKey) => void;
  onGoPublic: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

const MENU_ITEMS: { key: AdminMenuKey; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'dashboard', icon: LayoutDashboard },
  { key: 'pendaftar', icon: Users },
  { key: 'verifikasi', icon: FileCheck2 },
  { key: 'seleksi', icon: ClipboardCheck },
  { key: 'pembayaran', icon: CreditCard },
  { key: 'pengumuman', icon: Megaphone },
  { key: 'daftar_ulang', icon: UserCheck },
  { key: 'laporan', icon: BarChart3 },
  { key: 'pengguna', icon: ShieldCheck },
  { key: 'pengaturan', icon: Settings },
];

const SWITCHABLE_ROLES: RoleId[] = [
  'super_admin',
  'admin_lembaga',
  'panitia_ppdb',
  'tim_seleksi',
  'bendahara',
  'pimpinan',
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  activeMenu,
  onSelectMenu,
  onGoPublic,
  onLogout,
  children,
}) => {
  const { settings, session, switchDemoRole, applicants } = usePpdb();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const pendingVerifCount = applicants.filter(
    (a) => a.status === 'menunggu_verifikasi' || a.status === 'berkas_belum_lengkap'
  ).length;

  const pendingPaymentCount = applicants.filter(
    (a) =>
      a.payments.pendaftaran.status === 'menunggu_verifikasi' ||
      a.payments.daftar_ulang.status === 'menunggu_verifikasi'
  ).length;

  const visibleMenus = MENU_ITEMS.filter((m) => hasMenuAccess(session.role, m.key));
  const roleDef = ROLE_DEFINITIONS[session.role];

  const handleRoleChange = (nextRole: RoleId) => {
    switchDemoRole(nextRole);
    if (!hasMenuAccess(nextRole, activeMenu)) {
      onSelectMenu('dashboard');
    }
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full text-slate-200">
      {/* Brand Area */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-white/10 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <BrandMark settings={settings} size="sm" inverted />
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate leading-tight">
              {settings.whiteLabelMode ? settings.institutionName : 'SAKITA PPDB'}
            </p>
            <p className="text-[11px] text-[#D4B77C] truncate">
              TP {settings.academicYear}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Tutup menu samping"
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Menu Dashboard Administrator" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleMenus.map((item) => {
          const Icon = item.icon;
          const isActive = activeMenu === item.key;
          const count =
            item.key === 'verifikasi'
              ? pendingVerifCount
              : item.key === 'pembayaran'
              ? pendingPaymentCount
              : 0;

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                onSelectMenu(item.key);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-white/12 text-white font-semibold'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-[#D4B77C]' : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{ADMIN_MENU_LABELS[item.key]}</span>
              </span>
              {count > 0 && (
                <span className="font-mono-tabular text-xs font-semibold text-[#D4B77C]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile & Mode Switch */}
      <div className="p-4 border-t border-white/10 space-y-3 shrink-0">
        <div className="px-2">
          <p className="text-xs font-semibold text-white truncate">{session.userName}</p>
          <p className="text-[11px] text-slate-400 truncate">{roleDef.label}</p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onGoPublic}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-200 bg-white/8 hover:bg-white/14 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Portal Publik
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/8 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside
        className="no-print hidden lg:flex lg:flex-col w-64 shrink-0 sticky top-0 h-screen border-r border-slate-800"
        style={{ backgroundColor: settings.primaryColor }}
      >
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <aside
            className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10"
            style={{ backgroundColor: settings.primaryColor }}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka navigasi dashboard"
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="truncate hidden sm:inline">{settings.institutionName}</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-semibold text-amber-700 whitespace-nowrap">MODE DEMO</span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {ADMIN_MENU_LABELS[activeMenu]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {/* Live RBAC Role Switcher for Demo Testing */}
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-slate-400 hidden md:block" />
              <label htmlFor="demo-role-select" className="sr-only">
                Ganti Peran Demo RBAC
              </label>
              <select
                id="demo-role-select"
                value={session.role}
                onChange={(e) => handleRoleChange(e.target.value as RoleId)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900/20 max-w-[165px] sm:max-w-none"
              >
                {SWITCHABLE_ROLES.map((r) => (
                  <option key={r} value={r}>
                    Peran: {ROLE_DEFINITIONS[r].shortLabel}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Workspace Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        <SakitaBrandingFooter settings={settings} variant="admin" />
      </div>
    </div>
  );
};
