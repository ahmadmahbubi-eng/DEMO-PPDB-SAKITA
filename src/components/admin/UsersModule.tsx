import React, { useState } from 'react';
import { Code2, Plus, ShieldCheck, Trash2, X } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ADMIN_MENU_LABELS, ROLE_DEFINITIONS } from '../../data/rbac';
import { SUPABASE_SCHEMA_BLUEPRINT } from '../../services/supabaseSchema';
import { RoleId, SystemUser } from '../../types/ppdb';
import { isValidEmail } from '../../utils/formatters';
import { ConfirmModal } from '../shared/ConfirmModal';

const ALL_ROLES: RoleId[] = [
  'super_admin',
  'admin_lembaga',
  'panitia_ppdb',
  'tim_seleksi',
  'bendahara',
  'pimpinan',
  'pendaftar',
];

export const UsersModule: React.FC = () => {
  const { users, settings, session, saveUsers, notify } = usePpdb();
  const canManage = ROLE_DEFINITIONS[session.role].canManageUsers;

  const [showSchema, setShowSchema] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<SystemUser | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'panitia_ppdb' as RoleId,
    department: '',
  });
  const [formErr, setFormErr] = useState<string | null>(null);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.name.trim().length < 3) {
      setFormErr('Nama pengguna minimal 3 karakter.');
      return;
    }
    if (!isValidEmail(form.email)) {
      setFormErr('Format email tidak valid.');
      return;
    }

    const nextUser: SystemUser = {
      id: `usr-${Date.now()}`,
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      active: true,
      department: form.department.trim() || ROLE_DEFINITIONS[form.role].label,
      lastActive: 'Baru ditambahkan',
    };

    const res = await saveUsers(
      [nextUser, ...users],
      `Menambahkan pengguna demo ${nextUser.name} (${ROLE_DEFINITIONS[nextUser.role].label}).`
    );
    if (res.ok) {
      notify('success', 'Pengguna Ditambahkan', `${nextUser.name} berhasil ditambahkan.`);
      setModalOpen(false);
      setForm({ name: '', email: '', role: 'panitia_ppdb', department: '' });
      setFormErr(null);
    }
  };

  const handleToggleActive = async (u: SystemUser) => {
    if (!canManage) return;
    const nextUsers = users.map((item) =>
      item.id === u.id ? { ...item, active: !item.active } : item
    );
    const res = await saveUsers(
      nextUsers,
      `Mengubah status aktif pengguna ${u.name} menjadi ${!u.active ? 'Aktif' : 'Nonaktif'}.`
    );
    if (res.ok) {
      notify('info', 'Status Pengguna Diperbarui', `${u.name} kini ${!u.active ? 'Aktif' : 'Nonaktif'}.`);
    }
  };

  const handleRoleChange = async (u: SystemUser, nextRole: RoleId) => {
    if (!canManage) return;
    const nextUsers = users.map((item) =>
      item.id === u.id ? { ...item, role: nextRole } : item
    );
    const res = await saveUsers(
      nextUsers,
      `Mengubah peran ${u.name} menjadi ${ROLE_DEFINITIONS[nextRole].label}.`
    );
    if (res.ok) {
      notify('success', 'Peran Diperbarui', `${u.name} ditetapkan sebagai ${ROLE_DEFINITIONS[nextRole].label}.`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manajemen Pengguna &amp; Hak Akses (RBAC)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Arsitektur 7 peran dengan pembatasan akses per modul — siap diintegrasikan ke Supabase
            Auth &amp; Row Level Security.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSchema((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Code2 className="h-3.5 w-3.5" />
            {showSchema ? 'Tutup Blueprint Supabase' : 'Lihat Blueprint Supabase RLS'}
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Pengguna
            </button>
          )}
        </div>
      </div>

      {/* Supabase Blueprint Viewer (Honest Phase 2 Architecture) */}
      {showSchema && (
        <div className="bg-slate-950 text-slate-200 rounded-xl border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D4B77C]">
              <ShieldCheck className="h-4 w-4" />
              Blueprint Integrasi Tahap 2: Supabase Database, Auth, Storage &amp; RLS (Belum Aktif di Mode Demo)
            </div>
          </div>
          <pre className="text-[11px] font-mono-tabular overflow-x-auto leading-relaxed text-slate-300 max-h-72">
            {SUPABASE_SCHEMA_BLUEPRINT}
          </pre>
        </div>
      )}

      {/* Users Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Pengguna</th>
                <th className="py-3 px-4">Unit / Bagian</th>
                <th className="py-3 px-4">Peran RBAC</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{u.department}</td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Ubah peran ${u.name}`}
                      disabled={!canManage}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u, e.target.value as RoleId)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium disabled:bg-slate-50"
                    >
                      {ALL_ROLES.filter((r) => r !== 'pendaftar').map((r) => (
                        <option key={r} value={r}>
                          {ROLE_DEFINITIONS[r].label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-xs">
                    <span className={u.active ? 'text-emerald-700 font-semibold' : 'text-slate-400'}>
                      {u.active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {canManage && (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                        >
                          {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        {users.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(u)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                            title="Hapus pengguna"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* RBAC Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Matriks Kewenangan 7 Peran RBAC</h3>
          <p className="text-xs text-slate-500">
            Gunakan pemilih peran di bilah atas kanan untuk menguji langsung tampilan setiap peran.
          </p>
        </div>
        <div className="divide-y divide-slate-200">
          {ALL_ROLES.map((r) => {
            const def = ROLE_DEFINITIONS[r];
            return (
              <div key={r} className="p-4 sm:px-5 grid grid-cols-1 md:grid-cols-12 gap-2 text-xs">
                <div className="md:col-span-3 font-bold text-slate-900">{def.label}</div>
                <div className="md:col-span-5 text-slate-600 leading-relaxed">{def.description}</div>
                <div className="md:col-span-4 text-slate-700 font-medium">
                  {def.allowedMenus.length > 0
                    ? def.allowedMenus.map((m) => ADMIN_MENU_LABELS[m]).join(' · ')
                    : 'Portal Pendaftaran & Cek Status Publik'}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add User Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Tambah Pengguna Panitia (Demo)</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="p-6 space-y-4 text-sm">
              {formErr && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                  {formErr}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap *
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Peran RBAC</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value as RoleId })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {ALL_ROLES.filter((r) => r !== 'pendaftar').map((r) => (
                    <option key={r} value={r}>
                      {ROLE_DEFINITIONS[r].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Unit / Bagian
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  placeholder="Contoh: Tim Verifikasi Berkas"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                  style={{ backgroundColor: settings.primaryColor }}
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Pengguna?"
        description={
          deleteTarget
            ? `Pengguna ${deleteTarget.name} (${deleteTarget.email}) akan dihapus dari daftar demo.`
            : ''
        }
        confirmLabel="Hapus"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (deleteTarget) {
            const next = users.filter((u) => u.id !== deleteTarget.id);
            await saveUsers(next, `Menghapus pengguna ${deleteTarget.name}.`);
            notify('success', 'Pengguna Dihapus', `${deleteTarget.name} berhasil dihapus.`);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
