import data from "./catalog-data.json";
export type Field = { name: string; label: string; type: string; length?: number; min?: number; max?: number; integer?: boolean; choices?: string[] };
export type Catalog = { table: string; key: string; title: string; status: boolean; fields: Field[] };
export const catalogs = data as Record<string, Catalog>;
export const choiceLabels: Record<string,string> = { LY_THUYET: "Lý thuyết", THUC_HANH: "Thực hành" };
export type Row = Record<string,string | number | boolean | null>;
export { requestApi as api } from './http';

