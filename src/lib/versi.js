import { addActivity, addSnapshot, getProject, pruneSnapshots } from "./db.js";
import { buatBackup } from "./backup.js";
import { newActivityId, newSnapshotId } from "./ids.js";
import { ringkasSnapshot } from "./snapshot.js";

/** Simpan isi proyek saat ini sebagai versi (snapshot) di server; maksimal 20 versi terbaru. */
export async function simpanVersi(projectId, { label, role = "pemilik", name = "", catat = true }) {
  const project = await getProject(projectId);
  if (!project) return null;
  const data = buatBackup(project, null, Date.now());
  const id = newSnapshotId();
  await addSnapshot(projectId, { id, label, ringkas: ringkasSnapshot(data), data });
  await pruneSnapshots(projectId);
  if (catat) {
    await addActivity(projectId, { id: newActivityId(), role, name, aksi: `menyimpan versi “${label}”` });
  }
  return id;
}
