# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0](https://github.com/EliLillyCo/edat-operations-bot/compare/v1.0.0...v1.0.1) - 2022-10-31

### Added
- Added Slack app commands for submitting the EDAT Consulting Request RITM from Slack
- Added Configuration option to set a default assignment group to a Slack channel
- Added Configuration option to set a default assignment group to an EDAT platform

### Updated
- Updated management console UI to use react-query for easier integration with backend API

## [1.0.1](https://github.com/EliLillyCo/edat-operations-bot/compare/v1.0.0...v1.0.1) - 2022-09-29

### Added

- Added a long description field and a reminder about screenshot and log attachments to the incident modal.
- Added a library of BlockKit components to make creating and updating modals easier.

### Changed

- Include environment name in the Slack slash commands in dev and QA.
- The initial short description for the incident message shortcut is now the message content.
- The ServiceNow API client was extracted into a separate package ([@elilillyco/servicenow-client](https://github.com/EliLillyCo/servicenow-client))

## [1.0.0](https://github.com/EliLillyCo/edat-operations-bot/releases/tag/v1.0.0) - 2022-09-15

### Design Documentation

- [Main Confluence Page](https://dot-confluence.lilly.com/display/TOOLS/EDAT+Ops+-+Automations)

### Added

- Slack app for submitting ServiceNow INCs to EDAT
