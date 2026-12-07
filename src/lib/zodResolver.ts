import type { FieldValues, Resolver } from 'react-hook-form';
import type { ZodType } from 'zod';

/** Minimal react-hook-form resolver for Zod schemas (first message per field). */
export const zodResolver = <T extends FieldValues>(schema: ZodType): Resolver<T> => async values => {
  const r = schema.safeParse(values);
  if (r.success) return { values: r.data as T, errors: {} };
  const errors: Record<string, { type: string; message: string }> = {};
  r.error.issues.forEach(i => { const k = String(i.path[0]); if (!errors[k]) errors[k] = { type: i.code, message: i.message }; });
  return { values: {}, errors } as never;
};
