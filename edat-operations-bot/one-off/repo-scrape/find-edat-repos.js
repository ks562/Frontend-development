import { Octokit } from 'octokit';

const org = 'EliLillyCo';
const teams = [
  'edat-engineering',
];

const repoNames = new Set([]);
const registeredRepos = new Set([]);

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

function prettyJson(thing) {
  return JSON.stringify(thing, null, 4)
}

async function addRepoToSet(repo) {
  if (!registeredRepos.has(repo.name) && !repoNames.has(repo.name)) {
    let status = '';
    let priority = '';
    if (repo.archived) {
      status = 'Archived';
      priority = 0;
    }
    console.log(`${repo.name},,,${status},${priority}`);
    // repos.push(repo);
  }
}

async function findReposByName() {
  const patterns = [
    /^edat[^a-z]/i,
    /[^a-z]edat[^a-z]/i,
    /[^a-z]edat$/i,
    /^cirr(us)?[^a-z]/i,
    /[^a-z]cirr(us)?[^a-z]/i,
    /[^a-z]cirr(us)?$/i,
  ];
  const iterator = octokit.paginate.iterator(octokit.rest.repos.listForOrg, { org, per_page: 100 });
  for await (const { data: repos } of iterator) {
    repos.forEach((repo) => {
      process.stderr.write('.');
      const isMatch = patterns.some((p) => p.test(repo.name));
      if (isMatch) {
        addRepoToSet(repo)
      }
    });
  }
}

async function getReposInTeam(teamName) {
  const iterator = octokit.paginate.iterator(octokit.rest.teams.listReposInOrg, { org, team_slug: teamName });
  for await (const { data: repos } of iterator) {
    repos.forEach((repo) => {
      process.stderr.write('.');
      addRepoToSet(repo);
    });
  }
}

async function main() {
  process.stderr.write('Find repos by name: ');
  await findReposByName();
  process.stderr.write('\nFind repos by team: ');
  await Promise.all(teams.map((team) => getReposInTeam(team)));
  process.stderr.write('\n');
}

main().catch((err) => {
  process.stderr.write('\n');
  console.error(err.stack);
  process.exit(1);
})