import { Static, Type } from '@sinclair/typebox';

import { idSchema } from '../helpers/schemas';

const nameSchema = Type.String({
  minLength: 3,
  maxLength: 255,
});
const apiNameSchema = Type.String({
  minLength: 3,
  maxLength: 255,
  pattern: '^\\w+$',
});
const descriptionSchema = Type.String({ maxLength: 255 });
const ratingSchema = Type.String({ maxLength: 255 });
const notesSchema = Type.String();

export const permissionSchema = Type.Object({
  id: idSchema,
  name: nameSchema,
  apiName: apiNameSchema,
  description: descriptionSchema,
  rating: Type.Optional(ratingSchema),
  notes: Type.Optional(notesSchema),
});

export type Permission = Static<typeof permissionSchema>;

export const permissionCreateRequestSchema = Type.Object({
  name: nameSchema,
  apiName: apiNameSchema,
  description: descriptionSchema,
  rating: Type.Optional(ratingSchema),
  notes: Type.Optional(notesSchema),
});

export type PermissionCreateRequest = Static<typeof permissionCreateRequestSchema>;

export const permissionUpdateRequestSchema = Type.Partial(permissionCreateRequestSchema);

export type PermissionUpdateRequest = Static<typeof permissionUpdateRequestSchema>;
