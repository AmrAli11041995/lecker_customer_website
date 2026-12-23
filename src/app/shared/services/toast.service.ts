import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
  duration?: number;
  createdAt?: number;
}

/** The same message within this window is shown only once (M-33). */
const DUPLICATE_WINDOW_MS = 2000;

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  private toastsSubject = new BehaviorSubject<ToastMessage[]>([]);
  public toasts$ = this.toastsSubject.asObservable();

  private toastId = 0;

  showSuccess(message: string, duration: number = 3000): void {
    this.showToast(message, 'success', duration);
  }

  showError(message: string, duration: number = 5000): void {
    this.showToast(message, 'error', duration);
  }

  showInfo(message: string, duration: number = 3000): void {
    this.showToast(message, 'info', duration);
  }

  private showToast(message: string, type: ToastMessage['type'], duration: number): void {
    if (!message) {
      return;
    }
    const now = Date.now();
    const currentToasts = this.toastsSubject.value;
    const duplicate = currentToasts.some(t =>
      t.message === message && t.type === type && now - (t.createdAt ?? 0) < DUPLICATE_WINDOW_MS);
    if (duplicate) {
      return;
    }

    const toast: ToastMessage = {
      id: ++this.toastId,
      message,
      type,
      duration,
      createdAt: now
    };

    this.toastsSubject.next([...currentToasts, toast]);

    // Auto remove toast after duration
    setTimeout(() => {
      this.removeToast(toast.id);
    }, duration);
  }

  removeToast(id: number): void {
    const currentToasts = this.toastsSubject.value;
    this.toastsSubject.next(currentToasts.filter(toast => toast.id !== id));
  }

  clearAll(): void {
    this.toastsSubject.next([]);
  }
}
