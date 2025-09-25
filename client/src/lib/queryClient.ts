import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

// Create an Axios-like object for API requests
export const apiRequest = {
  defaults: {
    headers: {
      common: {} as Record<string, string>
    }
  },
  async request(method: string, url: string, data?: unknown): Promise<Response> {
    const headers = {
      ...this.defaults.headers.common,
      ...(data ? { "Content-Type": "application/json" } : {})
    };

    const res = await fetch(url, {
      method,
      headers,
      body: data ? JSON.stringify(data) : undefined,
      credentials: "include",
    });

    await throwIfResNotOk(res);
    return res;
  },
  async get(url: string) { return this.request('GET', url); },
  async post(url: string, data: unknown) { return this.request('POST', url, data); },
  async patch(url: string, data: unknown) { return this.request('PATCH', url, data); },
  async delete(url: string) { return this.request('DELETE', url); }
};

// Keep the old function for backward compatibility
export async function apiRequestFunction(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  return apiRequest.request(method, url, data);
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const headers = {
      ...apiRequest.defaults.headers.common
    };

    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include",
      headers,
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});
