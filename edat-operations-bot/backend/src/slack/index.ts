/* eslint-disable import/no-cycle */
/* eslint-disable no-param-reassign */
/* eslint-disable consistent-return */
import { Readable } from 'stream';
import { FastifyPluginAsync, FastifyBaseLogger } from 'fastify';
import Ajv from 'ajv';
import fastifyFormBody from '@fastify/formbody';
import { Static, Type } from '@sinclair/typebox';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';

import ServiceNow, { IncidentTicket } from '@elilillyco/servicenow-client';
import MicrosoftGraph from '../microsoftgraph';
import mrkdwn from './block-kit/mrkdwn';
import { SlackSession, SlackSessionStore } from './session';
import { checkSlackSignature } from './signature';
import { UserSafeError } from '../errors';
import { AwsEnv, SlackConfig } from '../config';
import buildIncidentModal from './modal_template/incident';
import buildRitmModal from './modal_template/ritm';
import { ChannelRepo } from '../channel';

type SlackRouteOptions = {
  slack: SlackConfig;
  serviceNow: ServiceNow;
  sessionStore: SlackSessionStore;
  microsoftGraph: MicrosoftGraph;
  catalogItemId: string;
  environment: AwsEnv;
  channelRepo: ChannelRepo;
};

const slashCommandBodySchema = Type.Object({
  team_id: Type.Optional(Type.String()),
  team_domain: Type.Optional(
    Type.String({
      default: 'elililly-sandbox',
    })
  ),
  channel_id: Type.String(),
  channel_name: Type.String(),
  command: Type.String(),
  text: Type.String(),
  response_url: Type.String(),
  trigger_id: Type.String(),
  user_id: Type.String(),
  user_name: Type.String(),
  enterprise_id: Type.Optional(Type.String()),
  api_app_id: Type.String(),
});
export type SlashCommandBody = Static<typeof slashCommandBodySchema>;

const interactiveBodySchema = Type.Object({
  payload: Type.String(),
});

export type InteractiveBody = Static<typeof interactiveBodySchema>;

const globalShortcutBodySchema = Type.Object({
  type: Type.String({
    default: 'shortcut',
  }),
  token: Type.String(),
  action_ts: Type.String(),
  team: Type.Object({}),
  user: Type.Object({}),
  is_enterprise_install: Type.Optional(Type.Boolean()),
  enterprise: Type.Optional(Type.Null()),
  callback_id: Type.String(),
  trigger_id: Type.String(),
});

export type GlobalShortcutBody = Static<typeof globalShortcutBodySchema>;

const messageShortcutBodySchema = Type.Object({
  type: Type.String({
    default: 'message_action',
  }),
  token: Type.String(),
  action_ts: Type.String(),
  team: Type.Object({}),
  user: Type.Object({
    id: Type.String(),
    name: Type.String(),
  }),
  channel: Type.Object({
    id: Type.String(),
    name: Type.String(),
  }),
  is_enterprise_install: Type.Optional(Type.Boolean()),
  enterprise: Type.Optional(Type.Null()),
  callback_id: Type.String(),
  trigger_id: Type.String(),
  response_url: Type.String(),
  message_ts: Type.String(),
  message: Type.Object({
    text: Type.String(),
  }),
});

export type MessageShortcutBody = Static<typeof messageShortcutBodySchema>;

const modalSubmissionSchema = Type.Object({
  type: Type.String(), // view_submission
  // team: Type.Optional(Type.Object({})),
  user: Type.Object({
    name: Type.String(),
  }),
  view: Type.Object({
    id: Type.String(),
    // team_id: Type.String(),
    type: Type.String(), // modal
    // title: Type.Optional(Type.Object({})),
    // submit: Type.Optional(Type.Object({})),
    // blocks: Type.Optional(Type.Array(Type.Object({}))),
    private_metadata: Type.Optional(Type.String()), // Used to store session ID
    callback_id: Type.String(),
    state: Type.Object({}),
    // hash: Type.Optional(Type.String()),
    // clear_on_close: Type.Optional(Type.Boolean()),
    // notify_on_close: Type.Optional(Type.Boolean()),
    // close: Type.Optional(Type.Null()),
    // previous_view_id: Type.Optional(Type.Null()),
    // root_view_id: Type.Optional(Type.String()),
    // app_id: Type.Optional(Type.String()),
    // external_id: Type.Optional(Type.String()),
    // app_installed_team_id: Type.Optional(Type.String()),
    // bot_id: Type.Optional(Type.String()),
  }),
  // api_app_id: Type.Optional(Type.String()),
  // token: Type.Optional(Type.String()),
  trigger_id: Type.Optional(Type.String()),
  response_urls: Type.Array(
    Type.Object({
      block_id: Type.String(),
      action_id: Type.String(),
      channel_id: Type.String(),
      response_url: Type.String(),
    })
  ),
  // is_enterprise_install: Type.Optional(Type.Boolean()),
  // enterprise: Type.Optional(Type.Null()),
});

type ModalSubmission<T> = {
  type: string; // view_submission
  user: {
    name: string;
  };
  view: {
    id: string;
    type: string; // modal
    private_metadata: string; // Used to store session ID
    callback_id: string;
    state: T;
  };
  trigger_id: string;
  response_urls: {
    block_id: string;
    action_id: string;
    channel_id: string;
    response_url: string;
  }[];
};

const incidentViewStateSchema = Type.Object({
  values: Type.Object({
    short_description: Type.Object({
      short_description: Type.Object({
        type: Type.String(),
        value: Type.String(),
      }),
    }),
    impact: Type.Object({
      impact_selection: Type.Object({
        type: Type.String(),
        selected_option: Type.Object({
          text: Type.Object({}),
          value: Type.String(),
        }),
      }),
    }),
    urgency: Type.Object({
      urgency_selection: Type.Object({
        type: Type.String(),
        selected_option: Type.Object({
          text: Type.Object({}),
          value: Type.String(),
        }),
      }),
    }),
    assignment_group: Type.Object({
      assignment_group_selection: Type.Object({
        type: Type.String(),
        selected_option: Type.Object({
          text: Type.Object({}),
          value: Type.String(),
        }),
      }),
    }),
    full_description: Type.Object({
      full_description: Type.Object({
        type: Type.String(),
        value: Type.String(),
      }),
    }),
    conversations: Type.Object({
      conversation_selection: Type.Object({
        type: Type.String({
          default: 'conversations_select',
        }),
        selected_conversation: Type.String(),
      }),
    }),
  }),
});

export type IncidentViewState = Static<typeof incidentViewStateSchema>;

const ritmViewStateSchema = Type.Object({
  values: Type.Object({
    platform_tool: Type.Object({
      platform_tool_selection: Type.Object({
        type: Type.String(),
        selected_option: Type.Object({
          text: Type.Object({}),
          value: Type.String(),
        }),
      }),
    }),
    request_type: Type.Object({
      request_type_selection: Type.Object({
        type: Type.String(),
        selected_option: Type.Object({
          text: Type.Object({}),
          value: Type.String(),
        }),
      }),
    }),
    short_description: Type.Object({
      short_description: Type.Object({
        type: Type.String(),
        value: Type.String(),
      }),
    }),
    location: Type.Object({
      location: Type.Object({
        type: Type.String(),
        value: Type.String(),
      }),
    }),
    conversations: Type.Object({
      conversation_selection: Type.Object({
        type: Type.String({
          default: 'conversations_select',
        }),
        selected_conversation: Type.String(),
      }),
    }),
  }),
});

export type RitmViewState = Static<typeof ritmViewStateSchema>;

type RITMTicket = {
  specify_tool_platform: string;
  specify_req_type: string;
  short_desc: string;
  requested_for: string;
  hp_req_id: string;
  lly_action_item: string;
  cost_center: string;
  facility_code: string;
  contact_for_order: string;
  contact_id: string;
  contact_method: string;
};

const PlatformLlyActionItemMapping: Record<string, string> = {
  'HPE ALM': 'HPE ALM',
  EverBridge: 'EverBridge',
  'Jira Software': 'Jira Software / Portfolio',
  Confluence: 'Confluence',
  ProChain: 'ProChain',
  PowerDesigner: 'PowerDesigner',
  'TFS(Team Foundation Server)': 'TFS(Team Foundation Server)',
  'Sauce Labs': 'Sauce Labs',
  'Forms Assembly': 'Forms Assembly',
  Appium: 'Appium',
  Artifactory: 'Artifactory',
  'Automation Anywhere': 'Automation Anywhere',
  Other: 'Other',
  LoadRunner: 'LoadRunner',
  'Mobile Center': 'Mobile Center',
  UFT: 'UFT',
  Selenium: 'self-service selenium',
  Github: 'Github',
  Heroku: 'Heroku',
  'Jenkins/CloudBees': 'Jenkins/CloudBees',
  LucidChart: 'LucidChart',
  RoadMunk: 'RoadMunk',
  Slack: 'Slack',
  Snyk: 'Snyk',
  'HR Chatbot': 'HR Chatbot',
  Contentful: 'Contentful',
  'AWS Tools': 'AWS Tools',
};

enum SlackResponseType {
  ephemeral = 'ephemeral',
  inChannel = 'in_channel',
}

export type SlackResponse = {
  response_type: SlackResponseType;
  text?: string;
};

interface ViewsOpenError {
  messages: string[];
}

interface ErrorResponse {
  ok: string;
  error: string;
  warning?: string;
  response_metadata: ViewsOpenError;
}

interface ViewResponseObject {
  id: string;
  team_id: string;
  type: string;
  title: object;
  submit: object;
  blocks: object[];
  private_metadata: string;
  callback_id: string;
  external_id: string;
  state: object;
  hash: string;
  clear_on_close: string;
  notify_on_close: string;
  root_view_id: string;
  app_id: string;
  bot_id: string;
}

interface ViewsOpenResponse {
  ok: string;
  view: ViewResponseObject;
}

interface MessageShortcutsResponse {
  ok: string;
  channel: string;
  ts: string;
  message: object;
}

// This response is used for slash commmands that might take longer than
// three seconds. It lets Slack know that we are going to respond using
// the `response_url`.
// const asyncSlashCommandResponse = { response_type: SlackResponseType.inChannel };

interface SlashCommand {
  command: string;
  help: string;
  handler(body: SlashCommandBody, session: SlackSession): Promise<SlackResponse>;
}

interface GlobalShortcut {
  name: string;
  handler(body: GlobalShortcutBody, session: SlackSession): Promise<void>;
}

interface MessageShortcut {
  name: string;
  handler(body: MessageShortcutBody, session: SlackSession): Promise<void>;
}

interface Modal {
  name: string;
  handler<T>(body: ModalSubmission<T>, session: SlackSession): Promise<void>;
}

function formatErrorResponse(response: AxiosResponse<ErrorResponse>): string {
  const status = response.status || 500;
  const { response_metadata: res } = response.data;
  const message = res?.messages || 'Internal Error';
  return `[HTTP ${status}] ${message}`;
}

function validatePayloadSchema(payload: object, schema: object): boolean {
  const ajv = new Ajv();
  const validate = ajv.compile(schema);

  const valid = validate(payload);
  // TODO print errors to log or return them
  // if (!valid) {
  //   throw new UserSafeError(`Invalid payload received: ${ajv.errorsText(validate.errors)}`);
  // }
  return valid;
}

export class SlackBot {
  private readonly config: SlackConfig;
  private readonly sessionStore: SlackSessionStore;
  private readonly logger: FastifyBaseLogger;
  private readonly client: AxiosInstance;

  // Registered handlers
  private commands: Record<string, SlashCommand> = {};
  private globalShortcuts: Record<string, GlobalShortcut> = {};
  private messageShortcuts: Record<string, MessageShortcut> = {};
  private modals: Record<string, Modal> = {};

  constructor(config: SlackConfig, sessionStore: SlackSessionStore, logger: FastifyBaseLogger) {
    this.config = config;
    this.sessionStore = sessionStore;
    this.logger = logger;
    this.client = axios.create({
      baseURL: 'https://slack.com/api',
      timeout: 30000,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json; charset=UTF-8',
      },
    });
  }

  registerSlashCommand(command: SlashCommand): SlackBot {
    this.commands[command.command] = command;
    return this;
  }

  async processSlashCommand(body: SlashCommandBody): Promise<SlackResponse> {
    const command = this.commands[body.command];
    if (!command) {
      return {
        response_type: SlackResponseType.ephemeral,
        text: "Sorry, I don't recognize that command",
      };
    }

    if (body.text.toLowerCase() === 'help') {
      return {
        response_type: SlackResponseType.ephemeral,
        text: command.help,
      };
    }

    const session = await this.sessionStore.newSession();
    const response = command.handler(body, session);
    await this.sessionStore.saveSession(session);
    return response;
  }

  registerGlobalShortcut(shortcut: GlobalShortcut): SlackBot {
    this.globalShortcuts[shortcut.name] = shortcut;
    return this;
  }

  async processGlobalShortcut(payload: GlobalShortcutBody): Promise<void> {
    const callbackId = payload.callback_id;

    const isGlobalShortcut = validatePayloadSchema(payload, globalShortcutBodySchema);
    if (!isGlobalShortcut) {
      this.logger.warn({ callbackId }, 'Received invalid global shortcut payload');
      this.logger.debug({ callbackId, payload }, 'Invalid global shortcut payload');
      return;
    }

    const shortcut = this.globalShortcuts[callbackId];
    if (!shortcut) {
      this.logger.warn({ callbackId }, 'Received unknown global shortcut');
      return;
    }
    this.logger.debug({ callbackId, payload }, 'Received global shortcut submission');

    try {
      const session = await this.sessionStore.newSession();
      await shortcut.handler(payload, session);
      await this.sessionStore.saveSession(session);
    } catch (err) {
      this.logger.error({ err }, 'Failed to handle global shortcut');
      // TODO direct message an error to the user
    }
  }

  registerMessageShortcut(shortcut: MessageShortcut): SlackBot {
    this.messageShortcuts[shortcut.name] = shortcut;
    return this;
  }

  async processMessageShortcut(payload: MessageShortcutBody): Promise<void> {
    const callbackId = payload.callback_id;

    const isMessageShortcut = validatePayloadSchema(payload, messageShortcutBodySchema);
    if (!isMessageShortcut) {
      this.logger.warn({ callbackId }, 'Received invalid message shortcut payload');
      this.logger.debug({ callbackId, payload }, 'Invalid message shortcut payload');
      return;
    }

    const shortcut = this.messageShortcuts[callbackId];
    if (!shortcut) {
      this.logger.warn({ callbackId }, 'Received unknown message shortcut');
      return;
    }
    this.logger.debug({ callbackId, payload }, 'Received message shortcut submission');

    try {
      const session = await this.sessionStore.newSession();
      // respond in public channel or private group or direct message
      if (payload.channel.name === 'general' || payload.channel.name === 'privategroup') {
        session.respondUsing = {
          type: 'thread',
          channelId: payload.channel.id,
          ts: payload.message_ts,
        };
      } else if (payload.channel.name === 'directmessage') {
        session.respondUsing = {
          type: 'dm',
          userId: payload.user.id,
        };
      }
      await shortcut.handler(payload, session);
      await this.sessionStore.saveSession(session);
    } catch (err) {
      this.logger.error({ err }, 'Failed to handle message shortcut');
      if (err.isUserSafe) {
        // Send error message to user using the message thread
        if (payload.channel.name === 'general') {
          await this.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
            data: {
              channel: payload.channel.id,
              text: err.message,
              thread_ts: payload.message_ts,
            },
          });
        } else if (payload.channel.name === 'directmessage') {
          await this.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
            data: {
              channel: payload.user.id,
              text: err.message,
            },
          });
        }
      }
    }
  }

  registerModal(modal: Modal): SlackBot {
    this.modals[modal.name] = modal;
    return this;
  }

  async processModalSubmission<T>(payload: ModalSubmission<T>): Promise<void> {
    const callbackId = payload.view.callback_id;

    const isModalSubmission = validatePayloadSchema(payload, modalSubmissionSchema);
    if (!isModalSubmission) {
      this.logger.warn({ callbackId }, 'Received invalid modal submission');
      this.logger.debug({ callbackId, payload }, 'Invalid modal submission');
      return;
    }

    const modal = this.modals[callbackId];
    if (!modal) {
      this.logger.warn({ callbackId }, 'Received unknown modal');
      return;
    }
    this.logger.debug({ callbackId, payload }, 'Received modal submission');

    try {
      const session = await this.sessionStore.getSession(payload.view.private_metadata);
      await modal.handler(payload, session);
      await this.sessionStore.saveSession(session);
    } catch (err) {
      this.logger.error({ err }, 'Failed to handle modal submission');
      if (err.isUserSafe) {
        await this.client.post(payload.response_urls[0].response_url, {
          response_type: SlackResponseType.inChannel,
          text: err.message,
        });
      }
    }
  }

  async request<T>(method: Method, endpoint: string, config?: AxiosRequestConfig): Promise<T> {
    const requestConfig: AxiosRequestConfig = {
      method,
      url: endpoint,
      headers: {
        Authorization: `Bearer ${this.config.botToken}`,
      },
    };

    if (config) {
      requestConfig.headers = {
        ...requestConfig.headers,
        ...config.headers,
      };
      requestConfig.params = config.params;
      requestConfig.data = config.data;
    }
    try {
      const res = await this.client.request<T>(requestConfig);
      return res.data;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        const apiError = new Error(`[SLACK][${method} ${endpoint}]${message}`);
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[SLACK][${method} ${endpoint}][TIMEOUT] ${err.message}`);
      } else {
        throw new Error(`[SLACK][${method} ${endpoint}][FAILED_REQUEST] ${err.message}`);
      }
    }
  }

  async openModal(triggerId: string, modalView: object): Promise<void> {
    await this.request<ViewsOpenResponse>('POST', '/views.open', {
      data: {
        trigger_id: triggerId,
        view: JSON.stringify(modalView),
      },
    });
  }
}

function parseSingleHeader(
  headerValue: string | string[] | undefined,
  defaultValue: string
): string {
  if (!headerValue) {
    return defaultValue;
  }
  if (Array.isArray(headerValue)) {
    if (headerValue.length > 0) {
      return headerValue[0];
    }
    return defaultValue;
  }
  return headerValue;
}

function parseIntHeader(headerValue: string | string[] | undefined): number {
  return parseInt(parseSingleHeader(headerValue, ''), 10);
}

async function createINCTicket(
  msGraph: MicrosoftGraph,
  snow: ServiceNow,
  payload: ModalSubmission<IncidentViewState>
) {
  const userName = await msGraph.getSNOWFormatedUserName(payload.user.name);
  if (!userName) {
    throw new UserSafeError(
      'Cannot find you in the system, please go to the ServiceNow website to file a ticket https://lilly.service-now.com/nav_to.do?uri=%2Fincident.do%3Fsys_id%3D-1%26sysparm_query%3Dactive%3Dtrue%26sysparm_stack%3Dincident_list.do%3Fsysparm_query%3Dactive%3Dtrue'
    );
  }
  const incTicket: IncidentTicket = {
    u_caller: userName,
    u_customer: userName,
    u_location: 'HOM WORKS AT HOME',
    u_category: 'Software Support',
    u_subcategory: 'Application Support',
    u_area: 'Configuration Error',
    u_impact: Number(payload.view.state.values.impact.impact_selection.selected_option.value),
    u_urgency: Number(payload.view.state.values.urgency.urgency_selection.selected_option.value),
    u_short_description: payload.view.state.values.short_description.short_description.value,
    u_description: payload.view.state.values.full_description.full_description.value,
    u_assignment_group:
      payload.view.state.values.assignment_group.assignment_group_selection.selected_option.value,
    u_correlation_display: 'test',
  };
  const ticketNum = await snow.insertIncidentTicket(incTicket);
  const ticketLink = snow.navLinkTo(snow.incidentLink(ticketNum));
  return { ticketNum, ticketLink };
}

async function createRITMTicket(
  msGraph: MicrosoftGraph,
  snow: ServiceNow,
  payload: ModalSubmission<RitmViewState>,
  catalogItemId: string
) {
  const userName = await msGraph.getSNOWFormatedUserName(payload.user.name);
  if (!userName) {
    throw new UserSafeError(
      'Cannot find you in the system, please go to the ServiceNow website to file a ticket https://lilly.service-now.com/nav_to.do?uri=%2Fincident.do%3Fsys_id%3D-1%26sysparm_query%3Dactive%3Dtrue%26sysparm_stack%3Dincident_list.do%3Fsysparm_query%3Dactive%3Dtrue'
    );
  }
  const { costCenterID, sysID, userID } = await snow.getUserInfoByName(userName);
  const facilityCode = await snow.getFacilityInfo(
    payload.view.state.values.location.location.value
  );
  const platformOrTool =
    payload.view.state.values.platform_tool.platform_tool_selection.selected_option.value;
  const llyActionItem = PlatformLlyActionItemMapping[platformOrTool];

  const ritmTicket: RITMTicket = {
    specify_tool_platform: platformOrTool,
    specify_req_type:
      payload.view.state.values.request_type.request_type_selection.selected_option.value,
    short_desc: payload.view.state.values.short_description.short_description.value,
    requested_for: sysID,
    hp_req_id: userID,
    lly_action_item: llyActionItem,
    cost_center: costCenterID,
    facility_code: facilityCode,
    contact_for_order: sysID,
    contact_id: userID,
    contact_method: 'Corporate Email',
  };
  const requestID = await snow.insertRITMTicket(catalogItemId, ritmTicket);
  const ticketNum = await snow.getRITMNumber(requestID);
  const ticketLink = snow.navLinkTo(snow.ritmLink(ticketNum));
  return { ticketNum, ticketLink };
}

export const slackRoutes: FastifyPluginAsync<SlackRouteOptions> = async (fastify, options) => {
  const {
    slack: slackConfig,
    serviceNow: snow,
    microsoftGraph: msGraph,
    catalogItemId,
    environment,
    channelRepo,
  } = options;

  fastify.register(fastifyFormBody);

  fastify.addHook('preParsing', (request, reply, payload, done) => {
    const signatureInfo = {
      timestamp: parseIntHeader(request.headers['x-slack-request-timestamp']),
      signature: parseSingleHeader(request.headers['x-slack-signature'], ''),
    };
    const chunks: Buffer[] = [];

    payload.on('error', (err) => {
      done(err);
    });

    payload.on('data', (data) => {
      chunks.push(data);
    });

    payload.on('end', () => {
      const rawBody = Buffer.concat(chunks);
      fastify.log.debug({ body: rawBody.toString() }, 'Received body');
      const { valid, reason } = checkSlackSignature(
        slackConfig.signingSecret,
        signatureInfo,
        rawBody
      );
      if (valid) {
        const outputStream = Readable.from(rawBody);
        Object.assign(outputStream, { receivedEncodedLength: rawBody.length });
        done(null, outputStream);
      } else {
        fastify.log.info({ reason }, 'Slack webhook request signature rejected');
        reply.code(400);
        done(new Error('Request signature is invalid'));
      }
    });
  });

  const bot = new SlackBot(slackConfig, options.sessionStore, fastify.log);

  let incSlashCommand = '/edat-inc';
  let ritmSlashCommand = '/edat-ritm';
  if (environment !== AwsEnv.prod) {
    incSlashCommand = `/edat-inc-${environment}`;
    ritmSlashCommand = `/edat-ritm-${environment}`;
  }

  bot.registerSlashCommand({
    command: incSlashCommand,
    help: 'File a new incident ticket with EDAT.',
    async handler(body: SlashCommandBody, session: SlackSession): Promise<SlackResponse> {
      try {
        if (!body.trigger_id) {
          throw new UserSafeError('There is something wrong after you typing the command');
        }
        const triggerId = body.trigger_id;
        const assignmentGroup = await channelRepo.retrieveAssignmentGroupByChannelId(
          body.channel_id
        );
        const modalView = buildIncidentModal(session.id, {
          shortDescription: body.text,
          assignmentGroup,
        });
        await bot.openModal(triggerId, modalView);

        return {
          response_type: SlackResponseType.ephemeral,
          text: 'You have successfully opened a modal, feel free to enter details information to file a ticket!',
        };
      } catch (err) {
        fastify.log.error({ err }, 'Failed to open an initial modal');
        // NOTE: We send a 200 status code to let Slack know that the
        // slash command was successfully received even though something
        // went wrong during processing.
        if (err.isUserSafe) {
          return {
            response_type: SlackResponseType.ephemeral,
            text: err.message,
          };
        }
        return {
          response_type: SlackResponseType.ephemeral,
          text: 'There was a problem when opening an initial modal',
        };
      }
    },
  });

  bot.registerSlashCommand({
    command: ritmSlashCommand,
    help: 'File a new RITM ticket with EDAT.',
    async handler(body: SlashCommandBody, session: SlackSession): Promise<SlackResponse> {
      try {
        if (!body.trigger_id) {
          throw new UserSafeError('There is something wrong after you typing the command');
        }
        const triggerId = body.trigger_id;

        const modalView = buildRitmModal(session.id, {
          shortDescription: body.text,
        });
        await bot.openModal(triggerId, modalView);

        return {
          response_type: SlackResponseType.ephemeral,
          text: 'You have successfully opened a modal, feel free to enter details information to file a ticket!',
        };
      } catch (err) {
        fastify.log.error({ err }, 'Failed to open an initial modal');
        // NOTE: We send a 200 status code to let Slack know that the
        // slash command was successfully received even though something
        // went wrong during processing.
        if (err.isUserSafe) {
          return {
            response_type: SlackResponseType.ephemeral,
            text: err.message,
          };
        }
        return {
          response_type: SlackResponseType.ephemeral,
          text: 'There was a problem when opening an initial modal',
        };
      }
    },
  });

  fastify.post<{ Body: SlashCommandBody }>(
    '/api/slack/command',
    { schema: { body: slashCommandBodySchema }, attachValidation: true },
    async (request, reply) => {
      if (request.body.api_app_id !== slackConfig.appId) {
        fastify.log.info(
          {
            appId: slackConfig.appId,
            receivedAppId: request.body.api_app_id,
          },
          'Received Slack slash command with wrong app ID'
        );
        return reply.code(400).send({
          status: 'fail',
          message: 'Invalid app ID',
        });
      }

      const { command } = request.body;
      fastify.log.debug({ command }, 'Received Slack slash command');
      try {
        return bot.processSlashCommand(request.body);
      } catch (err) {
        fastify.log.error({ err, command }, 'Slack slash command failed');
        return {
          response_type: SlackResponseType.ephemeral,
          text: 'Sorry, something went wrong when processing your request',
        };
      }
    }
  );

  bot.registerGlobalShortcut({
    name: 'global_create_inc',
    async handler(body: GlobalShortcutBody, session: SlackSession): Promise<void> {
      const modalView = buildIncidentModal(session.id);
      await bot.openModal(body.trigger_id, modalView);
    },
  });

  bot.registerGlobalShortcut({
    name: 'global_create_ritm',
    async handler(body: GlobalShortcutBody, session: SlackSession): Promise<void> {
      const modalView = buildRitmModal(session.id);
      await bot.openModal(body.trigger_id, modalView);
    },
  });

  bot.registerMessageShortcut({
    name: 'message_create_inc',
    async handler(body: MessageShortcutBody, session: SlackSession): Promise<void> {
      const assignmentGroup = await channelRepo.retrieveAssignmentGroupByChannelId(body.channel.id);
      const modalView = buildIncidentModal(session.id, {
        shortDescription: body.message.text,
        assignmentGroup,
      });
      await bot.openModal(body.trigger_id, modalView);
    },
  });

  bot.registerMessageShortcut({
    name: 'message_create_ritm',
    async handler(body: MessageShortcutBody, session: SlackSession): Promise<void> {
      const modalView = buildRitmModal(session.id, {
        shortDescription: body.message.text,
      });
      await bot.openModal(body.trigger_id, modalView);
    },
  });

  bot.registerModal({
    name: 'inc_modal',
    async handler<T>(body: ModalSubmission<T>, session: SlackSession): Promise<void> {
      const isIncidentViewState = validatePayloadSchema(
        body.view.state as unknown as object,
        incidentViewStateSchema
      );
      if (!isIncidentViewState) {
        // TODO get better form error message
        throw new UserSafeError('Invalid input');
      }

      const res = await createINCTicket(
        msGraph,
        snow,
        body as unknown as ModalSubmission<IncidentViewState>
      );
      const number = res.ticketNum;
      const link = res.ticketLink;

      if (session.respondUsing && session.respondUsing.type === 'thread') {
        await bot.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
          data: {
            channel: session.respondUsing.channelId,
            text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
            thread_ts: session.respondUsing.ts,
          },
        });
        delete session.respondUsing;
      } else if (session.respondUsing && session.respondUsing.type === 'dm') {
        await bot.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
          data: {
            channel: session.respondUsing.userId,
            text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
          },
        });
        delete session.respondUsing;
      } else if (body.response_urls[0].response_url) {
        await axios.post(body.response_urls[0].response_url, {
          response_type: SlackResponseType.inChannel,
          text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
        });
      }
    },
  });

  bot.registerModal({
    name: 'ritm_modal',
    async handler<T>(body: ModalSubmission<T>, session: SlackSession): Promise<void> {
      const isRitmViewState = validatePayloadSchema(
        body.view.state as unknown as object,
        ritmViewStateSchema
      );
      if (!isRitmViewState) {
        // TODO get better form error message
        throw new UserSafeError('Invalid input');
      }

      const res = await createRITMTicket(
        msGraph,
        snow,
        body as unknown as ModalSubmission<RitmViewState>,
        catalogItemId
      );
      const number = res.ticketNum;
      const link = res.ticketLink;

      if (session.respondUsing && session.respondUsing.type === 'thread') {
        await bot.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
          data: {
            channel: session.respondUsing.channelId,
            text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
            thread_ts: session.respondUsing.ts,
          },
        });
        delete session.respondUsing;
      } else if (session.respondUsing && session.respondUsing.type === 'dm') {
        await bot.request<MessageShortcutsResponse>('POST', '/chat.postMessage', {
          data: {
            channel: session.respondUsing.userId,
            text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
          },
        });
        delete session.respondUsing;
      } else if (body.response_urls[0].response_url) {
        await axios.post(body.response_urls[0].response_url, {
          response_type: SlackResponseType.inChannel,
          text: mrkdwn`${mrkdwn.link(link, number)} was created`.value,
        });
      }
    },
  });

  fastify.post<{ Body: InteractiveBody }>(
    '/api/slack/interactive',
    { schema: { body: interactiveBodySchema }, attachValidation: true },
    async (request, reply) => {
      const payload = JSON.parse(request.body.payload);
      try {
        // NOTE: there are three types of payload: global_shortcut, message_shortcut, view_submission
        // NOTE: After receiving the payload, the app only has 3 seconds to respond and close the submitted view
        fastify.log.debug({ payload }, 'received the payload body');

        // Let Slack know we received the webhook successfully
        // TODO Move this after request payload validation?
        reply.code(200).send({
          response_action: 'clear',
        });
        switch (payload.type) {
          case 'shortcut':
            await bot.processGlobalShortcut(payload);
            break;
          case 'message_action':
            await bot.processMessageShortcut(payload);
            break;
          case 'view_submission':
            await bot.processModalSubmission(payload);
            break;
          default:
            fastify.log.warn(
              { type: payload.type },
              'Received unsupported interaction payload type.'
            );
        }
      } catch (err) {
        fastify.log.error({ err }, 'Failed to handle interaction payload');
      }
    }
  );
};
