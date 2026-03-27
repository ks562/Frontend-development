import InputBlock from './InputBlock';
import PlainTextInput from './PlainTextInput';
import { jsonRoundTrip } from '../../jsonUtil';

test('can build minimal input block', () => {
  const input = new InputBlock({
    label: 'Short Description',
    element: new PlainTextInput('short-description-action'),
  });

  expect(jsonRoundTrip(input)).toEqual({
    type: 'input',
    label: {
      type: 'plain_text',
      text: 'Short Description',
    },
    element: {
      type: 'plain_text_input',
      action_id: 'short-description-action',
    },
  });
});

test('kitchen sink input block', () => {
  const input = new InputBlock({
    label: 'Short Description',
    element: new PlainTextInput('short-description-action'),
    dispatchAction: true,
    blockId: 'test-id',
    hint: 'Provide a description of your issue.',
    optional: false,
  });

  expect(jsonRoundTrip(input)).toEqual({
    type: 'input',
    label: {
      type: 'plain_text',
      text: 'Short Description',
    },
    element: {
      type: 'plain_text_input',
      action_id: 'short-description-action',
    },
    dispatch_action: true,
    block_id: 'test-id',
    hint: {
      type: 'plain_text',
      text: 'Provide a description of your issue.',
    },
    optional: false,
  });
});
