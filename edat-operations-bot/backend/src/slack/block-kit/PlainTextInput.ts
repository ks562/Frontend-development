/**
 * Slack Block Kit plain text input
 *
 * https://api.slack.com/reference/block-kit/block-elements#input
 */

/* eslint-disable max-classes-per-file */

import type { BlockKitElement } from './types';
import { PlainText, makePlainText } from './text';
import { JsonValue } from '../../jsonUtil';

type PlainTextInputOptions = {
  placeholder?: string | PlainText;
  initialValue?: string;
  minLength?: number;
  maxLength?: number;
  multiline?: boolean;
  // TODO dispatchActionConfig
  focusOnLoad?: boolean;
};

export default class PlainTextInput implements BlockKitElement {
  readonly actionId: string;
  readonly placeholder?: PlainText;
  readonly initialValue?: string;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly multiline?: boolean;
  // TODO dispatchActionConfig
  readonly focusOnLoad?: boolean;

  constructor(actionId: string, options?: PlainTextInputOptions) {
    this.actionId = actionId;
    if (options?.placeholder) {
      this.placeholder = makePlainText(options.placeholder);
    }
    this.initialValue = options?.initialValue;
    this.minLength = options?.minLength;
    this.maxLength = options?.maxLength;
    this.multiline = options?.multiline;
    // TODO dispatchActionConfig
    this.focusOnLoad = options?.focusOnLoad;
  }

  toJSON(): JsonValue {
    return {
      type: 'plain_text_input',
      action_id: this.actionId,
      placeholder: this.placeholder,
      initial_value: this.initialValue,
      multiline: this.multiline,
      min_length: this.minLength,
      max_length: this.maxLength,
      focus_on_load: this.focusOnLoad,
    };
  }
}
