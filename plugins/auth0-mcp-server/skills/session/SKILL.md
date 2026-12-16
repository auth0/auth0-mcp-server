---
name: session
description: Check whether the Auth0 MCP server has a valid session, and show which tenant it is connected to and when the token expires.
---

# Check the Auth0 MCP server session

Run:

```bash
npx -y @auth0/auth0-mcp-server@0.1.0-beta.19 session
```

Summarize the result: the tenant domain and the token expiry. If there is no session or the token has expired, suggest running `/auth0-mcp-server:init`.
