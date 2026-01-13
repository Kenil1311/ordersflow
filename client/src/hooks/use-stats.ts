import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";

export function useStats() {
  return useQuery({
    queryKey: [api.reports.stats.path],
    queryFn: async () => {
      const res = await fetch(api.reports.stats.path);
      if (!res.ok) throw new Error("Failed to fetch stats");
      return api.reports.stats.responses[200].parse(await res.json());
    },
  });
}
