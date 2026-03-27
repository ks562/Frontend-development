import mrkdwn from './mrkdwn';

test('template with now substitutions', () => {
  expect(mrkdwn`no substitutions here`.value).toEqual('no substitutions here');
});

test('escapes <, >, and & in input', () => {
  const input = '2 > 1 & 2 < 3';
  expect(mrkdwn`Did you know ${input}?`.value).toEqual('Did you know 2 &gt; 1 &amp; 2 &lt; 3?');
});

test('italic visual style', () => {
  expect(mrkdwn`Just giving some ${mrkdwn.italic('emphasis')}`.value).toEqual(
    'Just giving some _emphasis_'
  );
});

test('bold visual style', () => {
  expect(mrkdwn`Testing some ${mrkdwn.bold('bold')} styling`.value).toEqual(
    'Testing some *bold* styling'
  );
});

test('strikethrough visual style', () => {
  expect(mrkdwn`Do ${mrkdwn.strikethrough('not')} read this text`.value).toEqual(
    'Do ~not~ read this text'
  );
});

test('inline code', () => {
  expect(mrkdwn`Press ${mrkdwn.code('ctrl + b')} for bold`.value).toEqual(
    'Press `ctrl + b` for bold'
  );
});

test('code block', () => {
  const codeBlock = `
echo "Testing out a code block"
`;
  expect(mrkdwn`Try this out:\n${mrkdwn.codeblock(codeBlock)}`.value).toEqual(`Try this out:
\`\`\`
echo "Testing out a code block"
\`\`\``);
});

test('block quote', () => {
  const q = 'Do or do not there is no try\n- Yoda';
  expect(mrkdwn`Here's a quote:${mrkdwn.blockquote(q)}`.value).toEqual(
    "Here's a quote:\n> Do or do not there is no try\n> - Yoda\n"
  );
});

test('unordered list', () => {
  const l = ['Item 1', 2, 3.0];
  expect(mrkdwn`Here's a list:${mrkdwn.unorderedList(l)}`.value).toEqual(
    "Here's a list:\n• Item 1\n• 2\n• 3\n"
  );
});

test('ordered list', () => {
  const l = ['Item 1', 2, 3.0];
  expect(mrkdwn`Here's a list:${mrkdwn.orderedList(l)}`.value).toEqual(
    "Here's a list:\n1. Item 1\n2. 2\n3. 3\n"
  );
});

test('raw link', () => {
  expect(mrkdwn`Lilly: ${mrkdwn.link('https://www.lilly.com')}`.value).toEqual(
    'Lilly: <https://www.lilly.com>'
  );
});

test('pretty link', () => {
  expect(mrkdwn`Go to ${mrkdwn.link('https://www.lilly.com', 'Lilly')}`.value).toEqual(
    'Go to <https://www.lilly.com|Lilly>'
  );
});

test('emoji', () => {
  expect(mrkdwn`It's Friday ${mrkdwn.emoji('smile')}`.value).toEqual("It's Friday :smile:");
});

test('reference channel', () => {
  expect(mrkdwn`Why not join ${mrkdwn.channel('C024BE7LR')}?`.value).toEqual(
    'Why not join <#C024BE7LR>?'
  );
});

test('mention user', () => {
  expect(
    mrkdwn`Hey ${mrkdwn.mentionUser('U024BE7LH')}, thanks for submitting your report.`.value
  ).toEqual('Hey <@U024BE7LH>, thanks for submitting your report.');
});

test('mention group', () => {
  expect(
    mrkdwn`Hey ${mrkdwn.mentionGroup('SAZ94GDB8')}, there's a new task in your queue.`.value
  ).toEqual("Hey <!subteam^SAZ94GDB8>, there's a new task in your queue.");
});

describe('date', () => {
  const d = new Date(Date.UTC(2022, 1, 2, 3, 4, 5));

  test('default date formatting', () => {
    expect(mrkdwn`${mrkdwn.date(d)}`.value).toEqual(
      '<!date^1643771045^{date} {time}|2022-02-02T03:04:05.000Z>'
    );
  });

  test('date with custom format', () => {
    expect(mrkdwn`${mrkdwn.date(d, { format: '{date_long}' })}`.value).toEqual(
      '<!date^1643771045^{date_long}|2022-02-02T03:04:05.000Z>'
    );
  });

  test('linked date', () => {
    expect(mrkdwn`${mrkdwn.date(d, { link: 'https://www.lilly.com' })}`.value).toEqual(
      '<!date^1643771045^{date} {time}^https://www.lilly.com|2022-02-02T03:04:05.000Z>'
    );
  });

  test('date with custom fallback', () => {
    expect(mrkdwn`${mrkdwn.date(d, { fallback: '02 Feb 2022 03:04:05 GMT' })}`.value).toEqual(
      '<!date^1643771045^{date} {time}|02 Feb 2022 03:04:05 GMT>'
    );
  });
});
