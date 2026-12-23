import { randomBytes } from "node:crypto";

export const hex = (bytes = 6) => randomBytes(bytes).toString("hex");
export const newProjectId = () => hex(6);
export const newDocId = () => hex(6);
export const newChunkId = () => hex(6);
export const newTaskId = () => hex(6);
export const newEditKey = () => hex(16);
