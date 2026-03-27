import { StaticSelectMenu, ConversationSelectMenu, ConversationType } from './SelectMenu';
import { Option, OptionGroup } from './option';
import { ConfirmationDialog } from './ConfirmationDialog';
import { jsonRoundTrip } from '../../jsonUtil';

describe('Static Select Menu', () => {
  test('can build minimal static select menu', () => {
    const input = new StaticSelectMenu('select-action', {
      placeholder: 'Select severity...',
      options: [new Option('Low', '3'), new Option('Medium', '2'), new Option('High', '1')],
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'static_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select severity...',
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

  test('can build static select menu using shortcuts', () => {
    const input = new StaticSelectMenu('select-action', {
      placeholder: 'Select severity...',
      options: ['Low', { text: 'Medium', value: '2' }, new Option('High', '1')],
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'static_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select severity...',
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

  test('can build static select menu with option groups', () => {
    const input = new StaticSelectMenu('select-action', {
      placeholder: 'Select severity...',
      optionGroups: [
        new OptionGroup('Severity', [
          new Option('Low', '3'),
          new Option('Medium', '2'),
          new Option('High', '1'),
        ]),
      ],
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'static_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select severity...',
      },
      option_groups: [
        {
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
        },
      ],
    });
  });

  test('kitchen sink static select menu', () => {
    const lowOption = new Option('Low', '3');
    const input = new StaticSelectMenu('select-action', {
      placeholder: 'Select severity...',
      options: [lowOption, new Option('Medium', '2'), new Option('High', '1')],
      initialOption: lowOption,
      confirm: new ConfirmationDialog({
        title: 'Are you sure?',
        text: 'Are you sure you want to change severity?',
        confirm: 'Yes',
        deny: 'No',
      }),
      focusOnLoad: true,
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'static_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select severity...',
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
      initial_option: {
        text: {
          type: 'plain_text',
          text: 'Low',
        },
        value: '3',
      },
      confirm: {
        title: {
          type: 'plain_text',
          text: 'Are you sure?',
        },
        text: {
          type: 'plain_text',
          text: 'Are you sure you want to change severity?',
        },
        confirm: {
          type: 'plain_text',
          text: 'Yes',
        },
        deny: {
          type: 'plain_text',
          text: 'No',
        },
      },
      focus_on_load: true,
    });
  });
});

describe('Conversation Select Menu', () => {
  test('can build minimal conversation select menu', () => {
    const input = new ConversationSelectMenu('select-action', {
      placeholder: 'Select channel...',
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'conversations_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select channel...',
      },
    });
  });

  test('kitchen sink conversation select menu', () => {
    const input = new ConversationSelectMenu('select-action', {
      placeholder: 'Select channel...',
      initialConversation: 'C000A0',
      defaultToCurrentCoversation: false,
      confirm: new ConfirmationDialog({
        title: 'Are you sure?',
        text: 'Are you sure you want to select this channel?',
        confirm: 'Yes',
        deny: 'No',
      }),
      responseUrlEnabled: true,
      filter: {
        include: [ConversationType.public, ConversationType.private],
      },
      focusOnLoad: true,
    });

    expect(jsonRoundTrip(input)).toEqual({
      type: 'conversations_select',
      action_id: 'select-action',
      placeholder: {
        type: 'plain_text',
        text: 'Select channel...',
      },
      initial_conversation: 'C000A0',
      default_to_current_conversation: false,
      confirm: {
        title: {
          type: 'plain_text',
          text: 'Are you sure?',
        },
        text: {
          type: 'plain_text',
          text: 'Are you sure you want to select this channel?',
        },
        confirm: {
          type: 'plain_text',
          text: 'Yes',
        },
        deny: {
          type: 'plain_text',
          text: 'No',
        },
      },
      response_url_enabled: true,
      filter: {
        include: ['public', 'private'],
      },
      focus_on_load: true,
    });
  });
});
