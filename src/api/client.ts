export type ErrorKind = 'network' | 'http' | 'business' | 'parse' | 'timeout';
export class ApiError extends Error {
  constructor(public kind: ErrorKind, message: string, public status?: number) {
    super(message); this.name = 'ApiError';
  }
}
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  let response: Response;
  try { response = await fetch(`${API_BASE_URL}${path}`, init); }
  catch (error: unknown) {
    if (isAbort(error)) throw error;
    throw new ApiError('network', '网络请求失败，请检查连接后重试。');
  }
  if (!response.ok) throw new ApiError('http', `HTTP ${response.status}：请求失败。`, response.status);
  return response;
}
export async function readJson(response: Response): Promise<unknown> {
  let data: unknown;
  try { data = await response.json(); }
  catch (error: unknown) {
    if (isAbort(error)) throw error;
    if (error instanceof SyntaxError) throw new ApiError('parse', '响应不是合法 JSON。');
    throw new ApiError('network', '读取响应时连接中断。');
  }
  if (typeof data === 'object' && data !== null && 'ok' in data && data.ok === false) {
    const message = 'error' in data && typeof data.error === 'string' ? data.error : '业务处理失败。';
    throw new ApiError('business', message);
  }
  return data;
}
const labels: Record<ErrorKind, string> = {
  network: '网络错误', http: 'HTTP错误', business: '业务错误', parse: '数据错误', timeout: '请求超时',
};
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return `${labels[error.kind]}：${error.message}`;
  return error instanceof Error ? error.message : '请求失败，请稍后重试。';
}
