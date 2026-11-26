'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AppModal from '@/components/modals/AppModal';
import ConsultModal from '@/components/modals/ConsultModal';
import AdminPanel from '@/components/admin/AdminPanel';
import type { AppInfo, ConsultNote } from '@/lib/data/site';

type Toast = { text: string; kind: 'ok' | 'err' } | null;

type UiContextValue = {
  openApp: () => void;
  openConsult: () => void;
  openAdmin: () => void;
  toast: (text: string, kind?: 'ok' | 'err') => void;
};

const UiContext = createContext<UiContextValue | null>(null);

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi phải nằm trong UiProvider');
  return ctx;
}

export default function UiProvider({
  children,
  appInfo,
  consultNote,
}: {
  children: React.ReactNode;
  appInfo: AppInfo;
  consultNote: ConsultNote;
}) {
  const [appOpen, setAppOpen] = useState(false);
  const [consultOpen, setConsultOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [toastState, setToastState] = useState<Toast>(null);

  const toast = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToastState({ text, kind });
    window.setTimeout(() => setToastState(null), 3200);
  }, []);

  const value = useMemo<UiContextValue>(
    () => ({
      openApp: () => setAppOpen(true),
      openConsult: () => setConsultOpen(true),
      openAdmin: () => setAdminOpen(true),
      toast,
    }),
    [toast],
  );

  // Phím tắt bí mật: gõ "admin" ở bất kỳ đâu sẽ mở panel quản trị (giống mockup)
  useEffect(() => {
    let buf = '';
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key.length !== 1) return;
      buf = (buf + e.key.toLowerCase()).slice(-5);
      if (buf === 'admin') {
        buf = '';
        setAdminOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <UiContext.Provider value={value}>
      {children}
      <AppModal open={appOpen} onClose={() => setAppOpen(false)} info={appInfo} />
      <ConsultModal open={consultOpen} onClose={() => setConsultOpen(false)} note={consultNote} />
      <AdminPanel open={adminOpen} onClose={() => setAdminOpen(false)} />
      {toastState ? <div className={'toast ' + toastState.kind}>{toastState.text}</div> : null}
    </UiContext.Provider>
  );
}
