import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertMarketplace } from "@shared/schema";

export function useMarketplaces() {
  return useQuery({
    queryKey: [api.marketplaces.list.path],
    queryFn: async () => {
      const res = await fetch(api.marketplaces.list.path);
      if (!res.ok) throw new Error("Failed to fetch marketplaces");
      return api.marketplaces.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateMarketplace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: InsertMarketplace) => {
      const res = await fetch(api.marketplaces.create.path, {
        method: api.marketplaces.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.marketplaces.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to create marketplace");
      }
      return api.marketplaces.create.responses[201].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.marketplaces.list.path] }),
  });
}

export function useUpdateMarketplace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number } & Partial<InsertMarketplace>) => {
      const url = buildUrl(api.marketplaces.update.path, { id });
      const res = await fetch(url, {
        method: api.marketplaces.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update marketplace");
      return api.marketplaces.update.responses[200].parse(await res.json());
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.marketplaces.list.path] }),
  });
}

export function useDeleteMarketplace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.marketplaces.delete.path, { id });
      const res = await fetch(url, { method: api.marketplaces.delete.method });
      if (!res.ok) throw new Error("Failed to delete marketplace");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.marketplaces.list.path] }),
  });
}
