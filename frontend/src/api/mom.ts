import type { Memory } from '../types/memory.ts'
import getCompleteApiPath from '../services/getCompleteApiPath.ts'

const apiPath = getCompleteApiPath('mom/photos');

// Only ids and dimensions. Each photo is downloaded when it is shown.
export async function fetchMemories(): Promise<Memory[]> {
  const res = await fetch(apiPath);

  if (!res.ok) throw new Error("Failed to fetch memories");
  return res.json();
}

export function getMemoryUrl(id: string) {
  return `${apiPath}/${id}`;
}
