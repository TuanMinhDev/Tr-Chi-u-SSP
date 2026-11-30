import { useQuery } from "@tanstack/react-query";
import { api, type ApiResponse } from "../api";
import type { IPerson } from "./people.type";

export const GET_PEOPLE = "people";

const peopleUri = { list: "/people" };

export const peopleApis = {
  list: () => api.get<ApiResponse<IPerson[]>>(peopleUri.list),
};

// -- Hooks --

/** Tên + avatar những người cùng phòng — tải một lần, dùng để vẽ avatar ở mọi màn */
export function useGetPeople(enabled = true) {
  return useQuery({
    queryKey: [GET_PEOPLE],
    queryFn: peopleApis.list,
    select: (r) => new Map(r.data.data.map((p) => [p.id, p])),
    staleTime: 5 * 60_000,
    enabled,
  });
}
