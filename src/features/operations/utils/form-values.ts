export type FieldValue = string | number | boolean | null;
export type FormValues = Record<string, FieldValue>;

/** Helpers to read typed values back out of the generic form. */
export const str = (v: FieldValue): string => (v === null || v === undefined ? '' : String(v)).trim();
export const optStr = (v: FieldValue): string | null => str(v) || null;
export const optNum = (v: FieldValue): number | null => (v === null || v === '' || v === undefined ? null : Number(v));
