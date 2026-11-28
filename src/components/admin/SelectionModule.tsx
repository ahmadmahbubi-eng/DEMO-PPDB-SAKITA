import React, { useMemo, useState } from 'react';
import { Plus, Save, SlidersHorizontal, Trash2 } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import { calculateWeightedScore } from '../../data/seedData';
import { Applicant, RegistrationStatus, SelectionComponent, STATUS_LABELS } from '../../types/ppdb';
import { getStatusTextClass } from '../../utils/formatters';

export const SelectionModule: React.FC = () => {
  const { applicants, settings, session, updateApplicant, saveSettings, notify } = usePpdb();
  const perms = ROLE_DEFINITIONS[session.role];

  const [tab, setTab] = useState<'penilaian' | 'rekap' | 'bobot'>('penilaian');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [levelFilter, setLevelFilter] = useState<string>('ALL');

  // Local editable state for scoring weights
  const [componentsDraft, setComponentsDraft] = useState<SelectionComponent[]>(
    settings.selectionComponents
  );
  const [newCompName, setNewCompName] = useState('');
  const [newCompWeight, setNewCompWeight] = useState(10);

  const candidates = useMemo(() => {
    return applicants.filter((a) => {
      if (levelFilter !== 'ALL' && a.targetLevel !== levelFilter) return false;
      return a.status !== 'menunggu_verifikasi' && a.status !== 'berkas_belum_lengkap';
    });
  }, [applicants, levelFilter]);

  const activeCandidate = useMemo(() => {
    if (selectedId) {
      const f = candidates.find((c) => c.id === selectedId);
      if (f) return f;
    }
    return candidates[0] ?? null;
  }, [candidates, selectedId]);

  // Score editor local state synchronized when user edits active candidate
  const [editMap, setEditMap] = useState<
    Record<
      string,
      {
        selectionSchedule: string;
        interviewSchedule: string;
        room: string;
        scores: Record<string, number>;
        notes: string;
      }
    >
  >({});

  const getCandidateForm = (a: Applicant) => {
    return (
      editMap[a.id] ?? {
        selectionSchedule: a.selection.selectionSchedule,
        interviewSchedule: a.selection.interviewSchedule,
        room: a.selection.room,
        scores: { ...a.selection.scores },
        notes: a.selection.notes,
      }
    );
  };

  const updateCandidateField = (
    a: Applicant,
    patch: Partial<{
      selectionSchedule: string;
      interviewSchedule: string;
      room: string;
      scores: Record<string, number>;
      notes: string;
    }>
  ) => {
    const current = getCandidateForm(a);
    setEditMap((prev) => ({
      ...prev,
      [a.id]: { ...current, ...patch },
    }));
  };

  const handleSaveEvaluation = async (a: Applicant) => {
    if (!perms.canScoreSelection) return;
    const form = getCandidateForm(a);
    const finalScore = calculateWeightedScore(form.scores, settings.selectionComponents);
    const nextStatus: RegistrationStatus =
      a.status === 'terverifikasi' ? 'mengikuti_seleksi' : a.status;

    const updated: Applicant = {
      ...a,
      status: nextStatus,
      selection: {
        ...a.selection,
        selectionSchedule: form.selectionSchedule,
        interviewSchedule: form.interviewSchedule,
        room: form.room,
        scores: form.scores,
        finalScore,
        notes: form.notes,
        evaluatedBy: session.userName,
        evaluatedAt: new Date().toISOString(),
      },
    };

    const res = await updateApplicant(updated, {
      action: 'Penilaian Seleksi Disimpan',
      detail: `Nilai akhir ${a.fullName} (${a.registrationNumber}): ${finalScore.toFixed(1)}.`,
      category: 'seleksi',
    });

    if (res.ok) {
      notify(
        'success',
        'Penilaian Tersimpan',
        `Nilai akhir ${a.fullName} tercatat sebesar ${finalScore.toFixed(1)}.`
      );
    }
  };

  const handleSetOutcome = async (a: Applicant, outcome: 'diterima' | 'cadangan' | 'tidak_diterima') => {
    if (!perms.canDecideSelection) return;
    const updated: Applicant = {
      ...a,
      status: outcome,
    };
    const res = await updateApplicant(updated, {
      action: `Penetapan Hasil Seleksi: ${STATUS_LABELS[outcome]}`,
      detail: `${a.fullName} (${a.registrationNumber}) ditetapkan ${STATUS_LABELS[outcome]} dengan nilai akhir ${a.selection.finalScore.toFixed(1)}.`,
      category: 'seleksi',
    });
    if (res.ok) {
      notify(
        'success',
        'Hasil Seleksi Ditetapkan',
        `${a.fullName} ditetapkan sebagai ${STATUS_LABELS[outcome]}.`
      );
    }
  };

  const totalDraftWeight = componentsDraft
    .filter((c) => c.active)
    .reduce((sum, c) => sum + Number(c.weight || 0), 0);

  const handleSaveWeights = async () => {
    if (totalDraftWeight !== 100) {
      notify(
        'error',
        'Total Bobot Harus 100%',
        `Total bobot aktif saat ini adalah ${totalDraftWeight}%. Sesuaikan agar tepat 100%.`
      );
      return;
    }
    await saveSettings({
      ...settings,
      selectionComponents: componentsDraft,
    });
  };

  const handleAddComponent = () => {
    if (!newCompName.trim()) return;
    const id = `comp_${Date.now().toString().slice(-5)}`;
    setComponentsDraft((prev) => [
      ...prev,
      {
        id,
        name: newCompName.trim(),
        weight: Number(newCompWeight) || 10,
        description: 'Komponen penilaian tambahan khusus lembaga.',
        active: true,
      },
    ]);
    setNewCompName('');
  };

  const rankedList = useMemo(
    () => [...candidates].sort((a, b) => b.selection.finalScore - a.selection.finalScore),
    [candidates]
  );

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Seleksi, Wawancara &amp; Penilaian</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Atur jadwal tes, input penilaian per komponen, sesuaikan bobot, dan tetapkan hasil
            seleksi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter jenjang seleksi"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium"
          >
            <option value="ALL">Semua Jenjang</option>
            {settings.levels.map((l) => (
              <option key={l.code} value={l.code}>
                Jenjang {l.code}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {[
              { id: 'penilaian', label: 'Jadwal & Penilaian' },
              { id: 'rekap', label: 'Rekap & Penetapan' },
              { id: 'bobot', label: 'Bobot Penilaian' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as 'penilaian' | 'rekap' | 'bobot')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* TAB 1: Jadwal & Input Nilai */}
      {tab === 'penilaian' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              Peserta Terverifikasi ({candidates.length})
            </div>
            <div className="divide-y divide-slate-200 max-h-[580px] overflow-y-auto">
              {candidates.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500">
                  Belum ada peserta terverifikasi pada jenjang ini.
                </div>
              ) : (
                candidates.map((c) => {
                  const isSel = activeCandidate?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedId(c.id)}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        isSel ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-mono-tabular ${
                            isSel ? 'text-[#D4B77C]' : 'text-slate-500'
                          }`}
                        >
                          {c.registrationNumber} · {c.targetLevel}
                        </span>
                        <span className="font-mono-tabular font-bold">
                          {c.selection.finalScore.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold mt-1">{c.fullName}</p>
                      <p
                        className={`text-[11px] mt-0.5 ${
                          isSel ? 'text-slate-300' : getStatusTextClass(c.status)
                        }`}
                      >
                        {STATUS_LABELS[c.status]}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 p-6">
            {!activeCandidate ? (
              <div className="py-16 text-center text-sm text-slate-500">
                Pilih peserta untuk mengatur jadwal seleksi dan mengisi nilai.
              </div>
            ) : (
              (() => {
                const form = getCandidateForm(activeCandidate);
                const liveTotal = calculateWeightedScore(
                  form.scores,
                  settings.selectionComponents
                );
                return (
                  <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <p className="text-xs font-mono-tabular text-slate-500">
                          {activeCandidate.registrationNumber} · {activeCandidate.targetLevel}
                        </p>
                        <h3 className="text-lg font-bold text-slate-900">
                          {activeCandidate.fullName}
                        </h3>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-xs text-slate-500">Nilai Akhir Terbobot</p>
                        <p className="text-2xl font-bold font-mono-tabular text-slate-900">
                          {liveTotal.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    {/* Jadwal */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Jadwal Seleksi Akademik
                        </label>
                        <input
                          type="text"
                          disabled={!perms.canScoreSelection}
                          value={form.selectionSchedule}
                          onChange={(e) =>
                            updateCandidateField(activeCandidate, {
                              selectionSchedule: e.target.value,
                            })
                          }
                          placeholder="2026-12-26 08:30"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Jadwal Wawancara
                        </label>
                        <input
                          type="text"
                          disabled={!perms.canScoreSelection}
                          value={form.interviewSchedule}
                          onChange={(e) =>
                            updateCandidateField(activeCandidate, {
                              interviewSchedule: e.target.value,
                            })
                          }
                          placeholder="2026-12-26 10:30"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular disabled:bg-slate-50"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Ruang / Lokasi
                        </label>
                        <input
                          type="text"
                          disabled={!perms.canScoreSelection}
                          value={form.room}
                          onChange={(e) =>
                            updateCandidateField(activeCandidate, { room: e.target.value })
                          }
                          placeholder="Ruang Seleksi A-01"
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
                        />
                      </div>
                    </div>

                    {/* Komponen Penilaian */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-slate-600">
                        Input Nilai Komponen (Skala 0 – 100)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {settings.selectionComponents
                          .filter((c) => c.active)
                          .map((comp) => (
                            <div
                              key={comp.id}
                              className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-slate-800">
                                  {comp.name}
                                </span>
                                <span className="text-xs font-mono-tabular text-slate-500">
                                  {comp.weight}%
                                </span>
                              </div>
                              <input
                                type="number"
                                min={0}
                                max={100}
                                disabled={!perms.canScoreSelection}
                                value={form.scores[comp.id] ?? 0}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                                  updateCandidateField(activeCandidate, {
                                    scores: { ...form.scores, [comp.id]: val },
                                  });
                                }}
                                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-bold font-mono-tabular disabled:bg-slate-100"
                              />
                            </div>
                          ))}
                      </div>
                    </div>

                    {/* Catatan Panitia */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Catatan Panitia / Penguji
                      </label>
                      <textarea
                        rows={3}
                        disabled={!perms.canScoreSelection}
                        value={form.notes}
                        onChange={(e) =>
                          updateCandidateField(activeCandidate, { notes: e.target.value })
                        }
                        placeholder="Catatan observasi akademik, bacaan Al-Qur'an, dan hasil wawancara..."
                        className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
                      {perms.canScoreSelection && (
                        <button
                          type="button"
                          onClick={() => handleSaveEvaluation(activeCandidate)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer"
                          style={{ backgroundColor: settings.primaryColor }}
                        >
                          <Save className="h-3.5 w-3.5" />
                          Simpan Jadwal &amp; Nilai
                        </button>
                      )}

                      {perms.canDecideSelection && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(activeCandidate, 'diterima')}
                            className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                          >
                            Tetapkan Diterima
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(activeCandidate, 'cadangan')}
                            className="px-3.5 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 cursor-pointer"
                          >
                            Cadangan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(activeCandidate, 'tidak_diterima')}
                            className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                          >
                            Tidak Diterima
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Rekap Nilai & Penetapan */}
      {tab === 'rekap' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Peringkat</th>
                  <th className="py-3 px-4">Peserta</th>
                  {settings.selectionComponents
                    .filter((c) => c.active)
                    .map((c) => (
                      <th key={c.id} className="py-3 px-4 text-right whitespace-nowrap">
                        {c.name.split(' ')[0]} ({c.weight}%)
                      </th>
                    ))}
                  <th className="py-3 px-4 text-right whitespace-nowrap">Nilai Akhir</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  {perms.canDecideSelection && (
                    <th className="py-3 px-4 text-right whitespace-nowrap">Penetapan</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {rankedList.map((a, idx) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono-tabular font-bold text-slate-500">
                      #{idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{a.fullName}</p>
                      <p className="text-xs font-mono-tabular text-slate-500">
                        {a.registrationNumber} · {a.targetLevel}
                      </p>
                    </td>
                    {settings.selectionComponents
                      .filter((c) => c.active)
                      .map((c) => (
                        <td
                          key={c.id}
                          className="py-3 px-4 text-right font-mono-tabular text-slate-700"
                        >
                          {a.selection.scores[c.id] ?? 0}
                        </td>
                      ))}
                    <td className="py-3 px-4 text-right font-mono-tabular font-bold text-slate-900">
                      {a.selection.finalScore.toFixed(1)}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <span className={getStatusTextClass(a.status)}>
                        {STATUS_LABELS[a.status]}
                      </span>
                    </td>
                    {perms.canDecideSelection && (
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(a, 'diterima')}
                            className="px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 rounded border border-emerald-200 cursor-pointer"
                          >
                            Terima
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(a, 'cadangan')}
                            className="px-2.5 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50 rounded border border-amber-200 cursor-pointer"
                          >
                            Cadangan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSetOutcome(a, 'tidak_diterima')}
                            className="px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 rounded border border-rose-200 cursor-pointer"
                          >
                            Tolak
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Pengaturan Bobot Penilaian */}
      {tab === 'bobot' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <SlidersHorizontal className="h-5 w-5 text-slate-500 mt-0.5" />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Komponen &amp; Bobot Penilaian Lembaga
                </h3>
                <p className="text-xs text-slate-500">
                  Sesuaikan komponen penilaian dengan karakteristik sekolah, madrasah, atau pondok
                  pesantren. Total bobot komponen aktif wajib tepat 100%.
                </p>
              </div>
            </div>
            <div className="text-sm font-mono-tabular font-bold">
              Total Bobot:{' '}
              <span className={totalDraftWeight === 100 ? 'text-emerald-700' : 'text-rose-600'}>
                {totalDraftWeight}%
              </span>
            </div>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
            {componentsDraft.map((comp) => (
              <div
                key={comp.id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={comp.name}
                    onChange={(e) =>
                      setComponentsDraft((prev) =>
                        prev.map((c) => (c.id === comp.id ? { ...c, name: e.target.value } : c))
                      )
                    }
                    className="w-full font-semibold text-sm text-slate-900 border-b border-transparent focus:border-slate-300 focus:outline-none"
                  />
                  <p className="text-xs text-slate-500 mt-0.5">{comp.description}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={comp.weight}
                      onChange={(e) =>
                        setComponentsDraft((prev) =>
                          prev.map((c) =>
                            c.id === comp.id
                              ? { ...c, weight: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }
                              : c
                          )
                        )
                      }
                      className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-mono-tabular text-right"
                    />
                    <span className="text-xs text-slate-500">%</span>
                  </div>
                  {componentsDraft.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setComponentsDraft((prev) => prev.filter((c) => c.id !== comp.id))
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Tambah Komponen */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              value={newCompName}
              onChange={(e) => setNewCompName(e.target.value)}
              placeholder="Tambah komponen baru (contoh: Psikotes / Kemandirian Asrama)"
              className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min={5}
              max={100}
              value={newCompWeight}
              onChange={(e) => setNewCompWeight(Number(e.target.value) || 10)}
              className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono-tabular"
            />
            <button
              type="button"
              onClick={handleAddComponent}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Komponen
            </button>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSaveWeights}
              disabled={!perms.canScoreSelection && !perms.canEditSettings}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white rounded-lg disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: settings.primaryColor }}
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Komposisi Bobot
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
