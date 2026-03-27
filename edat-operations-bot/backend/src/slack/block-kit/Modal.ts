import type { BlockKitElement } from './types';
import { PlainText, makePlainText } from './text';
import type InputBlock from './InputBlock';
import type SectionBlock from './SectionBlock';
import { JsonValue } from '../../jsonUtil';

type ModalBlock = InputBlock | SectionBlock;
// | ActionsBlock
// | ContextBlock
// | DividerBlock
// | HeaderBlock
// | ImageBlock
// | VideoBlock

type ModalOptions = {
  title: string | PlainText;
  blocks?: ModalBlock[];
  close?: string | PlainText;
  submit?: string | PlainText;
  privateMetadata?: string;
  callbackId?: string;
  externalId?: string;
  clearOnClose?: boolean;
  notifyOnClose?: boolean;
  submitDisabled?: boolean;
};

export default class Modal implements BlockKitElement {
  readonly title: PlainText;
  private blocks: ModalBlock[];
  readonly close?: PlainText;
  readonly submit?: PlainText;
  // Private metadata is used by our app to store session ID
  readonly privateMetadata?: string;
  readonly callbackId?: string;
  readonly externalId?: string;
  readonly clearOnClose?: boolean;
  readonly notifyOnClose?: boolean;
  readonly submitDisabled?: boolean;

  constructor(options: ModalOptions) {
    this.title = makePlainText(options.title);
    this.blocks = options.blocks ?? [];
    if (options.close) {
      this.close = makePlainText(options.close);
    }
    if (options.submit) {
      this.submit = makePlainText(options.submit);
    }
    this.privateMetadata = options.privateMetadata;
    this.callbackId = options.callbackId;
    this.externalId = options.externalId;
    this.clearOnClose = options.clearOnClose;
    this.notifyOnClose = options.notifyOnClose;
    this.submitDisabled = options.submitDisabled;
  }

  addBlock(block: ModalBlock) {
    this.blocks.push(block);
  }

  toJSON(): JsonValue {
    return {
      type: 'modal',
      title: this.title,
      blocks: this.blocks,
      close: this.close,
      submit: this.submit,
      private_metadata: this.privateMetadata,
      callback_id: this.callbackId,
      external_id: this.externalId,
      clear_on_close: this.clearOnClose,
      notify_on_close: this.notifyOnClose,
      submit_disabled: this.submitDisabled,
    };
  }
}
