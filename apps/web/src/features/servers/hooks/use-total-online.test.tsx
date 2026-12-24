import React from "react";
import { afterEach, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useTotalOnline } from "./use-total-online";

afterEach(() => vi.unstubAllGlobals());

function renderTotal(responses: Record<string, () => Promise<Response>>) {
  const fetchMock = vi.fn((url: string) => responses[url]!());
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient();
  const { result } = renderHook(() => useTotalOnline(), {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
  return { result, fetchMock };
}

const VANILLA = "/dynmap-vanilla/up/world/world/0";
const MODDED = "/dynmap/up/world/world/0";
const online = (currentcount: number) => async () =>
  Response.json({ currentcount, players: [] });
const down = async () => new Response("down", { status: 502 });

it("sums the per-server counts and never asks the proxy, which counts vanished admins", async () => {
  const { result, fetchMock } = renderTotal({
    [VANILLA]: online(6),
    [MODDED]: online(2),
  });
  await waitFor(() => expect(result.current.data).toBe(8));
  expect(fetchMock.mock.calls.map(([url]) => url).sort()).toEqual(
    [VANILLA, MODDED].sort(),
  );
});

it("shows zero when every server is empty", async () => {
  const { result } = renderTotal({ [VANILLA]: online(0), [MODDED]: online(0) });
  await waitFor(() => expect(result.current.data).toBe(0));
});

it("waits for all servers before showing a total", async () => {
  let answer!: (response: Response) => void;
  const { result } = renderTotal({
    [VANILLA]: online(6),
    [MODDED]: () => new Promise((resolve) => (answer = resolve)),
  });
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(result.current.data).toBeUndefined();
  answer(Response.json({ currentcount: 1 }));
  await waitFor(() => expect(result.current.data).toBe(7));
});

it("counts the available server when another one is down", async () => {
  const { result } = renderTotal({ [VANILLA]: online(6), [MODDED]: down });
  await waitFor(() => expect(result.current.data).toBe(6));
});

it("has no total when no server answers", async () => {
  const { result, fetchMock } = renderTotal({
    [VANILLA]: down,
    [MODDED]: down,
  });
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(result.current.data).toBeUndefined();
});
