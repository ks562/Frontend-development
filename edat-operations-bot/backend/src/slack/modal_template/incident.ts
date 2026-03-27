import { lookupOption } from './common';
import * as bk from '../block-kit';
import mrkdwn from '../block-kit/mrkdwn';

export type IncidentModalInput = {
  shortDescription?: string;
  fullDescription?: string;
  impact?: string;
  urgency?: string;
  assignmentGroup?: string;
};

const lowPriority = new bk.Option('Low', '3');
const priorities: bk.Option[] = [
  new bk.Option('High', '1'),
  new bk.Option('Medium', '2'),
  lowPriority,
];

function lookupPriority(input?: string): bk.MakeOptionInput {
  return lookupOption(priorities, lowPriority, input);
}

const defaultAssignmentGroup = 'OTHER-EDAT-SUPPORT';
const assignmentGroups = [
  'OTHER-EDAT-SUPPORT',
  'AWS-EDAT-SUPPORT',
  'CONTENTFUL-EDAT-SUPPORT',
  'GITHUB-EDAT-SUPPORT',
  'HEROKU-EDAT-SUPPORT',
];

function lookupAssignmentGroup(input?: string): bk.MakeOptionInput {
  return lookupOption(assignmentGroups, defaultAssignmentGroup, input);
}

export default function buildIncidentModal(sessionId: string, input: IncidentModalInput = {}) {
  const modal = new bk.Modal({
    title: 'Creating Incident Ticket',
    submit: 'Submit',
    privateMetadata: sessionId,
    callbackId: 'inc_modal',
  });

  modal.addBlock(
    new bk.InputBlock({
      label: 'Short Description',
      blockId: 'short_description',
      element: new bk.PlainTextInput('short_description', {
        initialValue: input.shortDescription,
        placeholder: 'Add a short description of the problem',
      }),
    })
  );

  const impact = lookupPriority(input.impact);
  modal.addBlock(
    new bk.InputBlock({
      blockId: 'impact',
      label: 'Impact',
      hint: 'Effect on business processes (# of resources impacted)',
      element: new bk.StaticSelectMenu('impact_selection', {
        placeholder: 'Choose the impact',
        options: priorities,
        initialOption: impact,
      }),
    })
  );

  const urgency = lookupPriority(input.urgency);
  modal.addBlock(
    new bk.InputBlock({
      blockId: 'urgency',
      label: 'Urgency',
      hint: 'Timing before issue has significant impact on business processes',
      element: new bk.StaticSelectMenu('urgency_selection', {
        placeholder: 'Choose the urgency',
        options: priorities,
        initialOption: urgency,
      }),
    })
  );

  const assignmentGroup = lookupAssignmentGroup(input.assignmentGroup);
  modal.addBlock(
    new bk.InputBlock({
      label: 'Assignment Group',
      blockId: 'assignment_group',
      element: new bk.StaticSelectMenu('assignment_group_selection', {
        placeholder: 'Select a group',
        options: assignmentGroups,
        initialOption: assignmentGroup,
      }),
    })
  );

  modal.addBlock(
    new bk.InputBlock({
      label: 'Description',
      blockId: 'full_description',
      element: new bk.PlainTextInput('full_description', {
        initialValue: input.fullDescription,
        placeholder: 'Add a longer description of the problem',
        multiline: true,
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

  modal.addBlock(
    new bk.SectionBlock({
      text: mrkdwn`${mrkdwn.bold('NOTES:')} Remember to attach the ${mrkdwn.bold(
        'relevant logs or screenshots'
      )} to the ticket after it has been created.`,
    })
  );

  return modal;
}
