import { prisma } from '../common/utils/prisma.js';
import { Errors } from '../common/errors/AppError.js';
import { CreateMenuItemInput, UpdateMenuItemInput } from './menu.schema.js';

export const menuService = {
  async create(restaurantId: string, input: CreateMenuItemInput) {
    return prisma.menuItem.create({
      data: { ...input, restaurantId },
    });
  },

  async list(restaurantId: string, onlyAvailable = false) {
    return prisma.menuItem.findMany({
      where: {
        restaurantId,
        isDeleted: false,
        ...(onlyAvailable ? { isAvailable: true } : {}),
      },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
  },

  async getById(restaurantId: string, menuItemId: string) {
    const item = await prisma.menuItem.findFirst({
      where: { id: menuItemId, restaurantId, isDeleted: false },
    });
    if (!item) throw Errors.notFound('Menu item not found');
    return item;
  },

  async update(restaurantId: string, menuItemId: string, input: UpdateMenuItemInput) {
    await menuService.getById(restaurantId, menuItemId); // throws 404 if not found/wrong restaurant
    return prisma.menuItem.update({
      where: { id: menuItemId },
      data: input,
    });
  },

  async delete(restaurantId: string, menuItemId: string) {
    await menuService.getById(restaurantId, menuItemId);
    return prisma.menuItem.update({
      where: { id: menuItemId },
      data: { isDeleted: true },
    });
  },
};
