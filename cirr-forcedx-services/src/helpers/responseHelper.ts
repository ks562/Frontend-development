/*
 * Express Response Helpers
 */

import { Response } from 'express';

import { DecoratedError } from './errors';

export interface ApiResponseBody<T, E = any> {
  type: string;
  message: string;
  data?: T;
  error?: E;
}

export function sendError(res: Response, err: DecoratedError) {
  const status = err.httpStatus || 500;
  let message = 'Internal server error';
  let context = {};
  if (err.isUserSafe) {
    message = err.message || message;
    context = err.context;
  }
  res.status(status);
  res.send({
    type: 'error',
    message,
    error: context,
  });
}

interface SendOptions {
  httpStatus?: number;
  message?: string;
}

export function sendSuccess<T>(res: Response, data: T, options: SendOptions = {}) {
  const status = options.httpStatus || 200;
  const message = options.message || 'success';
  res.status(status);
  res.send({
    type: 'success',
    message,
    data,
  });
}
