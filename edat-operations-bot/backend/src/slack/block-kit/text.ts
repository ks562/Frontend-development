/**
 * Slack Block Kit text elements
 *
 * https://api.slack.com/reference/block-kit/composition-objects#text
 */

/* eslint-disable max-classes-per-file */

import type { BlockKitElement } from './types';
import { MrkdwnText } from './mrkdwn';
import { JsonValue } from '../../jsonUtil';

type TextOptions = {
  emoji?: boolean;
  verbatim?: boolean;
};

export class PlainText implements BlockKitElement {
  readonly value: string;
  private readonly options?: TextOptions;

  constructor(value: string, options?: TextOptions) {
    this.value = value;
    this.options = options;
  }

  toJSON(): JsonValue {
    return {
      type: 'plain_text',
      text: this.value,
      ...this.options,
    };
  }
}

export type Text = PlainText | MrkdwnText;

/**
 * Helper for higher level components that need Text
 *
 * Allows higher level components to take string or Text as input and
 * turn it into the appropriate Text type
 */
export function makeText(input: string | Text): Text {
  if (input instanceof PlainText || input instanceof MrkdwnText) {
    return input;
  }
  return new PlainText(input);
}

/**
 * Helper for higher level components that need PlainText
 *
 * Allows higher level components to take string or PlainText as input
 * and turn it into the PlainText type
 */
export function makePlainText(input: string | PlainText): PlainText {
  if (input instanceof PlainText) {
    return input;
  }
  return new PlainText(input);
}
