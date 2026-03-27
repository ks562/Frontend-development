import { Static, Type } from '@sinclair/typebox';

import { idSchema } from '../helpers/schemas';

export const regexTemplateTypeSchema = Type.Object({
  id: idSchema,
  name: Type.String(),
});

export type RegexTemplateType = Static<typeof regexTemplateTypeSchema>;

export const regexTemplateTypeCreateRequestSchema = Type.Object({
  name: Type.String({ minLength: 1 }),
});

export type RegexTemplateTypeCreateRequest = Static<typeof regexTemplateTypeCreateRequestSchema>;

export const regexTemplateTypeUpdateRequestSchema = Type.Partial(
  regexTemplateTypeCreateRequestSchema
);

export type RegexTemplateTypeUpdateRequest = Static<typeof regexTemplateTypeUpdateRequestSchema>;

export const regexTemplateSchema = Type.Object({
  id: idSchema,
  pattern: Type.String(),
  description: Type.String(),
  approvedBy: Type.String(),
  regexTemplateTypeId: idSchema,
});

export type RegexTemplate = Static<typeof regexTemplateSchema>;

export const regexTemplateCreateRequestSchema = Type.Object({
  pattern: Type.String({ minLength: 1 }),
  description: Type.String(),
  approvedBy: Type.String({ minLength: 1 }),
  regexTemplateTypeId: idSchema,
});

export type RegexTemplateCreateRequest = Static<typeof regexTemplateCreateRequestSchema>;

export const regexTemplateUpdateRequestSchema = Type.Partial(regexTemplateCreateRequestSchema);

export type RegexTemplateUpdateRequest = Static<typeof regexTemplateUpdateRequestSchema>;
