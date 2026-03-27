import { Static, Type } from '@sinclair/typebox';

import { idSchema, isoDateTimeSchema } from '../helpers/schemas';

export const exceptionSchema = Type.Object({
  id: idSchema,
  name: Type.String(),
  justification: Type.String(),
  approvedBy: Type.String(),
  expiresAt: Type.Optional(isoDateTimeSchema),
  applicationId: idSchema,
  exceptionTypeId: idSchema,
});

export type Exception = {
  id: number;
  name: string;
  justification: string;
  approvedBy: string;
  expiresAt?: Date;
  applicationId: number;
  exceptionTypeId: number;
};

export const exceptionCreateRequestSchema = Type.Object({
  name: Type.String(),
  justification: Type.String(),
  approvedBy: Type.String(),
  expiresAt: Type.Optional(isoDateTimeSchema),
  applicationId: idSchema,
  exceptionTypeId: idSchema,
});

export type ExceptionCreateRequest = Static<typeof exceptionCreateRequestSchema>;

export const exceptionUpdateRequestSchema = Type.Partial(
  Type.Object({
    name: Type.String(),
    justification: Type.String(),
    approvedBy: Type.String(),
    expiresAt: Type.Optional(isoDateTimeSchema),
  })
);

export type ExceptionUpdateRequest = Static<typeof exceptionUpdateRequestSchema>;

export const exceptionTypeSchema = Type.Object({
  id: idSchema,
  name: Type.String(),
});

export type ExceptionType = Static<typeof exceptionTypeSchema>;

export const exceptionTypeCreateRequestSchema = Type.Object({
  name: Type.String(),
});

export type ExceptionTypeCreateRequest = Static<typeof exceptionTypeCreateRequestSchema>;

export const exceptionTypeUpdateRequestSchema = Type.Partial(exceptionTypeCreateRequestSchema);

export type ExceptionTypeUpdateRequest = Static<typeof exceptionTypeUpdateRequestSchema>;
