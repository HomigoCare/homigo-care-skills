'use client';

import { useState } from 'react';
import { BadgeCheck, Check, Trash2, Upload } from 'lucide-react';
import { deleteMediaFile, saveMediaFile } from '@/lib/patient-store';
import { validateUploadFile } from '@/lib/patient-core';
import {
  computeProviderReadiness,
  validateLicenseNumber,
  validateProviderCredentials,
  type PaymentSubmission,
  type ProviderProfile,
} from '@/lib/provider-core';
import { saveProviderProfile } from '@/lib/provider-store';
import { PROVIDER_COPY } from '@/lib/provider-copy';
import type { Lang } from '@/lib/copy';
import ProviderDocThumb from './ProviderDocThumb';

let docSeq = 0;
function nextDocId(prefix: string): string {
  docSeq += 1;
  return `${prefix}_${Date.now()}_${docSeq}`;
}

interface Props {
  profile: ProviderProfile;
  payments: PaymentSubmission[];
  lang: Lang;
  onChange: (p: ProviderProfile) => void;
}

export default function CredentialsView({ profile, payments, lang, onChange }: Props) {
  const ct = PROVIDER_COPY[lang];
  const [licenseNumber, setLicenseNumber] = useState(profile.licenseNumber);
  const [specialty, setSpecialty] = useState(profile.specialty);
  const [experienceYears, setExperienceYears] = useState(profile.experienceYears);
  const [coverageArea, setCoverageArea] = useState(profile.coverageArea);
  const [bio, setBio] = useState(profile.bio);
  const [err, setErr] = useState('');
  const [flash, setFlash] = useState('');

  const readiness = computeProviderReadiness(profile, payments);

  function notify(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(''), 2200);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    const check = validateProviderCredentials({ licenseNumber, experienceYears });
    if (!check.valid) {
      setErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const cleanLic = validateLicenseNumber(licenseNumber).normalized;
    const nextStatus =
      cleanLic && specialty.trim() && profile.licenseDocId && profile.verificationStatus === 'not_submitted'
        ? 'pending'
        : profile.verificationStatus;
    const updated = saveProviderProfile({
      ...profile,
      licenseNumber: cleanLic,
      specialty: specialty.trim(),
      experienceYears: experienceYears.trim(),
      coverageArea: coverageArea.trim(),
      bio: bio.trim(),
      verificationStatus: nextStatus,
    });
    setLicenseNumber(updated.licenseNumber);
    onChange(updated);
    notify(ct.saved);
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErr('');
    const check = validateUploadFile(file);
    if (!check.valid) {
      setErr(ct.err[check.error as keyof typeof ct.err]);
      return;
    }
    const id = nextDocId('lic');
    try {
      await saveMediaFile({
        id,
        mime: file.type,
        name: file.name,
        size: file.size,
        blob: file,
        createdAt: new Date().toISOString(),
      });
      if (profile.licenseDocId) {
        deleteMediaFile(profile.licenseDocId).catch(() => {});
      }
      const nextStatus =
        profile.licenseNumber.trim() && profile.specialty.trim() && profile.verificationStatus === 'not_submitted'
          ? 'pending'
          : profile.verificationStatus;
      const updated = saveProviderProfile({ ...profile, licenseDocId: id, verificationStatus: nextStatus });
      onChange(updated);
      notify(ct.saved);
    } catch {
      setErr(ct.err.file_size);
    }
  }

  async function handleRemoveDoc() {
    if (!profile.licenseDocId) return;
    try {
      await deleteMediaFile(profile.licenseDocId);
    } catch {
      // Ignore missing record
    }
    const updated = saveProviderProfile({ ...profile, licenseDocId: '' });
    onChange(updated);
  }

  return (
    <div className="grid gap-5">
      <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BadgeCheck className="w-5 h-5 text-[#0b5764] dark:text-[#32a6b8]" />
            <h2 className="text-base font-bold">{ct.readiness}</h2>
          </div>
          <span className="font-latin text-xs font-semibold tabular-nums text-[#0b5764] dark:text-[#5ad2e3]">
            {readiness.done}/{readiness.total} · {ct.verifStatus[profile.verificationStatus]}
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#e3f0f2] dark:bg-[#142a30] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#0b5764] dark:bg-[#32a6b8] transition-all duration-300"
            style={{ width: `${readiness.percent}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#4b6065] dark:text-[#9eb3b8]">
          {readiness.steps.map((s) => (
            <span key={s.key} className="inline-flex items-center gap-1.5">
              <Check className={`w-3.5 h-3.5 ${s.complete ? 'text-[#116244] dark:text-[#6cd6ab]' : 'opacity-30'}`} />
              <span className={s.complete ? 'font-semibold text-[#0e2024] dark:text-white' : ''}>
                {ct.readinessSteps[s.key]}
              </span>
            </span>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] p-5 sm:p-6 grid gap-4"
        noValidate
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold">{ct.credTitle}</h2>
            <p className="text-xs sm:text-sm text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{ct.credSub}</p>
          </div>
          {flash && (
            <span className="text-xs font-semibold text-[#116244] dark:text-[#6cd6ab] inline-flex items-center gap-1">
              <Check className="w-4 h-4" />
              {flash}
            </span>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{ct.authority}</span>
            <input
              readOnly
              value={profile.licenseAuthority}
              dir="ltr"
              className="font-latin h-11 rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#edf3f4] dark:bg-[#14262b] px-3.5 text-sm font-semibold"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{ct.licenseNo}</span>
            <input
              name="licenseNumber"
              dir="ltr"
              value={licenseNumber}
              onChange={(e) => setLicenseNumber(e.target.value)}
              placeholder={ct.licensePh}
              className="font-latin h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{ct.specialty}</span>
            <input
              name="specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder={profile.role === 'nurse' ? ct.specialtyPhNurse : ct.specialtyPhDoctor}
              className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{ct.experience}</span>
            <input
              name="experienceYears"
              type="number"
              min={0}
              max={65}
              dir="ltr"
              value={experienceYears}
              onChange={(e) => setExperienceYears(e.target.value)}
              placeholder="5"
              className="font-latin h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm tabular-nums"
            />
          </label>
        </div>

        <label className="grid gap-1.5 text-sm font-medium">
          <span>{ct.coverage}</span>
          <input
            name="coverageArea"
            value={coverageArea}
            onChange={(e) => setCoverageArea(e.target.value)}
            placeholder={ct.coveragePh}
            className="h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
          />
        </label>

        <label className="grid gap-1.5 text-sm font-medium">
          <span>{ct.bio}</span>
          <textarea
            name="bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={ct.bioPh}
            className="rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] p-3 text-sm"
          />
        </label>

        <div className="rounded-xl border border-[#d4e0e2] dark:border-[#21373e] bg-[#f7fafa] dark:bg-[#081317] p-4 grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{ct.licenseDoc}</p>
              <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8]">{ct.docLocalNote}</p>
            </div>
            <div className="flex items-center gap-2">
              <label className="h-9 px-3 rounded-lg border border-[#c4d5d8] dark:border-[#2a454d] bg-white dark:bg-[#0d1c20] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {profile.licenseDocId ? ct.replaceDoc : ct.uploadDoc}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  data-testid="provider-license-input"
                  onChange={handleFile}
                />
              </label>
              {profile.licenseDocId && (
                <button
                  type="button"
                  onClick={handleRemoveDoc}
                  className="h-9 px-2.5 rounded-lg bg-[#fdecef] dark:bg-[#34161b] text-[#a51d2a] dark:text-[#ff8e99] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {ct.removeDoc}
                </button>
              )}
            </div>
          </div>
          {profile.licenseDocId && (
            <ProviderDocThumb
              docId={profile.licenseDocId}
              alt={ct.licenseDoc}
              unavailableLabel={ct.docUnavailable}
            />
          )}
        </div>

        {err && (
          <p role="alert" className="text-xs font-semibold text-[#a51d2a] dark:text-[#ff8e99]">
            {err}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-[#0b5764] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold cursor-pointer"
          >
            {ct.saveCred}
          </button>
        </div>
      </form>
    </div>
  );
}
