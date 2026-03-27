import Fastify, { LightMyRequestResponse } from 'fastify';
import axios, { AxiosInstance } from 'axios';
import ServiceNow from '@elilillyco/servicenow-client';
import { slackRoutes, SlashCommandBody } from '.';
import { SlackSessionStoreMemory } from './session';
import { calculateSlackSignature } from './signature';
import { nowSeconds } from '../util';
import MicrosoftGraph from '../microsoftgraph';
import { UserSafeError } from '../errors';
import { JsonValue } from '../jsonUtil';
import { AwsEnv } from '../config';
import type { IncidentModalInput } from './modal_template/incident';
import type { RitmModalInput } from './modal_template/ritm';
import { ChannelDummyRepo } from '../channel/index.test';
import { AssignmentGroupDummyRepo } from '../assignmentGroup/index.test';

const LOG_LEVEL = 'fatal';

jest.mock('axios');
const mockAxios = axios as unknown as jest.Mocked<typeof axios>;
const mockClient = {
  request: jest.fn(),
  post: jest.fn(),
} as unknown as jest.Mocked<AxiosInstance>;
mockAxios.create.mockReturnValue(mockClient);

const testSlackConfig = {
  appId: '000011112222',
  clientId: '12345678901.1234567890123',
  clientSecret: 'unit-test-value',
  signingSecret: 'unit-test-sign',
  botToken: 'unit-test-token',
};

const snow = new ServiceNow({
  baseUrl: 'https://lillytest.service-now.com',
  username: 'unit-tester',
  password: 'dummy-value-for-testing',
  clientId: 'unit-tester',
  clientSecret: 'dummy-value-for-testing',
  timeout: 30000,
});

const msGraphMock = {
  getSNOWFormatedUserName: jest.fn(),
} as unknown as jest.Mocked<MicrosoftGraph>;

const app = Fastify({
  logger: {
    level: LOG_LEVEL,
    transport: {
      target: 'pino-pretty',
    },
  },
});
const sessionStore = new SlackSessionStoreMemory();
const channelRepo = new ChannelDummyRepo();
const assignmentGroupRepo = new AssignmentGroupDummyRepo();

app.register(slackRoutes, {
  slack: testSlackConfig,
  serviceNow: snow,
  sessionStore,
  microsoftGraph: msGraphMock,
  catalogItemId: 'unit-test-reqItem-id',
  environment: AwsEnv.dev,
  channelRepo,
});

function simulateCommand(command: Partial<SlashCommandBody>): Promise<LightMyRequestResponse> {
  const requestTimestamp = nowSeconds();
  const payload = new URLSearchParams({
    api_app_id: testSlackConfig.appId,
    command: '',
    text: '',
    response_url: 'https://response.test',
    channel_id: 'test-channel-id',
    trigger_id: '000',
    user_id: '001',
    user_name: 'test_name',
    ...command,
  }).toString();
  const signature = calculateSlackSignature(
    testSlackConfig.signingSecret,
    requestTimestamp,
    Buffer.from(payload)
  );
  return app.inject({
    method: 'POST',
    url: '/api/slack/command',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Slack-Request-Timestamp': requestTimestamp.toString(),
      'X-Slack-Signature': signature,
    },
    payload,
  });
}

function simulateInteractionWebhook(payload: JsonValue): Promise<LightMyRequestResponse> {
  const serializedPayload = new URLSearchParams({
    payload: JSON.stringify(payload),
  }).toString();

  const requestTimestamp = nowSeconds();
  const signature = calculateSlackSignature(
    testSlackConfig.signingSecret,
    requestTimestamp,
    Buffer.from(serializedPayload)
  );

  return app.inject({
    method: 'POST',
    url: '/api/slack/interactive',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Slack-Request-Timestamp': requestTimestamp.toString(),
      'X-Slack-Signature': signature,
    },
    payload: serializedPayload,
  });
}

async function simulateInteractionByINCModalSubmission(
  input: IncidentModalInput
): Promise<LightMyRequestResponse> {
  const session = await sessionStore.newSession();
  return simulateInteractionWebhook({
    type: 'view_submission',
    user: {
      name: 'surname_givenName',
    },
    view: {
      id: 'testVMHU10V25',
      team_id: 'test991k',
      type: 'modal',
      callback_id: 'inc_modal',
      private_metadata: session.id,
      state: {
        values: {
          short_description: {
            short_description: {
              type: 'plain_text_input',
              value: input.shortDescription,
            },
          },
          impact: {
            impact_selection: {
              type: 'static_select',
              selected_option: {
                text: {
                  type: 'plain_text',
                  text: 'Low',
                },
                value: input.impact,
              },
            },
          },
          urgency: {
            urgency_selection: {
              type: 'static_select',
              selected_option: {
                text: {
                  type: 'plain_text',
                  text: 'Low',
                },
                value: input.urgency,
              },
            },
          },
          assignment_group: {
            assignment_group_selection: {
              type: 'static_select',
              selected_option: {
                text: {
                  type: 'plain_text',
                  text: 'Low',
                },
                value: input.assignmentGroup,
              },
            },
          },
          full_description: {
            full_description: {
              type: 'plain_text_input',
              value: input.fullDescription,
            },
          },
          conversations: {
            conversation_selection: {
              type: 'conversations_select',
              selected_conversation: 'C123B123DE',
            },
          },
        },
      },
    },
    response_urls: [
      {
        block_id: 'target_channel',
        action_id: 'target_select',
        channel_id: 'C123B12DE',
        response_url: 'https://hooks.slack.com/app/ABC12312/1234567890/A100B100C100d100',
      },
    ],
  });
}

async function simulateInteractionByRITMModalSubmission(
  input: RitmModalInput
): Promise<LightMyRequestResponse> {
  const session = await sessionStore.newSession();
  return simulateInteractionWebhook({
    type: 'view_submission',
    team: { id: 'T4QSPCKDW', domain: 'elililly-sandbox' },
    user: {
      name: 'surname_givenName',
    },
    trigger_id: '3958047208279.160907427472.8782fd6cd7b1adf4e94eaa745beafd5d',
    view: {
      id: 'V03VA9227RN',
      team_id: 'T4QSPCKDW',
      type: 'modal',
      callback_id: 'ritm_modal',
      private_metadata: session.id,
      state: {
        values: {
          platform_tool: {
            platform_tool_selection: {
              type: 'static_select',
              selected_option: {
                text: { type: 'plain_text', text: 'Github', emoji: true },
                value: input.platformOrTool,
              },
            },
          },
          request_type: {
            request_type_selection: {
              type: 'static_select',
              selected_option: {
                text: { type: 'plain_text', text: 'General Consultancy', emoji: true },
                value: input.requestType,
              },
            },
          },
          short_description: {
            short_description: { type: 'plain_text_input', value: input.shortDescription },
          },
          location: { location: { type: 'plain_text_input', value: input.deliveryLocation } },
          conversations: {
            conversation_selection: {
              type: 'conversations_select',
              selected_conversation: 'U03EM9L7PFX',
            },
          },
        },
      },
    },
    response_urls: [
      {
        block_id: 'conversations',
        action_id: 'conversation_selection',
        channel_id: 'U03EM9L7PFX',
        response_url:
          'https://hooks.slack.com/app/T4QSPCKDW/3972505375043/K7TWr5SM2Bl9JzYXM03YFmHQ',
      },
    ],
    is_enterprise_install: false,
    enterprise: null,
  });
}

function simulateInteractionByINCGlobalShortcut(): Promise<LightMyRequestResponse> {
  return simulateInteractionWebhook({
    type: 'shortcut',
    token: 'test_test_test',
    action_ts: '1581106241.371594',
    team: {
      id: 'test',
      domain: 'shortcuts-test',
    },
    user: {
      username: 'surname_givenName',
    },
    is_enterprise_install: false,
    enterprise: null,
    callback_id: 'global_create_inc',
    trigger_id: '944799105734.773906753841.38b5894552bdd4a780554ee59d1f3638',
  });
}

function simulateInteractionByRITMGlobalShortcut(): Promise<LightMyRequestResponse> {
  return simulateInteractionWebhook({
    type: 'shortcut',
    token: 'test_test_test',
    action_ts: '1581106241.371594',
    team: {
      id: 'test',
      domain: 'shortcuts-test',
    },
    user: {
      username: 'surname_givenName',
    },
    is_enterprise_install: false,
    enterprise: null,
    callback_id: 'global_create_ritm',
    trigger_id: '944799105734.773906753841.38b5894552bdd4a780554ee59d1f3638',
  });
}

function simulateInteractionByINCMessageShortcut(): Promise<LightMyRequestResponse> {
  return simulateInteractionWebhook({
    type: 'message_action',
    token: '2mksCMV9XKYgXOmyfFaN1Zqw',
    action_ts: '1659557454.782751',
    team: { id: 'T4QSPCKDW', domain: 'elililly-sandbox' },
    user: {
      id: 'U03EM9L7PFX',
      username: 'gu_xiang',
      team_id: 'T4QSPCKDW',
      name: 'gu_xiang',
    },
    channel: { id: 'test-channel-id', name: 'directmessage' },
    is_enterprise_install: false,
    enterprise: null,
    callback_id: 'message_create_inc',
    trigger_id: '3894810441604.160907427472.2a4ee0e8ca60e7bad5bda64275e85ea7',
    response_url: 'https://hooks.slack.com/app/T4QSPCKDW/3892294435555/IGCr1LZKTP4G8OlmPK0cC5xw',
    message_ts: '1659557429.185379',
    message: {
      type: 'message',
      subtype: 'bot_message',
      text: 'some random test words in the message',
      ts: '1659557429.185379',
      bot_id: 'B03EHDW3AGN',
      app_id: 'A03E9DS2WA3',
    },
  });
}

function simulateInteractionByRITMMessageShortcut(): Promise<LightMyRequestResponse> {
  return simulateInteractionWebhook({
    type: 'message_action',
    token: '2mksCMV9XKYgXOmyfFaN1Zqw',
    action_ts: '1659557454.782751',
    team: { id: 'T4QSPCKDW', domain: 'elililly-sandbox' },
    user: {
      id: 'U03EM9L7PFX',
      username: 'gu_xiang',
      team_id: 'T4QSPCKDW',
      name: 'gu_xiang',
    },
    channel: { id: 'D03E9KETDAT', name: 'directmessage' },
    is_enterprise_install: false,
    enterprise: null,
    callback_id: 'message_create_ritm',
    trigger_id: '3894810441604.160907427472.2a4ee0e8ca60e7bad5bda64275e85ea7',
    response_url: 'https://hooks.slack.com/app/T4QSPCKDW/3892294435555/IGCr1LZKTP4G8OlmPK0cC5xw',
    message_ts: '1659557429.185379',
    message: {
      type: 'message',
      subtype: 'bot_message',
      text: 'some random test words in the message',
      ts: '1659557429.185379',
      bot_id: 'B03EHDW3AGN',
      app_id: 'A03E9DS2WA3',
    },
  });
}

function checkModalOpen(call: any[] | undefined, expectedTriggerId: string) {
  expect(call).toBeDefined();
  if (!call) {
    // This is to appease TypeScript
    return;
  }
  expect(call).toHaveLength(1);
  const request = call[0];

  expect(request.method).toBe('POST');
  expect(request.url).toBe('/views.open');
  expect(request.headers).toEqual({
    Authorization: 'Bearer unit-test-token',
  });
  expect(request.data.trigger_id).toBe(expectedTriggerId);

  const actualModalView = JSON.parse(request.data.view);
  // Check that private_metadata is set and then clear it since it is random
  expect(actualModalView.private_metadata).toHaveLength(32);
  actualModalView.private_metadata = '';
  // Compare the rest of the modal view to the expected one
  expect(actualModalView).toMatchSnapshot();
}

async function onBackgroundTasksToFinish(): Promise<void> {
  await new Promise(process.nextTick);
  // Alternatively:
  // await new Promise((resolve) => { setImmediate(resolve) });
}

beforeEach(() => {
  mockClient.request.mockClear();
  mockClient.post.mockClear();
});

test('invalid app ID receives invalid request error', async () => {
  const response = await simulateCommand({
    api_app_id: '999988887777',
    command: '/edat-inc-dev',
    text: 'FooBar is down',
  });

  expect(response.statusCode).toBe(400);
  expect(response.json()).toEqual({
    status: 'fail',
    message: 'Invalid app ID',
  });
});

test('invalid slash command sends error message to user', async () => {
  const response = await simulateCommand({
    command: 'invalid',
    text: 'some text',
  });

  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({
    response_type: 'ephemeral',
    text: "Sorry, I don't recognize that command",
  });
});

describe('/edat-inc Slash Command', () => {
  test('"help" returns command help text', async () => {
    const response = await simulateCommand({
      command: '/edat-inc-dev',
      text: 'help',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'File a new incident ticket with EDAT.',
    });
  });

  test('receiving the valid /edat-inc command triggers an opening modal ', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );
    const assignmentGroup = await assignmentGroupRepo.create('A');
    await channelRepo.create('test-channel-id', 'A', assignmentGroup.id);

    const response = await simulateCommand({
      command: '/edat-inc-dev',
      text: 'FooBar is down',
    });

    checkModalOpen(mockClient.request.mock.lastCall, '000');
    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'You have successfully opened a modal, feel free to enter details information to file a ticket!',
    });
  });

  test('failed to open an initial modal receives error message', async () => {
    const timeoutError = new Error('10000 ms timeout exceeded');
    Object.assign(timeoutError, {
      request: {
        url: '/views.open',
      },
    });
    mockClient.request.mockImplementationOnce(() => Promise.reject(timeoutError));

    const response = await simulateCommand({
      command: '/edat-inc-dev',
      text: 'FooBar is down',
    });

    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'There was a problem when opening an initial modal',
    });
  });

  test('creates an incident ticket successfully after modal form submission ', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('givenName surname (L001)');
    const insertSpy = jest.spyOn(snow, 'insertIncidentTicket').mockResolvedValueOnce('INC0000001');

    const response = await simulateInteractionByINCModalSubmission({
      shortDescription: 'test_short_description',
      impact: '3',
      urgency: '3',
      assignmentGroup: 'OTHER-EDAT-SUPPORT',
      fullDescription: 'test_full_description',
    });

    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    expect(response.statusCode).toBe(200);
    await onBackgroundTasksToFinish();
    expect(msGraphMock.getSNOWFormatedUserName).toHaveBeenCalledWith('surname_givenName');
    expect(insertSpy).toHaveBeenCalledWith({
      u_caller: 'givenName surname (L001)',
      u_customer: 'givenName surname (L001)',
      u_location: 'HOM WORKS AT HOME',
      u_category: 'Software Support',
      u_subcategory: 'Application Support',
      u_area: 'Configuration Error',
      u_short_description: 'test_short_description',
      u_description: 'test_full_description',
      u_assignment_group: 'OTHER-EDAT-SUPPORT',
      u_correlation_display: 'test',
      u_impact: 3,
      u_urgency: 3,
    });
    // TODO check message to user
  });

  test('bot sends back error message when the user cannot find', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('');

    const response = await simulateInteractionByINCModalSubmission({
      shortDescription: 'test_short_description',
      impact: '3',
      urgency: '3',
      assignmentGroup: 'OTHER-EDAT-SUPPORT',
      fullDescription: 'test_full_description',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    await onBackgroundTasksToFinish();
    expect(mockClient.post).toHaveBeenCalledWith(
      'https://hooks.slack.com/app/ABC12312/1234567890/A100B100C100d100',
      {
        response_type: 'in_channel',
        text: 'Cannot find you in the system, please go to the ServiceNow website to file a ticket https://lilly.service-now.com/nav_to.do?uri=%2Fincident.do%3Fsys_id%3D-1%26sysparm_query%3Dactive%3Dtrue%26sysparm_stack%3Dincident_list.do%3Fsysparm_query%3Dactive%3Dtrue',
      }
    );
  });

  test('bot sends back error message when failed to create an INC ticket', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('givenName surname (L001)');
    jest
      .spyOn(snow, 'insertIncidentTicket')
      .mockRejectedValue(
        new UserSafeError('Something went wrong when creating an incident ticket')
      );

    const response = await simulateInteractionByINCModalSubmission({
      shortDescription: 'test_short_description',
      impact: '3',
      urgency: '3',
      assignmentGroup: 'OTHER-EDAT-SUPPORT',
      fullDescription: 'test_full_description',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    await onBackgroundTasksToFinish();
    expect(mockClient.post).toHaveBeenCalledWith(
      'https://hooks.slack.com/app/ABC12312/1234567890/A100B100C100d100',
      {
        response_type: 'in_channel',
        text: 'Something went wrong when creating an incident ticket',
      }
    );
  });
});

describe('/edat-ritm Slash Command', () => {
  test('"help" returns command help text', async () => {
    const response = await simulateCommand({
      command: '/edat-ritm-dev',
      text: 'help',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'File a new RITM ticket with EDAT.',
    });
  });

  test('receiving the valid /edat-ritm command triggers an opening modal ', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );

    const response = await simulateCommand({
      command: '/edat-ritm-dev',
      text: 'FooBar is down',
    });

    checkModalOpen(mockClient.request.mock.lastCall, '000');
    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'You have successfully opened a modal, feel free to enter details information to file a ticket!',
    });
  });

  test('failed to open an initial modal receives error message', async () => {
    const timeoutError = new Error('10000 ms timeout exceeded');
    Object.assign(timeoutError, {
      request: {
        url: '/views.open',
      },
    });
    mockClient.request.mockImplementationOnce(() => Promise.reject(timeoutError));

    const response = await simulateCommand({
      command: '/edat-ritm-dev',
      text: 'FooBar is down',
    });

    expect(response.json()).toEqual({
      response_type: 'ephemeral',
      text: 'There was a problem when opening an initial modal',
    });
  });

  test('creates a RITM ticket successfully after modal form submission ', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('givenName surname (L001)');
    const userInfoSpy = jest.spyOn(snow, 'getUserInfoByName').mockResolvedValueOnce({
      costCenterID: 'test_cost_center_id',
      sysID: 'test_sys_id',
      userID: 'test_user_id',
    });
    const facilityInfoSpy = jest
      .spyOn(snow, 'getFacilityInfo')
      .mockResolvedValueOnce('test_location_code');
    const insertRITMSpy = jest
      .spyOn(snow, 'insertRITMTicket')
      .mockResolvedValueOnce('test_request_id');
    // jest.spyOn(snow, 'addRITMToCart').mockResolvedValueOnce('test_cart_id');

    const response = await simulateInteractionByRITMModalSubmission({
      platformOrTool: 'Jira Software',
      requestType: 'test_request_type',
      shortDescription: 'test_short_description',
      deliveryLocation: 'test_location',
    });

    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    expect(response.statusCode).toBe(200);
    await onBackgroundTasksToFinish();
    expect(msGraphMock.getSNOWFormatedUserName).toHaveBeenCalledWith('surname_givenName');
    expect(facilityInfoSpy).toHaveBeenCalledWith('test_location');
    expect(userInfoSpy).toHaveBeenCalledWith('givenName surname (L001)');
    expect(insertRITMSpy).toHaveBeenCalledWith('unit-test-reqItem-id', {
      specify_tool_platform: 'Jira Software',
      specify_req_type: 'test_request_type',
      short_desc: 'test_short_description',
      requested_for: 'test_sys_id',
      hp_req_id: 'test_user_id',
      lly_action_item: 'Jira Software / Portfolio',
      cost_center: 'test_cost_center_id',
      facility_code: 'test_location_code',
      contact_for_order: 'test_sys_id',
      contact_id: 'test_user_id',
      contact_method: 'Corporate Email',
    });
    // TODO check message sent back to user
  });

  test('bot sends back error message when the user cannot find', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('');

    const response = await simulateInteractionByRITMModalSubmission({
      platformOrTool: 'test_platform_tool',
      requestType: 'test_request_type',
      shortDescription: 'test_short_description',
      deliveryLocation: 'test_location',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    await onBackgroundTasksToFinish();
    expect(mockClient.post).toHaveBeenCalledWith(
      'https://hooks.slack.com/app/T4QSPCKDW/3972505375043/K7TWr5SM2Bl9JzYXM03YFmHQ',
      {
        response_type: 'in_channel',
        text: 'Cannot find you in the system, please go to the ServiceNow website to file a ticket https://lilly.service-now.com/nav_to.do?uri=%2Fincident.do%3Fsys_id%3D-1%26sysparm_query%3Dactive%3Dtrue%26sysparm_stack%3Dincident_list.do%3Fsysparm_query%3Dactive%3Dtrue',
      }
    );
  });

  test('bot sends back error message when failed to create a RITM ticket', async () => {
    msGraphMock.getSNOWFormatedUserName.mockResolvedValueOnce('givenName surname (L001)');
    jest
      .spyOn(snow, 'getUserInfoByName')
      .mockRejectedValue(new UserSafeError('Something went wrong when creating a RITM ticket'));

    const response = await simulateInteractionByRITMModalSubmission({
      platformOrTool: 'test_platform_tool',
      requestType: 'test_request_type',
      shortDescription: 'test_short_description',
      deliveryLocation: 'test_location',
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
    await onBackgroundTasksToFinish();
    expect(mockClient.post).toHaveBeenCalledWith(
      'https://hooks.slack.com/app/T4QSPCKDW/3972505375043/K7TWr5SM2Bl9JzYXM03YFmHQ',
      {
        response_type: 'in_channel',
        text: 'Something went wrong when creating a RITM ticket',
      }
    );
  });
});

describe('global shortcut', () => {
  test('clicking the create INC global shortcut triggers an opening modal', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );

    const response = await simulateInteractionByINCGlobalShortcut();

    await onBackgroundTasksToFinish();
    const triggerId = '944799105734.773906753841.38b5894552bdd4a780554ee59d1f3638';
    checkModalOpen(mockClient.request.mock.lastCall, triggerId);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
  });

  test('clicking the create RITM global shortcut triggers an opening modal', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );

    const response = await simulateInteractionByRITMGlobalShortcut();

    await onBackgroundTasksToFinish();
    const triggerId = '944799105734.773906753841.38b5894552bdd4a780554ee59d1f3638';
    checkModalOpen(mockClient.request.mock.lastCall, triggerId);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
  });
});

describe('message shortcut', () => {
  test('clicking the create incident ticket message shortcut triggers an opening modal', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );
    const assignmentGroup = await assignmentGroupRepo.create('A');
    await channelRepo.create('test-channel-id', 'A', assignmentGroup.id);

    const response = await simulateInteractionByINCMessageShortcut();

    await onBackgroundTasksToFinish();
    const triggerId = '3894810441604.160907427472.2a4ee0e8ca60e7bad5bda64275e85ea7';
    checkModalOpen(mockClient.request.mock.lastCall, triggerId);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
  });

  test('clicking the create RITM ticket message shortcut triggers an opening modal', async () => {
    mockClient.request.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          ok: 'true',
          view: {
            id: 'VMHU10V25',
            team_id: 'T8N4K1JN',
            type: 'modal',
            title: {
              type: 'plain_text',
              text: 'Quite a plain modal',
            },
            submit: {
              type: 'plain_text',
              text: 'Create',
            },
            blocks: [
              {
                type: 'input',
                block_id: 'a_block_id',
                label: {
                  type: 'plain_text',
                  text: 'A simple label',
                },
                optional: false,
                element: {
                  type: 'plain_text_input',
                  action_id: 'an_action_id',
                },
              },
            ],
            private_metadata: 'Shh it is a secret',
            callback_id: 'identify_your_modals',
            external_id: '',
            state: {
              values: {},
            },
            hash: '156772938.1827394',
            clear_on_close: false,
            notify_on_close: false,
            root_view_id: 'VMHU10V25',
            app_id: 'AA4928AQ',
            bot_id: 'BA13894H',
          },
        },
      })
    );

    const response = await simulateInteractionByRITMMessageShortcut();

    await onBackgroundTasksToFinish();
    const triggerId = '3894810441604.160907427472.2a4ee0e8ca60e7bad5bda64275e85ea7';
    checkModalOpen(mockClient.request.mock.lastCall, triggerId);
    expect(response.json()).toEqual({
      response_action: 'clear',
    });
  });
});
