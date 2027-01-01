'use client';

import { useEffect, useState } from 'react';
import { FileImage } from 'lucide-react';
import { getMediaFile } from '@/lib/patient-store';

interface Props {
  docId: string;
  alt: string;
  unavailableLabel: string;
  className?: string;
}

export default function ProviderDocThumb({ docId, alt, unavailableLabel, className }: Props) {
  const [url, setUrl] = useState<string>('');
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let active = true;
    let objUrl = '';
    if (!docId) return;
    getMediaFile(docId)
      .then((rec) => {
        if (!active) return;
        if (!rec?.blob) {
          setMissing(true);
          return;
        }
        objUrl = URL.createObjectURL(rec.blob);
        setUrl(objUrl);
        setMissing(false);
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [docId]);

  if (!docId) return null;
  if (missing) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-dashed border-[#c4d5d8] dark:border-[#2a454d] px-3 py-2 text-xs text-[#4b6065] dark:text-[#9eb3b8]">
        <FileImage className="w-4 h-4 shrink-0" />
        <span>{unavailableLabel}</span>
      </div>
    );
  }
  if (!url) {
    return <div className="h-24 w-full rounded-xl bg-[#edf3f4] dark:bg-[#14262b] animate-pulse" />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt={alt}
      className={className || 'h-28 w-auto max-w-full rounded-xl border border-[#d4e0e2] dark:border-[#21373e] object-cover'}
    />
  );
}
