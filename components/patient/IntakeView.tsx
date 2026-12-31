'use client';

import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Circle, FileImage, ShieldCheck, Trash2, Upload } from 'lucide-react';
import {
  BLOOD_GROUPS,
  computeIntakeProgress,
  formatCnic,
  validateIntake,
  validateUploadFile,
  type BloodGroup,
  type PatientIntake,
} from '@/lib/patient-core';
import { deleteMediaFile, getMediaFile, saveMediaFile, savePatientIntake } from '@/lib/patient-store';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  intake: PatientIntake;
  lang: Lang;
  onChange: (next: PatientIntake) => void;
}

let mediaSeq = 0;
function makeMediaToken(): string {
  mediaSeq += 1;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 10);
  }
  return `m${mediaSeq}`;
}

export default function IntakeView({ intake, lang, onChange }: Props) {
  const pt = PATIENT_COPY[lang];
  const [form, setForm] = useState<PatientIntake>(intake);
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');
  const [frontUrl, setFrontUrl] = useState('');
  const [backUrl, setBackUrl] = useState('');
  const [uploadErr, setUploadErr] = useState('');

  useEffect(() => {
    let active = true;
    let uFront = '';
    let uBack = '';
    async function loadThumbs() {
      try {
        if (intake.cnicFrontId) {
          const rec = await getMediaFile(intake.cnicFrontId);
          if (rec && active) {
            uFront = URL.createObjectURL(rec.blob);
            setFrontUrl(uFront);
          }
        } else if (active) {
          setFrontUrl('');
        }
        if (intake.cnicBackId) {
          const rec = await getMediaFile(intake.cnicBackId);
          if (rec && active) {
            uBack = URL.createObjectURL(rec.blob);
            setBackUrl(uBack);
          }
        } else if (active) {
          setBackUrl('');
        }
      } catch {
        // IndexedDB unavailable
      }
    }
    loadThumbs();
    return () => {
      active = false;
      if (uFront) URL.revokeObjectURL(uFront);
      if (uBack) URL.revokeObjectURL(uBack);
    };
  }, [intake.cnicFrontId, intake.cnicBackId]);

  const progress = computeIntakeProgress(intake);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const res = validateIntake({ age: form.age, cnic: form.cnic, emergencyPhone: form.emergencyPhone });
    if (!res.valid) {
      if (res.error === 'age_invalid') setErr(pt.errAge);
      else if (res.error === 'cnic_invalid') setErr(pt.errCnic);
      else setErr(pt.errEmergency);
      return;
    }
    const saved = savePatientIntake({ ...intake, ...form, cnic: formatCnic(form.cnic) });
    onChange(saved);
    setForm(saved);
    setFlash(pt.intakeSaved);
    setTimeout(() => setFlash(''), 2200);
  }

  async function handleUpload(side: 'front' | 'back', file: File | null) {
    if (!file) return;
    setUploadErr('');
    const check = validateUploadFile(file);
    if (!check.valid) {
      setUploadErr(check.error === 'file_type' ? pt.errFileType : pt.errFileSize);
      return;
    }
    const token = makeMediaToken();
    const id = `cnic_${side}_${intake.userId}_${token}`;
    try {
      const oldId = side === 'front' ? intake.cnicFrontId : intake.cnicBackId;
      await saveMediaFile({ id, mime: file.type, name: file.name, size: file.size, blob: file, createdAt: new Date().toISOString() });
      if (oldId) await deleteMediaFile(oldId).catch(() => {});
      const next = savePatientIntake({
        ...intake,
        ...(side === 'front' ? { cnicFrontId: id } : { cnicBackId: id }),
      });
      onChange(next);
      setForm(next);
    } catch {
      setUploadErr('IndexedDB unavailable');
    }
  }

  async function handleRemove(side: 'front' | 'back') {
    const oldId = side === 'front' ? intake.cnicFrontId : intake.cnicBackId;
    if (oldId) await deleteMediaFile(oldId).catch(() => {});
    const next = savePatientIntake({
      ...intake,
      ...(side === 'front' ? { cnicFrontId: '' } : { cnicBackId: '' }),
    });
    onChange(next);
    setForm(next);
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Main Form */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4"
      >
        <div>
          <h2 className={lang === 'ur' ? 'text-xl font-bold leading-[1.9]' : 'text-xl font-bold'}>{pt.intakeTitle}</h2>
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-1">{pt.intakeSub}</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3.5">
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.bloodGroup}</span>
            <select
              value={form.bloodGroup}
              onChange={(e) => setForm({ ...form, bloodGroup: e.target.value as BloodGroup })}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm"
            >
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.age}</span>
            <input
              dir="ltr"
              type="number"
              min={0}
              max={120}
              value={form.age}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
              placeholder="32"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.gender}</span>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value as PatientIntake['gender'] })}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3 text-sm"
            >
              {(['', 'female', 'male', 'other'] as const).map((g) => (
                <option key={g} value={g}>{pt.genderOpts[g]}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.cnic}</span>
            <input
              dir="ltr"
              type="text"
              inputMode="numeric"
              value={form.cnic}
              onChange={(e) => setForm({ ...form, cnic: formatCnic(e.target.value) })}
              placeholder={pt.cnicPlaceholder}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm font-latin tabular-nums"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.emergencyPhone}</span>
            <input
              dir="ltr"
              type="tel"
              inputMode="tel"
              value={form.emergencyPhone}
              onChange={(e) => setForm({ ...form, emergencyPhone: e.target.value })}
              placeholder={pt.emergencyPh}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm font-latin tabular-nums"
            />
          </label>
        </div>

        <label className="grid gap-1.5 text-sm">
          <span className="font-semibold">{pt.allergies}</span>
          <input
            type="text"
            value={form.allergies}
            onChange={(e) => setForm({ ...form, allergies: e.target.value })}
            placeholder={pt.allergiesPh}
            className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
          />
        </label>

        <div className="grid sm:grid-cols-2 gap-3.5">
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.conditions}</span>
            <input
              type="text"
              value={form.conditions}
              onChange={(e) => setForm({ ...form, conditions: e.target.value })}
              placeholder={pt.conditionsPh}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-semibold">{pt.medications}</span>
            <input
              type="text"
              value={form.medications}
              onChange={(e) => setForm({ ...form, medications: e.target.value })}
              placeholder={pt.medicationsPh}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
            />
          </label>
        </div>

        <label className="grid gap-1.5 text-sm">
          <span className="font-semibold">{pt.address}</span>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder={pt.addressPh}
            className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
          />
        </label>

        {err && <p role="alert" className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">{err}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1">
            {flash && (
              <>
                <Check className="w-4 h-4" />
                {flash}
              </>
            )}
          </span>
          <button
            type="submit"
            className="h-11 px-6 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] dark:hover:bg-[#4ab7c8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
          >
            {pt.saveIntake}
          </button>
        </div>
      </form>

      {/* Right Column: Readiness + CNIC IndexedDB Uploads */}
      <div className="lg:col-span-5 grid gap-5">
        <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-bold">{pt.readiness}</h3>
            <span dir="ltr" className="font-latin text-sm font-bold text-[#0b5764] dark:text-[#5ad2e3] tabular-nums">
              {progress.percent}%
            </span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-[#e4ecef] dark:bg-[#1a2f35] overflow-hidden">
            <div
              className="h-full bg-[#0b5764] dark:bg-[#32a6b8] transition-all duration-300"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <ul className="mt-4 grid gap-2.5 text-sm">
            {progress.steps.map((s) => (
              <li key={s.key} className="flex items-center gap-2.5">
                {s.complete ? (
                  <CheckCircle2 className="w-4 h-4 text-[#116244] dark:text-[#6cd6ab] shrink-0" />
                ) : (
                  <Circle className="w-4 h-4 text-[#7c9298] shrink-0" />
                )}
                <span className={s.complete ? 'font-medium' : 'text-[#4b6065] dark:text-[#9eb3b8]'}>
                  {pt.steps[s.key]}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#0b5764] dark:text-[#5ad2e3] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold">{pt.cnicUploadsTitle}</h3>
              <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{pt.cnicUploadsSub}</p>
            </div>
          </div>

          {(['front', 'back'] as const).map((side) => {
            const url = side === 'front' ? frontUrl : backUrl;
            const label = side === 'front' ? pt.cnicFront : pt.cnicBack;
            return (
              <div
                key={side}
                className="rounded-xl border border-dashed border-[#b8cbce] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] p-3.5 grid gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold flex items-center gap-2">
                    <FileImage className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3]" />
                    {label}
                  </span>
                  <div className="flex items-center gap-2">
                    <label className="h-9 px-3 rounded-lg bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {url ? pt.replaceBtn : pt.uploadBtn}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        onChange={(e) => {
                          handleUpload(side, e.target.files?.[0] ?? null);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    {url && (
                      <button
                        type="button"
                        aria-label={`${pt.removeBtn} ${label}`}
                        onClick={() => handleRemove(side)}
                        className="w-9 h-9 rounded-lg border border-[#d4e0e2] dark:border-[#2a454d] text-[#a51d2a] dark:text-[#ff8e99] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
                {url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={label}
                    className="w-full h-36 object-cover rounded-lg border border-[#d4e0e2] dark:border-[#21373e]"
                  />
                ) : (
                  <p className="text-xs text-[#5c7278] dark:text-[#8ea5ab]">{pt.noFile}</p>
                )}
              </div>
            );
          })}
          {uploadErr && <p role="alert" className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">{uploadErr}</p>}
        </div>
      </div>
    </div>
  );
}
