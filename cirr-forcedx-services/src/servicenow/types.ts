/* eslint-disable camelcase */

export interface ServiceNowError {
  detail?: string;
  message?: string;
}

export interface ServiceNowChangeRequest {
  number: string;
  approval: string;
}

/* eslint-enable camelcase */

export interface ServiceNowClient {
  getChangeRequest(changeRequestNumber: string): Promise<ServiceNowChangeRequest>;
}
