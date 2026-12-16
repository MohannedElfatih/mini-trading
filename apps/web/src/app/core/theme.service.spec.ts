import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeService } from './theme.service';

describe('ThemeService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    TestBed.resetTestingModule();
  });

  it('defaults to dark', () => {
    const theme = TestBed.inject(ThemeService);
    theme.init();
    expect(theme.theme()).toBe('dark');
    expect(theme.isDark()).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.classList.contains('light')).toBe(false);
  });

  it('toggle swaps classes and persists', () => {
    const theme = TestBed.inject(ThemeService);
    theme.init();
    theme.toggle();
    expect(theme.theme()).toBe('light');
    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem('sarwa-theme')).toBe('light');
    theme.toggle();
    expect(theme.theme()).toBe('dark');
    expect(localStorage.getItem('sarwa-theme')).toBe('dark');
  });

  it('restores a persisted light theme', () => {
    localStorage.setItem('sarwa-theme', 'light');
    const theme = TestBed.inject(ThemeService);
    expect(theme.theme()).toBe('light');
  });
});
