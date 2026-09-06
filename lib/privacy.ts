import type { VfdRequest } from "./types";

export function publicRequest(item: VfdRequest): VfdRequest {
  const safe = { ...item };
  return safe;
}
