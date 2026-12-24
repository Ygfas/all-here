export const TARGETS = { umum: "Umum", bimbingan: "Bimbingan", berkas: "Berkas", catatan: "Catatan" };
export const ROLE_LABEL = { pemilik: "Pemilik", dosen: "Pembimbing", editor: "Kolaborator" };

export const targetValid = (t) => typeof t === "string" && Object.hasOwn(TARGETS, t);
export const labelTarget = (t) => (typeof t === "string" && Object.hasOwn(TARGETS, t) ? TARGETS[t] : TARGETS.umum);
export const labelPeran = (role) => ROLE_LABEL[role] ?? "Pengunjung";
export const roleValid = (role) => role === "dosen" || role === "editor";

/** Body komentar ter-trim, atau "" kalau kosong/terlalu panjang (>2000). */
export function komentarValid(body) {
  if (typeof body !== "string") return "";
  const s = body.trim();
  return s.length >= 1 && s.length <= 2000 ? s : "";
}

export function ringkasKomentar(list = []) {
  return { terbuka: list.filter((c) => !c.resolved).length, total: list.length };
}

/** Link akses kolaborasi: peran ditentukan server dari token. */
export function linkAkses(origin, projectId, token) {
  return `${origin}/p/${projectId}#s=${token}`;
}

export const MASA_HARI = [0, 7, 30, 90];

/** Validasi masa berlaku link (hari): 0/kosong = permanen, atau 7/30/90. */
export function masaValid(v) {
  if (v == null || v === "") return { ok: true, hari: 0 };
  const n = Number(v);
  return MASA_HARI.includes(n) ? { ok: true, hari: n } : { ok: false };
}

/** Share aktif bila belum dicabut dan (tanpa expiry atau belum lewat). */
export function shareAktif(share, now = Date.now()) {
  if (!share || share.revoked) return false;
  return share.expiresAt == null || share.expiresAt > now;
}
