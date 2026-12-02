import { useQuery } from "@tanstack/react-query";
import { departementsApi, employesApi } from "@/api/organization";
import { typesConsommableApi, typesInvestissementApi } from "@/api/catalog";
import { queryKeys } from "@/api/queryKeys";

const LOOKUP_PARAMS = { page_size: 100 };

export function useDepartementsLookup() {
  return useQuery({
    queryKey: queryKeys.departements(LOOKUP_PARAMS),
    queryFn: () => departementsApi.list(LOOKUP_PARAMS),
    staleTime: 120_000,
  });
}

export function useTypesInvestissementLookup() {
  return useQuery({
    queryKey: queryKeys.typesInvestissement(LOOKUP_PARAMS),
    queryFn: () => typesInvestissementApi.list(LOOKUP_PARAMS),
    staleTime: 120_000,
  });
}

export function useTypesConsommableLookup() {
  return useQuery({
    queryKey: queryKeys.typesConsommable(LOOKUP_PARAMS),
    queryFn: () => typesConsommableApi.list(LOOKUP_PARAMS),
    staleTime: 120_000,
  });
}

export function useEmployesLookup(enabled = true) {
  return useQuery({
    queryKey: queryKeys.employes(LOOKUP_PARAMS),
    queryFn: () => employesApi.list(LOOKUP_PARAMS),
    staleTime: 120_000,
    enabled,
    retry: false,
  });
}
