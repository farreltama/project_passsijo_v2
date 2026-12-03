/**
 * HTTP layer for market data.
 */
import { pageResponse } from '../../shared/pagination.js';

export function createMarketController({ marketService }) {
  return {
    /** GET /instruments?page=&pageSize= */
    async listInstruments(req, res) {
      const page = req.valid.query;
      const { data, total } = await marketService.listInstruments(page);
      res.json(pageResponse(data, page, total));
    },

    /** GET /instruments/:instrumentId */
    async getInstrument(req, res) {
      res.json(await marketService.getInstrument(req.valid.params.instrumentId));
    },

    /** GET /instruments/:instrumentId/quote */
    async getQuote(req, res) {
      res.json(await marketService.getLatestQuote(req.valid.params.instrumentId));
    },

    /** GET /instruments/:instrumentId/bars?from=&to= */
    async getBars(req, res) {
      res.json(await marketService.getBars(req.valid.params.instrumentId, req.valid.query));
    },

    /** GET /market/indices */
    async listIndices(_req, res) {
      res.json(await marketService.listIndices());
    },

    /** GET /market/sessions/today */
    async getTodaySession(_req, res) {
      res.json(await marketService.getTodaySession());
    },
  };
}
