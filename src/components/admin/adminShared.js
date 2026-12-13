/*
 * Shared primitives for the admin pages. Centralised here so the admin
 * tabs stay compact and consistent.
 */

import { apiCall } from '../../api/client';

export const colors = {
  bg:        '#faf9f5',
  surface:   '#ffffff',
  border:    '#e3e1d9',
  text:      '#1f1e1d',
  muted:     '#57544d',
  faint:     '#8a877e',
  warn:      '#c96442',
  good:      '#1f5c2e',
  accentBg:  '#f0eee6',
};

export const card = {
  background: colors.surface,
  border: `1px solid ${colors.border}`,
  borderRadius: 12,
  padding: 16,
};

export const input = {
  width: '100%',
  padding: '6px 10px',
  border: `1px solid ${colors.border}`,
  borderRadius: 6,
  fontSize: 13,
  fontFamily: 'inherit',
  color: colors.text,
  background: colors.surface,
  boxSizing: 'border-box',
};

export const button = (variant = 'default') => {
  const base = {
    padding: '6px 12px',
    borderRadius: 8,
    border: `1px solid ${colors.border}`,
    fontSize: 13,
    cursor: 'pointer',
    fontFamily: 'inherit',
  };
  if (variant === 'primary') return { ...base, background: colors.warn, color: '#ffffff', borderColor: colors.warn };
  if (variant === 'ghost')   return { ...base, background: 'transparent' };
  return { ...base, background: colors.surface, color: colors.text };
};

export async function adminGet(path)         { return apiCall(path, { method: 'GET' }); }
export async function adminPatch(path, body) { return apiCall(path, { method: 'PATCH', body: JSON.stringify(body) }); }
export async function adminPost(path, body)  { return apiCall(path, { method: 'POST',  body: JSON.stringify(body) }); }
export async function adminPut(path, body)   { return apiCall(path, { method: 'PUT',   body: JSON.stringify(body) }); }

export function fmtNum(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return Number(n).toLocaleString('ro-RO');
}

export function fmtMoney(n, currency = 'EUR') {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return Number(n).toLocaleString('ro-RO', { style: 'currency', currency });
}

export function fmtUsd4(n) {
  if (n == null || Number.isNaN(Number(n))) return '—';
  return `$${Number(n).toFixed(4)}`;
}
