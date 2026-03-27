import SectionBlock from './SectionBlock';
import PlainTextInput from './PlainTextInput';
import { jsonRoundTrip } from '../../jsonUtil';

test('can build minimal section block', () => {
  const section = new SectionBlock({
    text: 'Just a plain text section',
  });

  expect(jsonRoundTrip(section)).toEqual({
    type: 'section',
    text: {
      type: 'plain_text',
      text: 'Just a plain text section',
    },
  });
});

test('kitchen sink section block', () => {
  const section = new SectionBlock({
    text: 'Look at this section',
    blockId: 'test-id',
    fields: ['Label 1', 'Label 2', 'Value 1', 'Value 2'],
    accessory: new PlainTextInput('section-action'),
  });

  expect(jsonRoundTrip(section)).toEqual({
    type: 'section',
    text: {
      type: 'plain_text',
      text: 'Look at this section',
    },
    block_id: 'test-id',
    fields: [
      {
        type: 'plain_text',
        text: 'Label 1',
      },
      {
        type: 'plain_text',
        text: 'Label 2',
      },
      {
        type: 'plain_text',
        text: 'Value 1',
      },
      {
        type: 'plain_text',
        text: 'Value 2',
      },
    ],
    accessory: {
      type: 'plain_text_input',
      action_id: 'section-action',
    },
  });
});
