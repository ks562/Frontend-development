import { makeText, makePlainText, PlainText } from './text';
import mrkdwn from './mrkdwn';

describe('makeText', () => {
  test('makes plain_text from string', () => {
    expect(makeText('This is some plain text').toJSON()).toEqual({
      type: 'plain_text',
      text: 'This is some plain text',
    });
  });

  test('makes mrkdwn from string using mrkdwn', () => {
    expect(makeText(mrkdwn`This is some ${mrkdwn.italic('fancy')} text`).toJSON()).toEqual({
      type: 'mrkdwn',
      text: 'This is some _fancy_ text',
    });
  });

  test('passes through PlainText', () => {
    expect(makeText(new PlainText('This is some plain text')).toJSON()).toEqual({
      type: 'plain_text',
      text: 'This is some plain text',
    });
  });
});

describe('makePlainText', () => {
  test('makes plain_text from string', () => {
    expect(makePlainText('This is some plain text').toJSON()).toEqual({
      type: 'plain_text',
      text: 'This is some plain text',
    });
  });

  test('passes through PlainText', () => {
    expect(makePlainText(new PlainText('This is some plain text')).toJSON()).toEqual({
      type: 'plain_text',
      text: 'This is some plain text',
    });
  });
});
