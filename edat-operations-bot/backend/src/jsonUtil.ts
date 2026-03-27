export interface Jsonable {
  // eslint-disable-next-line no-use-before-define
  toJSON(): JsonValue;
}

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | { [key: string]: JsonValue | undefined }
  | Array<JsonValue>
  | Jsonable;

export function jsonRoundTrip(input: JsonValue): JsonValue {
  return JSON.parse(JSON.stringify(input));
}

export function prettyJson(input: JsonValue, indent = 2): string {
  return JSON.stringify(input, null, indent);
}
