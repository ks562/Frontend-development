import { SlackSessionStoreMemory } from './session';

describe('SlackSessionStoreMemory', () => {
  const store = new SlackSessionStoreMemory();

  test('new sessions are properly initialized', async () => {
    const session = await store.newSession();

    expect(session.id).toHaveLength(32);
    expect(session.respondUsing).toBeUndefined();
  });

  test('sessions can be retrieved', async () => {
    const session = await store.newSession();
    const retrievedSession = await store.getSession(session.id);

    expect(retrievedSession).toEqual(session);
  });

  test('sessions can be updated', async () => {
    const session = await store.newSession();
    session.respondUsing = {
      type: 'thread',
      channelId: 'C0U1TALGP',
      ts: '1516229207.000133',
    };
    await store.saveSession(session);
    const retrievedSession = await store.getSession(session.id);

    expect(retrievedSession).toEqual(session);
  });

  test('retrieving non-existing session throws error', () => {
    const sessionPromise = store.getSession('bad_session_id');
    expect(sessionPromise).rejects.toThrow('Session not found! It is probably expired.');
  });
});
