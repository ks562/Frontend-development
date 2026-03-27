import { ConfirmationDialog, ConfirmationDialogStyle } from './ConfirmationDialog';
import { jsonRoundTrip } from '../../jsonUtil';
import mrkdwn from './mrkdwn';

test('basic confirmation dialog can be built', () => {
  const dialog = new ConfirmationDialog({
    title: 'Are you sure?',
    text: 'Are you sure you want to delete this?',
    confirm: 'Yes',
    deny: 'No',
    style: ConfirmationDialogStyle.Danger,
  });

  expect(jsonRoundTrip(dialog)).toEqual({
    title: {
      type: 'plain_text',
      text: 'Are you sure?',
    },
    text: {
      type: 'plain_text',
      text: 'Are you sure you want to delete this?',
    },
    confirm: {
      type: 'plain_text',
      text: 'Yes',
    },
    deny: {
      type: 'plain_text',
      text: 'No',
    },
    style: 'danger',
  });
});

test('confirmation dialog with mrkdwn can be built', () => {
  const dialog = new ConfirmationDialog({
    title: 'Are you sure?',
    text: mrkdwn`Are you sure you want to send this to ${mrkdwn.italic('everyone')}?`,
    confirm: 'Yes, send it to everyone',
    deny: 'Nevermind',
  });

  expect(jsonRoundTrip(dialog)).toEqual({
    title: {
      type: 'plain_text',
      text: 'Are you sure?',
    },
    text: {
      type: 'mrkdwn',
      text: 'Are you sure you want to send this to _everyone_?',
    },
    confirm: {
      type: 'plain_text',
      text: 'Yes, send it to everyone',
    },
    deny: {
      type: 'plain_text',
      text: 'Nevermind',
    },
  });
});
