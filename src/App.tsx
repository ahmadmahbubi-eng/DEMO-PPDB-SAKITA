/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { PpdbProvider, usePpdb } from './context/PpdbContext';
import { AdminMenuKey, Applicant, EducationLevelCode, PaymentItem } from './types/ppdb';
import { hasMenuAccess } from './data/rbac';
import { LandingPage } from './components/public/LandingPage';
import { RegistrationWizard } from './components/public/RegistrationWizard';
import { StatusCheckView } from './components/public/StatusCheckView';
import { StaffLoginView } from './components/public/StaffLoginView';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminOverview } from './components/admin/AdminOverview';
import { ApplicantsModule } from './components/admin/ApplicantsModule';
import { VerificationModule } from './components/admin/VerificationModule';
import { SelectionModule } from './components/admin/SelectionModule';
import { PaymentModule } from './components/admin/PaymentModule';
import { AnnouncementModule } from './components/admin/AnnouncementModule';
import { ReRegistrationModule } from './components/admin/ReRegistrationModule';
import { ReportsModule } from './components/admin/ReportsModule';
import { UsersModule } from './components/admin/UsersModule';
import { SettingsModule } from './components/admin/SettingsModule';
import {
  PrintableDocType,
  PrintableDocumentModal,
} from './components/shared/PrintableDocuments';
import { ToastStack } from './components/shared/ToastStack';

type AppRoute = 'landing' | 'register' | 'status' | 'login' | 'admin';

function AppShell() {
  const { loading, loadError, settings, session, resetDemoData } = usePpdb();
  const [route, setRoute] = useState<AppRoute>('landing');
  const [adminMenu, setAdminMenu] = useState<AdminMenuKey>('dashboard');
  const [preselectedLevel, setPreselectedLevel] = useState<EducationLevelCode | undefined>(
    undefined
  );
  const [statusRegNumber, setStatusRegNumber] = useState<string>('');
  const [printableDoc, setPrintableDoc] = useState<PrintableDocType | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-sm w-full bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-4">
          <div className="h-10 w-10 mx-auto rounded-xl bg-[#0B192E] animate-pulse" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">Memuat SAKITA PPDB...</p>
            <p className="text-xs text-slate-500">Menyiapkan data simulasi lokal</p>
          </div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-8 space-y-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <h1 className="text-base font-bold text-slate-900">Gagal Memuat Data Aplikasi</h1>
              <p className="text-sm text-slate-600 mt-1">{loadError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => resetDemoData()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0B192E] rounded-lg cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Pulihkan Data Awal Demo
          </button>
        </div>
      </div>
    );
  }

  const openPrintBukti = (applicant: Applicant) =>
    setPrintableDoc({ kind: 'bukti_pendaftaran', applicant });
  const openPrintSurat = (applicant: Applicant) =>
    setPrintableDoc({ kind: 'surat_kelulusan', applicant });
  const openPrintKuitansi = (applicant: Applicant, payment: PaymentItem) =>
    setPrintableDoc({ kind: 'kuitansi', applicant, payment });

  const effectiveAdminMenu: AdminMenuKey = hasMenuAccess(session.role, adminMenu)
    ? adminMenu
    : 'dashboard';

  const renderAdminContent = () => {
    switch (effectiveAdminMenu) {
      case 'dashboard':
        return <AdminOverview onNavigate={setAdminMenu} />;
      case 'pendaftar':
        return <ApplicantsModule onPrintBukti={openPrintBukti} />;
      case 'verifikasi':
        return <VerificationModule />;
      case 'seleksi':
        return <SelectionModule />;
      case 'pembayaran':
        return <PaymentModule onPrintKuitansi={openPrintKuitansi} />;
      case 'pengumuman':
        return <AnnouncementModule onPrintSurat={openPrintSurat} />;
      case 'daftar_ulang':
        return <ReRegistrationModule onPrintSurat={openPrintSurat} />;
      case 'laporan':
        return <ReportsModule />;
      case 'pengguna':
        return <UsersModule />;
      case 'pengaturan':
        return <SettingsModule />;
      default:
        return <AdminOverview onNavigate={setAdminMenu} />;
    }
  };

  return (
    <>
      {route === 'landing' && (
        <LandingPage
          onStartRegistration={(lvl) => {
            setPreselectedLevel(lvl);
            setRoute('register');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenStatusCheck={() => {
            setStatusRegNumber('');
            setRoute('status');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenStaffLogin={() => {
            setRoute('login');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {route === 'register' && (
        <RegistrationWizard
          preselectedLevel={preselectedLevel}
          onBack={() => setRoute('landing')}
          onPrintApplicant={openPrintBukti}
          onGoToStatusCheck={(regNo) => {
            setStatusRegNumber(regNo || '');
            setRoute('status');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {route === 'status' && (
        <StatusCheckView
          initialRegNumber={statusRegNumber}
          onBack={() => setRoute('landing')}
          onPrintBukti={openPrintBukti}
          onPrintSurat={openPrintSurat}
          onPrintKuitansi={openPrintKuitansi}
        />
      )}

      {route === 'login' && (
        <StaffLoginView
          onBack={() => setRoute('landing')}
          onEnterAdmin={() => {
            setAdminMenu('dashboard');
            setRoute('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onEnterPublicRegistration={() => {
            setRoute('register');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      )}

      {route === 'admin' && (
        <AdminLayout
          activeMenu={effectiveAdminMenu}
          onSelectMenu={(m) => {
            setAdminMenu(m);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onGoPublic={() => {
            setRoute('landing');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLogout={() => {
            setRoute('login');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        >
          {renderAdminContent()}
        </AdminLayout>
      )}

      <PrintableDocumentModal
        doc={printableDoc}
        settings={settings}
        onClose={() => setPrintableDoc(null)}
      />

      <ToastStack />
    </>
  );
}

export default function App() {
  return (
    <PpdbProvider>
      <AppShell />
    </PpdbProvider>
  );
}
