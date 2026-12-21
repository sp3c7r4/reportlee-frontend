import { type ApiResult, api } from "./api.ts";

/**
 * Exports of Reports and the audit log: `POST` and `GET /workspaces/:wsId/exports`. The file
 * is built in the background, so the screen asks for it, polls the state, then downloads
 * through a short signed link. Who may export, and the plan, are the server's rules.
 */

export type ExportKind = "reports" | "audit" | "attendance";
export type ExportFormat = "csv" | "json";
export type ExportStatus = "queued" | "building" | "ready" | "failed";

export type ExportState = {
  id: string;
  kind: ExportKind;
  format: ExportFormat;
  from: string;
  to: string;
  status: ExportStatus;
  rows: number | null;
  bytes: number | null;
  createdAt: string;
  expiresAt: string;
  message: string | null;
};

export type ExportRequest = {
  kind: ExportKind;
  format: ExportFormat;
  from: string;
  to: string;
};

/** Polling stops once the file is ready or the build failed. */
export const isActive = (status: ExportStatus): boolean =>
  status === "queued" || status === "building";

export const POLL_MS = 3000;

/** The last 90 days, as YYYY-MM-DD. */
export function defaultRange(now: string): { from: string; to: string } {
  const to = now.slice(0, 10);
  const from = new Date(Date.parse(`${to}T00:00:00Z`) - 90 * 86_400_000)
    .toISOString()
    .slice(0, 10);
  return { from, to };
}

export function rangeProblem(from: string, to: string): string | null {
  if (!from || !to) return "Choose both dates.";
  if (from > to) return "The end date must not be before the start date.";
  return null;
}

export const createExportsApi = (client: typeof api) => ({
  request: (workspaceId: string, body: ExportRequest) =>
    client.post<ExportState>(`/workspaces/${workspaceId}/exports`, body),
  status: (workspaceId: string, id: string): Promise<ApiResult<ExportState>> =>
    client.get<ExportState>(`/workspaces/${workspaceId}/exports/${id}`),
  download: (workspaceId: string, id: string) =>
    client.get<{ url: string; expiresAt: string }>(
      `/workspaces/${workspaceId}/exports/${id}/download`,
    ),
});

export const exportsApi = createExportsApi(api);
