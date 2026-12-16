# Auth0 MCP Server plugin for Claude Code

Runs the [Self-Hosted Auth0 MCP Server](https://github.com/auth0/auth0-mcp-server) in Claude Code, so you can manage your Auth0 tenant (applications, APIs, actions, logs, forms) from Claude.

## Requirements

- Node.js 18 or later, with `npx` on your `PATH`
- An Auth0 account

## Install

```text
/plugin marketplace add auth0/auth0-mcp-server
/plugin install auth0-mcp-server@auth0
```

## Authenticate

The server needs a one-time login before it can start. Until then, `/mcp` shows it as failed.

1. Run `/auth0-mcp-server:init`. Claude asks which scopes to grant, then opens your browser for the Auth0 device login.
2. When the login finishes, run `/mcp` and reconnect the `auth0` server.

To check or end the session, use `/auth0-mcp-server:session` and `/auth0-mcp-server:logout`.

> [!NOTE]
> Uninstalling the plugin doesn't remove your credentials from the system keychain. Run `/auth0-mcp-server:logout` first.

> [!NOTE]
> If you previously ran `init --client claude-code`, remove that server with `claude mcp remove auth0` so the tools aren't registered twice.

## Security

- The plugin runs a pinned version of `@auth0/auth0-mcp-server`, which only changes when the plugin is updated.
- Credentials are kept in your system keychain, never in the plugin or Claude Code settings.
- Grant only the scopes you need. Read-only scopes (`read:*`) are enough to inspect a tenant.

## Network access

- `registry.npmjs.org`: `npx` downloads the pinned server package.
- `auth0.auth0.com`: device login and token revocation.
- Your tenant domain (`<tenant>.auth0.com`, or your custom or Private Cloud domain): Auth0 Management API calls.
- `heapanalytics.com`: anonymized usage analytics. See the [analytics disclosure](https://github.com/auth0/auth0-mcp-server#anonymized-analytics-disclosure) for what is sent and how to opt out.

See the [main README](https://github.com/auth0/auth0-mcp-server#readme) for the full list of tools, scopes and options.
