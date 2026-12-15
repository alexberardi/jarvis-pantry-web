import axios from "axios";

const API_BASE = process.env.NEXT_PUBLIC_PANTRY_API_URL || "";

export const pantryApi = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

// ── Types ──────────────────────────────────────────────────────────────

export interface PackageComponent {
  type: "command" | "agent" | "daemon" | "device_protocol" | "device_manager";
  name: string;
  path?: string;
  description?: string;
}

export interface CommandSummary {
  command_name: string;
  display_name: string;
  description: string;
  author: string | null;
  latest_version: string;
  categories: string[];
  install_count: number;
  danger_rating: number | null;
  verified: boolean;
  icon_url: string | null;
  package_type: string;
  components: PackageComponent[];
}

export interface CommandAuthor {
  github: string;
  display_name: string;
  avatar_url: string | null;
}

export interface CommandDetail extends Omit<CommandSummary, "author"> {
  github_repo_url: string;
  platforms: string[];
  license: string;
  package_type: string;
  components: PackageComponent[];
  /** Board tiles its commands offer, as checked in review; absent from an older Pantry. */
  board_tiles?: BoardTileInfo[];
  created_at: string | null;
  updated_at: string | null;
  security_report: SecurityReport | null;
  review_count: number;
  avg_rating: number | null;
  author: CommandAuthor | null;
}

/** A board tile a package offers (jarvis-server docs/PACKAGE-TILES.md P8). */
export interface BoardTileInfo {
  command: string;
  id: string;
  title: string;
  shape: "value" | "list" | "status" | "chart";
  scope: "household" | "personal";
  /** Sample data from the author (SDK 0.26.0), checked in review; absent without one. */
  preview?: TilePreviewData;
}

/** A tile's sample data in its shape, as Pantry keeps it (buttons are labels only). */
export interface TilePreviewData {
  shape: "value" | "list" | "status" | "chart";
  value?: string;
  label?: string;
  icon?: string;
  detail?: string;
  rows?: { title: string; subtitle?: string; icon?: string }[];
  more?: number;
  empty?: string;
  title?: string;
  status?: string;
  progress?: number;
  /** chart (SDK 0.30.0 ChartTile): points are [epoch ms, value or null]. */
  kind?: "line" | "bar";
  unit?: string;
  series?: { label: string; points: [number, number | null][] }[];
  buttons?: { label: string }[];
}

export interface SecurityReport {
  summary: string;
  danger_score: number;
  concerns: string[];
  recommendation: string;
  reviewed_at: string | null;
}

export interface CommandVersion {
  version: string;
  git_tag: string;
  danger_rating: number | null;
  min_jarvis_version: string;
  published_at: string | null;
}

export interface Review {
  author: string | null;
  rating: number;
  title: string;
  body: string;
  created_at: string | null;
}

export interface Category {
  name: string;
  count: number;
}

export interface CommandsResponse {
  commands: CommandSummary[];
  total: number;
  page: number;
  per_page: number;
}

export interface AuthUser {
  github_id: number;
  github_username: string;
  display_name: string;
  avatar_url: string | null;
}

// ── Auth functions ────────────────────────────────────────────────────

export async function getGitHubAuthUrl(
  redirectUri: string
): Promise<{ url: string }> {
  const { data } = await pantryApi.get("/v1/auth/github", {
    params: { redirect_uri: redirectUri },
  });
  return data;
}

export async function exchangeGitHubCode(
  code: string
): Promise<{ access_token: string; user: AuthUser }> {
  const { data } = await pantryApi.post("/v1/auth/github/callback", { code });
  return data;
}

export async function getCurrentUser(token: string): Promise<AuthUser> {
  const { data } = await pantryApi.get("/v1/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

export async function deleteCommand(
  name: string,
  token: string
): Promise<{ status: string; command_name: string }> {
  const { data } = await pantryApi.delete(`/v1/commands/${name}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

// ── API functions ──────────────────────────────────────────────────────

export async function searchCommands(params: {
  q?: string;
  category?: string;
  sort?: string;
  page?: number;
  per_page?: number;
}): Promise<CommandsResponse> {
  const { data } = await pantryApi.get("/v1/commands", { params });
  return data;
}

export async function getCommand(name: string): Promise<CommandDetail> {
  const { data } = await pantryApi.get(`/v1/commands/${name}`);
  return data;
}

export async function getVersions(
  name: string
): Promise<{ command_name: string; versions: CommandVersion[] }> {
  const { data } = await pantryApi.get(`/v1/commands/${name}/versions`);
  return data;
}

export async function getReviews(
  name: string
): Promise<{ command_name: string; reviews: Review[] }> {
  const { data } = await pantryApi.get(`/v1/commands/${name}/reviews`);
  return data;
}

export async function getCategories(): Promise<Category[]> {
  const { data } = await pantryApi.get("/v1/categories");
  return data.categories;
}

export interface CostEstimate {
  input_tokens: number;
  output_tokens: number;
  estimated_cost_usd: number;
  formatted: string;
}

// Structured rejection finding — per roadmap#18. Replaces the prior
// flat-string `errors` / `warnings` / `dangerous_patterns` lists.
export interface Finding {
  reason_code: string;
  severity: "error" | "warning";
  file?: string;
  line?: number;
  snippet?: string;
  doc_url: string;
  primitive?: string;
  value?: string;
  message?: string;
}

export interface QuickSubmitResult {
  submission_id: number;
  status: string;
  command_name: string;
  version: string;
  static_analysis: {
    passed: boolean;
    // Structured errors (severity=error). Optional — older preview payloads
    // may omit it entirely.
    findings?: Finding[];
    // Structured warnings (severity=warning). The backend emits this under
    // `warnings_structured`. The legacy `warnings: string[]` key still exists
    // on the wire but is intentionally not surfaced here (per #18 hard-cut).
    warnings_structured?: Finding[];
    reason_codes?: string[];
    message?: string;
    checks_passed: number;
  };
  cost_estimate: CostEstimate | null;
}

export interface SubmissionStage {
  status: string;
  checks_passed?: number;
  findings?: Finding[];
  warnings?: Finding[];
  reason_codes?: string[];
  message?: string;
  provider?: string;
  pass_count?: number;
  fail_count?: number;
  test_count?: number;
}

export interface SubmissionStatus {
  submission_id: number;
  status: string;
  command_name: string | null;
  stages: {
    queue: SubmissionStage;
    static_analysis: SubmissionStage;
    ai_review: SubmissionStage;
    container_test: SubmissionStage;
  };
  result: {
    command_name?: string;
    display_name?: string;
    version?: string;
    reason?: string;
  } | null;
}

export async function quickSubmit(
  params: {
    repo_url: string;
    llm_provider?: string;
    llm_api_key?: string;
    confirm?: boolean;
  },
  token: string
): Promise<QuickSubmitResult> {
  const { data } = await pantryApi.post("/v1/commands/quick-submit", params, {
    headers: { Authorization: `Bearer ${token}` },
  });
  return data;
}

export async function getSubmissionStatus(
  submissionId: number
): Promise<SubmissionStatus> {
  const { data } = await pantryApi.get(
    `/v1/submissions/${submissionId}/status`
  );
  return data;
}

// ── Forge types & functions ───────────────────────────────────────────

export interface ForgeFile {
  filename: string;
  content: string;
  language: string;
}

export interface ForgeValidation {
  passed: boolean;
  findings: Finding[];
  warnings: Finding[];
  reason_codes?: string[];
  message?: string;
}

export interface ForgeResult {
  package_name: string;
  display_name: string;
  explanation: string;
  /** The whole package after the reply (a revision's reply carries only what it changes). */
  files: ForgeFile[];
  /** The files the reply added or changed, and the ones it removed. */
  changed?: string[];
  deleted?: string[];
  /** False when the reply was cut off before its end marker. */
  complete?: boolean;
  validation?: ForgeValidation;
}

/** What the browser needs to call a hosted model itself: Pantry's system prompt and the model's API settings. */
export interface ForgePrompt {
  model: string;
  provider: string;
  api_type: string;
  api_model: string;
  max_tokens: number;
  system: string;
}

// Only the browser uses this prompt, and it gives the model the package reading tools below.
export async function forgeGetPrompt(model: string): Promise<ForgePrompt> {
  const { data } = await pantryApi.get("/v1/forge/prompt", { params: { model, tools: true } });
  return data;
}

/** The Forge model's package reading tools: published packages, their files and one file's content. */
export interface ForgePackageSummary {
  name: string;
  display_name: string | null;
  description: string | null;
  package_type: string;
  latest_version: string | null;
}

export async function forgeSearchPackages(q: string, type?: string): Promise<{ packages: ForgePackageSummary[] }> {
  const { data } = await pantryApi.get("/v1/forge/packages", { params: { q, type } });
  return data;
}

export async function forgeListPackageFiles(name: string): Promise<{ ref: string; files: { path: string; size: number }[]; truncated: boolean }> {
  const { data } = await pantryApi.get(`/v1/forge/packages/${encodeURIComponent(name)}/files`);
  return data;
}

export async function forgeReadPackageFile(name: string, path: string): Promise<{ content: string }> {
  const { data } = await pantryApi.get(`/v1/forge/packages/${encodeURIComponent(name)}/file`, { params: { path } });
  return data;
}

/** Applies a model's reply to the current package and validates the result (fast: no model call). */
export async function forgeParse(params: {
  text: string;
  current_files: ForgeFile[];
  package_name: string;
  display_name: string;
}): Promise<ForgeResult> {
  const { data } = await pantryApi.post("/v1/forge/parse", params, { timeout: 60000 });
  return data;
}

export interface CreateRepoResult {
  repo_url: string;
  repo_name: string;
}

export async function forgeCreateRepo(params: {
  package_name: string;
  files: { filename: string; content: string }[];
  github_token: string;
}): Promise<CreateRepoResult> {
  const directUrl = process.env.NEXT_PUBLIC_PANTRY_API_URL || "http://localhost:7721";
  const { data } = await axios.post(`${directUrl}/v1/forge/create-repo`, params, {
    timeout: 30000,
  });
  return data;
}

export interface ForgeModel {
  id: string;
  display_name: string;
  provider: string;
  estimated_cost: string;
  estimated_cost_usd: number;
  /** True for the model chosen as the default on the local server. */
  default?: boolean;
}

// ── Local LLM server settings ─────────────────────────────────────────

export interface LocalLlmSettings {
  base_url: string;
  has_api_key: boolean;
  default_model: string;
  /** Set: the server is Jarvis (jarvisd's LLM) and the key is this app client's. Only shown with the admin key. */
  jarvis_app_id: string;
  source: "database" | "environment" | "none";
}

export interface LocalLlmDetectResult {
  ok: boolean;
  models: string[];
  error?: string;
  default_model?: string;
}

const ADMIN_KEY_STORAGE = "pantry-admin-key";

export function getStoredAdminKey(): string {
  if (typeof window === "undefined") return "";
  return window.sessionStorage.getItem(ADMIN_KEY_STORAGE) || "";
}

export function storeAdminKey(key: string): void {
  if (typeof window === "undefined") return;
  if (key) window.sessionStorage.setItem(ADMIN_KEY_STORAGE, key);
  else window.sessionStorage.removeItem(ADMIN_KEY_STORAGE);
}

function adminHeaders(): Record<string, string> {
  const key = getStoredAdminKey();
  return key ? { "X-Admin-Key": key } : {};
}

/** Optional Forge features this Pantry has switched on (FORGE_LOCAL_LLM_ENABLED). Older backends have no such route. */
export interface ForgeFeatures {
  local_llm: boolean;
  /** Adding a package from a repository is available (the Pantry has an admin key). */
  private_packages: boolean;
  upstream_mirror: boolean;
  /** The Pantry has ADMIN_API_KEY set. Saving or probing the local LLM server needs it. */
  admin_key_configured: boolean;
}

export async function getForgeFeatures(): Promise<ForgeFeatures> {
  try {
    const { data } = await pantryApi.get("/v1/forge/features");
    return {
      local_llm: Boolean(data?.local_llm),
      private_packages: Boolean(data?.private_packages),
      upstream_mirror: Boolean(data?.upstream_mirror),
      admin_key_configured: Boolean(data?.admin_key_configured ?? data?.private_packages),
    };
  } catch {
    return { local_llm: false, private_packages: false, upstream_mirror: false, admin_key_configured: false };
  }
}

// ── Private (local) packages ──────────────────────────────────────────

export interface LocalPackage {
  command_name: string;
  display_name: string;
  latest_version: string;
  description: string;
}

/**
 * Packages added from a repository on this Pantry. The backend marks every item with `source`
 * ("local" for those, "pantry" for public submissions, "upstream" for the mirror), with or without the mirror.
 * Local packages sort first, but the list is paged until it has been read in full.
 */
export async function listLocalPackages(): Promise<LocalPackage[]> {
  const found: LocalPackage[] = [];
  for (let page = 1; page <= 10; page++) {
    const { data } = await pantryApi.get("/v1/commands", { params: { per_page: 100, sort: "name", page } });
    const items = (data.commands ?? []) as (LocalPackage & { source?: string })[];
    found.push(...items.filter((c) => c.source === "local"));
    if (items.length === 0 || page * 100 >= (data.total ?? 0)) break;
  }
  return found;
}

export async function addPackageFromRepo(params: {
  github_repo_url: string;
  ref?: string;
  token?: string;
}): Promise<{ command_name: string; version: string; package_type: string; git_commit_sha: string | null }> {
  const { data } = await pantryApi.post("/v1/admin/commands/from-repo", params, {
    headers: adminHeaders(),
    timeout: 90000,
  });
  return data;
}

export async function removeLocalPackage(name: string): Promise<void> {
  await pantryApi.delete(`/v1/admin/commands/${encodeURIComponent(name)}/local`, { headers: adminHeaders() });
}

/** The server address is only returned for a caller that sends the admin key; otherwise `base_url` is empty. */
export async function getLocalLlmSettings(): Promise<LocalLlmSettings> {
  const { data } = await pantryApi.get("/v1/forge/local-llm", { headers: adminHeaders() });
  return data;
}

export async function saveLocalLlmSettings(params: {
  base_url: string;
  api_key?: string | null; // omit or null keeps the stored key, "" clears it
  default_model?: string | null;
  jarvis_app_id?: string | null; // "": not a Jarvis server
}): Promise<LocalLlmSettings> {
  const { data } = await pantryApi.put("/v1/forge/local-llm", params, { headers: adminHeaders() });
  return data;
}

export async function detectLocalLlmModels(params: {
  base_url?: string;
  api_key?: string;
  jarvis_app_id?: string;
}): Promise<LocalLlmDetectResult> {
  const { data } = await pantryApi.post("/v1/forge/local-llm/detect", params, {
    headers: adminHeaders(),
    timeout: 20000,
  });
  return data;
}

export async function getForgeModels(): Promise<ForgeModel[]> {
  const { data } = await pantryApi.get("/v1/forge/models");
  return data.models;
}

export async function forgeGenerate(params: {
  description: string;
  model: string;
  llm_api_key: string;
  conversation_history?: { role: string; content: string }[];
  current_files?: ForgeFile[];
  package_name?: string;
  display_name?: string;
}): Promise<ForgeResult> {
  // Call Pantry backend directly — Next.js rewrite proxy can 500 on long POST requests
  const directUrl = process.env.NEXT_PUBLIC_PANTRY_API_URL || "http://localhost:7721";
  // Longer than Pantry's own model timeouts (600s hosted, FORGE_LOCAL_TIMEOUT 900s local): a big
  // generation can run for minutes, and giving up first throws away a result the key paid for.
  const { data } = await axios.post(`${directUrl}/v1/forge/generate`, params, {
    timeout: 16 * 60 * 1000,
  });
  return data;
}


// =============================================================================
// Forge Drafts (share codes for test installs)
// =============================================================================

export interface ForgeDraftResponse {
  share_code: string;
  session_id: string;
  expires_at: string;
}

export async function forgeUpsertDraft(params: {
  session_id: string;
  package_name: string;
  display_name?: string;
  files: { filename: string; content: string; language: string }[];
}): Promise<ForgeDraftResponse> {
  const { data } = await pantryApi.post("/v1/forge/drafts", params);
  return data;
}

/** A Send to Forge report: what a test install of this session's draft did on a node. */
export interface ForgeTestRun {
  command: string;
  arguments: unknown;
  output: unknown;
  at: string;
}

/** What a test install did on the node besides chat tool calls: a log line, a device scan or a device control. */
export interface ForgeTestEvent {
  kind: "log" | "scan" | "control" | string;
  at?: string;
  [field: string]: unknown;
}

export interface ForgeReport {
  install: { package_name: string; status: string; error: string | null; details: unknown };
  runs: ForgeTestRun[];
  /** Log lines, scans and device controls (a report from before events has none). */
  events?: ForgeTestEvent[];
  note?: string | null;
  share_code: string;
  received_at: string;
}

export async function forgeGetFeedback(sessionId: string): Promise<ForgeReport[]> {
  const { data } = await pantryApi.get(`/v1/forge/sessions/${encodeURIComponent(sessionId)}/feedback`);
  return data.reports ?? [];
}
