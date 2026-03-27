import type { Knex } from 'knex';
import {
  OutageNotificationCreateRequest,
  OutageNotificationRepo,
  OutageNotification,
} from './index';

// import { NotFoundError } from '../errors';

type OutageNotificationRow = {
  id: number;
  impact: string;
  type: string;
  platform: string;
  vendor_link: string;
  title: string;
  body: string;
  status: string;
  yammer_post_id: number;
  created_at: Date;
  updated_at: Date;
};

const mapOutageNotificationRow = (row: OutageNotificationRow): OutageNotification => ({
  id: row.id,
  impactType: row.impact,
  typeOfIssue: row.type,
  impactedTool: row.platform,
  vendorLink: row.vendor_link,
  titleText: row.title,
  bodyText: row.body,
  status: row.status,
  yammerPostId: row.yammer_post_id,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export default class OutageNotificationDbRepo implements OutageNotificationRepo {
  private readonly db: Knex;

  constructor(db: Knex) {
    this.db = db;
  }

  async create(
    outageNotification: OutageNotificationCreateRequest,
    yammerPostId: number
  ): Promise<OutageNotification> {
    const insertedOutageNotification = await this.db<OutageNotificationRow>(
      'outage_notification'
    ).insert(
      {
        impact: outageNotification.impactType,
        type: outageNotification.typeOfIssue,
        platform: outageNotification.impactedTool,
        vendor_link: outageNotification.vendorLink,
        title: outageNotification.titleText,
        body: outageNotification.bodyText,
        status: 'active',
        yammer_post_id: yammerPostId,
      },
      '*'
    );
    return mapOutageNotificationRow(insertedOutageNotification[0]);
  }
}
