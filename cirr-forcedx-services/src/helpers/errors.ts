/* eslint-disable max-classes-per-file */

export class DecoratedError extends Error {
  readonly httpStatus?: number;
  isUserSafe?: boolean;
  readonly context?: any;

  constructor(message: string, httpStatus = 500, context: any = undefined) {
    super(message);
    this.httpStatus = httpStatus;
    this.isUserSafe = false;
    this.context = context;
  }
}

export class UserSafeError extends DecoratedError {
  constructor(message: string, httpStatus = 500, context: any = undefined) {
    super(message, httpStatus, context);
    this.isUserSafe = true;
  }
}
