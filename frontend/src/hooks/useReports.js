import { useCallback, useEffect, useState } from "react";
import { getErrorMessage, reportApi } from "../services/api";

export function useReports(initialFilters = {}) {
  const [reports, setReports] = useState([]);
  const [stats, setStats] = useState({
    totalLost: 0,
    totalFound: 0,
    totalReturned: 0,
    totalReports: 0,
    myReports: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    pages: 1,
  });
  const [filters, setFilters] = useState({
    search: "",
    type: "",
    category: "",
    status: "",
    mine: false,
    sort: "date_desc",
    page: 1,
    limit: 12,
    ...initialFilters,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      const res = await reportApi.stats();
      if (res.stats) setStats(res.stats);
    } catch {
      // stats errors handled gracefully without breaking items list
    }
  }, []);

  const fetchReports = useCallback(
    async (overrideFilters) => {
      const active = overrideFilters || filters;
      setLoading(true);
      setError("");
      try {
        const params = {
          page: active.page || 1,
          limit: active.limit || 12,
          sort: active.sort || "date_desc",
        };
        if (active.search?.trim()) params.search = active.search.trim();
        if (active.type) params.type = active.type;
        if (active.category) params.category = active.category;
        if (active.status) params.status = active.status;
        if (active.mine) params.mine = "true";

        const res = await reportApi.list(params);
        setReports(res.data || []);
        setPagination(res.pagination || { total: 0, page: 1, limit: 12, pages: 1 });
      } catch (err) {
        setError(getErrorMessage(err, "Failed to load reports."));
      } finally {
        setLoading(false);
      }
    },
    [filters]
  );

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const updateFilter = useCallback((patch) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: patch.page !== undefined ? patch.page : 1,
    }));
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchReports(), fetchStats()]);
  }, [fetchReports, fetchStats]);

  return {
    reports,
    stats,
    pagination,
    filters,
    loading,
    error,
    updateFilter,
    refreshAll,
    fetchStats,
    fetchReports,
  };
}
