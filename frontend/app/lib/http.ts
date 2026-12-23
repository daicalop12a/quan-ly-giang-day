export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); this.name = 'ApiError'; }
}
export async function requestApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  const headers = new Headers(options.headers);
  const method = (options.method || 'GET').toUpperCase();
  if (!['GET','HEAD','OPTIONS'].includes(method)) {
    headers.set('X-Requested-With','QuanLyGiangDay');
    headers.set('Content-Type','application/json');
  }
  let response: Response;
  try { response = await fetch(base + path, { ...options, headers, credentials: 'include', cache: 'no-store' }); }
  catch (error) {
    if (options.signal?.aborted) throw error;
    throw new ApiError('Không kết nối được backend. Hãy kiểm tra server ở cổng 5000.',0);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) {
    if (response.status === 401 && !['/api/v1/auth/login','/api/v1/auth/me'].includes(path) && typeof window !== 'undefined') window.dispatchEvent(new Event('qlgd:session-expired'));
    throw new ApiError(result?.message || result?.error?.message || 'Không thể xử lý yêu cầu.',response.status);
  }
  return result.data as T;
}
