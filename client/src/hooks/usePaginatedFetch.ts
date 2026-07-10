import { useEffect, useState } from "react";
import type { IPaginatedResponse } from "../interfaces/IPagination";

type FetchPage<T, P> = (args: { page: number; limit: number; params?: P }) => Promise<IPaginatedResponse<T>>;

export function usePaginatedFetch<T, P = Record<string, unknown>>(
    fetchPage: FetchPage<T, P>,
    options?: { initialPage?: number; limit?: number; params?: P }
) {
    const [page, setPage] = useState(options?.initialPage ?? 1);
    const [limit] = useState(options?.limit ?? 12);
    const [data, setData] = useState<IPaginatedResponse<T> | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(()=>{
        let active = true;
        setLoading(true);
        setError(null);

        fetchPage({page, limit, params: options?.params})
        .then((res) => active && setData(res))
        .catch(()=>active && setError("Error"))
        .finally(() => active && setLoading(false));

        return () =>{
            active = false;
        };
    }, [page, limit, fetchPage, options?.params]);

    return {
        items: data?.items ?? [],
        meta: data,
        page,
        setPage, 
        loading,
        error,
    }
}