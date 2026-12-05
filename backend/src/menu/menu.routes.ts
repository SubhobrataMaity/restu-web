import { FastifyInstance } from 'fastify';
import { authenticate } from '../common/middleware/authenticate.js';
import { tenantGuard } from '../common/middleware/tenantGuard.js';
import { menuController } from './menu.controller.js';

export async function menuRoutes(fastify: FastifyInstance) {
  const anyMemberGuard = tenantGuard();
  const managerGuard = tenantGuard({ roles: ['owner', 'manager'] });

  // All staff can view the menu
  fastify.get(
    '/restaurants/:restaurantId/menu',
    { preHandler: [authenticate, anyMemberGuard] },
    menuController.list,
  );

  fastify.get(
    '/restaurants/:restaurantId/menu/:menuItemId',
    { preHandler: [authenticate, anyMemberGuard] },
    menuController.getById,
  );

  // Only owner/manager can manage menu items
  fastify.post(
    '/restaurants/:restaurantId/menu',
    { preHandler: [authenticate, managerGuard] },
    menuController.create,
  );

  fastify.patch(
    '/restaurants/:restaurantId/menu/:menuItemId',
    { preHandler: [authenticate, managerGuard] },
    menuController.update,
  );

  fastify.delete(
    '/restaurants/:restaurantId/menu/:menuItemId',
    { preHandler: [authenticate, managerGuard] },
    menuController.delete,
  );
}
