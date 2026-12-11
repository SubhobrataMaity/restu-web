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
    const items = await prisma.menuItem.findMany({
      where: {
        restaurantId,
        isDeleted: false,
        ...(onlyAvailable ? { isAvailable: true } : {}),
      },
      orderBy: [{ category: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
    });
    const recipes = await prisma.recipe.findMany({
      where: { restaurantId, menuItemId: { in: items.map((item) => item.id) } },
      select: {
        menuItemId: true,
        quantityRequiredPerUnit: true,
        inventoryItem: {
          select: {
            isActive: true,
            netInventory: {
              where: { restaurantId },
              select: { quantityAvailable: true },
            },
          },
        },
      },
    });

    const availableServingsByMenuItem = new Map<string, number>();
    for (const recipe of recipes) {
      const availableStock = recipe.inventoryItem.isActive
        ? recipe.inventoryItem.netInventory[0]?.quantityAvailable
        : undefined;
      const servings = availableStock
        ? availableStock.div(recipe.quantityRequiredPerUnit).floor().toNumber()
        : 0;
      const currentLimit = availableServingsByMenuItem.get(recipe.menuItemId);
      availableServingsByMenuItem.set(
        recipe.menuItemId,
        currentLimit === undefined ? servings : Math.min(currentLimit, servings),
      );
    }

    return items.map((item) => ({
      ...item,
      availableServings: availableServingsByMenuItem.get(item.id) ?? null,
    }));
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
