import { FastifyInstance } from 'fastify';
import { authenticate } from '../common/middleware/authenticate.js';
import { tenantGuard } from '../common/middleware/tenantGuard.js';
import { closingController } from './closing.controller.js';

export async function closingRoutes(fastify: FastifyInstance) {
  const managerGuard = tenantGuard({ roles: ['owner', 'manager'] });

  // Expected revenue for a date — owner/manager only
  fastify.get(
    '/restaurants/:restaurantId/inventory/closing/expected-revenue',
    { preHandler: [authenticate, managerGuard] },
    closingController.getExpectedRevenue,
  );

  // Closing sessions list — owner/manager only
  fastify.get(
    '/restaurants/:restaurantId/inventory/closing/sessions',
    { preHandler: [authenticate, managerGuard] },
    closingController.getClosingSessions,
  );

  // Daily closing + reconciliation — owner/manager only
  fastify.post(
    '/restaurants/:restaurantId/inventory/closing',
    { preHandler: [authenticate, managerGuard] },
    closingController.createClosing,
  );

  // Per-item variance history — owner/manager only
  fastify.get(
    '/restaurants/:restaurantId/inventory/variance',
    { preHandler: [authenticate, managerGuard] },
    closingController.getVariance,
  );
}
