import { Static, Type } from '@sinclair/typebox';

import { idSchema, isoDateTimeSchema } from '../helpers/schemas';

export const checkmarxExceptionSchema = Type.Object({
  id: idSchema,
  queryName: Type.String({ minLength: 1, maxLength: 255 }),
  file: Type.String({ minLength: 1, maxLength: 255 }),
  line: Type.String({ minLength: 1, maxLength: 255 }),
  column: Type.String({ minLength: 1, maxLength: 255 }),
  justification: Type.String(),
  approvedBy: Type.String({ minLength: 1, maxLength: 255 }),
  expiresAt: isoDateTimeSchema,
  applicationId: idSchema,
});

export type CheckmarxException = {
  id: number;
  queryName: string;
  file: string;
  line: string;
  column: string;
  justification: string;
  approvedBy: string;
  expiresAt?: Date;
  applicationId: number;
};

export const checkmarxExceptionCreateRequestSchema = Type.Object({
  queryName: Type.String({ minLength: 1, maxLength: 255 }),
  file: Type.String({ minLength: 1, maxLength: 255 }),
  line: Type.String({ minLength: 1, maxLength: 255 }),
  column: Type.String({ minLength: 1, maxLength: 255 }),
  justification: Type.String(),
  expiresAt: isoDateTimeSchema,
});

export type CheckmarxExceptionCreateRequest = Static<typeof checkmarxExceptionCreateRequestSchema>;

export const checkmarxExceptionUpdateRequestSchema = Type.Partial(
  Type.Object({
    queryName: Type.String({ minLength: 1, maxLength: 255 }),
    file: Type.String({ minLength: 1, maxLength: 255 }),
    line: Type.String({ minLength: 1, maxLength: 255 }),
    column: Type.String({ minLength: 1, maxLength: 255 }),
    justification: Type.String(),
    expiresAt: isoDateTimeSchema,
  })
);

export type CheckmarxExceptionUpdateRequest = Static<typeof checkmarxExceptionUpdateRequestSchema>;
