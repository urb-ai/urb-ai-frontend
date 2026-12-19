import { getAccessToken } from '../../api/client';
import { API_BASE } from '../../lib/apiBase';

async function request(path, body, signal) {
  const token = await getAccessToken();
  if (!token) throw new Error('Sesiunea a expirat. Reconectează-te.');
  const res = await fetch(`${API_BASE}/api/architecture/${path}`, {
    method: body ? 'POST' : 'GET', signal,
    headers: { Authorization: `Bearer ${token}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = (data.issues || []).map((i) => i.message).filter((m) => m && m !== data.error).join(' ');
    throw Object.assign(new Error([data.error || `Serviciul de arhitectură nu răspunde (${res.status}).`, detail].filter(Boolean).join(' ')), { status: res.status });
  }
  return res;
}

export const openProject = async (id, signal) => (await request(id, null, signal)).json();
export const testTheme = async (signal) => (await request('test-theme', null, signal)).json();
export const runTestTheme = async () => (await request('test-theme', {})).json();
export const act = async (id, action, body = {}) => (await request(`${id}/${action}`, body)).json();
export const exportBlob = async (id, format, views, signal) => (await request(`${id}/export`, { format, views }, signal)).blob();

export async function download(project, format, view) {
  const blob = await exportBlob(project.id, format, view ? [view.id] : null);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${project.title} v${project.head}${view ? ` ${view.title}` : ''}.${format}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 20000);
}
