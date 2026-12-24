import {
  newAdminId,
  newCodeId,
  newDocId,
  newKorpusId,
  newPertemuanId,
  newMilestoneId,
  newNoteId,
  newOutlineId,
  newQuoteId,
  newRevisionId,
  newTaskId,
} from "./ids.js";

/** Ganti id yang kosong/duplikat dengan id baru dari generator. */
export function unikId(arr, gen) {
  const seen = new Set();
  return (arr ?? []).map((x) => {
    let id = x.id;
    if (!id || seen.has(id)) id = gen();
    seen.add(id);
    return { ...x, id };
  });
}

/** Data hasil rapikanBackup → siap dipakai restoreProject (semua id unik). */
export function siapkanDataRestore(data) {
  return {
    ...data,
    tasks: unikId(data.tasks, newTaskId),
    revisions: unikId(data.revisions, newRevisionId),
    quotes: unikId(data.quotes, newQuoteId),
    milestones: unikId(data.milestones, newMilestoneId),
    notes: unikId(data.notes, newNoteId),
    outline: unikId(data.outline, newOutlineId),
    admin: unikId(data.admin, newAdminId),
    documents: unikId(data.documents, newDocId),
    korpus: unikId(data.korpus, newKorpusId),
    codes: unikId(data.codes, newCodeId),
    pertemuan: unikId(data.pertemuan, newPertemuanId),
  };
}
