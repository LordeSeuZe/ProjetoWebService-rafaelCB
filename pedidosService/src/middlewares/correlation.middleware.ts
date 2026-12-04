import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'node:crypto';

export function correlationMiddleware(req: Request, res: Response, next: NextFunction) {
    const recebido = req.headers['x-correlation-id'];
    const correlationId = typeof recebido === 'string' ? recebido : randomUUID();

    res.locals.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);

    next();
}