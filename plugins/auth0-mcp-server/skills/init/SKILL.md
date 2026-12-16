---
name: init
description: Authenticate the Auth0 MCP server with an Auth0 tenant. One-time setup that opens the browser for the Auth0 device login.
disable-model-invocation: true
---

# Authenticate the Auth0 MCP server

1. Ask the user which Auth0 Management API scopes to grant, and wait for the answer:
   - Read-only (recommended): `read:*`
   - A specific comma-separated list, for example `read:clients,update:clients`
   - Full access: `*`. Use this only if the user explicitly asks for it. Warn them that it allows creating, changing and deleting tenant resources.

2. If the user says they use Private Cloud with client credentials, don't run anything. A client secret must not be pasted into this conversation. Tell them to run this in their own terminal, then skip to step 6. Warn them that the secret is saved in their shell history, so they should remove it from the history afterwards.

   ```bash
   npx -y @auth0/auth0-mcp-server@0.1.0-beta.19 init --auth-only --auth0-domain <domain> --auth0-client-id <client-id> --auth0-client-secret <client-secret>
   ```

3. Run this command in the background, replacing `<scopes>` with the answer from step 1. It can wait up to 15 minutes for the user to finish logging in:

   ```bash
   npx -y @auth0/auth0-mcp-server@0.1.0-beta.19 init --auth-only --no-interaction --scopes "<scopes>"
   ```

4. Show the user the device code from the command output. The command opens the browser by itself and doesn't wait for Enter, even though its output mentions pressing Enter. Tell the user to confirm the code in the browser window, then pick their tenant. If no browser opens (for example over SSH), tell them to open https://auth0.auth0.com/activate and enter the code there.

5. Wait for the command to finish. If it exits with an error, show the error, tell the user that the login didn't complete, and stop. Don't run the session check, because it can still report an older session as valid.

6. Run this to confirm the session:

   ```bash
   npx -y @auth0/auth0-mcp-server@0.1.0-beta.19 session
   ```

7. If the session is valid, tell the user to run `/mcp` and reconnect the `auth0` server. If it isn't, show the error and suggest running `/auth0-mcp-server:init` again.
