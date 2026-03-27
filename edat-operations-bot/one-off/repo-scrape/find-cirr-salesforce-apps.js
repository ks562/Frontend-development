import { Octokit } from 'octokit';

const org = 'EliLillyCo';

const octokit = new Octokit({
  auth: process.env.GITHUB_TOKEN,
});

function prettyJson(thing) {
  return JSON.stringify(thing, null, 4)
}

async function main() {
  process.stderr.write('Find Salesforce apps with CIRR prefix: ');
  const pattern = /^CIRR_/i;
  const iterator = octokit.paginate.iterator(octokit.rest.repos.listForOrg, { org, per_page: 100 });
  for await (const { data: repos } of iterator) {
    for (const repo of repos) {
      process.stderr.write('.');
      if (pattern.test(repo.name)) {
        try {
          await octokit.rest.repos.getContent({
            owner: org,
            repo: repo.name,
            path: 'src/package.xml',
          });
          console.log(repo.name);
        } catch (err) {
          if (err.status !== 404) {
            throw err;
          }
          process.stderr.write(`\n${repo.name} is not a Salesforce app\n`);
        }
      }
    }
  }
  process.stderr.write('\n');
}

main().catch((err) => {
  process.stderr.write('\n');
  console.error(err.stack);
  process.exit(1);
})