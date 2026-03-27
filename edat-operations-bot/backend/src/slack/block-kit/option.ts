/**
 * Slack Block Kit option and option group elements
 *
 * https://api.slack.com/reference/block-kit/composition-objects#option
 * https://api.slack.com/reference/block-kit/composition-objects#option_group
 */

/* eslint-disable max-classes-per-file */

import type { BlockKitElement } from './types';
import { Text, PlainText, makeText, makePlainText } from './text';
import { JsonValue } from '../../jsonUtil';

type OptionOptions = {
  description?: string | PlainText;
  url?: string;
};

export class Option implements BlockKitElement {
  readonly text: Text;
  readonly value: string;
  readonly description?: PlainText;
  readonly url?: string;

  constructor(text: string | Text, value?: string, options?: OptionOptions) {
    this.text = makeText(text);
    if (value) {
      this.value = value;
    } else {
      this.value = this.text.value;
    }
    if (options?.description) {
      this.description = makePlainText(options.description);
    }
    this.url = options?.url;
  }

  toJSON(): JsonValue {
    return {
      text: this.text,
      value: this.value,
      description: this.description,
      url: this.url,
    };
  }
}

export type BareOption = {
  text: string;
  value: string;
};

export type MakeOptionInput = string | BareOption | Option;

export function makeOption(value: MakeOptionInput) {
  if (value instanceof Option) {
    return value;
  }
  if (typeof value === 'string') {
    return new Option(value);
  }
  return new Option(value.text, value.value);
}

export class OptionGroup implements BlockKitElement {
  private readonly label: PlainText;
  private readonly options: Option[];

  constructor(label: string | PlainText, options: MakeOptionInput[]) {
    this.label = makePlainText(label);
    this.options = options.map(makeOption);
  }

  toJSON(): JsonValue {
    return {
      label: this.label,
      options: this.options,
    };
  }
}
