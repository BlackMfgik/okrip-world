"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";

// Сервери стоять за одним проксі Velocity, тож пінг адреси дає лише спільний
// онлайн разом з адмінами у ваніші. Онлайн сервера беремо з його Dynmap через
// проксі сайту: currentcount не враховує гравців, схованих ваніш-плагіном.
const DYNMAP_WORLD = "world";

async function fetchServerOnline(dynmapPath: string): Promise<number> {
  const res = await fetch(`${dynmapPath}/up/world/${DYNMAP_WORLD}/0`, {
    signal: AbortSignal.timeout(5_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body: unknown = await res.json();
  const count =
    typeof body === "object" && body !== null && "currentcount" in body
      ? body.currentcount
      : undefined;
  if (typeof count !== "number") throw new Error("Немає currentcount");
  return count;
}

export function serverOnlineQuery(dynmapPath: string) {
  return queryOptions({
    queryKey: ["server-online", dynmapPath],
    queryFn: () => fetchServerOnline(dynmapPath),
    retry: false,
    refetchInterval: 30_000,
    staleTime: 25_000,
  });
}

export function useServerOnline(dynmapPath: string) {
  return useQuery(serverOnlineQuery(dynmapPath));
}
