import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  ActivityLog,
  Applicant,
  InstitutionSettings,
  RepositoryResult,
  RoleId,
  SystemUser,
} from '../types/ppdb';
import { ppdbRepository } from '../services/repository';
import { DEFAULT_SETTINGS } from '../data/seedData';
import { ROLE_DEFINITIONS } from '../data/rbac';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface DemoSession {
  userName: string;
  userEmail: string;
  role: RoleId;
}

interface PpdbContextValue {
  loading: boolean;
  loadError: string | null;
  applicants: Applicant[];
  settings: InstitutionSettings;
  users: SystemUser[];
  activities: ActivityLog[];
  session: DemoSession;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  switchDemoRole: (role: RoleId, customName?: string) => void;
  addApplicant: (
    payload: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>,
    actorName?: string
  ) => Promise<RepositoryResult<Applicant>>;
  updateApplicant: (
    updated: Applicant,
    activity?: { action: string; detail: string; category: ActivityLog['category'] }
  ) => Promise<RepositoryResult<Applicant>>;
  deleteApplicant: (id: string, applicantName: string) => Promise<RepositoryResult<string>>;
  importApplicantsBatch: (
    payloads: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[]
  ) => Promise<RepositoryResult<Applicant[]>>;
  saveSettings: (next: InstitutionSettings) => Promise<RepositoryResult<InstitutionSettings>>;
  saveUsers: (
    nextUsers: SystemUser[],
    activityDetail?: string
  ) => Promise<RepositoryResult<SystemUser[]>>;
  resetDemoData: () => Promise<void>;
}

const PpdbContext = createContext<PpdbContextValue | null>(null);

export function PpdbProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [settings, setSettings] = useState<InstitutionSettings>(DEFAULT_SETTINGS);
  const [users, setUsers] = useState<SystemUser[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [session, setSession] = useState<DemoSession>({
    userName: 'Ahmad Mahbubi',
    userEmail: 'superadmin@sakitappdb.id',
    role: 'super_admin',
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4600);
    },
    []
  );

  // Sync brand CSS variables whenever institution settings change (White-label theming)
  useEffect(() => {
    document.documentElement.style.setProperty(
      '--brand-primary',
      settings.primaryColor || '#0B192E'
    );
    document.documentElement.style.setProperty(
      '--brand-accent',
      settings.accentColor || '#D4B77C'
    );
    document.title = settings.whiteLabelMode
      ? `PPDB ${settings.institutionName}`
      : `SAKITA PPDB — ${settings.institutionName}`;
  }, [settings.primaryColor, settings.accentColor, settings.institutionName, settings.whiteLabelMode]);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      setLoading(true);
      const res = await ppdbRepository.loadDataset();
      if (!mounted) return;
      if (res.ok && res.data) {
        setApplicants(res.data.applicants);
        setSettings(res.data.settings);
        setUsers(res.data.users);
        setActivities(res.data.activities);
        setLoadError(null);
      } else {
        setLoadError(res.error || 'Gagal memuat data aplikasi.');
      }
      setLoading(false);
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const logActivity = useCallback(
    async (
      action: string,
      detail: string,
      category: ActivityLog['category'],
      actorOverride?: { name: string; role: RoleId }
    ) => {
      const res = await ppdbRepository.appendActivity({
        actorName: actorOverride?.name ?? session.userName,
        actorRole: actorOverride?.role ?? session.role,
        action,
        detail,
        category,
      });
      if (res.ok && res.data) {
        setActivities((prev) => [res.data!, ...prev].slice(0, 60));
      }
    },
    [session.role, session.userName]
  );

  const switchDemoRole = useCallback(
    (role: RoleId, customName?: string) => {
      const matched = users.find((u) => u.role === role && u.active);
      const roleDef = ROLE_DEFINITIONS[role];
      setSession({
        userName: customName || matched?.name || `Pengguna Demo (${roleDef.shortLabel})`,
        userEmail: matched?.email || `${role}@contoh.id`,
        role,
      });
      notify(
        'info',
        `Peran Demo Aktif: ${roleDef.label}`,
        'Hak akses menu dan tombol otomatis menyesuaikan peran ini.'
      );
    },
    [notify, users]
  );

  const addApplicant = useCallback(
    async (
      payload: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>,
      actorName?: string
    ): Promise<RepositoryResult<Applicant>> => {
      const res = await ppdbRepository.createApplicant(payload);
      if (!res.ok || !res.data) {
        notify('error', 'Penyimpanan Gagal', res.error || 'Data pendaftaran tidak tersimpan.');
        return res;
      }
      setApplicants((prev) => [res.data!, ...prev]);
      await logActivity(
        'Pendaftaran Baru Tersimpan',
        `${res.data.fullName} (${res.data.registrationNumber}) mendaftar jenjang ${res.data.targetLevel}.`,
        'pendaftaran',
        actorName ? { name: actorName, role: 'pendaftar' } : undefined
      );
      return res;
    },
    [logActivity, notify]
  );

  const updateApplicant = useCallback(
    async (
      updated: Applicant,
      activity?: { action: string; detail: string; category: ActivityLog['category'] }
    ): Promise<RepositoryResult<Applicant>> => {
      const res = await ppdbRepository.updateApplicant(updated);
      if (!res.ok || !res.data) {
        notify('error', 'Gagal Memperbarui Data', res.error);
        return res;
      }
      setApplicants((prev) => prev.map((a) => (a.id === updated.id ? res.data! : a)));
      if (activity) {
        await logActivity(activity.action, activity.detail, activity.category);
      }
      return res;
    },
    [logActivity, notify]
  );

  const deleteApplicant = useCallback(
    async (id: string, applicantName: string): Promise<RepositoryResult<string>> => {
      const res = await ppdbRepository.deleteApplicant(id);
      if (!res.ok) {
        notify('error', 'Gagal Menghapus Data', res.error);
        return res;
      }
      setApplicants((prev) => prev.filter((a) => a.id !== id));
      await logActivity(
        'Data Pendaftar Dihapus',
        `Data pendaftar atas nama ${applicantName} telah dihapus dari sistem.`,
        'pendaftaran'
      );
      notify('success', 'Data Dihapus', `Data ${applicantName} berhasil dihapus.`);
      return res;
    },
    [logActivity, notify]
  );

  const importApplicantsBatch = useCallback(
    async (
      payloads: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[]
    ): Promise<RepositoryResult<Applicant[]>> => {
      const res = await ppdbRepository.importApplicants(payloads);
      if (!res.ok || !res.data) {
        notify('error', 'Impor Excel Gagal', res.error);
        return res;
      }
      setApplicants((prev) => [...res.data!, ...prev]);
      await logActivity(
        'Impor Data Excel',
        `Berhasil mengimpor ${res.data.length} data pendaftar baru ke sistem.`,
        'pendaftaran'
      );
      notify(
        'success',
        'Impor Excel Berhasil',
        `${res.data.length} data pendaftar berhasil ditambahkan.`
      );
      return res;
    },
    [logActivity, notify]
  );

  const saveSettings = useCallback(
    async (next: InstitutionSettings): Promise<RepositoryResult<InstitutionSettings>> => {
      const res = await ppdbRepository.updateSettings(next);
      if (!res.ok || !res.data) {
        notify('error', 'Gagal Menyimpan Pengaturan', res.error);
        return res;
      }
      setSettings(res.data);
      await logActivity(
        'Pengaturan Lembaga Diperbarui',
        `Konfigurasi ${res.data.institutionName} telah diperbarui.`,
        'pengaturan'
      );
      notify('success', 'Pengaturan Tersimpan', 'Perubahan langsung diterapkan ke seluruh sistem.');
      return res;
    },
    [logActivity, notify]
  );

  const saveUsers = useCallback(
    async (
      nextUsers: SystemUser[],
      activityDetail?: string
    ): Promise<RepositoryResult<SystemUser[]>> => {
      const res = await ppdbRepository.saveUsers(nextUsers);
      if (!res.ok || !res.data) {
        notify('error', 'Gagal Menyimpan Pengguna', res.error);
        return res;
      }
      setUsers(res.data);
      if (activityDetail) {
        await logActivity('Manajemen Pengguna', activityDetail, 'pengaturan');
      }
      return res;
    },
    [logActivity, notify]
  );

  const resetDemoData = useCallback(async () => {
    const res = await ppdbRepository.resetDemoData();
    if (res.ok && res.data) {
      setApplicants(res.data.applicants);
      setSettings(res.data.settings);
      setUsers(res.data.users);
      setActivities(res.data.activities);
      notify(
        'success',
        'Data Demo Direset',
        'Seluruh data simulasi telah dikembalikan ke kondisi awal.'
      );
    } else {
      notify('error', 'Gagal Mereset Data', res.error);
    }
  }, [notify]);

  return (
    <PpdbContext.Provider
      value={{
        loading,
        loadError,
        applicants,
        settings,
        users,
        activities,
        session,
        toasts,
        dismissToast,
        notify,
        switchDemoRole,
        addApplicant,
        updateApplicant,
        deleteApplicant,
        importApplicantsBatch,
        saveSettings,
        saveUsers,
        resetDemoData,
      }}
    >
      {children}
    </PpdbContext.Provider>
  );
}

export function usePpdb(): PpdbContextValue {
  const ctx = useContext(PpdbContext);
  if (!ctx) {
    throw new Error('usePpdb harus digunakan di dalam PpdbProvider');
  }
  return ctx;
}
