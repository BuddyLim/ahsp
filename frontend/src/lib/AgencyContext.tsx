import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAgencies } from "../api/hooks/useAgencies";
import {
  createAgencyResolver,
  SEED_AGENCIES,
  type AgencyResolver,
} from "./agencies";

/**
 * Provides an {@link AgencyResolver} bound to the live `GET /agencies` list,
 * falling back to the embedded seed. Components read the resolver via
 * {@link useAgencyResolver} instead of importing pure functions, so agency
 * name/alias data is server-driven while badges and short codes stay a frontend
 * concern.
 *
 * The context defaults to a seed-backed resolver so `useAgencyResolver` is safe
 * even outside a provider (e.g. an isolated test render) — it degrades to the
 * seed rather than throwing.
 */
const AgencyResolverContext = createContext<AgencyResolver>(
  createAgencyResolver(SEED_AGENCIES),
);

export function AgencyProvider({ children }: { children: ReactNode }) {
  // `useAgencies` has `initialData: SEED_AGENCIES`, so `data` is always defined
  // and the first paint has agency data. An empty live list falls back to the
  // seed so the resolver is never built over nothing.
  // `initialData` guarantees `data` at runtime, but the query type still widens
  // it to `undefined`; fall back to the seed for the type and for an empty list.
  const { data } = useAgencies();
  const resolver = useMemo(
    () => createAgencyResolver(data && data.length > 0 ? data : SEED_AGENCIES),
    [data],
  );
  return (
    <AgencyResolverContext.Provider value={resolver}>
      {children}
    </AgencyResolverContext.Provider>
  );
}

export function useAgencyResolver(): AgencyResolver {
  return useContext(AgencyResolverContext);
}
