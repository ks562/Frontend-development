import { lookupOption } from './common';
import * as bk from '../block-kit';

export type RitmModalInput = {
  platformOrTool?: string;
  requestType?: string;
  shortDescription?: string;
  deliveryLocation?: string;
};

const platformsAndTools = [
  '--None--',
  'Appium',
  'Artifactory',
  'AWS Tools',
  'Confluence',
  'Contentful',
  'EverBridge',
  'Force.com',
  'Github',
  'Heroku',
  'HPE ALM',
  'Jenkins/CloudBees',
  'Jira Software',
  'LucidChart',
  'ProChain',
  'RoadMunk',
  'Sauce Labs',
  'Selenium',
  'Slack',
  // TODO The following is misspelled in ServiceNow. Should be Snyk.
  'Synk',
  'Other',
];

function lookupPlatformOrTool(input?: string): bk.MakeOptionInput {
  return lookupOption(platformsAndTools, '--None--', input);
}

const requestTypeOptions = [
  '--None--',
  'Audit',
  'Exception',
  'General Consultancy',
  'How to',
  'Information Required',
  'New Project',
  'New Accelerator Request',
  'Other',
];

function lookupRequestType(input?: string): bk.MakeOptionInput {
  return lookupOption(requestTypeOptions, '--None--', input);
}

export default function buildRitmModal(sessionId: string, input: RitmModalInput = {}) {
  const modal = new bk.Modal({
    title: 'Create a Requested Item',
    submit: 'Submit',
    privateMetadata: sessionId,
    callbackId: 'ritm_modal',
  });

  const platformOrTool = lookupPlatformOrTool(input.platformOrTool);
  modal.addBlock(
    new bk.InputBlock({
      label: 'Specify the platform or tool',
      blockId: 'platform_tool',
      element: new bk.StaticSelectMenu('platform_tool_selection', {
        placeholder: 'Select a playform or tool',
        options: platformsAndTools,
        initialOption: platformOrTool,
      }),
    })
  );

  const requestType = lookupRequestType(input.requestType);
  modal.addBlock(
    new bk.InputBlock({
      label: 'Specify the Request Type',
      blockId: 'request_type',
      element: new bk.StaticSelectMenu('request_type_selection', {
        placeholder: 'Select a request type',
        options: requestTypeOptions,
        initialOption: requestType,
      }),
    })
  );

  modal.addBlock(
    new bk.InputBlock({
      label: 'Short Description',
      blockId: 'short_description',
      element: new bk.PlainTextInput('short_description', {
        initialValue: input.shortDescription,
        placeholder: 'Add a short description of the request',
      }),
    })
  );

  modal.addBlock(
    new bk.InputBlock({
      label: 'Delivery location based on current records',
      blockId: 'location',
      element: new bk.PlainTextInput('location', {
        initialValue: input.deliveryLocation ?? 'HOM WORKS AT HOME',
        placeholder: 'Delivery location',
      }),
    })
  );

  modal.addBlock(
    new bk.InputBlock({
      label: 'Select a chat or channel where you send the ticket link',
      blockId: 'conversations',
      optional: true,
      element: new bk.ConversationSelectMenu('conversation_selection', {
        placeholder: 'Select a conversation',
        defaultToCurrentCoversation: true,
        responseUrlEnabled: true,
      }),
    })
  );

  return modal;
}
