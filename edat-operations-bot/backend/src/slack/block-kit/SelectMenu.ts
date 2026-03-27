/**
 * Slack Block Kit select menus
 *
 * https://api.slack.com/reference/block-kit/block-elements#select
 */

/* eslint-disable max-classes-per-file */

import type { BlockKitElement } from './types';
import { PlainText, makePlainText } from './text';
import type { Option, OptionGroup, MakeOptionInput } from './option';
import { makeOption } from './option';
import type { ConfirmationDialog } from './ConfirmationDialog';
import { JsonValue } from '../../jsonUtil';

type StaticSelectMenuOptions = {
  placeholder: string | PlainText;
  options?: MakeOptionInput[];
  optionGroups?: OptionGroup[];
  initialOption?: MakeOptionInput;
  confirm?: ConfirmationDialog;
  focusOnLoad?: boolean;
};

export class StaticSelectMenu implements BlockKitElement {
  readonly actionId: string;
  readonly placeholder: PlainText;
  readonly options?: MakeOptionInput[];
  readonly optionGroups?: OptionGroup[];
  readonly initialOption?: Option;
  readonly confirm?: ConfirmationDialog;
  readonly focusOnLoad?: boolean;

  constructor(actionId: string, options: StaticSelectMenuOptions) {
    this.actionId = actionId;
    this.placeholder = makePlainText(options.placeholder);
    if (options.options) {
      this.options = options.options.map(makeOption);
    }
    this.optionGroups = options.optionGroups;
    if (options.initialOption) {
      this.initialOption = makeOption(options.initialOption);
    }
    this.confirm = options.confirm;
    this.focusOnLoad = options.focusOnLoad;

    // One and only one of options and optionGroups must be set
    if (!this.options && !this.optionGroups) {
      throw new Error('Either options or optionGroups must be set');
    }
    if (this.options && this.optionGroups) {
      throw new Error('Both options and optionGroups cannot be set');
    }
  }

  toJSON(): JsonValue {
    return {
      type: 'static_select',
      action_id: this.actionId,
      placeholder: this.placeholder,
      options: this.options,
      option_groups: this.optionGroups,
      initial_option: this.initialOption,
      confirm: this.confirm,
      focus_on_load: this.focusOnLoad,
    };
  }
}

// TODO ExternalSelectMenu
// TODO UserSelectMenu

export enum ConversationType {
  im = 'im',
  mpim = 'mpim',
  private = 'private',
  public = 'public',
}

type ConversationListFilter = {
  include: ConversationType[];
  exclude_external_shared_channels?: boolean;
  exclude_bot_users?: boolean;
};

type ConversationSelectMenuOptions = {
  placeholder: string | PlainText;
  initialConversation?: string;
  defaultToCurrentCoversation?: boolean;
  confirm?: ConfirmationDialog;
  responseUrlEnabled?: boolean;
  filter?: ConversationListFilter;
  focusOnLoad?: boolean;
};

export class ConversationSelectMenu implements BlockKitElement {
  readonly actionId: string;
  readonly placeholder: PlainText;
  readonly initialConversation?: string;
  readonly defaultToCurrentCoversation?: boolean;
  readonly confirm?: ConfirmationDialog;
  readonly responseUrlEnabled?: boolean;
  readonly filter?: ConversationListFilter;
  readonly focusOnLoad?: boolean;

  constructor(actionId: string, options: ConversationSelectMenuOptions) {
    this.actionId = actionId;
    this.placeholder = makePlainText(options.placeholder);
    this.initialConversation = options.initialConversation;
    this.defaultToCurrentCoversation = options.defaultToCurrentCoversation;
    this.confirm = options.confirm;
    this.responseUrlEnabled = options.responseUrlEnabled;
    this.filter = options.filter;
    this.focusOnLoad = options.focusOnLoad;
  }

  toJSON(): JsonValue {
    return {
      type: 'conversations_select',
      action_id: this.actionId,
      placeholder: this.placeholder,
      initial_conversation: this.initialConversation,
      default_to_current_conversation: this.defaultToCurrentCoversation,
      response_url_enabled: this.responseUrlEnabled,
      filter: this.filter,
      confirm: this.confirm,
      focus_on_load: this.focusOnLoad,
    };
  }
}

// TODO PublicChannelSelectMenu

export type SelectMenu = StaticSelectMenu | ConversationSelectMenu;
// TODO | ExternalSelectMenu
// TODO | UserSelectMenu
// TODO | PublicChannelSelectMenu
