// Conversațiile din versiunile Preview rămân în browser. Tabelele de producție nu sunt citite sau scrise.
const KEY = 'urbai-preview-conversatii';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, 30))); } catch { /* spațiu insuficient: conversația rămâne doar în pagină */ } };
const now = () => new Date().toISOString();
const meta = ({ id, title, created_at, updated_at }) => ({ id, title, created_at, updated_at });

export const previewConversations = {
  list: () => read().map(meta),
  create(title) {
    const item = { id: crypto.randomUUID(), title: title || 'New Chat', created_at: now(), updated_at: now(), messages: [] };
    write([item, ...read()]);
    return meta(item);
  },
  rename(id, title) {
    const list = read(), item = list.find((c) => c.id === id);
    if (!item) return null;
    Object.assign(item, { title, updated_at: now() });
    write(list);
    return meta(item);
  },
  remove(id) { write(read().filter((c) => c.id !== id)); return true; },
  messages: (id) => read().find((c) => c.id === id)?.messages || [],
  add(id, row) {
    const list = read(), item = list.find((c) => c.id === id);
    if (!item) return null;
    const message = { ...row, id: crypto.randomUUID(), created_at: now() };
    item.messages.push(message);
    item.updated_at = now();
    write(list);
    return message;
  },
};
