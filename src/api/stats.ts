import { ApiError, readJson, request } from './client';
export interface Stats { total: number; completed: number; active: number }
function validCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
export async function fetchStats(signal?: AbortSignal): Promise<Stats> {
  const data = await readJson(await request('/stats', { signal }));
  if (typeof data !== 'object' || data === null) throw new ApiError('parse', '统计结构不正确。');
  const stats = data as Record<string, unknown>;
  if (!validCount(stats.total) || !validCount(stats.completed) || !validCount(stats.active)) {
    throw new ApiError('parse', '统计字段必须为非负整数。');
  }
  if (stats.total !== stats.completed + stats.active) throw new ApiError('parse', '统计数量不一致。');
  return { total: stats.total, completed: stats.completed, active: stats.active };
}
