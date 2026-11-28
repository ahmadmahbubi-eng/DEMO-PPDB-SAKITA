import {
  ActivityLog,
  Applicant,
  InstitutionSettings,
  PpdbDataset,
  RepositoryResult,
  SystemUser,
} from '../types/ppdb';
import { createSeedDataset } from '../data/seedData';

const STORAGE_KEY = 'sakita_ppdb_demo_v1';

/**
 * Kontrak Data Layer (Repository Pattern).
 * Dirancang agar implementasi penyimpanan lokal (Mode Demo) dapat diganti
 * dengan adapter Supabase (PostgreSQL + Auth + Storage + RLS) tanpa mengubah komponen UI.
 */
export interface PpdbRepository {
  readonly mode: 'demo-local' | 'supabase';
  loadDataset(): Promise<RepositoryResult<PpdbDataset>>;
  saveDataset(dataset: PpdbDataset): Promise<RepositoryResult<PpdbDataset>>;
  createApplicant(
    applicant: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>
  ): Promise<RepositoryResult<Applicant>>;
  updateApplicant(applicant: Applicant): Promise<RepositoryResult<Applicant>>;
  deleteApplicant(id: string): Promise<RepositoryResult<string>>;
  importApplicants(
    applicants: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[]
  ): Promise<RepositoryResult<Applicant[]>>;
  updateSettings(settings: InstitutionSettings): Promise<RepositoryResult<InstitutionSettings>>;
  saveUsers(users: SystemUser[]): Promise<RepositoryResult<SystemUser[]>>;
  appendActivity(activity: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<RepositoryResult<ActivityLog>>;
  resetDemoData(): Promise<RepositoryResult<PpdbDataset>>;
}

function generateNextRegistrationNumber(existing: Applicant[], academicYear: string): string {
  const yearPrefix = academicYear.split('/')[0] || '2026';
  let maxSeq = 0;
  for (const item of existing) {
    const parts = item.registrationNumber.split('-');
    const seq = parseInt(parts[parts.length - 1] || '0', 10);
    if (!Number.isNaN(seq) && seq > maxSeq) {
      maxSeq = seq;
    }
  }
  const nextSeq = String(maxSeq + 1).padStart(4, '0');
  return `SKT-${yearPrefix}-${nextSeq}`;
}

export class LocalStoragePpdbRepository implements PpdbRepository {
  readonly mode = 'demo-local' as const;

  private readRaw(): PpdbDataset {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDataset();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<PpdbDataset>;
    const seed = createSeedDataset();
    return {
      applicants: Array.isArray(parsed.applicants) ? parsed.applicants : seed.applicants,
      settings: parsed.settings ? { ...seed.settings, ...parsed.settings } : seed.settings,
      users: Array.isArray(parsed.users) ? parsed.users : seed.users,
      activities: Array.isArray(parsed.activities) ? parsed.activities : seed.activities,
    };
  }

  private writeRaw(dataset: PpdbDataset): void {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
  }

  async loadDataset(): Promise<RepositoryResult<PpdbDataset>> {
    try {
      const data = this.readRaw();
      return { ok: true, data };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal membaca penyimpanan lokal: ${err.message}`
            : 'Gagal memuat data lokal Mode Demo.',
      };
    }
  }

  async saveDataset(dataset: PpdbDataset): Promise<RepositoryResult<PpdbDataset>> {
    try {
      this.writeRaw(dataset);
      return { ok: true, data: dataset };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Penyimpanan lokal gagal (kuota browser mungkin penuh): ${err.message}`
            : 'Gagal menyimpan perubahan data.',
      };
    }
  }

  async createApplicant(
    payload: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>
  ): Promise<RepositoryResult<Applicant>> {
    try {
      const current = this.readRaw();
      const registrationNumber = generateNextRegistrationNumber(
        current.applicants,
        current.settings.academicYear
      );
      const newApplicant: Applicant = {
        ...payload,
        id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        registrationNumber,
        createdAt: new Date().toISOString(),
      };
      current.applicants = [newApplicant, ...current.applicants];
      this.writeRaw(current);
      return { ok: true, data: newApplicant };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal menyimpan pendaftaran: ${err.message}`
            : 'Terjadi kesalahan saat menyimpan pendaftaran.',
      };
    }
  }

  async updateApplicant(applicant: Applicant): Promise<RepositoryResult<Applicant>> {
    try {
      const current = this.readRaw();
      const idx = current.applicants.findIndex((a) => a.id === applicant.id);
      if (idx === -1) {
        return { ok: false, error: 'Data pendaftar tidak ditemukan.' };
      }
      current.applicants[idx] = applicant;
      this.writeRaw(current);
      return { ok: true, data: applicant };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal memperbarui data: ${err.message}`
            : 'Gagal memperbarui data pendaftar.',
      };
    }
  }

  async deleteApplicant(id: string): Promise<RepositoryResult<string>> {
    try {
      const current = this.readRaw();
      const exists = current.applicants.some((a) => a.id === id);
      if (!exists) {
        return { ok: false, error: 'Data pendaftar tidak ditemukan.' };
      }
      current.applicants = current.applicants.filter((a) => a.id !== id);
      this.writeRaw(current);
      return { ok: true, data: id };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal menghapus data: ${err.message}`
            : 'Gagal menghapus data pendaftar.',
      };
    }
  }

  async importApplicants(
    payloads: Omit<Applicant, 'id' | 'registrationNumber' | 'createdAt'>[]
  ): Promise<RepositoryResult<Applicant[]>> {
    try {
      const current = this.readRaw();
      const created: Applicant[] = [];
      for (const payload of payloads) {
        const registrationNumber = generateNextRegistrationNumber(
          [...created, ...current.applicants],
          current.settings.academicYear
        );
        const item: Applicant = {
          ...payload,
          id: `app-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          registrationNumber,
          createdAt: new Date().toISOString(),
        };
        created.push(item);
      }
      current.applicants = [...created, ...current.applicants];
      this.writeRaw(current);
      return { ok: true, data: created };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal mengimpor data: ${err.message}`
            : 'Terjadi kesalahan saat mengimpor data pendaftar.',
      };
    }
  }

  async updateSettings(
    settings: InstitutionSettings
  ): Promise<RepositoryResult<InstitutionSettings>> {
    try {
      const current = this.readRaw();
      current.settings = settings;
      this.writeRaw(current);
      return { ok: true, data: settings };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal menyimpan pengaturan lembaga: ${err.message}`
            : 'Gagal menyimpan pengaturan lembaga.',
      };
    }
  }

  async saveUsers(users: SystemUser[]): Promise<RepositoryResult<SystemUser[]>> {
    try {
      const current = this.readRaw();
      current.users = users;
      this.writeRaw(current);
      return { ok: true, data: users };
    } catch (err) {
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Gagal menyimpan daftar pengguna: ${err.message}`
            : 'Gagal menyimpan pengguna.',
      };
    }
  }

  async appendActivity(
    activity: Omit<ActivityLog, 'id' | 'timestamp'>
  ): Promise<RepositoryResult<ActivityLog>> {
    try {
      const current = this.readRaw();
      const entry: ActivityLog = {
        ...activity,
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      current.activities = [entry, ...current.activities].slice(0, 60);
      this.writeRaw(current);
      return { ok: true, data: entry };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal mencatat aktivitas.',
      };
    }
  }

  async resetDemoData(): Promise<RepositoryResult<PpdbDataset>> {
    try {
      const seed = createSeedDataset();
      this.writeRaw(seed);
      return { ok: true, data: seed };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal mereset data demo.',
      };
    }
  }
}

export const ppdbRepository: PpdbRepository = new LocalStoragePpdbRepository();
