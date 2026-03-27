import crypto from 'crypto';

import yaml from 'yaml';

import { ApprovedWorkflow, ApproveWorkflowRequest, WorkflowCheckerRepo } from './types';
import { CodeRepositoryRepo } from '../codeRepositories/types';
import { UserSafeError } from '../helpers/errors';
import type { GithubClient } from '../helpers/github';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'workflowChecker' });

/* eslint-disable camelcase */

export enum WorkflowStatus {
  queued = 'queued',
  inProgress = 'in_progress',
  completed = 'completed',
}

/*
 * Information we are interested in from the Github workflow_job
 * webhook.
 *
 * https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads#workflow_job
 */
export interface GithubWorkflowJobWebhook {
  action: WorkflowStatus;
  workflow_job: {
    id: number;
    run_id: number;
    head_sha: string;
    status: WorkflowStatus;
    started_at: string;
  };
  repository: {
    id: number;
    name: string;
    html_url: string;
    owner: {
      id: number;
      login: string;
    };
  };
}

/* eslint-enable camelcase */

interface SkipResult {
  skip: boolean;
  reason: string;
}

function normalizeWorkflow(content: string): string {
  return yaml.stringify(yaml.parse(content));
}

function sha256hash(b: Buffer): string {
  const hash = crypto.createHash('sha256');
  hash.update(b);
  return hash.digest('hex');
}

export function normalizeAndHash(workflow: Buffer): string {
  const normalizedWorkflow = normalizeWorkflow(workflow.toString());
  return sha256hash(Buffer.from(normalizedWorkflow));
}

export class WorkflowChecker {
  private readonly github: GithubClient;
  private readonly codeRepositoryRepo: CodeRepositoryRepo;
  private readonly workflowCheckerRepo: WorkflowCheckerRepo;

  constructor(
    github: GithubClient,
    codeRepositoryRepo: CodeRepositoryRepo,
    workflowCheckerRepo: WorkflowCheckerRepo
  ) {
    this.github = github;
    this.codeRepositoryRepo = codeRepositoryRepo;
    this.workflowCheckerRepo = workflowCheckerRepo;
  }

  async checkWorkflowJobWebhook(webhook: GithubWorkflowJobWebhook): Promise<SkipResult> {
    if (webhook.action !== WorkflowStatus.queued) {
      return {
        skip: true,
        reason: `workflow_job webhook action is "${webhook.action}" not "queued"`,
      };
    }

    const orgName = webhook.repository.owner.login;
    if (orgName !== this.github.org) {
      return {
        skip: true,
        reason: `Wrong Github organization "${orgName}"`,
      };
    }

    const repoName = webhook.repository.name;
    const repoRegistration = await this.codeRepositoryRepo.retrieve(repoName);
    if (!repoRegistration) {
      return {
        skip: true,
        reason: `Repository "${repoName}" is not registered`,
      };
    }

    return { skip: false, reason: 'Ok' };
  }

  async approveWorkflow(req: ApproveWorkflowRequest): Promise<ApprovedWorkflow> {
    let fileInfo;
    try {
      fileInfo = await this.github.getFile(req.repo, req.path, req.ref);
    } catch (err) {
      logger.error(err);
      throw new UserSafeError('Workflow file was not found or was invalid', 400);
    }

    const approvedWorkflow = await this.workflowCheckerRepo.createApprovedWorkflow({
      sha256: normalizeAndHash(fileInfo.content),
      githubUrl: fileInfo.gitUrl || undefined,
      approvedBy: req.approvedBy,
      description: req.description,
    });
    return approvedWorkflow;
  }

  async checkWorkflowApproval(repo: string, path: string, ref: string): Promise<boolean> {
    let fileInfo;
    try {
      fileInfo = await this.github.getFile(repo, path, ref);
    } catch (err) {
      logger.error(err);
      throw new UserSafeError('Workflow file was not found or was invalid', 400);
    }

    const hash = normalizeAndHash(fileInfo.content);
    return this.workflowCheckerRepo.checkWorkflowApproval(hash);
  }
}
