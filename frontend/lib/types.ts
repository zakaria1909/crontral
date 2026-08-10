export interface ServerItem {
  id: string;
  name: string;
  host: string;
  ip_address: string;
  ssh_port: number;
  agent_api_key: string;
  os_info: string | null;
  status: 'online' | 'offline' | 'unknown';
  last_heartbeat: string | null;
  created_by: string | null;
  created_by_username: string | null;
  created_at: string;
  updated_at: string;
}

export interface CronJobItem {
  id: string;
  name: string;
  description: string | null;
  server: string;
  server_name: string;
  command: string;
  cron_expression: string;
  timeout_seconds: number;
  status: 'active' | 'paused' | 'disabled';
  created_by: string | null;
  created_by_username: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnomalyPredictionItem {
  id: string;
  job_execution: string;
  cron_job_name: string;
  server_name: string;
  execution_status: string;
  started_at: string;
  model_type: 'rule_based' | 'isolation_forest' | 'random_forest' | 'lstm';
  label: 'normal' | 'warning' | 'critical';
  anomaly_score: number;
  confidence: number | null;
  features: Record<string, number>;
  recommendation: string | null;
  created_at: string;
}

export interface AIModelVersionItem {
  id: string;
  model_type: string;
  version: string;
  accuracy: number | null;
  precision: number | null;
  recall: number | null;
  f1_score: number | null;
  training_data_size: number | null;
  is_active: boolean;
  trained_at: string;
  created_at: string;
}

export interface ServerResourceMetricItem {
  id: string;
  server: string;
  cpu_usage_percent: number;
  ram_usage_percent: number;
  disk_usage_percent: number | null;
  load_average: number | null;
  recorded_at: string;
  created_at: string;
}

export interface JobExecutionItem {
  id: string;
  cron_job: string;
  cron_job_name: string;
  server_name: string;
  status: 'running' | 'success' | 'failed';
  exit_code: number | null;
  started_at: string;
  finished_at: string | null;
  duration_seconds: number | null;
  stdout_log: string;
  stderr_log: string;
  cpu_usage_percent: number | null;
  ram_usage_percent: number | null;
  created_at: string;
}

export interface ScheduledJobItem {
  id: string;
  name: string;
  server_name: string;
  cron_expression: string;
  next_runs: string[];
}

export interface OrganizationInfo {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
  member_count?: number;
}

export interface OperatorItem {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'operator';
  auth_provider: 'local' | 'google';
  is_email_verified: boolean;
  must_change_password: boolean;
  organization_name: string;
  created_at: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** DRF list endpoint bisa balikin array langsung atau object paginated — ini nyeragamkan. */
export function extractList<T>(data: PaginatedResponse<T> | T[]): T[] {
  if (Array.isArray(data)) return data;
  return data.results ?? [];
}
