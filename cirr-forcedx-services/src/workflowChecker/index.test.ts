import { WorkflowChecker, WorkflowStatus, normalizeAndHash } from '.';
import { ApprovedWorkflowCreateRequest } from './types';

const dummyGithub = {
  org: 'EliLillyCo',
  repositoryExists: jest.fn(),
  getFile: jest.fn(),
};

const dummyCodeRepositoryRepo = {
  create: jest.fn(),
  retrieveAll: jest.fn(),
  retrieve: jest.fn().mockImplementation((name) => {
    if (name === 'test-repo') {
      return Promise.resolve({
        name: 'test-repo',
        appPrefix: 'TEST',
      });
    }
    return Promise.resolve(null);
  }),
  delete: jest.fn(),
  getAppPrefixes: jest.fn(),
};

const dummyWorkflowCheckerRepo = {
  createApprovedWorkflow: jest.fn(),
  retrieveAllApprovedWorkflows: jest.fn(),
  retrieveApprovedWorkflow: jest.fn(),
  deleteApprovedWorkflow: jest.fn(),
  checkWorkflowApproval: jest.fn(),
  createWorkflowExecution: jest.fn(),
  retrieveAllWorkflowExecutions: jest.fn(),
  retrieveWorkflowExecution: jest.fn(),
  deleteWorkflowExecution: jest.fn(),
};

describe('Workflow Checker', () => {
  const checker = new WorkflowChecker(
    dummyGithub,
    dummyCodeRepositoryRepo,
    dummyWorkflowCheckerRepo
  );

  test.each([
    [WorkflowStatus.queued, false, 'Ok'],
    [WorkflowStatus.inProgress, true, 'workflow_job webhook action is "in_progress" not "queued"'],
    [WorkflowStatus.completed, true, 'workflow_job webhook action is "completed" not "queued"'],
  ])('workflow_job webhook with "%s" action returns skip=%s', async (action, skip, reason) => {
    const result = await checker.checkWorkflowJobWebhook({
      action,
      workflow_job: {
        id: 1,
        run_id: 2,
        head_sha: 'e3103f8eb03e1ad7f2331c5446b23c070fc54055',
        status: action,
        started_at: '2021-06-15T19:22:27Z',
      },
      repository: {
        id: 3,
        name: 'test-repo',
        html_url: 'https://api.github.com/repos/EliLillyCo/test-repo',
        owner: {
          id: 4,
          login: 'EliLillyCo',
        },
      },
    });
    expect(result).toEqual({ skip, reason });
  });

  test('workflow_job webhook for wrong Github org is skipped', async () => {
    const result = await checker.checkWorkflowJobWebhook({
      action: WorkflowStatus.queued,
      workflow_job: {
        id: 1,
        run_id: 2,
        head_sha: 'e3103f8eb03e1ad7f2331c5446b23c070fc54055',
        status: WorkflowStatus.queued,
        started_at: '2021-06-15T19:22:27Z',
      },
      repository: {
        id: 3,
        name: 'test-repo',
        html_url: 'https://api.github.com/repos/octo-org/test-repo',
        owner: {
          id: 5,
          login: 'octo-org',
        },
      },
    });
    expect(result).toEqual({
      skip: true,
      reason: 'Wrong Github organization "octo-org"',
    });
  });

  test('workflow_job webhook for unregistered repo is skipped', async () => {
    const result = await checker.checkWorkflowJobWebhook({
      action: WorkflowStatus.queued,
      workflow_job: {
        id: 1,
        run_id: 2,
        head_sha: 'e3103f8eb03e1ad7f2331c5446b23c070fc54055',
        status: WorkflowStatus.queued,
        started_at: '2021-06-15T19:22:27Z',
      },
      repository: {
        id: 3,
        name: 'dummy-repo',
        html_url: 'https://api.github.com/repos/octo-org/test-repo',
        owner: {
          id: 5,
          login: 'EliLillyCo',
        },
      },
    });
    expect(result).toEqual({
      skip: true,
      reason: 'Repository "dummy-repo" is not registered',
    });
  });

  test('approve workflow', async () => {
    dummyGithub.getFile.mockResolvedValueOnce({
      gitUrl:
        'https://api.github.com/repos/EliLillyCo/.github/git/blobs/0000000000000000000000000000000000000000',
      content: 'dummy: file content\n',
    });
    dummyWorkflowCheckerRepo.createApprovedWorkflow.mockImplementationOnce(
      (req: ApprovedWorkflowCreateRequest) => ({
        ...req,
        id: 1,
      })
    );

    const approvedWorkflow = await checker.approveWorkflow({
      repo: '.github',
      path: 'workflow-templates/dummy/dummy.yml',
      ref: 'main',
      approvedBy: 'Carol Example',
      description: 'Unit test',
    });

    expect(dummyGithub.getFile).toHaveBeenCalledWith(
      '.github',
      'workflow-templates/dummy/dummy.yml',
      'main'
    );
    expect(dummyWorkflowCheckerRepo.createApprovedWorkflow).toHaveBeenCalledWith({
      sha256: 'f78a55d309ae3255a37f98259fc3526cd0dbe63b84e8bb5bd291b423f7c42756',
      githubUrl:
        'https://api.github.com/repos/EliLillyCo/.github/git/blobs/0000000000000000000000000000000000000000',
      approvedBy: 'Carol Example',
      description: 'Unit test',
    });
    expect(approvedWorkflow).toEqual({
      id: 1,
      sha256: 'f78a55d309ae3255a37f98259fc3526cd0dbe63b84e8bb5bd291b423f7c42756',
      githubUrl:
        'https://api.github.com/repos/EliLillyCo/.github/git/blobs/0000000000000000000000000000000000000000',
      approvedBy: 'Carol Example',
      description: 'Unit test',
    });
  });

  test('approving a workflow that does not exist returns an error', async () => {
    dummyGithub.getFile.mockRejectedValue(new Error('Not found'));
    await expect(
      checker.approveWorkflow({
        repo: '.github',
        path: 'workflow-templates/dummy/dne.yml',
        ref: 'main',
        approvedBy: 'Carol Example',
        description: 'Unit test',
      })
    ).rejects.toThrow('Workflow file was not found or was invalid');
  });

  test('check approved workflow file returns true', async () => {
    dummyGithub.getFile.mockResolvedValueOnce({
      gitUrl:
        'https://api.github.com/repos/EliLillyCo/.github/git/blobs/0000000000000000000000000000000000000000',
      content: 'dummy: file content\n',
    });
    dummyWorkflowCheckerRepo.checkWorkflowApproval.mockImplementationOnce((hash: string) =>
      Promise.resolve(hash === 'f78a55d309ae3255a37f98259fc3526cd0dbe63b84e8bb5bd291b423f7c42756')
    );

    const approvalStatus = await checker.checkWorkflowApproval(
      '.github',
      'workflow-templates/dummy/dummy.yml',
      'main'
    );

    expect(dummyGithub.getFile).toHaveBeenCalledWith(
      '.github',
      'workflow-templates/dummy/dummy.yml',
      'main'
    );
    expect(approvalStatus).toBe(true);
  });

  test('check unapproved workflow returns false', async () => {
    dummyGithub.getFile.mockResolvedValueOnce({
      gitUrl:
        'https://api.github.com/repos/EliLillyCo/.github/git/blobs/0000000000000000000000000000000000000000',
      content: 'dummy: file contents\n',
    });
    dummyWorkflowCheckerRepo.checkWorkflowApproval.mockImplementationOnce((hash: string) =>
      Promise.resolve(hash === 'f78a55d309ae3255a37f98259fc3526cd0dbe63b84e8bb5bd291b423f7c42756')
    );

    const approvalStatus = await checker.checkWorkflowApproval(
      '.github',
      'workflow-templates/dummy/dummy.yml',
      'main'
    );

    expect(dummyGithub.getFile).toHaveBeenCalledWith(
      '.github',
      'workflow-templates/dummy/dummy.yml',
      'main'
    );
    expect(approvalStatus).toBe(false);
  });

  test('checking a workflow that does not exist returns error', async () => {
    dummyGithub.getFile.mockRejectedValue(new Error('Not found'));
    await expect(
      checker.checkWorkflowApproval('.github', 'workflow-templates/dummy/dummy.yml', 'main')
    ).rejects.toThrow('Workflow file was not found or was invalid');
  });
});

describe('Github Actions workflow hashing', () => {
  const workflowOne = Buffer.from(`
env:
  FOO: bar

jobs:
  my_job:
    name: My Job
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node 14
        uses: actions/setup-node@v2
        with:
          node-version: 14
      - name: Install dependencies
        run: npm install
      - name: Build TypeScript
        run: npm run build
      - name: Lint Node.js code
        run: npm run lint
      - name: Run Node.js unit tests
        run: npm test
`);

  test('different workflows have different hashes', () => {
    const workflowTwo = Buffer.from(`
env:
  FOO: bar

jobs:
  my_job2:
    name: My Job 2
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Setup Node 14
        uses: actions/setup-node@v2
        with:
          node-version: 14
      - name: Install dependencies
        run: npm install
      - name: Build TypeScript
        run: npm run build
      - name: Lint Node.js code
        run: npm run lint
      - name: Run Node.js unit tests
        run: npm test
`);
    expect(normalizeAndHash(workflowOne)).not.toBe(normalizeAndHash(workflowTwo));
  });

  test('hashes are the same for workflows with same normalized form', () => {
    const workflowTwo = Buffer.from(`
env:
    FOO: bar

jobs:
    my_job:
      name: My Job
      runs-on: ubuntu-latest
      steps:
          - uses: actions/checkout@v2

          - name: Setup Node 14
            uses: actions/setup-node@v2
            with:
                node-version: 14

          - name: Install dependencies
            run: npm install

          - name: Build TypeScript
            run: npm run build

          - name: Lint Node.js code
            run: npm run lint

          - name: Run Node.js unit tests
            run: npm test
`);
    expect(normalizeAndHash(workflowOne)).toBe(normalizeAndHash(workflowTwo));
  });
});
