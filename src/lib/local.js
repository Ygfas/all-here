const PROJECTS_KEY = "at:projects";
const DATASET_LIMIT = 1.5 * 1024 * 1024;

export const datasetKey = (projectId) => `at:dataset:${projectId}`;

/** Proyek yang dibuat/diedit di browser ini: [{id, title, editKey}] */
export function getProjects() {
  if (typeof window === "undefined") return [];
  try {
    const v = JSON.parse(localStorage.getItem(PROJECTS_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveProject(entry) {
  if (typeof window === "undefined") return;
  const list = getProjects();
  const prev = list.find((p) => p.id === entry.id) ?? {};
  const rest = list.filter((p) => p.id !== entry.id);
  localStorage.setItem(PROJECTS_KEY, JSON.stringify([{ ...prev, ...entry }, ...rest].slice(0, 100)));
}

export function findProject(id) {
  return getProjects().find((p) => p.id === id) ?? null;
}

export function getDataset(projectId) {
  if (typeof window === "undefined") return null;
  try {
    const ds = JSON.parse(localStorage.getItem(datasetKey(projectId)) || "null");
    return ds && Array.isArray(ds.rows) && Array.isArray(ds.columns) ? ds : null;
  } catch {
    return null;
  }
}

/** Simpan dataset ke localStorage; false kalau terlalu besar (pemanggil menyimpan di memori saja). */
export function saveDataset(projectId, ds) {
  if (typeof window === "undefined") return false;
  try {
    const s = JSON.stringify(ds);
    if (s.length > DATASET_LIMIT) return false;
    localStorage.setItem(datasetKey(projectId), s);
    return true;
  } catch {
    return false;
  }
}

export function clearDataset(projectId) {
  if (typeof window !== "undefined") localStorage.removeItem(datasetKey(projectId));
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
