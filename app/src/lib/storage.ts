import { useCallback, useEffect, useState } from 'react';

export type ChatMessage = {
  role: 'user' | 'assistant';
  content: string;
  at: number;
  /** Small thumbnail of an attached reference image. */
  image?: string;
  /** Label of the element picked with Visual Edit. */
  target?: string;
};
export type Snapshot = { code: string; at: number; label: string };

export type Project = {
  id: string;
  name: string;
  emoji: string;
  code: string;
  messages: ChatMessage[];
  history: Snapshot[];
  starred: boolean;
  createdAt: number;
  updatedAt: number;
};

const PROJECTS_KEY = 'lp.projects.v2';
const EVENT = 'lp-storage';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: key }));
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function listProjects(): Project[] {
  return read<Project[]>(PROJECTS_KEY, []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getProject(id: string): Project | undefined {
  return listProjects().find((p) => p.id === id);
}

export function saveProject(project: Project) {
  const all = read<Project[]>(PROJECTS_KEY, []);
  const idx = all.findIndex((p) => p.id === project.id);
  const next = { ...project, updatedAt: Date.now() };
  if (idx >= 0) all[idx] = next;
  else all.push(next);
  write(PROJECTS_KEY, all);
  return next;
}

export function deleteProject(id: string) {
  write(PROJECTS_KEY, read<Project[]>(PROJECTS_KEY, []).filter((p) => p.id !== id));
}

const EMOJIS = ['🚀', '✨', '🎨', '⚡', '🧩', '🌈', '🔥', '🪐', '🎯', '💡', '🧪', '🛠️'];

export function createProject(init: Partial<Project> = {}): Project {
  const now = Date.now();
  const project: Project = {
    id: uid(),
    name: 'Untitled app',
    emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
    code: '',
    messages: [],
    history: [],
    starred: false,
    createdAt: now,
    updatedAt: now,
    ...init,
  };
  return saveProject(project);
}

export function duplicateProject(id: string) {
  const p = getProject(id);
  if (!p) return;
  return createProject({ ...p, id: uid(), name: `${p.name} (copy)`, starred: false });
}

export function useProjects() {
  const [projects, setProjects] = useState(listProjects);
  useEffect(() => {
    const refresh = () => setProjects(listProjects());
    window.addEventListener(EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return projects;
}

/** Generic persisted state hook, synced across components. */
export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => read(key, initial));
  useEffect(() => {
    const onChange = (e: Event) => {
      const k = (e as CustomEvent).detail;
      if (!k || k === key) setValue(read(key, initial));
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = useCallback((v: T) => write(key, v), [key]);
  return [value, set];
}
