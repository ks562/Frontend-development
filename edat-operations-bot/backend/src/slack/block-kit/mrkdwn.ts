/*
 * Template tag for making messages in the Slack mrkdwn format.
 *
 * https://api.slack.com/reference/surfaces/formatting#basics
 */

import type { BlockKitElement } from './types';
import { JsonValue } from '../../jsonUtil';

type TextOptions = {
  emoji?: boolean;
  verbatim?: boolean;
};

export class MrkdwnText implements BlockKitElement {
  readonly value: string;
  private readonly options?: TextOptions;

  constructor(value: string, options?: TextOptions) {
    this.value = value;
    this.options = options;
  }

  toJSON(): JsonValue {
    return {
      type: 'mrkdwn',
      text: this.value,
      ...this.options,
    };
  }
}

// This private value is used to mark things that have already been escaped
const isMrkdwnSafe = Symbol('isMrkdwnSafe');

/**
 * Mark input string as being escaped to avoid double escaping
 */
function markAsSafe(input: string | MrkdwnText): MrkdwnText {
  let output: MrkdwnText;
  if (input instanceof MrkdwnText) {
    output = input;
  } else {
    output = new MrkdwnText(input);
  }
  Object.defineProperty(output, isMrkdwnSafe, {
    value: true,
    enumerable: false,
  });
  return output;
}

/**
 * Escape Slack mrkdwn control characters in a string
 */
function escape(input: string): string {
  let output = input;
  // Replacement of "&" must be first
  output = output.replace(/&/g, '&amp;');
  output = output.replace(/</g, '&lt;');
  output = output.replace(/>/g, '&gt;');
  return output;
}

/**
 * Template string tag that escapes things for use with Slack mrkdwn
 */
function mrkdwnTemplateTag(strings: TemplateStringsArray, ...values: any[]): MrkdwnText {
  const pieces: string[] = [strings[0]];
  for (let i = 0; i < values.length; i += 1) {
    const substitution = values[i];
    if (substitution[isMrkdwnSafe]) {
      if (substitution instanceof MrkdwnText) {
        pieces.push(substitution.value);
      } else {
        pieces.push(substitution);
      }
    } else if (substitution instanceof MrkdwnText) {
      pieces.push(escape(substitution.value));
    } else {
      pieces.push(escape(substitution.toString()));
    }

    pieces.push(strings[i + 1]);
  }
  return markAsSafe(new MrkdwnText(pieces.join('')));
}

function wrap(wrapper: string, input: string): MrkdwnText {
  const output = wrapper + escape(input) + wrapper;
  return markAsSafe(output);
}

type DateOptions = {
  format?: string;
  link?: string;
  fallback?: string;
};

interface Mrkdwn {
  (strings: TemplateStringsArray, ...values: any[]): MrkdwnText;
  italic(input: string): MrkdwnText;
  bold(input: string): MrkdwnText;
  strikethrough(input: string): MrkdwnText;
  code(input: string): MrkdwnText;
  codeblock(input: string): MrkdwnText;
  blockquote(input: string): MrkdwnText;
  unorderedList(input: any[]): MrkdwnText;
  orderedList(input: any[]): MrkdwnText;
  link(input: string | URL, text?: string): MrkdwnText;
  emoji(name: string): MrkdwnText;
  channel(channelId: string): MrkdwnText;
  mentionUser(userId: string): MrkdwnText;
  mentionGroup(groupId: string): MrkdwnText;
  date(d: Date, options?: DateOptions): MrkdwnText;
}

const mrkdwn: Mrkdwn = Object.assign(mrkdwnTemplateTag, {
  italic(input: string): MrkdwnText {
    return wrap('_', input);
  },
  bold(input: string): MrkdwnText {
    return wrap('*', input);
  },
  strikethrough(input: string): MrkdwnText {
    return wrap('~', input);
  },
  code(input: string): MrkdwnText {
    return wrap('`', input);
  },
  codeblock(input: string): MrkdwnText {
    return wrap('```', input);
  },
  blockquote(input: string): MrkdwnText {
    const lines = escape(input).split('\n');
    const quotedLines = lines.map((l) => `> ${l}`);
    const output = `\n${quotedLines.join('\n')}\n`;
    return markAsSafe(output);
  },
  unorderedList(input: any[]): MrkdwnText {
    const lines = input.map((item) => `• ${escape(item.toString())}`);
    const output = `\n${lines.join('\n')}\n`;
    return markAsSafe(output);
  },
  orderedList(input: any[]): MrkdwnText {
    const lines = input.map((item, i) => `${i + 1}. ${escape(item.toString())}`);
    const output = `\n${lines.join('\n')}\n`;
    return markAsSafe(output);
  },
  link(input: string | URL, text?: string): MrkdwnText {
    let output = `<${escape(input.toString())}`;
    if (text) {
      output += `|${text}`;
    }
    output += '>';
    return markAsSafe(output);
  },
  emoji(name: string): MrkdwnText {
    return wrap(':', name);
  },
  channel(channelId: string): MrkdwnText {
    return markAsSafe(`<#${escape(channelId)}>`);
  },
  mentionUser(userId: string): MrkdwnText {
    return markAsSafe(`<@${escape(userId)}>`);
  },
  mentionGroup(groupId: string): MrkdwnText {
    return markAsSafe(`<!subteam^${escape(groupId)}>`);
  },
  date(d: Date, options: DateOptions = {}): MrkdwnText {
    let output = `<!date^${d.valueOf() / 1000}`;
    const format = escape(options.format ?? '{date} {time}');
    output += `^${format}`;
    if (options.link) {
      output += `^${escape(options.link)}`;
    }
    const fallback = escape(options.fallback ?? d.toISOString());
    output += `|${fallback}`;
    output += '>';
    return markAsSafe(output);
  },
});

export default mrkdwn;
