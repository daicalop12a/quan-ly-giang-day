import data from "./catalog-data.json";
export type Field = { name: string; label: string; type: string; length?: number; min?: number; max?: number; integer?: boolean; choices?: string[] };
export type Catalog = { table: string; key: string; title: string; status: boolean; fields: Field[] };
export const catalogs = data as Record<string, Catalog>;
export const choiceLabels: Record<string,string> = { LY_THUYET: "Lý thuyết", THUC_HANH: "Thực hành" };
export type Row = Record<string,string | number | boolean | null>;
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  let response: Response;
  try { response = await fetch(base + path, options); }
  catch { throw new Error("Không kết nối được backend. Hãy kiểm tra server ở cổng 5000."); }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.success) throw new Error(result?.message || "Không thể xử lý yêu cầu.");
  return result.data as T;
}

