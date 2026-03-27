import { Static, Type } from '@sinclair/typebox';

import { idSchema } from '../helpers/schemas';

export const metadataTypeNameSchema = Type.String({
  minLength: 3,
  maxLength: 255,
  pattern: '^\\w+$',
});

export const metadataTypeSchema = Type.Object({
  id: idSchema,
  name: metadataTypeNameSchema,
  directoryName: Type.String({ maxLength: 255 }),
  suffix: Type.String({ maxLength: 255 }),
  hasMetaFile: Type.Boolean(),
  inFolder: Type.Boolean(),
  children: Type.Optional(Type.String()),
});

export type MetadataType = Static<typeof metadataTypeSchema>;

export const metadataTypeCreateRequestSchema = Type.Object({
  name: metadataTypeNameSchema,
  directoryName: Type.String({ maxLength: 255 }),
  suffix: Type.String({ maxLength: 255 }),
  hasMetaFile: Type.Optional(Type.Union([Type.Boolean(), Type.String()])),
  inFolder: Type.Optional(Type.Union([Type.Boolean(), Type.String()])),
  children: Type.Optional(Type.String()),
});

export type MetadataTypeCreateInput = {
  name: string;
  directoryName: string;
  suffix: string;
  hasMetaFile: boolean,
  inFolder: boolean,
  children?: string,
};

export type MetadataTypeCreateRequest = Static<typeof metadataTypeCreateRequestSchema>;

export const metadataTypeUpdateRequestSchema = Type.Partial(metadataTypeCreateRequestSchema);

export type MetadataTypeUpdateRequest = Static<typeof metadataTypeUpdateRequestSchema>;
