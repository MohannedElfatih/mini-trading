import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type Theme = 'dark' | 'light';
const STORAGE_KEY = 'sarwa-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly theme = signal<Theme>(this.read());
  readonly isDark = computed(() => this.theme() === 'dark');

  init(): void {
    this.apply(this.theme());
  }

  toggle(): void {
    const next: Theme = this.isDark() ? 'light' : 'dark';
    this.theme.set(next);
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // storage unavailable
      }
    }
    this.apply(next);
  }

  private read(): Theme {
    if (!this.isBrowser) return 'dark';
    try {
      return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  }

  private apply(theme: Theme): void {
    const cls = this.doc.documentElement.classList;
    cls.toggle('dark', theme === 'dark');
    cls.toggle('light', theme === 'light');
  }
}
