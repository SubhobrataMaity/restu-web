'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, get, patch, post, rPath } from '@/lib/api';
import type { MenuItem, FoodTag } from '@/lib/types';

export function useMenuItems(restaurantId: string, refetchInterval?: number) {
  return useQuery<MenuItem[]>({
    queryKey: ['menu', restaurantId],
    queryFn: ({ signal }) => get(rPath(restaurantId, '/menu'), { signal }),
    enabled: !!restaurantId,
    staleTime: 2 * 60_000,
    refetchInterval,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

export function useCreateMenuItem(restaurantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name: string;
      description?: string;
      price: number;
      category?: string;
      tag?: FoodTag;
      isAvailable?: boolean;
      sortOrder?: number;
    }) => post<MenuItem>(rPath(restaurantId, '/menu'), payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['menu', restaurantId] }),
  });
}

export function useUpdateMenuItem(restaurantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ menuItemId, ...payload }: {
      menuItemId: string;
      name?: string;
      description?: string;
      price?: number;
      category?: string;
      tag?: FoodTag;
      isAvailable?: boolean;
      sortOrder?: number;
    }) => patch<MenuItem>(rPath(restaurantId, `/menu/${menuItemId}`), payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['menu', restaurantId] }),
  });
}

export function useDeleteMenuItem(restaurantId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (menuItemId: string) =>
      del(rPath(restaurantId, `/menu/${menuItemId}`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['menu', restaurantId] }),
  });
}
