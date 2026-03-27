import { Static, Type } from '@sinclair/typebox';

import { applicationNameSchema } from '../applications/types';
import { idSchema } from '../helpers/schemas';
import { githubRepoUrlRegexp } from '../helpers/github';

export const codeRepositoryNameSchema = Type.String({
  pattern: '^[\\w.-]+$',
});

export const codeRepositorySchema = Type.Object({
  id: idSchema,
  name: codeRepositoryNameSchema,
  appPrefix: applicationNameSchema,
});

export type CodeRepository = Static<typeof codeRepositorySchema>;

export const codeRepositoryCreateRequestSchema = Type.Object({
  name: Type.String({ pattern: githubRepoUrlRegexp.source }),
  appPrefix: applicationNameSchema,
});

export type CodeRepositoryCreateRequest = Static<typeof codeRepositoryCreateRequestSchema>;

export interface CodeRepositoryRepo {
  create(req: CodeRepositoryCreateRequest): Promise<CodeRepository | null>;
  retrieveAll(): Promise<CodeRepository[]>;
  retrieve(name: string): Promise<CodeRepository | null>;
  delete(name: string): Promise<void>;
  getAppPrefixes(): Promise<string[]>;
}
