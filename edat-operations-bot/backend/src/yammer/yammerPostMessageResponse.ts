export interface YammerMessage {
  id: number;
  group_id: number;
  body: {
    parsed: string;
    plain: string;
    rich: string;
  };
}

export interface YammerPostMessageResponse {
  messages: YammerMessage[];
}
