"use client";

import { useQueries, type UseQueryResult } from "@tanstack/react-query";
import { SERVERS } from "@/features/servers/config";
import { serverOnlineQuery } from "@/features/servers/hooks/use-server-online";

function sumOnline(results: UseQueryResult<number>[]) {
  // Поки не відповіли всі сервери, сума була б неповною. isFetched лишається
  // true і під час повторного запиту до недоступного сервера.
  if (!results.every((result) => result.isFetched)) return { data: undefined };
  const counts = results.flatMap((result) => result.data ?? []);
  return {
    data: counts.length
      ? counts.reduce((total, count) => total + count, 0)
      : undefined,
  };
}

/** Сума онлайну серверів; запити й кеш спільні з картками серверів. */
export function useTotalOnline() {
  return useQueries({
    queries: SERVERS.map((server) => serverOnlineQuery(server.dynmapPath)),
    combine: sumOnline,
  });
}
