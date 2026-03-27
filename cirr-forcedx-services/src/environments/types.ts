import { Static, Type } from '@sinclair/typebox';

import { idSchema } from '../helpers/schemas';

export const environmentNameSchema = Type.String({
  minLength: 3,
  maxLength: 100,
  pattern: '^[a-zA-Z0-9][a-zA-Z0-9.-]*[a-zA-Z0-9]',
});

export const environmentSchema = Type.Object({
  id: idSchema,
  name: environmentNameSchema,
  isApprovalRequired: Type.Boolean(),
  loginUrl: Type.String(),
});

export type Environment = Static<typeof environmentSchema>;

export const salesforceConnectedAppCredentialsSchema = Type.Object({
  username: Type.String({
    minLength: 1,
  }),
  clientId: Type.String({
    minLength: 5,
  }),
  clientSecret: Type.String({
    minLength: 5,
  }),
  certificate: Type.String({
    minLength: 5,
  }),
  key: Type.String({
    minLength: 5,
  }),
});

export type SalesforceConnectedAppCredentials = Static<
  typeof salesforceConnectedAppCredentialsSchema
>;

export interface EnvironmentWithCredentials extends Environment {
  credentials: SalesforceConnectedAppCredentials;
}

export const environmentCreateRequestSchema = Type.Object({
  name: environmentNameSchema,
  isApprovalRequired: Type.Optional(Type.Union([Type.Boolean(), Type.String()])),
  loginUrl: Type.Optional(Type.String()),
});

export type EnvironmentCreateRequest = Static<typeof environmentCreateRequestSchema>;

export type EnvironmentCreateInput = {
  name: string;
  isApprovalRequired: boolean;
  loginUrl: string;
};

export const environmentUpdateRequestSchema = Type.Object({
  isApprovalRequired: Type.Optional(Type.Union([Type.Boolean(), Type.String()])),
  loginUrl: Type.Optional(Type.String()),
});

export type EnvironmentUpdateRequest = Static<typeof environmentUpdateRequestSchema>;

export type EnvironmentUpdateInput = {
  isApprovalRequired: boolean;
  loginUrl: string;
};

export interface EnvironmentRepo {
  create(req: EnvironmentCreateInput): Promise<Environment>;
  retrieveAll(): Promise<Environment[]>;
  retrieve(name: string): Promise<Environment | null>;
  update(name: string, req: EnvironmentUpdateInput): Promise<Environment | null>;
  delete(name: string): Promise<void>;
}
