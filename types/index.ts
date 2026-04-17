// types/index.ts
export interface EstimatorOptions {
  preferExactTokenizer?: boolean;
  returnLowerBound?: boolean;
  returnSafeUpperBound?: boolean;
  normalizeNewlines?: boolean;
}

export type ModelProfile = 
  | 'openai_gpt_family' 
  | 'llama_modern_family' 
  | 'qwen_family' 
  | 'generic_modern_family'
  | 'legacy_or_unknown_family';

export type ContentClass = 
  | 'english' 
  | 'markdown' 
  | 'json' 
  | 'code' 
  | 'logs' 
  | 'emoji_like' 
  | 'mixed' 
  | 'unknown';

export interface CalibrationRow {
  mean: number;
  p95_low: number;
  p95_high: number;
  evidence_status: 
    | 'measured' 
    | 'borrowed_seed' 
    | 'local_override'
    | 'measured_for_markdown_anchor'
    | 'inferred_from_measured_cluster'
    | 'conservative_seed';
  notes?: string;
}

export interface FeatureVec {
  utf8_bytes: number;
  newlines: number;
  whitespace: number;
  digits: number;
  braces: number;
  quotes: number;
  backticks: number;
  nonAsciiBytes: number;
}

export interface TokenEstimateResult {
  requested_model: string;
  resolved_profile: ModelProfile;
  content_class: ContentClass;
  method: 'exact' | 'calibrated';
  utf8_bytes: number;
  estimated_tokens: number;
  safe_upper_tokens: number;
  lower_bound_tokens: number;
  calibration_version: string;
  notes: string[];
}

// UI Wrapper (Combines the official receipt with a UI label)
export type UIReceiptItem = TokenEstimateResult & { label: string };