/* Telegram Mini App SDK uchun yengil o'rovchi (telegram-web-app.js). */
import { useEffect, useRef } from 'react';

type Haptic = 'light' | 'medium' | 'heavy' | 'rigid' | 'soft';
type Notify = 'error' | 'success' | 'warning';

interface BottomButton {
  text: string;
  isVisible: boolean;
  isActive: boolean;
  setParams(p: { text?: string; color?: string; text_color?: string; is_active?: boolean; is_visible?: boolean; has_shine_effect?: boolean }): void;
  show(): void;
  hide(): void;
  enable(): void;
  disable(): void;
  showProgress(leaveActive?: boolean): void;
  hideProgress(): void;
  onClick(cb: () => void): void;
  offClick(cb: () => void): void;
}

export interface WebApp {
  initData: string;
  initDataUnsafe: { user?: { id: number; first_name: string; last_name?: string; username?: string; language_code?: string; photo_url?: string } };
  version: string;
  platform: string;
  colorScheme: 'light' | 'dark';
  themeParams: Record<string, string>;
  isVersionAtLeast(v: string): boolean;
  ready(): void;
  expand(): void;
  close(): void;
  setHeaderColor(c: string): void;
  setBackgroundColor(c: string): void;
  setBottomBarColor?(c: string): void;
  enableClosingConfirmation(): void;
  disableClosingConfirmation(): void;
  disableVerticalSwipes?(): void;
  MainButton: BottomButton;
  BackButton: { show(): void; hide(): void; onClick(cb: () => void): void; offClick(cb: () => void): void };
  HapticFeedback: { impactOccurred(s: Haptic): void; notificationOccurred(t: Notify): void; selectionChanged(): void };
  openInvoice(url: string, cb?: (status: 'paid' | 'cancelled' | 'failed' | 'pending') => void): void;
  openTelegramLink(url: string): void;
  openLink(url: string): void;
  showConfirm(msg: string, cb: (ok: boolean) => void): void;
  requestContact?(cb: (ok: boolean, res?: { responseUnsafe?: { contact?: { phone_number?: string } } }) => void): void;
  onEvent(e: string, cb: () => void): void;
  offEvent(e: string, cb: () => void): void;
}

declare global {
  interface Window {
    Telegram?: { WebApp?: WebApp };
  }
}

export const tg: WebApp | undefined = window.Telegram?.WebApp;
/** Telegram ichida ochilganmi (brauzerda initData bo'sh bo'ladi) */
export const inTelegram = !!tg?.initData;
export const tgUser = tg?.initDataUnsafe?.user;
const atLeast = (v: string) => !!tg?.isVersionAtLeast?.(v);

export function initTelegram() {
  if (!tg) return;
  tg.ready();
  tg.expand();
  if (atLeast('7.7')) tg.disableVerticalSwipes?.();
  applyChrome();
  tg.onEvent('themeChanged', applyChrome);
}

function applyChrome() {
  if (!tg || !atLeast('6.1')) return;
  const p = tg.themeParams;
  try {
    tg.setHeaderColor(p.secondary_bg_color || p.bg_color || '#ffffff');
    tg.setBackgroundColor(p.secondary_bg_color || p.bg_color || '#ffffff');
    if (atLeast('7.10')) tg.setBottomBarColor?.(p.bg_color || '#ffffff');
  } catch {
    /* eski klientlar */
  }
  document.documentElement.dataset.scheme = tg.colorScheme;
}

export const haptic = {
  tap: () => atLeast('6.1') && tg?.HapticFeedback.impactOccurred('light'),
  select: () => atLeast('6.1') && tg?.HapticFeedback.selectionChanged(),
  success: () => atLeast('6.1') && tg?.HapticFeedback.notificationOccurred('success'),
  error: () => atLeast('6.1') && tg?.HapticFeedback.notificationOccurred('error'),
  warn: () => atLeast('6.1') && tg?.HapticFeedback.notificationOccurred('warning'),
};

export function confirmDialog(msg: string): Promise<boolean> {
  if (tg && atLeast('6.2')) return new Promise((r) => tg.showConfirm(msg, r));
  return Promise.resolve(window.confirm(msg));
}

export function requestPhone(): Promise<string | null> {
  return new Promise((resolve) => {
    if (!tg?.requestContact || !atLeast('6.9')) return resolve(null);
    tg.requestContact((ok, res) => resolve(ok ? res?.responseUnsafe?.contact?.phone_number || null : null));
  });
}

export const canUseNativeMainButton = inTelegram;
/** Brend rangi (styles.css dagi --brand bilan bir xil) */
export const BRAND = '#0fa968';

/** Telegram'ning pastki asosiy tugmasi. Telegramdan tashqarida `fallback` sifatida sahifada chiziladi. */
export function useMainButton(opts: { text: string; onClick: () => void; visible?: boolean; disabled?: boolean; loading?: boolean }) {
  const cbRef = useRef(opts.onClick);
  cbRef.current = opts.onClick;
  const { text, visible = true, disabled = false, loading = false } = opts;

  useEffect(() => {
    if (!canUseNativeMainButton || !tg) return;
    const handler = () => cbRef.current();
    tg.MainButton.onClick(handler);
    return () => {
      tg.MainButton.offClick(handler);
      tg.MainButton.hideProgress();
      tg.MainButton.hide();
    };
  }, []);

  useEffect(() => {
    if (!canUseNativeMainButton || !tg) return;
    const mb = tg.MainButton;
    const p = tg.themeParams;
    mb.setParams({
      text,
      is_visible: visible,
      is_active: !disabled,
      color: disabled ? p.hint_color || '#a0a0a0' : BRAND,
      text_color: '#ffffff',
    });
    if (loading) mb.showProgress(false);
    else mb.hideProgress();
  }, [text, visible, disabled, loading]);
}

export function useBackButton(onBack: (() => void) | null) {
  const cbRef = useRef(onBack);
  cbRef.current = onBack;
  const show = !!onBack;
  useEffect(() => {
    if (!tg || !atLeast('6.1')) return;
    const handler = () => cbRef.current?.();
    if (show) {
      tg.BackButton.onClick(handler);
      tg.BackButton.show();
    } else tg.BackButton.hide();
    return () => tg.BackButton.offClick(handler);
  }, [show]);
}
