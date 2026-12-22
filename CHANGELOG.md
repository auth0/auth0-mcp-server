# Change Log

## [v0.1.0-beta.20](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.20) (2026-12-22)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.19...v0.1.0-beta.20)

**Upgrade notes**
- Windows and Linux: run `npx @auth0/auth0-mcp-server init --auth-only` once to log in again. Private Cloud: also pass `--auth0-domain`, `--auth0-client-id` and `--auth0-client-secret`
- macOS: no action needed

**Added**
- Add `init --auth-only` to log in without changing the client configuration [\#238](https://github.com/auth0/auth0-mcp-server/pull/238) ([arpit-jn](https://github.com/arpit-jn))
- Add Devin (CLI and Desktop) client: `init --client devin` [\#233](https://github.com/auth0/auth0-mcp-server/pull/233) ([jtemporal](https://github.com/jtemporal))

**Changed**
- Replace deprecated `@github/keytar` with `@napi-rs/keyring`. Windows and Linux: log in again (see upgrade notes) [\#237](https://github.com/auth0/auth0-mcp-server/pull/237) ([arpit-jn](https://github.com/arpit-jn))
- Rename to "Self-Hosted Auth0 MCP Server" in docs and package metadata [\#232](https://github.com/auth0/auth0-mcp-server/pull/232) ([jtemporal](https://github.com/jtemporal))

**Security**
- Mask resource server `signing_secret` in tool responses [\#217](https://github.com/auth0/auth0-mcp-server/pull/217) ([ThomasWunderlich](https://github.com/ThomasWunderlich))

## [v0.1.0-beta.19](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.19) (2026-08-13)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.18...v0.1.0-beta.19)

**Fixed**
- fix(forms): add style sub-schema with css-only constraint, add name length bounds [\#200](https://github.com/auth0/auth0-mcp-server/pull/200) ([AkxenTech](https://github.com/AkxenTech))
- fix(actions): align trigger enum to OAS, update runtime guidance, add code to required [\#199](https://github.com/auth0/auth0-mcp-server/pull/199) ([AkxenTech](https://github.com/AkxenTech))
- fix(applications): add grant_types guidance, jwt_configuration alg enum, refresh_token sub-schema [\#198](https://github.com/auth0/auth0-mcp-server/pull/198) ([AkxenTech](https://github.com/AkxenTech))
- fix(logs): add valid field names and examples to q parameter description [\#197](https://github.com/auth0/auth0-mcp-server/pull/197) ([AkxenTech](https://github.com/AkxenTech))

## [v0.1.0-beta.18](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.18) (2026-08-06)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.17...v0.1.0-beta.18)

**Added**
- feat(quickstarts): add javascript, express, python, and android onboarding support [DXAA-676] [\#201](https://github.com/auth0/auth0-mcp-server/pull/201) ([GilbertLS](https://github.com/GilbertLS))

**Changed**
- updating cli output for device confirmation explanation [\#195](https://github.com/auth0/auth0-mcp-server/pull/195) ([wdaimee](https://github.com/wdaimee))

## [v0.1.0-beta.17](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.17) (2026-07-21)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.16...v0.1.0-beta.17)

**Added**
- [DXAA-651] ProdSec updates to onboarding tool [\#179](https://github.com/auth0/auth0-mcp-server/pull/179) ([mchang16-auth](https://github.com/mchang16-auth))

**Security**
- fix(security): run npm i with --ignore-scripts [\#143](https://github.com/auth0/auth0-mcp-server/pull/143) ([jcchavezs](https://github.com/jcchavezs))
- security: sandbox credential writes and fail-closed tool allowlist [\#192](https://github.com/auth0/auth0-mcp-server/pull/192) ([kushalshit27](https://github.com/kushalshit27))

## [v0.1.0-beta.16](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.16) (2026-06-29)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.15...v0.1.0-beta.16)

**Added**
- Add Heap Tracking for Onboarding Tool [\#182](https://github.com/auth0/auth0-mcp-server/pull/182) ([wdaimee](https://github.com/wdaimee))

**Changed**
- docs: add onboarding tools to README [\#183](https://github.com/auth0/auth0-mcp-server/pull/183) ([wdaimee](https://github.com/wdaimee))

## [v0.1.0-beta.15](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.15) (2026-06-16)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.14...v0.1.0-beta.15)

**Added**
- feat: add auth0_onboarding tool (DXAA-430) [\#174](https://github.com/auth0/auth0-mcp-server/pull/174) ([GilbertLS](https://github.com/GilbertLS))
- feat: add auth0_get_quickstart_guide tool (DXAA-555) [\#173](https://github.com/auth0/auth0-mcp-server/pull/173) ([GilbertLS](https://github.com/GilbertLS))

**Fixed**
- Fix: Undocumented Parameters Hardening [\#175](https://github.com/auth0/auth0-mcp-server/pull/175) ([wdaimee](https://github.com/wdaimee))

## [v0.1.0-beta.14](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.14) (2026-06-10)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.13...v0.1.0-beta.14)

**Added**
- feat: add Claude Code as a supported MCP client [\#172](https://github.com/auth0/auth0-mcp-server/pull/172) ([GilbertLS](https://github.com/GilbertLS))

**Changed**
- Enhance auth0_save_credentials_to_file with framework aware credential writing [\#170](https://github.com/auth0/auth0-mcp-server/pull/170) ([wdaimee](https://github.com/wdaimee))
- Feat/dxaa 596 set skip non verifiable uri confirmation prompt [\#162](https://github.com/auth0/auth0-mcp-server/pull/162) ([wdaimee](https://github.com/wdaimee))

**Fixed**
- [codex] Fix startup logging notification [\#163](https://github.com/auth0/auth0-mcp-server/pull/163) ([a1sats](https://github.com/a1sats))

**Security**
- chore(security): uses pinned versions of actions [\#176](https://github.com/auth0/auth0-mcp-server/pull/176) ([jcchavezs](https://github.com/jcchavezs))

## [v0.1.0-beta.13](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.13) (2026-05-21)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.12...v0.1.0-beta.13)

**Added**
- add scripts for smithery deployment [\#164](https://github.com/auth0/auth0-mcp-server/pull/164) ([deepu105](https://github.com/deepu105))
- feat: support  MCP bundle packaging(mcpb) for Smithery [\#157](https://github.com/auth0/auth0-mcp-server/pull/157) ([kushalshit27](https://github.com/kushalshit27))

**Fixed**
- fix: update keytar dependency [\#144](https://github.com/auth0/auth0-mcp-server/pull/144) ([kushalshit27](https://github.com/kushalshit27))

## [v0.1.0-beta.12](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.12) (2026-05-05)

**Added**
- feat: auto-set token_endpoint_auth_method for created applications [\#153](https://github.com/auth0/auth0-mcp-server/pull/153) ([GilbertLS](https://github.com/GilbertLS))
- feat: additional headers, consistent tool responses, and SDK improvements [\#154](https://github.com/auth0/auth0-mcp-server/pull/154) ([kushalshit27](https://github.com/kushalshit27))
- Set oidc conformant to true and jwt algorithm type to RS256 for auth0_create_application tool [\#158](https://github.com/auth0/auth0-mcp-server/pull/158) ([wdaimee](https://github.com/wdaimee))

## [v0.1.0-beta.11](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.11) (2026-04-13)

**Added**
- feat: support MCP server mode with export tools [\#145](https://github.com/auth0/auth0-mcp-server/pull/145) ([kushalshit27](https://github.com/kushalshit27))

## [v0.1.0-beta.10](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.10) (2026-03-26)

**Added**
- feat: add mcpName field [\#125](https://github.com/auth0/auth0-mcp-server/pull/125) ([kushalshit27](https://github.com/kushalshit27))

**Security**
- chore(package): update dependencies [\#126](https://github.com/auth0/auth0-mcp-server/pull/126) ([kushalshit27](https://github.com/kushalshit27))
- fix(deps): upgrade hono to resolve critical/high severity vulnerabilities  [\#112](https://github.com/auth0/auth0-mcp-server/pull/112) ([arpit-jn](https://github.com/arpit-jn))

## [v0.1.0-beta.9](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.9) (2026-03-10)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.8...v0.1.0-beta.9)

**Added**
- feat: add applications grant creation tool [\#91](https://github.com/auth0/auth0-mcp-server/pull/91) ([wdaimee](https://github.com/wdaimee))

**Security**
- feat: mask sensitive credentials in MCP responses and optionally save to .env [\#94](https://github.com/auth0/auth0-mcp-server/pull/94) ([brth31](https://github.com/brth31))

## [v0.1.0-beta.8](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.8) (2026-02-04)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.7...v0.1.0-beta.8)

**Added**
- Add Gemmini CLI support [\#73](https://github.com/auth0/auth0-mcp-server/pull/73) ([Sambego](https://github.com/Sambego))

## [v0.1.0-beta.7](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.7) (2025-09-08)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.6...v0.1.0-beta.7)

**Fixed**
- fix: update authorization_details schema to JSON Schema Draft 2020-12 compliance [\#67](https://github.com/auth0/auth0-mcp-server/pull/67) ([gyaneshgouraw-okta](https://github.com/gyaneshgouraw-okta))

## [v0.1.0-beta.6](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.6) (2025-09-05)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.5...v0.1.0-beta.6)

**Fixed**
- Fix npm publish tag logic for beta versions [\#65](https://github.com/auth0/auth0-mcp-server/pull/65) ([gyaneshgouraw-okta](https://github.com/gyaneshgouraw-okta))

## [v0.1.0-beta.5](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.5) (2025-09-05)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.4...v0.1.0-beta.5)

**Added**
- VS Code Improvements [\#63](https://github.com/auth0/auth0-mcp-server/pull/63) ([jtemporal](https://github.com/jtemporal))

## [v0.1.0-beta.4](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.4) (2025-09-03)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.3...v0.1.0-beta.4)

**Added**
- Cursor button [\#51](https://github.com/auth0/auth0-mcp-server/pull/51) ([brth31](https://github.com/brth31))
- feat: authentication flow for Private Cloud [\#55](https://github.com/auth0/auth0-mcp-server/pull/55) ([kushalshit27](https://github.com/kushalshit27))

**Fixed**
- fix: vs-code validate tool error for resource_serve [\#46](https://github.com/auth0/auth0-mcp-server/pull/46) ([kushalshit27](https://github.com/kushalshit27))

## [v0.1.0-beta.3](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.3) (2025-08-26)
[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.2...v0.1.0-beta.3)

**Added**
- Add to Cursor button [\#50](https://github.com/auth0/auth0-mcp-server/pull/50) ([brth31](https://github.com/brth31))
- docs: add DeepWiki badge to README.md [\#39](https://github.com/auth0/auth0-mcp-server/pull/39) ([btiernay](https://github.com/btiernay))
- docs: add security scanning section to README [\#40](https://github.com/auth0/auth0-mcp-server/pull/40) ([btiernay](https://github.com/btiernay))
- feat: update to 2025-03-26 schema and add support for annotations [\#26](https://github.com/auth0/auth0-mcp-server/pull/26) ([dennishenry](https://github.com/dennishenry))

**Fixed**
- fix: add item type definition for authorization_details in resource server tools [\#60](https://github.com/auth0/auth0-mcp-server/pull/60) ([gyaneshgouraw-okta](https://github.com/gyaneshgouraw-okta))

**Security**
- chore: validate token expiration to prevent using expired credent… [\#36](https://github.com/auth0/auth0-mcp-server/pull/36) ([btiernay](https://github.com/btiernay))
- feat: improve auth token validation for run command [\#29](https://github.com/auth0/auth0-mcp-server/pull/29) ([btiernay](https://github.com/btiernay))
- feat: add read-only CLI flag to restrict tool access [\#22](https://github.com/auth0/auth0-mcp-server/pull/22) ([btiernay](https://github.com/btiernay))

## [v0.1.0-beta.2](https://github.com/auth0/auth0-mcp-server/tree/v0.1.0-beta.2) (2025-04-24)

[Full Changelog](https://github.com/auth0/auth0-mcp-server/compare/v0.1.0-beta.1...v0.1.0-beta.2)

**Added**

- feat: add Anonymized analytics for mcp server [\#19](https://github.com/auth0/auth0-mcp-server/pull/19) ([kushalshit27](https://github.com/kushalshit27))
- feat: implement tool filtering with required --tools parameter [\#15](https://github.com/auth0/auth0-mcp-server/pull/15) ([btiernay](https://github.com/btiernay))

**Changed**

- refactor: package info management for consistency [\#20](https://github.com/auth0/auth0-mcp-server/pull/20) ([btiernay](https://github.com/btiernay))
- chore: update local setup details view [\#2](https://github.com/auth0/auth0-mcp-server/pull/2) ([kushalshit27](https://github.com/kushalshit27))
- feat: integrate commander.js for command processing [\#3](https://github.com/auth0/auth0-mcp-server/pull/3) ([btiernay](https://github.com/btiernay))

**Fixed**

- fix: update NPM downloads badge in README [\#18](https://github.com/auth0/auth0-mcp-server/pull/18) ([kushalshit27](https://github.com/kushalshit27))
- Fixed links in readme [\#14](https://github.com/auth0/auth0-mcp-server/pull/14) ([brth31](https://github.com/brth31))

## [v0.1.0-beta.1](https://github.com/auth0/auth0-mcp-server/tree/v0.0.1-beta.0) (2025-04-15)

### Added

- Beta release of Auth0 MCP Server
- MCP server implementation for Auth0 management operations
- Support for Claude Desktop and other MCP clients integration
- Auth0 management operations through natural language
- Device authorization flow for secure authentication
- Tools for managing applications, resource servers, actions, logs, and forms
