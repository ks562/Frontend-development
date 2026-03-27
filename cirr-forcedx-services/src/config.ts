import bytes from 'bytes';
import * as Joi from 'joi';

import { rootLogger } from './helpers/logger';

const logger = rootLogger.child({ module: 'config' });

interface ExtendedJoi extends Joi.Root {
  byteCount(): Joi.NumberSchema;
  csvArray(): Joi.ArraySchema;
}

let joi: ExtendedJoi = Joi.extend((baseJoi) => ({
  type: 'byteCount',
  base: baseJoi.number(),
  messages: {
    'byteCount.invalid': '{{#label}} is not a valid byte count',
  },
  coerce(value: any, helpers: Joi.CustomHelpers<any>): Joi.CoerceResult {
    const parsedValue = bytes(value);
    if (parsedValue === null) {
      return {
        value,
        errors: [helpers.error('byteCount.invalid')],
      };
    }
    return { value: parsedValue };
  },
}));

joi = joi.extend((baseJoi) => ({
  type: 'csvArray',
  base: baseJoi.array(),
  coerce(value: any): Joi.CoerceResult {
    return { value: value.toString().split(',') };
  },
}));

export type Config = {
  nodeEnv: string;
  awsEnv?: 'dev' | 'qa' | 'prod';
  logLevel: string;
  serviceName: string;
  domainName: string;
  port: number;
  cookieSecret: string;
  azureAd: {
    clientId: string;
    clientSecret: string;
    scopes: string;
    tenant: string;
  };
  database: {
    url: string;
  };
  storage: {
    appCodeBucket: string;
    maxUploadBytes: number;
  };
  github: {
    org: string;
    token: string;
    webhookSecret: string;
    workflowPath: string;
  };
  serviceNow: {
    baseUrl: string;
    username: string;
    password: string;
  };
  appDeployer: {
    clusterArn: string;
    taskDefinitionArn: string;
    securityGroups: string[];
    subnets: string[];
  };
};

const configSchema = joi.object({
  nodeEnv: joi.string().valid('development', 'production').default('production').label('NODE_ENV'),
  awsEnv: joi.string().valid('dev', 'qa', 'prod').label('AWS_ENV'),
  logLevel: joi
    .string()
    .lowercase()
    .valid('fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent')
    .default('info')
    .label('LOG_LEVEL'),
  serviceName: joi.string().default('cirr-forcedx-services').label('SERVICE_NAME'),
  domainName: joi.string().default('localhost:3000').label('DOMAIN_NAME'),
  port: joi.number().port().default(3000).label('PORT'),
  cookieSecret: joi.string().min(32).required().label('COOKIE_SECRET'),
  azureAd: joi.object({
    clientId: joi.string().required().label('AZURE_AD_CLIENT_ID'),
    clientSecret: joi.string().required().label('AZURE_AD_CLIENT_SECRET'),
    scopes: joi.string().default('openid').label('AZURE_AD_SCOPES'),
    tenant: joi.string().default('18a59a81-eea8-4c30-948a-d8824cdc2580').label('AZURE_AD_TENANT'),
  }),
  database: joi.object({
    url: joi.string().required().label('DATABASE_URL'),
  }),
  storage: joi.object({
    appCodeBucket: joi.string().required().label('APP_CODE_BUCKET'),
    maxUploadBytes: joi.byteCount().default(bytes('10MB')).label('MAX_UPLOAD_SIZE'),
  }),
  github: joi.object({
    org: joi.string().default('EliLillyCo').label('GITHUB_ORG'),
    token: joi.string().required().label('GITHUB_TOKEN'),
    webhookSecret: joi.string().min(16).required().label('GITHUB_WEBHOOK_SECRET'),
    workflowPath: joi.string().required().label('GITHUB_ACTIONS_WORKFLOW_PATH'),
  }),
  serviceNow: joi.object({
    baseUrl: joi.string().required().label('SERVICENOW_BASE_URL'),
    username: joi.string().required().label('SERVICENOW_USERNAME'),
    password: joi.string().required().label('SERVICENOW_PASSWORD'),
  }),
  appDeployer: joi.object({
    clusterArn: joi.string().required().label('APP_DEPLOYER_CLUSTER_ARN'),
    taskDefinitionArn: joi.string().required().label('APP_DEPLOYER_TASK_DEFINITION_ARN'),
    securityGroups: joi
      .csvArray()
      .items(joi.string())
      .required()
      .label('APP_DEPLOYER_SECURITY_GROUPS'),
    subnets: joi.csvArray().items(joi.string()).required().label('APP_DEPLOYER_SUBNETS'),
  }),
});

export default function loadConfig(): Config {
  const { value, error } = configSchema.validate(
    {
      nodeEnv: process.env.NODE_ENV,
      awsEnv: process.env.AWS_ENV,
      logLevel: process.env.LOG_LEVEL,
      serviceName: process.env.SERVICE_NAME,
      domainName: process.env.DOMAIN_NAME,
      port: process.env.PORT,
      cookieSecret: process.env.COOKIE_SECRET,
      azureAd: {
        clientId: process.env.AZURE_AD_CLIENT_ID,
        clientSecret: process.env.AZURE_AD_CLIENT_SECRET,
        scopes: process.env.AZURE_AD_SCOPES,
        tenant: process.env.AZURE_AD_TENANT,
      },
      database: {
        url: process.env.DATABASE_URL,
      },
      storage: {
        appCodeBucket: process.env.APP_CODE_BUCKET,
        maxUploadBytes: process.env.MAX_UPLOAD_SIZE,
      },
      github: {
        org: process.env.GITHUB_ORG,
        token: process.env.GITHUB_TOKEN,
        webhookSecret: process.env.GITHUB_WEBHOOK_SECRET,
        workflowPath: process.env.GITHUB_ACTIONS_WORKFLOW_PATH,
      },
      serviceNow: {
        baseUrl: process.env.SERVICENOW_BASE_URL,
        username: process.env.SERVICENOW_USERNAME,
        password: process.env.SERVICENOW_PASSWORD,
      },
      appDeployer: {
        clusterArn: process.env.APP_DEPLOYER_CLUSTER_ARN,
        taskDefinitionArn: process.env.APP_DEPLOYER_TASK_DEFINITION_ARN,
        securityGroups: process.env.APP_DEPLOYER_SECURITY_GROUPS,
        subnets: process.env.APP_DEPLOYER_SUBNETS,
      },
    },
    {
      abortEarly: false,
      stripUnknown: true,
    }
  );

  if (error) {
    const errors = error.details.map((info) => ({
      variable: info.context?.label || info.path.join('.'),
      message: info.message,
    }));
    logger.error({ errors }, 'Invalid configuration please check environment variables');
    process.exit(1);
  }

  return value;
}
