/**
 * Worker job `research_publish`: publishes APPROVED research versions whose scheduled
 * publication time has come (see research.service.js publishDue).
 */
/** @param {{ service: ReturnType<import('./research.service.js').createResearchService> }} deps */
export function createResearchPublishJob({ service, perTick = 10 }) {
  return {
    name: 'research_publish',
    run: () => service.publishDue({ limit: perTick }),
  };
}
