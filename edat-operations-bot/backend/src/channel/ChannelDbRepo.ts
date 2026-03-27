import type { Knex } from 'knex';

import type { Channel, ChannelRepo } from '.';
import AssignmentGroupDbRepo from '../assignmentGroup/AssignmentGroupDbRepo';
import { NotFoundError } from '../errors';

export const DEFAULT_ASSIGNMENT_GROUP = 'OTHER-EDAT-SUPPORT';

type ChannelRow = {
  id: number;
  channel_id: string;
  name: string;
  assignment_group_id: number | null;
  created_at: Date;
  updated_at: Date;
};

const mapChannelRow = (row: ChannelRow): Channel => ({
  id: row.id,
  channelId: row.channel_id,
  name: row.name,
  assignmentGroupId: row.assignment_group_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export default class ChannelDbRepo implements ChannelRepo {
  private readonly db: Knex;

  constructor(db: Knex) {
    this.db = db;
  }

  async create(channelId: string, name: string, assignmentGroupId: number): Promise<Channel> {
    const insertedChannels = await this.db<ChannelRow>('channels').insert(
      { channel_id: channelId, name, assignment_group_id: assignmentGroupId },
      '*'
    );
    return mapChannelRow(insertedChannels[0]);
  }

  async retrieveAll(pageSize: number, cursor: number): Promise<Channel[]> {
    const rows = await this.db<ChannelRow>('channels')
      .select()
      .orderBy('name')
      .limit(pageSize)
      .offset(cursor);
    return rows.map(mapChannelRow);
  }

  async retrieve(id: number): Promise<Channel> {
    const channel = await this.db<ChannelRow>('channels').first().where({ id });
    if (!channel) {
      throw new NotFoundError(`Channel with ID "${id}" not found.`);
    }
    return mapChannelRow(channel);
  }

  async retrieveAssignmentGroupByChannelId(channelId: string): Promise<string> {
    const assignmentGroupRepo = new AssignmentGroupDbRepo(this.db);
    const channelRow = await this.db<ChannelRow>('channels')
      .first()
      .where({ channel_id: channelId });
    if (!channelRow || !channelRow.assignment_group_id) {
      return DEFAULT_ASSIGNMENT_GROUP;
    }
    const assignmentGroupRow = await assignmentGroupRepo.retrieve(channelRow.assignment_group_id);
    return assignmentGroupRow.name;
  }

  async update(
    id: number,
    newChannelId: string,
    newName: string,
    newAssignmentGroupId: number
  ): Promise<Channel> {
    const updatedChannels = await this.db<ChannelRow>('channels')
      .update(
        { channel_id: newChannelId, name: newName, assignment_group_id: newAssignmentGroupId },
        '*'
      )
      .where({ id });
    if (updatedChannels.length < 1) {
      throw new NotFoundError(`Channel with ID "${id}" not found.`);
    }
    return mapChannelRow(updatedChannels[0]);
  }

  async delete(id: number): Promise<void> {
    await this.db<ChannelRow>('channels').where({ id }).del();
  }
}
