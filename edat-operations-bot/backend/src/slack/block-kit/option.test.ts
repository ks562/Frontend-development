import { Option, OptionGroup, makeOption } from './option';
import { jsonRoundTrip } from '../../jsonUtil';
import mrkdwn from './mrkdwn';

describe('Option', () => {
  test('basic options can be built', () => {
    const option = new Option('Low', '3');
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'Low',
      },
      value: '3',
    });
  });

  test('option text and value can be set to same thing with shortcut', () => {
    const option = new Option('Low');
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'Low',
      },
      value: 'Low',
    });
  });

  test('mrkdwn options can be built', () => {
    const option = new Option(mrkdwn.italic('Fancy'), '100');
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'mrkdwn',
        text: '_Fancy_',
      },
      value: '100',
    });
  });

  test('option with description and URL can be built', () => {
    const option = new Option('Lilly', 'lilly.com', {
      description: "Go to Lilly's website",
      url: 'https://lilly.com',
    });
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'Lilly',
      },
      value: 'lilly.com',
      description: {
        type: 'plain_text',
        text: "Go to Lilly's website",
      },
      url: 'https://lilly.com',
    });
  });

  test('makeOption can build option from string', () => {
    const option = makeOption('High');
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'High',
      },
      value: 'High',
    });
  });

  test('makeOption can build option from object', () => {
    const option = makeOption({ text: 'Medium', value: '2' });
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'Medium',
      },
      value: '2',
    });
  });

  test('makeOption can build option from Option', () => {
    const option = makeOption(new Option('Low', '3'));
    expect(jsonRoundTrip(option)).toEqual({
      text: {
        type: 'plain_text',
        text: 'Low',
      },
      value: '3',
    });
  });
});

describe('Option Group', () => {
  test('option groups can be built', () => {
    const optionGroup = new OptionGroup('Severity', [
      new Option('Low', '3'),
      new Option('Medium', '2'),
      new Option('High', '1'),
    ]);
    expect(jsonRoundTrip(optionGroup)).toEqual({
      label: {
        type: 'plain_text',
        text: 'Severity',
      },
      options: [
        {
          text: {
            type: 'plain_text',
            text: 'Low',
          },
          value: '3',
        },
        {
          text: {
            type: 'plain_text',
            text: 'Medium',
          },
          value: '2',
        },
        {
          text: {
            type: 'plain_text',
            text: 'High',
          },
          value: '1',
        },
      ],
    });
  });

  test('option groups can be built using shortcuts', () => {
    const optionGroup = new OptionGroup('Severity', [
      'Low',
      { text: 'Medium', value: '2' },
      new Option('High', '1'),
    ]);
    expect(jsonRoundTrip(optionGroup)).toEqual({
      label: {
        type: 'plain_text',
        text: 'Severity',
      },
      options: [
        {
          text: {
            type: 'plain_text',
            text: 'Low',
          },
          value: 'Low',
        },
        {
          text: {
            type: 'plain_text',
            text: 'Medium',
          },
          value: '2',
        },
        {
          text: {
            type: 'plain_text',
            text: 'High',
          },
          value: '1',
        },
      ],
    });
  });
});
