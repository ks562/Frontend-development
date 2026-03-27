import Modal from './Modal';
import InputBlock from './InputBlock';
import PlainTextInput from './PlainTextInput';
import { jsonRoundTrip } from '../../jsonUtil';

test('can build minimal modal', () => {
  const modal = new Modal({
    title: 'Create an Incident',
    blocks: [
      new InputBlock({
        label: 'Short Description',
        element: new PlainTextInput('short-description-action'),
      }),
    ],
  });

  expect(jsonRoundTrip(modal)).toEqual({
    type: 'modal',
    title: {
      type: 'plain_text',
      text: 'Create an Incident',
    },
    blocks: [
      {
        type: 'input',
        label: {
          type: 'plain_text',
          text: 'Short Description',
        },
        element: {
          type: 'plain_text_input',
          action_id: 'short-description-action',
        },
      },
    ],
  });
});

test('can add blocks to existing modal', () => {
  const modal = new Modal({
    title: 'Create an Incident',
  });
  modal.addBlock(
    new InputBlock({
      label: 'Short Description',
      element: new PlainTextInput('short-description-action'),
    })
  );

  expect(jsonRoundTrip(modal)).toEqual({
    type: 'modal',
    title: {
      type: 'plain_text',
      text: 'Create an Incident',
    },
    blocks: [
      {
        type: 'input',
        label: {
          type: 'plain_text',
          text: 'Short Description',
        },
        element: {
          type: 'plain_text_input',
          action_id: 'short-description-action',
        },
      },
    ],
  });
});

test('kitchen sink modal', () => {
  const modal = new Modal({
    title: 'Create an Incident',
    blocks: [
      new InputBlock({
        label: 'Short Description',
        element: new PlainTextInput('short-description-action'),
      }),
    ],
    close: 'Exit',
    submit: 'Create',
    privateMetadata: '0123456789',
    callbackId: '9876543210',
    externalId: '0001112223',
    clearOnClose: true,
    notifyOnClose: false,
    submitDisabled: true,
  });

  expect(jsonRoundTrip(modal)).toEqual({
    type: 'modal',
    title: {
      type: 'plain_text',
      text: 'Create an Incident',
    },
    blocks: [
      {
        type: 'input',
        label: {
          type: 'plain_text',
          text: 'Short Description',
        },
        element: {
          type: 'plain_text_input',
          action_id: 'short-description-action',
        },
      },
    ],
    close: {
      type: 'plain_text',
      text: 'Exit',
    },
    submit: {
      type: 'plain_text',
      text: 'Create',
    },
    private_metadata: '0123456789',
    callback_id: '9876543210',
    external_id: '0001112223',
    clear_on_close: true,
    notify_on_close: false,
    submit_disabled: true,
  });
});
