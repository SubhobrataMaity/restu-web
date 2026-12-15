import { prisma } from '../common/utils/prisma.js';
import { Errors } from '../common/errors/AppError.js';
import { Prisma } from '@prisma/client';
import {
  CreateMenuCategoryInput,
  CreateMenuItemInput,
  UpdateMenuItemInput,
} from './menu.schema.js';

export const menuService = {
  async listCategories(restaurantId: string) {
    return prisma.menuCategory.findMany({
      where: { restaurantId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  },

  async createCategory(restaurantId: string, input: CreateMenuCategoryInput) {
    try {
      const currentOrder = await prisma.menuCategory.aggregate({
        where: { restaurantId },
        _max: { sortOrder: true },
      });
      return await prisma.menuCategory.create({
        data: {
          restaurantId,
          name: input.name,
          sortOrder: (currentOrder._max.sortOrder ?? -1) + 1,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw Errors.conflict(`Category "${input.name}" already exists`);
      }
      throw error;
    }
  },

  async deleteCategory(restaurantId: string, categoryId: string) {
    return prisma.$transaction(async (tx) => {
      const category = await tx.menuCategory.findFirst({
        where: { id: categoryId, restaurantId },
        select: { id: true, name: true },
      });
      if (!category) throw Errors.notFound('Menu category not found');

      await tx.menuItem.updateMany({
        where: { restaurantId, category: category.name },
        data: { category: null },
      });

      await tx.menuCategory.delete({ where: { id: category.id } });
    });
  },

  async create(restaurantId: string, input: CreateMenuItemInput) {
    if (input.category?.trim()) {
      const category = await prisma.menuCategory.findUnique({
        where: { restaurantId_name: { restaurantId, name: input.category.trim() } },
        select: { id: true },
      });
      if (!category) throw Errors.badRequest('Select a category belonging to this restaurant');
    }

    return prisma.menuItem.create({
      data: { ...input, category: input.category?.trim() || null, restaurantId },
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
    const categoryName = input.category?.trim();
    if (categoryName) {
      const category = await prisma.menuCategory.findUnique({
        where: { restaurantId_name: { restaurantId, name: categoryName } },
        select: { id: true },
      });
      if (!category) throw Errors.badRequest('Select a category belonging to this restaurant');
    }

    return prisma.menuItem.update({
      where: { id: menuItemId },
      data: {
        ...input,
        ...(input.category !== undefined ? { category: categoryName || null } : {}),
      },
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
