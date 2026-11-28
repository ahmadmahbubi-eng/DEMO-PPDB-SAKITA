import React, { useEffect, useMemo, useState } from 'react';
import { Check, FileText, XCircle } from 'lucide-react';
import { usePpdb } from '../../context/PpdbContext';
import { ROLE_DEFINITIONS } from '../../data/rbac';
import {
  Applicant,
  DocumentItemStatus,
  RegistrationStatus,
  STATUS_LABELS,
} from '../../types/ppdb';
import { getStatusTextClass } from '../../utils/formatters';

export const VerificationModule: React.FC = () => {
  const { applicants, settings, session, updateApplicant, notify } = usePpdb();
  const canVerify = ROLE_DEFINITIONS[session.role].canVerifyDocuments;

  const [filterMode, setFilterMode] = useState<'antrean' | 'semua'>('antrean');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const list = useMemo(() => {
    if (filterMode === 'semua') return applicants;
    return applicants.filter(
      (a) =>
        a.status === 'menunggu_verifikasi' ||
        a.status === 'berkas_belum_lengkap' ||
        a.status === 'terverifikasi'
    );
  }, [applicants, filterMode]);

  const activeApplicant: Applicant | null = useMemo(() => {
    if (selectedId) {
      const found = applicants.find((a) => a.id === selectedId);
      if (found) return found;
    }
    return list[0] ?? null;
  }, [applicants, list, selectedId]);

  useEffect(() => {
    setNoteDraft(activeApplicant?.verificationNotes || '');
  }, [activeApplicant?.id, activeApplicant?.verificationNotes]);

  const handleSelectApplicant = (a: Applicant) => {
    setSelectedId(a.id);
    setNoteDraft(a.verificationNotes || '');
  };

  const handleDocumentStatusChange = async (
    applicant: Applicant,
    docKey: string,
    nextStatus: DocumentItemStatus
  ) => {
    if (!canVerify) return;
    const updated: Applicant = {
      ...applicant,
      documents: applicant.documents.map((d) =>
        d.key === docKey ? { ...d, status: nextStatus } : d
      ),
    };
    const res = await updateApplicant(updated);
    if (res.ok) {
      notify('info', 'Status Berkas Diperbarui', `Berkas ditandai sebagai ${nextStatus}.`);
    }
  };

  const handleSetDecision = async (applicant: Applicant, nextStatus: RegistrationStatus) => {
    if (!canVerify) return;
    const notes = noteDraft.trim() || applicant.verificationNotes;
    const updated: Applicant = {
      ...applicant,
      status: nextStatus,
      verificationNotes: notes,
      verifiedBy: session.userName,
      verifiedAt: new Date().toISOString(),
      documents:
        nextStatus === 'terverifikasi' || nextStatus === 'mengikuti_seleksi'
          ? applicant.documents.map((d) =>
              d.fileName ? { ...d, status: 'valid' } : d
            )
          : applicant.documents,
    };

    const res = await updateApplicant(updated, {
      action: `Verifikasi Berkas: ${STATUS_LABELS[nextStatus]}`,
      detail: `${applicant.fullName} (${applicant.registrationNumber}) ditetapkan berstatus ${STATUS_LABELS[nextStatus]}.`,
      category: 'verifikasi',
    });

    if (res.ok) {
      notify(
        'success',
        'Status Verifikasi Disimpan',
        `${applicant.fullName} kini berstatus ${STATUS_LABELS[nextStatus]}.`
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Verifikasi Berkas Pendaftaran</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Periksa kelengkapan dokumen persyaratan sebelum peserta dijadwalkan mengikuti seleksi.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setFilterMode('antrean')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              filterMode === 'antrean'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Antrean Verifikasi
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('semua')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              filterMode === 'semua'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Semua Pendaftar ({applicants.length})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Queue list */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            Daftar Peserta ({list.length})
          </div>
          {list.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Seluruh antrean verifikasi telah selesai diproses.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 max-h-[600px] overflow-y-auto">
              {list.map((a) => {
                const isSelected = activeApplicant?.id === a.id;
                const uploadedCount = a.documents.filter((d) => d.fileName).length;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => handleSelectApplicant(a)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected ? 'bg-slate-900 text-white' : 'hover:bg-slate-50 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-mono-tabular ${
                          isSelected ? 'text-[#D4B77C]' : 'text-slate-500'
                        }`}
                      >
                        {a.registrationNumber} · {a.targetLevel}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          isSelected ? 'text-slate-200' : getStatusTextClass(a.status)
                        }`}
                      >
                        {STATUS_LABELS[a.status]}
                      </span>
                    </div>
                    <p className="text-sm font-semibold mt-1">{a.fullName}</p>
                    <p
                      className={`text-xs mt-0.5 ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {uploadedCount}/{a.documents.length} dokumen terlampir · {a.previousSchool}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Inspection Panel */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-6">
          {!activeApplicant ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Pilih pendaftar dari daftar di samping untuk memeriksa berkas.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs font-mono-tabular text-slate-500">
                    {activeApplicant.registrationNumber} · Jenjang {activeApplicant.targetLevel}
                  </p>
                  <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                    {activeApplicant.fullName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Orang Tua: {activeApplicant.fatherName} · WA {activeApplicant.whatsappNumber}
                  </p>
                </div>
                <span className={`text-xs ${getStatusTextClass(activeApplicant.status)}`}>
                  {STATUS_LABELS[activeApplicant.status]}
                </span>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-600">Daftar Dokumen Persyaratan</h4>
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                  {activeApplicant.documents.map((doc) => (
                    <div
                      key={doc.key}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        <FileText className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{doc.label}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {doc.fileName
                              ? `${doc.fileName} (${doc.fileSizeKb} KB)`
                              : 'Belum diunggah pendaftar'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-xs font-semibold mr-2 ${
                            doc.status === 'valid'
                              ? 'text-emerald-700'
                              : doc.status === 'perlu_perbaikan'
                              ? 'text-rose-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {doc.status === 'valid'
                            ? 'Valid'
                            : doc.status === 'perlu_perbaikan'
                            ? 'Perlu Perbaikan'
                            : doc.fileName
                            ? 'Menunggu'
                            : 'Kosong'}
                        </span>
                        {canVerify && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleDocumentStatusChange(activeApplicant, doc.key, 'valid')
                              }
                              title="Tandai Valid"
                              className="p-1.5 rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleDocumentStatusChange(
                                  activeApplicant,
                                  doc.key,
                                  'perlu_perbaikan'
                                )
                              }
                              title="Minta Perbaikan"
                              className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Catatan Verifikator (terlihat oleh orang tua pada portal Cek Status)
                </label>
                <textarea
                  rows={3}
                  disabled={!canVerify}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Contoh: Seluruh berkas sesuai, atau sebutkan berkas yang perlu diperbaiki..."
                  className="w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm disabled:bg-slate-50"
                />
              </div>

              {canVerify ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSetDecision(activeApplicant, 'terverifikasi')}
                    className="px-4 py-2 text-xs font-semibold text-white rounded-lg cursor-pointer"
                    style={{ backgroundColor: settings.primaryColor }}
                  >
                    Setujui &amp; Tandai Terverifikasi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDecision(activeApplicant, 'mengikuti_seleksi')}
                    className="px-4 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                  >
                    Lanjutkan ke Mengikuti Seleksi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSetDecision(activeApplicant, 'berkas_belum_lengkap')}
                    className="px-4 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 cursor-pointer"
                  >
                    Berkas Belum Lengkap
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Peran Anda hanya memiliki akses lihat pada modul verifikasi berkas.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
