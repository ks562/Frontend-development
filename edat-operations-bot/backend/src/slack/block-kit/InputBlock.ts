/**
 * Slack Block Kit input block
 *
 * https://api.slack.com/reference/block-kit/blocks#input
 */

import type { BlockKitElement } from './types';
import { PlainText, makePlainText } from './text';
import PlainTextInput from './PlainTextInput';
import type { SelectMenu } from './SelectMenu';
import { JsonValue } from '../../jsonUtil';

type InputElement = PlainTextInput | SelectMenu;
// TODO | Checkbox
// TODO | RadioButton
// TODO | MultiSelectMenu
// TODO | DatePicker

type InputBlockOptions = {
  label: string | PlainText;
  element: InputElement;
  dispatchAction?: boolean;
  blockId?: string;
  hint?: string | PlainText;
  optional?: boolean;
};

export default class InputBlock implements BlockKitElement {
  readonly label: PlainText;
  readonly element: InputElement;
  readonly dispatchAction?: boolean;
  readonly blockId?: string;
  readonly hint?: PlainText;
  readonly optional?: boolean;

  constructor(options: InputBlockOptions) {
    this.label = makePlainText(options.label);
    this.element = options.element;
    this.dispatchAction = options.dispatchAction;
    this.blockId = options.blockId;
    if (options.hint) {
      this.hint = makePlainText(options.hint);
    }
    this.optional = options.optional;
  }

  toJSON(): JsonValue {
    return {
      type: 'input',
      label: this.label,
      element: this.element,
      dispatch_action: this.dispatchAction,
      block_id: this.blockId,
      hint: this.hint,
      optional: this.optional,
    };
  }
}
