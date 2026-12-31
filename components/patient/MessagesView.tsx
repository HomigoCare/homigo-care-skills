'use client';

import { useEffect, useRef, useState } from 'react';
import { ImagePlus, MessageSquare, Mic, Send, Square } from 'lucide-react';
import type { LocalUser } from '@/lib/auth-core';
import { validateUploadFile, type ChatMessage } from '@/lib/patient-core';
import { addMessage, getMediaFile, getThreadMessages, saveMediaFile } from '@/lib/patient-store';
import { PATIENT_COPY } from '@/lib/patient-copy';
import type { Lang } from '@/lib/copy';

interface Props {
  user: LocalUser;
  lang: Lang;
}

function MediaAttachment({ mediaId, kind }: { mediaId: string; kind: 'voice' | 'image' }) {
  const [url, setUrl] = useState('');
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let active = true;
    let obj = '';
    getMediaFile(mediaId)
      .then((rec) => {
        if (!active) return;
        if (rec) {
          obj = URL.createObjectURL(rec.blob);
          setUrl(obj);
        } else {
          setMissing(true);
        }
      })
      .catch(() => {
        if (active) setMissing(true);
      });
    return () => {
      active = false;
      if (obj) URL.revokeObjectURL(obj);
    };
  }, [mediaId]);

  if (missing) {
    return <p className="mt-1 text-[11px] text-white/70 italic">Media unavailable on this device</p>;
  }
  if (!url) return null;
  if (kind === 'voice') {
    return <audio controls src={url} className="w-full max-w-[260px] h-9 mt-1" />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="Attachment" className="mt-1.5 rounded-xl max-h-52 object-cover border border-white/15" />;
}

export default function MessagesView({ user, lang }: Props) {
  const pt = PATIENT_COPY[lang];
  const threadId = `care_desk_${user.id}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => getThreadMessages(threadId));
  const [text, setText] = useState('');
  const [recording, setRecording] = useState(false);
  const [note, setNote] = useState('');
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startTimeRef = useRef(0);

  function refresh() {
    setMessages(getThreadMessages(threadId));
  }

  function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    addMessage({
      id: `msg_${Date.now()}`,
      threadId,
      senderId: user.id,
      senderRole: 'patient',
      senderName: user.name,
      kind: 'text',
      text: clean,
      createdAt: new Date().toISOString(),
    });
    setText('');
    refresh();
  }

  async function handleImage(file: File | null) {
    if (!file) return;
    setNote('');
    const check = validateUploadFile(file);
    if (!check.valid) {
      setNote(check.error === 'file_type' ? pt.errFileType : pt.errFileSize);
      return;
    }
    const mediaId = `chat_img_${Date.now()}`;
    try {
      await saveMediaFile({
        id: mediaId,
        mime: file.type,
        name: file.name,
        size: file.size,
        blob: file,
        createdAt: new Date().toISOString(),
      });
      addMessage({
        id: `msg_${Date.now()}`,
        threadId,
        senderId: user.id,
        senderRole: 'patient',
        senderName: user.name,
        kind: 'image',
        text: file.name,
        mediaId,
        mediaMime: file.type,
        createdAt: new Date().toISOString(),
      });
      refresh();
    } catch {
      setNote('IndexedDB unavailable');
    }
  }

  async function toggleRecording() {
    setNote('');
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setNote(pt.voiceUnsupportedShort);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      startTimeRef.current = Date.now();
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const dur = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        const mediaId = `chat_voice_${Date.now()}`;
        try {
          await saveMediaFile({
            id: mediaId,
            mime: blob.type,
            name: `voice-${dur}s.webm`,
            size: blob.size,
            blob,
            createdAt: new Date().toISOString(),
          });
          addMessage({
            id: `msg_${Date.now()}`,
            threadId,
            senderId: user.id,
            senderRole: 'patient',
            senderName: user.name,
            kind: 'voice',
            text: `${pt.recordVoice} (${dur}s)`,
            mediaId,
            mediaMime: blob.type,
            mediaDurationSec: dur,
            createdAt: new Date().toISOString(),
          });
          setNote(pt.voiceSaved);
          refresh();
        } catch {
          setNote('IndexedDB unavailable');
        }
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setNote(pt.voiceDenied);
      setRecording(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[#d4e0e2] dark:border-[#21373e] bg-white dark:bg-[#0d1c20] overflow-hidden flex flex-col min-h-[460px]">
      <div className="px-5 py-4 border-b border-[#d4e0e2] dark:border-[#21373e] flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#0b5764] dark:text-[#5ad2e3]" />
            {pt.chatTitle}
          </h2>
          <p className="text-xs text-[#4b6065] dark:text-[#9eb3b8] mt-0.5">{pt.chatSub}</p>
        </div>
        <span className="text-xs font-semibold text-[#0b5764] dark:text-[#5ad2e3] whitespace-nowrap">
          {pt.careDeskThread}
        </span>
      </div>

      <div className="flex-1 p-5 flex flex-col gap-3 overflow-y-auto max-h-[380px] bg-[#f7fafa] dark:bg-[#081317]">
        {messages.length === 0 ? (
          <p className="text-sm text-[#4b6065] dark:text-[#9eb3b8] my-auto text-center">{pt.noMessages}</p>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className="self-end max-w-[85%] rounded-2xl bg-[#0b5764] dark:bg-[#195f6c] text-white px-4 py-2.5 text-sm shadow-xs"
            >
              <p className="leading-relaxed break-words">{m.text}</p>
              {m.mediaId && (m.kind === 'voice' || m.kind === 'image') && (
                <MediaAttachment mediaId={m.mediaId} kind={m.kind} />
              )}
              <p dir="ltr" className="font-latin text-[10px] text-white/70 mt-1 text-end tabular-nums">
                {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-[#d4e0e2] dark:border-[#21373e] grid gap-2">
        {note && <p className="text-xs font-medium text-[#4b6065] dark:text-[#9eb3b8]">{note}</p>}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <label
            aria-label={pt.attachImage}
            title={pt.attachImage}
            className="w-11 h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] flex items-center justify-center shrink-0 hover:bg-[#edf3f4] dark:hover:bg-[#14262b] cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              onChange={(e) => {
                handleImage(e.target.files?.[0] ?? null);
                e.target.value = '';
              }}
            />
          </label>
          <button
            type="button"
            onClick={toggleRecording}
            aria-label={recording ? pt.stopVoice : pt.recordVoice}
            title={recording ? pt.stopVoice : pt.recordVoice}
            className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer ${
              recording
                ? 'border-[#a51d2a] bg-[#fdecef] text-[#a51d2a] dark:bg-[#34161b] dark:text-[#ff8e99]'
                : 'border-[#c4d5d8] dark:border-[#2a454d] hover:bg-[#edf3f4] dark:hover:bg-[#14262b]'
            }`}
          >
            {recording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={pt.chatPh}
            className="flex-1 h-11 rounded-xl border border-[#c4d5d8] dark:border-[#2a454d] bg-[#f7fafa] dark:bg-[#081317] px-3.5 text-sm"
          />
          <button
            type="submit"
            aria-label={pt.send}
            className="h-11 px-4 rounded-xl bg-[#0b5764] hover:bg-[#08444e] dark:bg-[#32a6b8] text-white dark:text-[#061316] text-sm font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{pt.send}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
