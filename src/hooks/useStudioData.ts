import { useCallback, useEffect, useState } from 'react';
import {
  ensureDatabaseReady,
  getDashboardCounts,
  getRecentChanges,
  type RecentChangeItem,
} from '../db/database';
import type { DashboardCounts } from '../types/models';

export interface McpInfoPayload {
  server: { name: string; version: string };
  sdk: string;
  transport: string;
  endpoint: string;
  stdioAdapter: string;
  authRequired: boolean;
  authMode?: string;
  maxRequestBytes?: number;
  originProtectionEnabled?: boolean;
  dataBoundary: string;
  note?: string;
  tools: { name: string; category?: string; description: string; classification?: string }[];
  resources: { uri: string; name: string; category?: string; description: string; classification?: string }[];
  prompts: { name: string; category?: string; description: string }[];
}

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'info';
  text: string;
}

const EMPTY_COUNTS: DashboardCounts = {
  totalSkills: 0,
  enabledSkills: 0,
  historicalReferences: 0,
  sceneTemplates: 0,
  characterProfiles: 0,
  environmentProfiles: 0,
  cityProfiles: 0,
  memoryRecords: 0,
};

export function useStudioData() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [counts, setCounts] = useState<DashboardCounts>(EMPTY_COUNTS);
  const [recentChanges, setRecentChanges] = useState<RecentChangeItem[]>([]);
  const [mcpInfo, setMcpInfo] = useState<McpInfoPayload | null>(null);
  const [mcpError, setMcpError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshSummary = useCallback(async () => {
    try {
      await ensureDatabaseReady();
      const [nextCounts, nextRecent] = await Promise.all([
        getDashboardCounts(),
        getRecentChanges(8),
      ]);
      setCounts(nextCounts);
      setRecentChanges(nextRecent);
      setError(null);
      setReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize local IndexedDB database.');
    }
  }, []);

  const bumpRevision = useCallback(() => {
    setRevision((r) => r + 1);
    void refreshSummary();
  }, [refreshSummary]);

  const fetchMcpInfo = useCallback(async () => {
    try {
      const response = await fetch('/api/mcp/info');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} loading MCP info`);
      }
      const data = (await response.json()) as McpInfoPayload;
      setMcpInfo(data);
      setMcpError(null);
    } catch (err) {
      setMcpError(err instanceof Error ? err.message : 'MCP info endpoint unreachable');
    }
  }, []);

  useEffect(() => {
    void refreshSummary();
    void fetchMcpInfo();
  }, [refreshSummary, fetchMcpInfo]);

  return {
    ready,
    error,
    counts,
    recentChanges,
    mcpInfo,
    mcpError,
    revision,
    toasts,
    notify,
    dismissToast,
    bumpRevision,
    refreshSummary,
    fetchMcpInfo,
  };
}
