# EDAT Modules telemetry tool

## Introduction

Lilly's Inventory Management System (IMS) is a software product built for collating Lilly's Workfodata with Lilly's AWS Organisation to provide metrics & statistics which Lilly's IDS community can pull autonomously self-service. Using the HTTP API to retrieve IMS data, this SPA provides information in the form of tables and charts which can be downloaded as Excel(.csv) spreadsheets.

## Prerequisites

A basic understanding of TypeScript and VueJS is necessary for contributing to the SPA.

### Git

This SPA was build using git v2.20.1.

### Node.js and npm

This SPA was built using node v14.16.0 and npm v6.14.5.

## Installation

You will first need a copy of the `.env` file. Although this is a SPA, at build time, enviroment variables are built into the application. This enables a separation of concern between environments. Log an issue on this repository asking for a copy of the `.env`. One will be sent to you via MyTransfer when the issue is picked up. Or simply ask a fellow developer to send you one.

The below table shows what values are required for development.

| Environment Variable | Required? | Default Value |
| -------------------- | --------- | ------------- |
| `AZURE_CLIENT_ID`    | **Yes**   | None          |
| `ENVIRONMENT`        | **Yes**   | DEV           |
| `API_URL`            | **Yes**   | None          |

## Build Setup

```bash
# install dependencies
$ npm install

# serve with hot reload at localhost:3000
$ npm run dev

# build for production and launch server
$ npm run build
$ npm run start

# generate static project
$ npm run generate
```

For detailed explanation on how things work, check out [Nuxt.js docs](https://nuxtjs.org).

## Vue Syntax Highlighting

[Vetur Plugin VS Code](https://marketplace.visualstudio.com/items?itemName=octref.vetur)

---

## About this starter

This repository gives the developer a jumping off point to create an IMS specific webapp. It has everything needed to deploy to AWS(except for a few things metioned below), as well as some starter code to show how one might fetch and display data. You may use the section above as a baseline for your README.md and delete this section once it is not needed.

## Getting started

### **AZURE_CLIENT_ID:**

In order to get your `AZURE_CLIENT_ID` variable you must request a Federation Connection. Follow the instructions and set the variable to the Client ID that the service team sends you. This Client ID is unique to the Azure app and will need URLs added to a whitelist. Here are the instructions:

[Service Now - Federation Connection ](https://lilly.service-now.com/ess/view_content_search.do?v=1&uri=com.glideapp.servicecatalog_cat_item_view.do%3Fv%3D1%26sysparm_id%3De2c504b00fbbf10028ed6509b1050e22%26sysparm_link_parent%3D47932b7135e7340014379b119de070df%26sysparm_catalog%3De0d08b13c3330100c8b837659bba8fb4&sysparm_document_key=sc_cat_item,e2c504b00fbbf10028ed6509b1050e22)

_NOTE: If you wish to bypass using authentication for the time being, you can always remove the auth middleware from your nuxt.config.js_:

```
  router: {
    middleware: [
     // "auth",
      "api",
    ],
  },
```

### **AWS Deployment:**

When you deploy this application to AWS, the `post-deploy-buildspec.yml` will tell AWS CodeBuild where to get your environment variables. Go to the Parameter Store in your AWS environment and add a prefix path that is descriptive of your project.

./post-deploy-buildspec.yml:

```
env:
  parameter-store:
    API_URL: "/edat-modules-telemetry-tool/api-url"
    AZURE_CLIENT_ID: "/edat-modules-telemetry-tool/azure-client-id"
```

You will also need to procure a URL in order for the CloudFormation Template to create a certificate and a Route53 record. In the `params.{env}.json` file, you will need to add that URL to the `ApplicationDomain` param. Otherwise, your pipeline will still deploy but you will get an error when it attempts to create the record. The URL must also be unique to the AWS Environment.

Example:

```
`"ApplicationDomain": "modulestelemetry.{env}.ims.edat.lilly.com"`
```

_NOTE: If you wish to bypass using a URL and just use the CloudFront URL that is generated, you can always remove all the resources relating to the URL in the `./template.yml` file._

### **Fetching Data:**

This starter utilizes Vuex as a state management tool. There is an example of how to fetch data in the `./src/store/content.content.ts` file. If you wish to test this action, check out the `./src/pages/index.vue` file, add an `API_URL` and uncomment the `this.fetchData()` function.

```
  mounted() {
    this.fetchData({path: "/endpoint"});
  },
```
