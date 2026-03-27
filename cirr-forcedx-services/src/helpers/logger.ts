import pino from 'pino';

let transport;

if (process.env.NODE_ENV === 'development') {
  transport = {
    target: 'pino-pretty',
    options: {
      colorize: true,
    },
  };
}

export const rootLogger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport,
});
