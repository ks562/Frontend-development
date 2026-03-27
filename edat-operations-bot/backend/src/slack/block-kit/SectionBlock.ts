/**
 * Slack Block Kit input block
 *
 * https://api.slack.com/reference/block-kit/blocks#input
 */

import type { BlockKitElement } from './types';
import { Text, makeText } from './text';
import PlainTextInput from './PlainTextInput';
import type { SelectMenu } from './SelectMenu';
import { JsonValue } from '../../jsonUtil';

type ElementObject = PlainTextInput | SelectMenu;
// | Button
// | Checkbox
// | DatePicker
// | Image
// | MultiSelect
// | Overflow
// | RadioButtonGroup
// | TimePicker

// NOTE: At least text or fields must be set
type SectionBlockOptions = {
  text?: string | Text;
  blockId?: string;
  fields?: (string | Text)[];
  accessory?: ElementObject;
};

export default class SectionBlock implements BlockKitElement {
  readonly text?: Text;
  readonly blockId?: string;
  readonly fields?: Text[];
  readonly accessory?: ElementObject;

  constructor(options: SectionBlockOptions) {
    if (options.text) {
      this.text = makeText(options.text);
    }
    this.blockId = options.blockId;
    if (options.fields) {
      this.fields = options.fields.map(makeText);
    }
    this.accessory = options.accessory;
  }

  toJSON(): JsonValue {
    return {
      type: 'section',
      text: this.text,
      block_id: this.blockId,
      fields: this.fields,
      accessory: this.accessory,
    };
  }
}
