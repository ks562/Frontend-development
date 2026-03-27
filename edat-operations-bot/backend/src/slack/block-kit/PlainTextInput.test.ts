import PlainTextInput from './PlainTextInput';
import { jsonRoundTrip } from '../../jsonUtil';

test('can build minimal plain text input', () => {
  const input = new PlainTextInput('plain_text_input-action');

  expect(jsonRoundTrip(input)).toEqual({
    type: 'plain_text_input',
    action_id: 'plain_text_input-action',
  });
});

test('kitchen sink plain text input', () => {
  const input = new PlainTextInput('plain_text_input-action', {
    placeholder: 'Hi',
    initialValue: 'Hello',
    multiline: true,
    minLength: 1,
    maxLength: 20,
    // TODO dispatchActionConfig
    focusOnLoad: true,
  });

  expect(jsonRoundTrip(input)).toEqual({
    type: 'plain_text_input',
    action_id: 'plain_text_input-action',
    placeholder: {
      type: 'plain_text',
      text: 'Hi',
    },
    initial_value: 'Hello',
    multiline: true,
    min_length: 1,
    max_length: 20,
    // TODO dispatchActionConfig
    focus_on_load: true,
  });
});
