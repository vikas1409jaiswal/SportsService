export function getPageCount(totalItems: number, pageSize: number): number {
  return Math.max(1, Math.ceil(totalItems / pageSize));
}

/** `pageIndex` is zero-based. */
export function getPageItems<T>(items: readonly T[], pageIndex: number, pageSize: number): T[] {
  return items.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
}
