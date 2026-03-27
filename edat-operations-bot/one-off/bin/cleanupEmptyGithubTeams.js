/* Remove teams with no members from a Github organization
 *
 * Run with `--help` to get a list of available options and arguments.
 *
 * Environment Variables:
 *
 * - `GITHUB_ORG`: Github organization name (default: 'EliLillyCo')
 * - `GITHUB_TOKEN`: Github personal access token (PAT) to use
 */

const fs = require('fs').promises;

const commander = require('commander');
const { Octokit } = require('octokit');
const ProxyAgent = require('proxy-agent');
const { throttling } = require('@octokit/plugin-throttling');

const { assertEnvVar } = require('../lib/config');

const { program } = commander;

const CustomOctokit = Octokit.plugin(throttling);
const octokit = new CustomOctokit({
  auth: process.env.GITHUB_TOKEN,
  request: {
    agent: new ProxyAgent(),
  },
  throttle: {
    onRateLimit: (retryAfter, options, octokitInstance) => {
      octokitInstance.log.warn(
        `Request quota exhausted for request ${options.method} ${options.url}`,
      );
      return true;
    },
    onSecondaryRateLimit: (retryAfter, options, octokitInstance) => {
      // does not retry, only logs a warning
      octokitInstance.log.warn(
        `SecondaryRateLimit detected for request ${options.method} ${options.url}`,
      );
    },
  },
});
const org = assertEnvVar('GITHUB_ORG', 'EliLillyCo');

async function isTeamEmpty(team) {
  const firstPage = await octokit.rest.teams.listMembersInOrg({
    org,
    team_slug: team.slug,
  });
  // If first page of team members is an empty list then the team has
  // no members
  return firstPage.data.length === 0;
}

function parseIntegerArgument(value) {
  const parsedValue = parseInt(value, 10);
  if (Number.isNaN(parsedValue)) {
    throw new commander.InvalidArgumentError('The limit that you have set is not an actual number!');
  }

  return parsedValue;
}

async function deleteTeam(team) {
  await octokit.request('DELETE /orgs/{org}/teams/{team_slug}', {
    org,
    team_slug: team.slug,
  });
  console.log(`Deleted ${team.slug}`);
}

const writeTeamToFile = async (outputPath, team) => {
  try {
    const reposIterator = octokit.paginate.iterator(octokit.rest.teams.listReposInOrg, {
      org,
      team_slug: team.slug,
    });

    const repos = [];
    for await (const page of reposIterator) {
      const { data: reposOnPage } = page;
      repos.push(...reposOnPage);
    }
    const membersIterator = octokit.paginate.iterator(octokit.rest.teams.listMembersInOrg, {
      org,
      team_slug: team.slug,
    });

    const members = [];
    for await (const page of membersIterator) {
      const { data: membersOnPage } = page;
      members.push(...membersOnPage);
    }

    const allTeamInfo = {
      repos,
      members,
      ...team,
    };
    await fs.appendFile(outputPath, `${JSON.stringify(allTeamInfo)}\n`);
  } catch (error) {
    console.log(`File did not append: ${error}`);
  }
};

async function fileExists(filePath) {
  try {
    await fs.stat(filePath);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT') {
      return false;
    }
    throw err;
  }
}

async function backupFile(filePath) {
  // Check if file needs to be backed up
  const inputFileExists = await fileExists(filePath);
  if (!inputFileExists) {
    return;
  }

  // Find the first unused backup file path
  let backupPath = filePath;
  let backupNumber = 1;
  let done = false;
  while (!done) {
    backupPath = `${filePath}.${backupNumber}`;
    if (await fileExists(backupPath)) {
      backupNumber += 1;
    } else {
      done = true;
    }
  }

  // Do the backup
  await fs.copyFile(filePath, backupPath);
  await fs.unlink(filePath);
}

async function main() {
  program.option('--dry-run', 'Run in report only mode');
  program.option('--limit <parsedValue>', 'Do not delete more teams than this limit', parseIntegerArgument, 4000);
  program.option('--output <outputPath>', 'Write team data to this file before deleting', 'empty_team_data.txt');
  program.parse();
  const options = program.opts();

  await backupFile(options.output);

  let emptyTeamCount = 0;
  const iterator = octokit.paginate.iterator(octokit.rest.teams.list, { org });
  for await (const page of iterator) {
    const { data: teams } = page;
    for (const team of teams) {
      const isEmpty = await isTeamEmpty(team);
      if (isEmpty) {
        await writeTeamToFile(options.output, team);

        if (options.dryRun) {
          console.log(team.slug);
        } else {
          await deleteTeam(team);
        }
        emptyTeamCount += 1;
        if (emptyTeamCount === options.limit) {
          process.exit(2);
        }
      }
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
