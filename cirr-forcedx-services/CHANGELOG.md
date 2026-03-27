# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2022-02-08

Initial release of the Github Actions deployment pipeline for Salesforce apps.
The code is based on the unreleased ForceDX Jenkins pipeline with the changes listed below.

### Design Documentation

- [User Guide](https://github.com/EliLillyCo/.github/blob/main/workflow-templates/forcedx/README.md)
- [Main Confluence Page](https://dot-confluence.lilly.com/display/TOOLS/Salesforce+-+ForceDX)
- [Administrator Guide](https://dot-confluence.lilly.com/display/TOOLS/Salesforce+-+ForceDX+Actions+Administrator+Guide)
- [Architecture Documentation](https://dot-confluence.lilly.com/display/TOOLS/Salesforce+-+ForceDX+Actions+Architecture)

### Added

- Added API routes for verifying the approval of Github Actions workflow files
- Added API route for checking Service Now change request status
- Added API routes for triggering deployments from Github Actions
- Added container image for running `sfdx` CLI and streaming logs back to Github Actions
- Added API route for health check
- Added UI for viewing and managing data
- Added support for multiple Salesforce accounts/environments
- Added script to load database from Jenkins pipeline XML files

### Changed

- Changed route paths to better follow REST conventions
- Converted code to TypeScript
- Upgraded Swagger (OpenAPI 2) API spec to OpenAPI 3.0.3
- Changed testing framework from Mocha to Jest to match cirr-forcedx-app and other Lilly repositories

### Security

- Updated dependencies

[1.0.0]: https://github.com/EliLillyCo/cirr-forcedx-app/releases/tag/v1.0.0
