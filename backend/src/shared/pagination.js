/**
 * Pagination for list endpoints.
 *
 * Request:  ?page=1&pageSize=20   (page starts at 1, pageSize at most 100)
 * Response: { "data": [...], "page": 1, "pageSize": 20, "total": 57 }
 */
import { z } from 'zod';

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Zod schema for the page query parameters. Use it inside a route's `query` schema. */
export const pageQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  })
  .strict();

/** Turns page numbers into the row offset and limit used in SQL. */
export const toOffset = ({ page, pageSize }) => ({ offset: (page - 1) * pageSize, limit: pageSize });

/** Builds the standard list response. */
export const pageResponse = (data, { page, pageSize }, total) => ({ data, page, pageSize, total });
