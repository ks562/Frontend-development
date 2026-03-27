import { Static, Type } from '@sinclair/typebox';

import { idSchema } from '../helpers/schemas';

export const applicationNameSchema = Type.String({
  minLength: 3,
  maxLength: 5,
  pattern: '^[a-zA-Z0-9]+$',
});

export const applicationSchema = Type.Object({
  id: idSchema,
  name: applicationNameSchema,
});

export type Application = Static<typeof applicationSchema>;

export const applicationCreateRequestSchema = Type.Object({
  name: applicationNameSchema,
});

export type ApplicationCreateRequest = Static<typeof applicationCreateRequestSchema>;

export const applicationUpdateRequestSchema = Type.Partial(applicationCreateRequestSchema);

export type ApplicationUpdateRequest = Static<typeof applicationUpdateRequestSchema>;
