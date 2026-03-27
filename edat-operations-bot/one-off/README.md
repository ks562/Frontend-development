# One Off Operations Scripts

This folder contains scripts we have used in the past to automate operations tasks.

If you are running one of these scripts on a regular basis, please consider adding it to the appropriate services repository.
See the references section below for links to the various services repositories.

## Scripts

- `bin/cleanupEmptyGithubTeams.js`: Removes empty Github teams from the EliLillyCo Github organization. Use the `--dry-run` flag to run in report only mode.

## Environment Variables

Environment variables are used to store secret values needed by scripts.

| Environment Variable | Description |
|----------------------|-------------|
| `GITHUB_ORG` | Github organization name (default: 'EliLillyCo') |
| `GITHUB_TOKEN` | Github Personal Access Token (PAT) to use for Github operations |

## Development

### Setup

1. Clone repository
2. Change to the `one-off` folder
3. Set environment variables (using [dotenv], [direnv], or something else)
4. Run `npm install`

[dotenv]: https://www.npmjs.com/package/dotenv
[direnv]: https://direnv.net/

## References

### Services Repositories

- [Artifactory Services](https://github.com/EliLillyCo/artifactory-services)
- [Github Services](https://github.com/EliLillyCo/edat-services-github)
- [Heroku Services](https://github.com/EliLillyCo/heroku-services)

### Github

- [Github REST API Docs](https://docs.github.com/en/rest)
- [Octokit.js REST Function Docs](https://github.com/octokit/plugin-rest-endpoint-methods.js/tree/master/docs)
