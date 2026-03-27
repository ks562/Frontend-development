import { Static, Type } from '@sinclair/typebox';

import { idSchema, isoDateTimeSchema } from '../helpers/schemas';

export const approvedWorkflowRequestSchema = Type.Object({
  repo: Type.String(),
  path: Type.String(),
  ref: Type.String(),
  approvedBy: Type.String(),
  description: Type.String(),
});

export type ApproveWorkflowRequest = Static<typeof approvedWorkflowRequestSchema>;

export const approvedWorkflowSchema = Type.Object({
  id: idSchema,
  sha256: Type.String(),
  githubUrl: Type.Optional(Type.String()),
  approvedBy: Type.String(),
  description: Type.String(),
});

export type ApprovedWorkflow = Static<typeof approvedWorkflowSchema>;

export type ApprovedWorkflowCreateRequest = Pick<
  ApprovedWorkflow,
  'sha256' | 'githubUrl' | 'approvedBy' | 'description'
>;

export type WorkflowExecutionCreateRequest = {
  workflowRunId: number;
  approved: boolean;
  codeRepositoryId: number;
};

export const workflowExecutionSchema = Type.Object({
  workflowRunId: idSchema,
  approved: Type.Boolean(),
  codeRepositoryId: idSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
});

export type WorkflowExecution = {
  workflowRunId: number;
  approved: boolean;
  codeRepositoryId: number;
  createdAt: Date;
  updatedAt: Date;
};

export interface WorkflowCheckerRepo {
  createApprovedWorkflow(req: ApprovedWorkflowCreateRequest): Promise<ApprovedWorkflow>;
  retrieveAllApprovedWorkflows(): Promise<ApprovedWorkflow[]>;
  retrieveApprovedWorkflow(id: number): Promise<ApprovedWorkflow | null>;
  deleteApprovedWorkflow(id: number): Promise<void>;
  checkWorkflowApproval(sha256: string): Promise<boolean>;
  createWorkflowExecution(req: WorkflowExecutionCreateRequest): Promise<WorkflowExecution>;
  retrieveAllWorkflowExecutions(): Promise<WorkflowExecution[]>;
  retrieveWorkflowExecution(workflowRunId: number): Promise<WorkflowExecution | null>;
  deleteWorkflowExecution(workflowRunId: number): Promise<void>;
}
