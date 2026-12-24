const PROJECTS_KEY = "at:projects";
const AKSES_KEY = "at:akses";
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

export function removeProject(id) {
  if (typeof window === "undefined") return;
  localStorage.setItem(PROJECTS_KEY, JSON.stringify(getProjects().filter((p) => p.id !== id)));
  localStorage.removeItem(datasetKey(id));
}

/** Token akses kolaborasi (dosen/editor) yang pernah dibuka di browser ini: {projectId: token}. */
export function getSemuaAkses() {
  if (typeof window === "undefined") return {};
  try {
    const v = JSON.parse(localStorage.getItem(AKSES_KEY) || "{}");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
}

export function getAkses(projectId) {
  if (typeof window === "undefined") return null;
  try {
    const v = getSemuaAkses();
    return typeof v[projectId] === "string" ? v[projectId] : null;
  } catch {
    return null;
  }
}

export function saveAkses(projectId, token) {
  if (typeof window === "undefined") return;
  try {
    const v = JSON.parse(localStorage.getItem(AKSES_KEY) || "{}");
    const next = v && typeof v === "object" ? v : {};
    next[projectId] = token;
    localStorage.setItem(AKSES_KEY, JSON.stringify(next));
  } catch {
    // abaikan quota
  }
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
