
import { QueryClient } from "@tanstack/react-query";
import axios from "axios";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: (failureCount, error) => {
        if (axios.isAxiosError(error)) {
          const status = error.response?.status;

          // Don't retry client errors, including 401, 403 and 429.
          if (status && status >= 400 && status < 500) {
            return false;
          }
        }

        // Retry network errors and server errors at most twice.
        return failureCount < 2;
      },
    },
  },
});
