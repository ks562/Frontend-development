import { Octokit } from 'octokit';
import ProxyAgent from 'proxy-agent';

import { rootLogger } from './logger';

const logger = rootLogger.child({ module: 'github' });

export const githubRepoNameRegexp = /^[\w.-]{3,100}$/;

export const githubRepoUrlRegexp =
  /^(?:(?:(?:https?:\/\/)?github\.com\/)?(?:([\w.-]{3,100})\/))?([\w.-]{3,100}?)(?:\.git)?$/;

interface GithubRepo {
  owner: string;
  name: string;
}

export function parseGithubRepoUrl(url: string, defaultOwner: string): GithubRepo | null {
  const match = url.match(githubRepoUrlRegexp);
  if (!match) {
    return null;
  }
  return {
    owner: match[1] ?? defaultOwner,
    name: match[2],
  };
}

interface FileInfo {
  gitUrl: string | null;
  content: Buffer;
}

export interface GithubClient {
  readonly org: string;
  repositoryExists(repo: string): Promise<boolean>;
  getFile(repo: string, path: string, ref: string | undefined): Promise<FileInfo>;
}

export default class Github implements GithubClient {
  private readonly octokit: Octokit;
  readonly org: string;

  constructor(token: string, org: string) {
    this.octokit = new Octokit({
      auth: token,
      request: {
        agent: new ProxyAgent(),
      },
    });
    this.org = org;
  }

  async repositoryExists(repo: string): Promise<boolean> {
    try {
      await this.octokit.rest.repos.get({
        owner: this.org,
        repo,
      });
      return true;
    } catch (err) {
      if (err.response) {
        const res = err.response;
        if (res.status === 404) {
          return false;
        }
        logger.error(`Github repos.get returned ${res.status}: ${res.data.message}`);
      } else {
        logger.error(`Github repos.get failed: ${err.message}`);
      }
      throw Error('Unexpected error when checking for Github repo');
    }
  }

  async getFile(
    repo: string,
    path: string,
    ref: string | undefined = undefined
  ): Promise<FileInfo> {
    const fileId = `${repo}:${ref}:${path}`;
    let res;
    try {
      res = await this.octokit.rest.repos.getContent({
        owner: this.org,
        repo,
        path,
        ref,
      });
    } catch (err) {
      if (err.response) {
        if (err.response.status === 404) {
          throw new Error(`${fileId} not found`);
        }
      }
      throw err;
    }
    if (Array.isArray(res.data)) {
      throw new Error(`${fileId} is a directory`);
    }
    if (res.data.type !== 'file') {
      throw new Error(`${fileId} is not a file it's a ${res.data.type}`);
    }
    if (!('encoding' in res.data)) {
      throw new Error(`${fileId} is missing content encoding`);
    }
    if (!('content' in res.data)) {
      throw new Error(`${fileId} has no content`);
    }
    const { content, encoding } = res.data;
    if (encoding !== 'base64') {
      throw new Error(`${fileId} has unexpected encoding "${res.data.encoding}"`);
    }
    if (!content) {
      throw new Error(`${fileId} has no content`);
    }
    return {
      gitUrl: res.data.git_url,
      content: Buffer.from(content, 'base64'),
    };
  }
}
