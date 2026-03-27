import { Static, Type } from '@sinclair/typebox';

import { codeRepositoryNameSchema } from '../codeRepositories/types';
import {
  Environment,
  EnvironmentWithCredentials,
  environmentSchema,
  environmentNameSchema,
} from '../environments/types';
import { githubRepoUrlRegexp } from '../helpers/github';
import {
  idSchema,
  changeRequestIdSchema,
  isoDateTimeSchema,
  StringUnion,
} from '../helpers/schemas';

export enum DeploymentState {
  created = 'CREATED',
  uploading = 'UPLOADING',
  running = 'RUNNING',
  succeeded = 'SUCCEEDED',
  failed = 'FAILED',
}

export function isDeploymentComplete(state: DeploymentState) {
  return state === DeploymentState.succeeded || state === DeploymentState.failed;
}

export const logChunkSchema = Type.Object({
  timestamp: isoDateTimeSchema,
  content: Type.String(),
});

export interface LogChunk {
  timestamp: Date;
  content: string;
}

export const deploymentSchema = Type.Object({
  id: idSchema,
  repository: codeRepositoryNameSchema,
  state: StringUnion(Object.values(DeploymentState)),
  environment: environmentSchema,
  changeRequestId: changeRequestIdSchema,
  workflowRunId: idSchema,
  logs: Type.Array(logChunkSchema),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export type Deployment = {
  id: number;
  repository: string;
  state: DeploymentState;
  environment: Environment;
  changeRequestId: string;
  workflowRunId: number;
  logs: LogChunk[];
  createdAt: Date;
  updatedAt: Date;
};

export const deploymentSummarySchema = Type.Object({
  id: idSchema,
  repository: codeRepositoryNameSchema,
  state: StringUnion(Object.values(DeploymentState)),
  environment: environmentSchema,
  changeRequestId: changeRequestIdSchema,
  workflowRunId: idSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export type DeploymentSummary = {
  id: number;
  repository: string;
  state: DeploymentState;
  environment: Environment;
  changeRequestId: string;
  workflowRunId: number;
  createdAt: Date;
  updatedAt: Date;
};

export const deploymentCreateRequestSchema = Type.Object({
  repository: Type.String({
    pattern: githubRepoUrlRegexp.source,
  }),
  environment: environmentNameSchema,
  changeRequestId: changeRequestIdSchema,
  workflowRunId: idSchema,
});

export type DeploymentCreateRequest = Static<typeof deploymentCreateRequestSchema>;

export interface DeploymentRepo {
  create(req: DeploymentCreateRequest): Promise<DeploymentSummary>;
  retrieveAll(): Promise<DeploymentSummary[]>;
  retrieve(id: number): Promise<DeploymentSummary | null>;
  retrieveWithLogs(id: number, after: Date): Promise<Deployment | null>;
  updateState(id: number, state: DeploymentState, current?: DeploymentState): Promise<boolean>;
  addLogs(id: number, chunk: LogChunk): Promise<void>;
  delete(id: number): Promise<void>;
}

export interface AppDeployer {
  launchDeployment(
    deployment: DeploymentSummary,
    environment: EnvironmentWithCredentials
  ): Promise<void>;
}
