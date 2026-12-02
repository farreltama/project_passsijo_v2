/**
 * Answers every unknown route with the standard 404 error body.
 * Registered after all routes and before the error handler.
 */
import { notFound } from '../shared/errors.js';

export function routeNotFound() {
  return (_req, _res, next) => next(notFound('ROUTE_NOT_FOUND', 'This address does not exist.'));
}
