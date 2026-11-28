import React, { useEffect, useState } from 'react';
import { Plus, RotateCcw, Save, Trash2, Upload } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { InstitutionSettings } from '../../types/ppdb';
import { BrandMark } from '../shared/BrandMark';
import { ConfirmModal } from '../shared/ConfirmModal';

const COLOR_PRESETS = [
  { name: 'SAKITA Navy & Gold', primary: '#0B192E', accent: '#D4B77C' },
  { name: 'Pesantren Emerald & Sand', primary: '#0D2F27', accent: '#D4B77C' },
  { name: 'Madrasah Slate & Amber', primary: '#1E293B', accent: '#E0B566' },
  { name: 'Akademik Indigo & Warm Gold', primary: '#172554', accent: '#D4B77C' },
];

export const SettingsModule: React.FC = () => {
  const { settings, saveSettings, resetDemoData, notify } = usePpdb();
  const [draft, setDraft] = useState<InstitutionSettings>(structuredClone(settings));
  const [activeTab, setActiveTab] = useState<'identitas' | 'jenjang' | 'jadwal' | 'konten'>(
    'identitas'
  );
  const [resetModalOpen, setResetModalOpen] = useState(false);

  useEffect(() => {
    setDraft(structuredClone(settings));
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings(draft);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 400 * 1024) {
      notify('error', 'Ukuran Logo Terlalu Besar', 'Gunakan gambar logo maksimal 400 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Pengaturan Lembaga &amp; White-Label
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ubah identitas lembaga, warna aplikasi, jenjang, kuota, biaya, jadwal, dan seluruh
            konten halaman publik secara langsung.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setResetModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Data Demo
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer whitespace-nowrap"
            style={{ backgroundColor: draft.primaryColor }}
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Perubahan
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        {[
          { id: 'identitas', label: 'Identitas & White-Label' },
          { id: 'jenjang', label: 'Jenjang, Kuota & Biaya' },
          { id: 'jadwal', label: 'Gelombang & Jadwal' },
          { id: 'konten', label: 'Konten Landing Page & FAQ' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() =>
              setActiveTab(t.id as 'identitas' | 'jenjang' | 'jadwal' | 'konten')
            }
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === t.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Identitas & White-Label */}
      {activeTab === 'identitas' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          {/* White-Label Switch */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <BrandMark settings={draft} size="lg" />
              <div>
                <p className="text-sm font-bold text-slate-900">Mode White-Label Lembaga</p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Aktifkan untuk mengganti seluruh judul &amp; atribusi SAKITA PPDB dengan identitas
                  lembaga pembeli sepenuhnya.
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={draft.whiteLabelMode}
                onChange={(e) => setDraft({ ...draft, whiteLabelMode: e.target.checked })}
                className="h-4 w-4 accent-slate-900"
              />
              <span className="text-xs font-semibold text-slate-900">
                {draft.whiteLabelMode ? 'White-Label Aktif' : 'Tampilkan Brand SAKITA'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lembaga Pendidikan
              </label>
              <input
                type="text"
                value={draft.institutionName}
                onChange={(e) => setDraft({ ...draft, institutionName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Subjudul / Daftar Jenjang
              </label>
              <input
                type="text"
                value={draft.institutionSubtitle}
                onChange={(e) => setDraft({ ...draft, institutionSubtitle: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tahun Pelajaran Aktif
              </label>
              <input
                type="text"
                value={draft.academicYear}
                onChange={(e) => setDraft({ ...draft, academicYear: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nomor WhatsApp Panitia (format 628xxx)
              </label>
              <input
                type="text"
                value={draft.whatsappNumber}
                onChange={(e) =>
                  setDraft({ ...draft, whatsappNumber: e.target.value.replace(/\D/g, '') })
                }
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono-tabular"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Resmi PPDB
              </label>
              <input
                type="email"
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Alamat Lengkap Lembaga
              </label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            {/* Logo Upload & Initials */}
            <div className="md:col-span-2 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Logo Lembaga (Maks. 400 KB)
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer">
                    <Upload className="h-3.5 w-3.5" />
                    Unggah Logo
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml"
                      className="sr-only"
                      onChange={handleLogoUpload}
                    />
                  </label>
                  {draft.logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setDraft({ ...draft, logoDataUrl: null })}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      Hapus Logo
                    </button>
                  )}
                  <input
                    type="text"
                    maxLength={2}
                    value={draft.logoInitials}
                    onChange={(e) => setDraft({ ...draft, logoInitials: e.target.value.toUpperCase() })}
                    placeholder="AF"
                    aria-label="Inisial logo"
                    className="w-16 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono-tabular text-center uppercase"
                  />
                </div>
              </div>

              {/* Brand Colors */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Warna Aplikasi (Primer &amp; Aksen)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="color"
                      value={draft.primaryColor}
                      onChange={(e) => setDraft({ ...draft, primaryColor: e.target.value })}
                      className="h-8 w-8 rounded border border-slate-300 cursor-pointer"
                    />
                    <span className="font-mono-tabular">{draft.primaryColor}</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                    <input
                      type="color"
                      value={draft.accentColor}
                      onChange={(e) => setDraft({ ...draft, accentColor: e.target.value })}
                      className="h-8 w-8 rounded border border-slate-300 cursor-pointer"
                    />
                    <span className="font-mono-tabular">{draft.accentColor}</span>
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {COLOR_PRESETS.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() =>
                        setDraft({ ...draft, primaryColor: p.primary, accentColor: p.accent })
                      }
                      className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                    >
                      {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Jenjang, Kuota & Biaya */}
      {activeTab === 'jenjang' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="divide-y divide-slate-200">
            {draft.levels.map((lvl, idx) => (
              <div key={lvl.code} className="p-5 space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lvl.active}
                      onChange={(e) => {
                        const next = [...draft.levels];
                        next[idx] = { ...lvl, active: e.target.checked };
                        setDraft({ ...draft, levels: next });
                      }}
                      className="h-4 w-4 accent-slate-900"
                    />
                    <span className="text-sm font-bold text-slate-900">
                      {lvl.code} — {lvl.name}
                    </span>
                  </label>
                  <span className="text-xs text-slate-500">
                    {lvl.active ? 'Ditampilkan di Landing Page' : 'Disembunyikan'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
                  <div className="lg:col-span-2">
                    <label className="block text-slate-500 mb-1">Nama Program</label>
                    <input
                      type="text"
                      value={lvl.name}
                      onChange={(e) => {
                        const next = [...draft.levels];
                        next[idx] = { ...lvl, name: e.target.value };
                        setDraft({ ...draft, levels: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Kuota Kursi</label>
                    <input
                      type="number"
                      min={1}
                      value={lvl.quota}
                      onChange={(e) => {
                        const next = [...draft.levels];
                        next[idx] = { ...lvl, quota: Number(e.target.value) || 0 };
                        setDraft({ ...draft, levels: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Biaya Pendaftaran (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={lvl.registrationFee}
                      onChange={(e) => {
                        const next = [...draft.levels];
                        next[idx] = { ...lvl, registrationFee: Number(e.target.value) || 0 };
                        setDraft({ ...draft, levels: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-500 mb-1">Biaya Daftar Ulang (Rp)</label>
                    <input
                      type="number"
                      min={0}
                      value={lvl.reRegistrationFee}
                      onChange={(e) => {
                        const next = [...draft.levels];
                        next[idx] = { ...lvl, reRegistrationFee: Number(e.target.value) || 0 };
                        setDraft({ ...draft, levels: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-mono-tabular"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Gelombang & Jadwal */}
      {activeTab === 'jadwal' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Gelombang Pendaftaran</h3>
            <div className="space-y-3">
              {draft.waves.map((wave, idx) => (
                <div
                  key={wave.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center p-4 rounded-xl border border-slate-200"
                >
                  <div className="md:col-span-4">
                    <input
                      type="text"
                      value={wave.name}
                      onChange={(e) => {
                        const next = [...draft.waves];
                        next[idx] = { ...wave, name: e.target.value };
                        setDraft({ ...draft, waves: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <input
                      type="date"
                      value={wave.startDate}
                      onChange={(e) => {
                        const next = [...draft.waves];
                        next[idx] = { ...wave, startDate: e.target.value };
                        setDraft({ ...draft, waves: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <input
                      type="date"
                      value={wave.endDate}
                      onChange={(e) => {
                        const next = [...draft.waves];
                        next[idx] = { ...wave, endDate: e.target.value };
                        setDraft({ ...draft, waves: next });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono-tabular"
                    />
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="activeWave"
                        checked={wave.active}
                        onChange={() => {
                          setDraft({
                            ...draft,
                            waves: draft.waves.map((w, i) => ({ ...w, active: i === idx })),
                          });
                        }}
                        className="accent-slate-900"
                      />
                      Aktif
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Agenda Jadwal Halaman Publik</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    schedules: [
                      ...draft.schedules,
                      {
                        id: `sch-${Date.now()}`,
                        stage: 'Tahap Baru',
                        dateRange: 'Januari 2027',
                        description: 'Keterangan tahapan.',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Agenda
              </button>
            </div>
            <div className="space-y-3">
              {draft.schedules.map((sch, idx) => (
                <div
                  key={sch.id}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start p-3 rounded-lg border border-slate-200"
                >
                  <input
                    type="text"
                    value={sch.stage}
                    onChange={(e) => {
                      const next = [...draft.schedules];
                      next[idx] = { ...sch, stage: e.target.value };
                      setDraft({ ...draft, schedules: next });
                    }}
                    className="md:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={sch.dateRange}
                    onChange={(e) => {
                      const next = [...draft.schedules];
                      next[idx] = { ...sch, dateRange: e.target.value };
                      setDraft({ ...draft, schedules: next });
                    }}
                    className="md:col-span-3 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono-tabular"
                  />
                  <input
                    type="text"
                    value={sch.description}
                    onChange={(e) => {
                      const next = [...draft.schedules];
                      next[idx] = { ...sch, description: e.target.value };
                      setDraft({ ...draft, schedules: next });
                    }}
                    className="md:col-span-4 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <div className="md:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          schedules: draft.schedules.filter((s) => s.id !== sch.id),
                        })
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Konten Landing Page, Persyaratan & FAQ */}
      {activeTab === 'konten' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Teks Banner &amp; Profil Lembaga</h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Judul Utama Banner (Hero)
                </label>
                <input
                  type="text"
                  value={draft.heroTitle}
                  onChange={(e) => setDraft({ ...draft, heroTitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deskripsi Banner
                </label>
                <textarea
                  rows={2}
                  value={draft.heroSubtitle}
                  onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Profil Singkat Lembaga
                </label>
                <textarea
                  rows={3}
                  value={draft.profileDescription}
                  onChange={(e) => setDraft({ ...draft, profileDescription: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Persyaratan Pendaftaran</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    requirements: [...draft.requirements, 'Persyaratan tambahan baru.'],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Syarat
              </button>
            </div>
            <div className="space-y-2">
              {draft.requirements.map((req, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={req}
                    onChange={(e) => {
                      const next = [...draft.requirements];
                      next[idx] = e.target.value;
                      setDraft({ ...draft, requirements: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        requirements: draft.requirements.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Pertanyaan Umum (FAQ)</h3>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    faqs: [
                      ...draft.faqs,
                      {
                        id: `faq-${Date.now()}`,
                        question: 'Pertanyaan baru?',
                        answer: 'Jawaban penjelasan untuk orang tua.',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah FAQ
              </button>
            </div>
            <div className="space-y-3">
              {draft.faqs.map((faq, idx) => (
                <div key={faq.id} className="p-3.5 rounded-lg border border-slate-200 space-y-2">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...draft.faqs];
                        next[idx] = { ...faq, question: e.target.value };
                        setDraft({ ...draft, faqs: next });
                      }}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          faqs: draft.faqs.filter((f) => f.id !== faq.id),
                        })
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...faq, answer: e.target.value };
                      setDraft({ ...draft, faqs: next });
                    }}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={resetModalOpen}
        title="Reset Seluruh Data Demo?"
        description="Seluruh perubahan pendaftar, nilai, pembayaran, pengguna, dan pengaturan lembaga akan dikembalikan ke data awal simulasi."
        confirmLabel="Ya, Reset Data Demo"
        onCancel={() => setResetModalOpen(false)}
        onConfirm={async () => {
          await resetDemoData();
          setResetModalOpen(false);
        }}
      />
    </form>
  );
};
