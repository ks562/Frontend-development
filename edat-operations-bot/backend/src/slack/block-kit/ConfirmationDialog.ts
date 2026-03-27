/**
 * Slack Block Kit confirmation dialog
 *
 * https://api.slack.com/reference/block-kit/composition-objects#confirm
 */

import type { BlockKitElement } from './types';
import { Text, PlainText, makeText, makePlainText } from './text';
import { JsonValue } from '../../jsonUtil';

export enum ConfirmationDialogStyle {
  Primary = 'primary',
  Danger = 'danger',
}

type ConfirmationDialogOptions = {
  title: string | PlainText;
  text: string | Text;
  confirm: string | PlainText;
  deny: string | PlainText;
  style?: ConfirmationDialogStyle;
};

export class ConfirmationDialog implements BlockKitElement {
  private readonly title: PlainText;
  private readonly text: Text;
  private readonly confirm: PlainText;
  private readonly deny: PlainText;
  private readonly style?: ConfirmationDialogStyle;

  constructor(options: ConfirmationDialogOptions) {
    this.title = makePlainText(options.title);
    this.text = makeText(options.text);
    this.confirm = makePlainText(options.confirm);
    this.deny = makePlainText(options.deny);
    this.style = options.style;
  }

  toJSON(): JsonValue {
    return {
      title: this.title,
      text: this.text,
      confirm: this.confirm,
      deny: this.deny,
      style: this.style,
    };
  }
}
