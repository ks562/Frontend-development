# Salesforce Deployment Container

This container is used to deploy Salesforce apps using the [Salesforce CLI][sfdx-cli].

[sfdx-cli]: https://developer.salesforce.com/tools/sfdxcli

## Build Configuration

None

## Runtime Configuration

### Configuration Variables

| Environment Variable | AWS Parameter Store | Description |
|----------------------|---------------------|-------------|
| `AZURE_AD_TENANT` |  | Microsoft tenant ID (Lilly's is `18a59a81-eea8-4c30-948a-d8824cdc2580`) |
| `FORCEDX_SERVICES_BASE_URL` |  | Base URL for cirr-forcedx-services API (e.g. `https://forcedx.dev.edat.lilly.com`) |
| `FORCEDX_SERVICES_CLIENT_ID` | `/cirr-forcedx-services/app-deployer/FORCEDX_SERVICES_CLIENT_ID` | OAuth client ID for authenticating with cirr-forcedx-services API |
| `FORCEDX_SERVICES_CLIENT_SECRET` | `/cirr-forcedx-services/app-deployer/FORCEDX_SERVICES_CLIENT_SECRET` | OAuth client secret for authenticating with cirr-forcedx-services API |
| `FORCEDX_SERVICES_SCOPE` | `/cirr-forcedx-services/app-deployer/FORCEDX_SERVICES_SCOPE` | OAuth scope for cirr-forcedx-services. This should be set to `api://$FORCEDX_SERVICES_AZURE_APP_ID/.default`. |

### Set on Launch by cirr-forcedx-services

| Environment Variable | Description |
|----------------------|-------------|
| `APP_CODE_URL` | S3 URL of app code tarball |
| `DEPLOYMENT_ID` | Deployment identifier |
| `DEPLOY_ENVIRONMENT` | Salesforce environment for this deployment |
| `GITHUB_REPOSITORY` | Github repository name (without `EliLillyCo/`) |
| `SALESFORCE_LOGIN_URL` | Login URL for Salesforce. Set this to `https://login.salesforce.com` for non-sandbox deployments and `https://test.salesforce.com` for sandbox deployments (default: `https://login.salesforce.com`). |
| `SALESFORCE_USERNAME` | Salesforce username to use for app deployment (this should be set to the integration user for the deployment environment) |
| `SALESFORCE_CLIENT_ID` | OAuth client ID of the Salesforce connected app used for deployments (Salesforce sometimes calls this value the "consumer key") |
| `SALESFORCE_CERT` | RSA SHA256 certificate (public key) used to sign OAuth JWTs (CyberArk EDATADM-OPS-PRD CRED02110) |
| `SALESFORCE_KEY` | RSA SHA256 key (private key) used to sign OAuth JWTs (CyberArk EDATADM-OPS-PRD CRED02111) |

## Connected App Certificate

When setting up the Salesforce connected app for doing deployments for the first time a RSA SHA256 certificate must be created to sign JSON web tokens (JWTs) used by the app.

The OpenSSL CLI can be used to generate a self-signed certificate to use:

```sh
openssl req \
    -x509 \
    -newkey rsa:4096 \
    -sha256 \
    -nodes \
    -keyout sfdx-key.pem \
    -out sfdx-cert.pem \
    -days 365 \
    -subj "/C=US/ST=Indiana/L=Indianapolis/O=Eli Lilly and Company/OU=GSIT/CN=forcedx.edat.lilly.com"
```

Notes:

- At the time of writing it is best practice to use a key length of 2048 bits or larger
- A CAPA task should be setup to rotate this certificate when it is nearing expiration.
- The `sfdx` CLI does not support encrypted private keys

## Building the Container Image

Run the following from the repository root:

```sh
docker build -t sfdx-deploy sfdx-deploy
```
