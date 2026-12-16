---
name: logout
description: Log out of the Auth0 MCP server and remove its credentials from the system keychain.
disable-model-invocation: true
---

# Log out of the Auth0 MCP server

Run:

```bash
npx -y @auth0/auth0-mcp-server@0.1.0-beta.19 logout
```

Tell the user the result. After logging out, the `auth0` server can't start again until they run `/auth0-mcp-server:init`.
