# EDAT Ops Bot Backend

This directory contains the backend code for the EDAT operations bot.

## Application Info

- Team: EDAT
- Information Classification: Yellow
- Language: TypeScript using Node.js LTS (currently 16)
- Platform: AWS ECS Fargate and Lambda
- ServiceNow CI: CI00000019034153

## Documentation Links

- [EDAT Ops - Automation](https://lilly-confluence.atlassian.net/wiki/spaces/TOOLS/pages/896020658/EDAT+Ops+-+ServiceNow+Chat+Bot) in Confluence

## Scripts

- `npm run build` - Build TypeScript
- `npm start` - Start app
- `npm run dev` - Start app in development mode with file watching
- `npm run lint` - Run code linting
- `npm run format` - Format code using prettier
- `npm run format:check` - Check code format using prettier
- `npm test` - Run unit tests

## Configuration

Environment specific values can be configured via environment variables.

### Auth

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `AZURE_AD_CLIENT_ID` | `/edat-operations-bot/AZURE_AD_CLIENT_ID` | Federation connection client identifier |
| `AZURE_AD_CLIENT_SECRET` | `/edat-operations-bot/AZURE_AD_CLIENT_SECRET` | Federation connection client secret |
| `AZURE_AD_SCOPES` |  | OpenID Connect scopes to use for logins (space separated; default `openid email profile api://39b64b04-e385-4232-a4e2-604367e2d849/.default`) |
| `AZURE_AD_TENANT` |  | Microsoft tenant ID (default: `18a59a81-eea8-4c30-948a-d8824cdc2580`) |

### Database

| Environment Variable | Description |
|----------------------|-------------|
| `DATABASE_URL` | URL for accessing Postgres database |
| `REDIS_URL` | URL for accessing Redis (Elasticache in AWS) |

### Environment

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `NODE_ENV` |  | Set to `development` for local development, otherwise set to `production`. (default: `production`) |
| `AWS_ENV` |  | Nickname of AWS environment. This is used in the UI to help distinguish between different instances. (options: `local` [default], `dev`, `qa`, or `prod`) |
| `PORT` |  | Port to listen on (default: `3000`) |
| `DOMAIN` |  | Domain name for the app, including port if it is not 443 (default: `localhost:3000`) |

### Logging

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `LOG_LEVEL` | `/edat-operations-bot/LOG_LEVEL` | Minimum log message [level][pino-levels] (default: `info`) |

[pino-levels]: https://github.com/pinojs/pino/blob/master/docs/api.md#level-string

### Microsoft Graph

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `MICROSOFT_GRAPH_CLIENT_ID` | `/edat-operations-bot/AZURE_AD_CLENT_ID` | OpenID connect (OIDC) client ID for Azure AD app registration |
| `MICROSOFT_GRAPH_CLIENT_SECRET` | `/edat-operations-bot/AZURE_AD_CLIENT_SECRET` | OpenID connect (OIDC) client secret for Azure AD app registration |
| `MICROSOFT_GRAPH_TENANT` |  | Microsoft tenant ID (default: `18a59a81-eea8-4c30-948a-d8824cdc2580`)|
| `MICROSOFT_GRAPH_SCOPES` |  | Microsoft Graph API scopes (default: `https://graph.microsoft.com/.default`) |
| `MICROSOFT_GRAPH_BASE_URL` | `/edat-operations-bot/MICROSOFT_GRAPH_BASE_URL` | Microsoft graph base URL (default: `https://graph.microsoft.com`) |

### Proxy

If you are on the Lilly network, please set your proxy environment variables.

**IMPORTANT**: Make sure `soa.lilly.com` is included in `NO_PROXY`.

| Environment Variable | Description |
|----------------------|-------------|
| `HTTP_PROXY` | Proxy for HTTP requests (set to `http://foo:bar@proxy.gtm.lilly.com:9000`) |
| `HTTPS_PROXY` | Proxy for HTTPS requests (set to `http://foo:bar@proxy.gtm.lilly.com:9000`) |
| `NO_PROXY` | Do not proxy requests to these domains (set to `localhost,127.0.0.1,.am.lilly.com,soa.lilly.com`) |

### ServiceNow

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `SERVICENOW_BASE_URL` | `/edat-operations-bot/SERVICENOW_BASE_URL` | ServiceNow API base URL (default: `https://lillyqa.service-now.com`) |
| `SERVICENOW_USERNAME` | `/edat-operations-bot/SERVICENOW_USERNAME` | ServiceNow integration account username |
| `SERVICENOW_PASSWORD` | `/edat-operations-bot/SERVICENOW_PASSWORD` | ServiceNow integration account password |
| `SERVICENOW_CLIENT_ID` | `/edat-operations-bot/SERVICENOW_CLIENT_ID` | ServiceNow API OAuth2 client ID |
| `SERVICENOW_CLIENT_SECRET` | `/edat-operations-bot/SERVICENOW_CLIENT_SECRET` | ServiceNow API OAuth2 client secret |
| `SERVICENOW_TIMEOUT` | `/edat-operations-bot/SERVICENOW_TIMEOUT` | ServiceNow API timeout in milliseconds (default: `30000`) |
| `SERVICENOW_EDAT_CONSULTING_REQUEST_ITEM_ID` | `/edat-operations-bot/SERVICENOW_EDAT_CONSULTING_REQUEST_ITEM_ID` | ServiceNow EDAT Consulting Reuqest Item ID |

### Slack

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `SLACK_APP_ID` | `/edat-operations-bot/SLACK_APP_ID` | Slack application ID for our app. |
| `SLACK_CLIENT_ID` | `/edat-operations-bot/SLACK_CLIENT_ID` | OAuth 2 client ID for our Slack app. |
| `SLACK_CLIENT_SECRET` | `/edat-operations-bot/SLACK_CLIENT_SECRET` | OAuth 2 client secret for our Slack app. |
| `SLACK_SIGNING_SECRET` | `/edat-operations-bot/SLACK_SIGNING_SECRET` | Shared secret used to sign requests from Slack to our app. |
| `SLACK_BOT_TOKEN` | `/edat-operations-bot/SLACK_BOT_TOKEN` | The Bot User OAuth token from the Slack bot setting |


### Yammer

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `YAMMER_BASE_URL` | `/edat-operations-bot/YAMMER_BASE_URL` | Yammer API base URL (default: `https://www.yammer.com`) |
| `YAMMER_ACCESS_TOKEN` | `/edat-operations-bot/YAMMER_ACCESS_TOKEN` | Yammer API access token |
| `YAMMER_TIMEOUT` | `/edat-operations-bot/YAMMER_TIMEOUT` | Yammer API timeout in milliseconds (default: `30000`) |
| `YAMMER_CLIENT_ID` | `/edat-operations-bot/YAMMER_CLIENT_ID` | OAuth 2 client ID for our Yammer app. |
| `YAMMER_CLIENT_SECRET` | `/edat-operations-bot/YAMMER_CLIENT_SECRET` | OAuth 2 client secret for our Yammer app. |


## Development

### Setup

1. Follow general setup instructions from root level `README.md`
2. Change to the `backend` folder
3. Run `npm install`
4. Run `npm run build` to build TypeScript
5. Run DB migrations (`npm run db:migrate`)
6. Run `npm run dev`
