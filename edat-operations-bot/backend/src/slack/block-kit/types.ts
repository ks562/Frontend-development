/**
 * General types for Block Kit helper library
 *
 * https://api.slack.com/block-kit
 */

import { JsonValue } from '../../jsonUtil';

export interface BlockKitElement {
  // toJSON() allows us to do JSON.stringify() on BlockKitElements
  toJSON(): JsonValue;
}
