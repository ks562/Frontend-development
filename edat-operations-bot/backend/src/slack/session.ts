/**
 * Slack Session Storage
 *
 * Modal flows in Slack consist of multiple requests back and forth
 * between Slack and our backend server. Some data, a "session", needs
 * to be kept in-between these requests. The session store safely stores
 * the session data and keeps data from different modal flows separate.
 *
 * Storing the data in an external database, such as Redis, allows our
 * backend to more easily scale horizontally. Storing the session data
 * externally makes it accessible to any instance of our backend,
 * which means requests in the same session do not need to be routed to
 * the same instance ever time.
 *
 * We cannot use the normal Fastify session middleware's since user
 * requests are proxied through Slack before reaching our backend.
 */

/* eslint-disable max-classes-per-file */

import { randomBytes } from 'crypto';

import Redis from 'ioredis';

type MessageThread = {
  type: 'thread';
  channelId: string;
  // ts is a value that uniquely identifies a message in a conversation.
  // The value contains a timestamp, which is why it is named "ts".
  ts: string;
};

// TODO in the future we should also support responding via DM
type DirectMessage = {
  type: 'dm';
  userId: string;
};

/**
 * This type describes the data that is stored in each session
 */
export type SlackSession = {
  id: string;
  respondUsing?: MessageThread | DirectMessage;
};

function generateSessionId() {
  return randomBytes(16).toString('hex');
}

/**
 * Create a new session object with the fields initialized to defaults.
 */
function makeNewSession(): SlackSession {
  return {
    id: generateSessionId(),
    respondUsing: undefined,
  };
}

/**
 * Interface provided by all Slack session store implementations.
 */
export interface SlackSessionStore {
  /*
   * Create a new empty session, store, and return it
   */
  newSession(): Promise<SlackSession>;
  /*
   * Retrieve a session by its ID
   *
   * @param id - The ID of the session
   *
   * @throws When a session is not found.
   */
  getSession(id: string): Promise<SlackSession>;
  /*
   * Save updates to a session to the store.
   *
   * @param session - the updated session object to save
   */
  saveSession(session: SlackSession): Promise<void>;
}

/**
 * Serialized session used for in-memory storage
 */
type SlackSessionMemory = {
  sessionJson: string;
  expiresAt: Date;
};

/**
 * In-memory implementation of the Slack session store
 *
 * Stores Slack sessions in the backend instance's memory. This can be
 * used for unit testing and local development.
 */
export class SlackSessionStoreMemory implements SlackSessionStore {
  private sessionTtl = 15 * 60 * 1000; // 15 minutes in ms
  private readonly storage: Record<string, SlackSessionMemory> = {};

  private getExpirationTime(): Date {
    return new Date(Date.now() + this.sessionTtl);
  }

  async newSession(): Promise<SlackSession> {
    const session = makeNewSession();
    await this.saveSession(session);
    return Promise.resolve(session);
  }

  getSession(id: string): Promise<SlackSession> {
    // Retrieve session
    const record = this.storage[id];
    if (!record) {
      return Promise.reject(new Error('Session not found! It is probably expired.'));
    }
    const { sessionJson, expiresAt } = record;

    // Check for expiration
    const now = new Date();
    if (expiresAt < now) {
      // Remove expired session from storage
      delete this.storage[id];
      return Promise.reject(new Error('Session not found! It is probably expired.'));
    }

    return Promise.resolve(JSON.parse(sessionJson));
  }

  saveSession(session: SlackSession): Promise<void> {
    this.storage[session.id] = {
      // Serialize session to JSON to simulate other session stores
      sessionJson: JSON.stringify(session),
      // Refresh expiration time
      expiresAt: this.getExpirationTime(),
    };
    return Promise.resolve();
  }
}

/**
 * Redis implementation of the Slack session store
 *
 * Stores Slack sessions in a Redis server.
 */
export class SlackSessionStoreRedis {
  private sessionTtl = 15 * 60; // 15 minutes in seconds
  private readonly redis: Redis;

  constructor(redis: Redis) {
    this.redis = redis;
  }

  // eslint-disable-next-line class-methods-use-this
  private getRedisKey(id: string): string {
    // Prefix session ID to avoid clashes with other stuff in Redis
    return `session:${id}`;
  }

  async newSession(): Promise<SlackSession> {
    const session = makeNewSession();
    await this.saveSession(session);
    return session;
  }

  async getSession(id: string): Promise<SlackSession> {
    const sessionJson = await this.redis.get(this.getRedisKey(id));
    if (!sessionJson) {
      throw new Error('Session not found! It is probably expired.');
    }
    return JSON.parse(sessionJson);
  }

  async saveSession(session: SlackSession): Promise<void> {
    const key = this.getRedisKey(session.id);
    const sessionJson = JSON.stringify(session);
    await this.redis.set(key, sessionJson, 'EX', this.sessionTtl);
  }
}
