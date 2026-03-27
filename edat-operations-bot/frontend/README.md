# EDAT Operations Bot Management Console

This folder contains the UI for the EDAT Operations Bot management console.

## Application Info

- Team: EDAT
- Information Classification: Yellow
- Language: TypeScript
- Framework: React (and [Create React App](https://github.com/facebook/create-react-app))
- ServiceNow CI: CI00000019034153

## Documentation Links

- [EDAT Ops - Automation](https://dot-confluence.lilly.com/display/TOOLS/EDAT+Ops+-+Automations) in Confluence

## Scripts

- `npm start` - Run the app in development mode
- `npm test` - Run unit tests
- `npm run build`: Build the app and output the files to the `build` folder.
- `npm run lint` - Run code linting
- `npm run format` - Format code using prettier
- `npm run format:check` - Check code format using prettier

Runs the app in the development mode.
Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

The page will reload if you make edits.
You will also see any lint errors in the console.

## Configuration

Environment specific values can be configured via environment variables.
These variables are read at build time and embedded in the JavaScript bundle.
**Do not use frontend environment variables for secret values.**

Create React App requires all environment variables to start with `REACT_APP_` in order to avoid accidental exposure.

| Environment Variable | Description |
|----------------------|-------------|
| `REACT_APP_API_BASE_URL` | Base URL for backend API (default: `https://localhost:3000`) |
| `REACT_APP_AZURE_AD_CLIENT_ID` | Microsoft OpenID Connect (OIDC) client ID |
| `REACT_APP_AZURE_AD_TENANT` | Microsoft authentication tenant ID (default: `18a59a81-eea8-4c30-948a-d8824cdc2580`) |
| `REACT_APP_AZURE_AD_SCOPES` | Microsoft OIDC scopes (default: `openid email profile api://39b64b04-e385-4232-a4e2-604367e2d849/.default`) |

## Development

### Setup

1. Follow general setup instructions from root level `README.md`
2. Change to the `frontend` folder
3. Run `npm install`
4. Set the following environment variables:
    - `PORT`: 3001
    - `HTTPS`: true
    - `SSL_CRT_FILE`: ../.private/local-dev-cert.pem
    - `SSL_KEY_FILE`: ../.private/local-dev-key.pem
    - Required environment variables from the configuration section above
4. Run `npm start` to run in development mode
