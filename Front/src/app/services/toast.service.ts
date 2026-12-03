import { Injectable, signal } from '@angular/core';

export interface ToastNotification {
  id: number;
  message: string;
  variant: 'add' | 'remove' | 'info';
}

// Service léger basé sur les Signaux pour afficher des notifications toast discrètes en mode OnPush / zoneless
@Injectable({
  providedIn: 'root',
})
export class ToastService {
  private toastSignal = signal<ToastNotification | null>(null);
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  readonly currentToast = this.toastSignal.asReadonly();

  show(message: string, variant: 'add' | 'remove' | 'info' = 'info', durationMs = 2400): void {
    if (this.hideTimer) {
      clearTimeout(this.hideTimer);
    }

    this.toastSignal.set({
      id: Date.now(),
      message,
      variant,
    });

    this.hideTimer = setTimeout(() => {
      this.toastSignal.set(null);
      this.hideTimer = null;
    }, durationMs);
  }
}
