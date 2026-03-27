/*
 * Middleware for displaying messages on next page render.
 */

import type { Request, Response, NextFunction } from 'express';

export default function flashMiddleware(req: Request, res: Response, next: NextFunction) {
  req.flash = (message: string, type = 'info') => {
    req.session.flash = req.session.flash ?? [];
    req.session.flash.push({ type, message });
  };

  const originalRender = res.render;
  res.render = (view: string, callback?: (err: Error, html: string) => void) => {
    res.locals.flashMessages = req.session.flash;
    delete req.session.flash;
    originalRender.apply(res, [view, callback]);
  };

  next();
}
