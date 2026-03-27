import { TSchema, TLiteral, TUnion, Type } from '@sinclair/typebox';

export const Nullable = <T extends TSchema>(type: T) => Type.Union([type, Type.Null()]);

type IntoStringUnion<T> = { [K in keyof T]: T[K] extends string ? TLiteral<T[K]> : never };

export function StringUnion<T extends string[]>(values: [...T]): TUnion<IntoStringUnion<T>> {
  return { enum: values } as any;
}

export const idSchema = Type.Integer({
  minimum: 1,
});

export const changeRequestIdSchema = Type.String({
  minLength: 10,
  maxLength: 10,
  pattern: '^CHG\\d+$',
});

export const isoDateTimeSchema = Type.String({
  pattern: '^\\d{4}-\\d{2}-\\d{2}(T\\d{2}(:\\d{2}(:\\d{2}(\\.\\d{1,6})?)?)?)?Z?$',
});
