import { ModelProfile, ContentClass, CalibrationRow, FeatureVec, TokenEstimateResult, EstimatorOptions } from '@/types';

export const CALIBRATION: Record<ModelProfile, Partial<Record<ContentClass, CalibrationRow>>> = {
  openai_gpt_family: {
    english: { mean: 4.53, p95_low: 4.1, p95_high: 4.8, evidence_status: 'measured' },
    markdown: { mean: 3.83, p95_low: 3.45, p95_high: 4.05, evidence_status: 'borrowed_seed' },
    json: { mean: 3.7, p95_low: 3.3, p95_high: 3.95, evidence_status: 'borrowed_seed' },
    code: { mean: 3.75, p95_low: 3.35, p95_high: 4.05, evidence_status: 'borrowed_seed' },
    logs: { mean: 3.7, p95_low: 3.3, p95_high: 3.95, evidence_status: 'borrowed_seed' },
    mixed: { mean: 3.8, p95_low: 3.4, p95_high: 4.05, evidence_status: 'borrowed_seed' },
  },
  llama_modern_family: {
    english: { mean: 4.54, p95_low: 4.1, p95_high: 4.8, evidence_status: 'measured' },
    markdown: { mean: 3.83, p95_low: 3.45, p95_high: 4.05, evidence_status: 'borrowed_seed' },
    json: { mean: 3.7, p95_low: 3.3, p95_high: 3.95, evidence_status: 'borrowed_seed' },
    code: { mean: 3.75, p95_low: 3.35, p95_high: 4.05, evidence_status: 'borrowed_seed' },
    logs: { mean: 3.7, p95_low: 3.3, p95_high: 3.95, evidence_status: 'borrowed_seed' },
    mixed: { mean: 3.8, p95_low: 3.4, p95_high: 4.05, evidence_status: 'borrowed_seed' },
  },
  qwen_family: {
    english: { mean: 4.4, p95_low: 4.0, p95_high: 4.65, evidence_status: 'measured' },
    markdown: { mean: 3.83, p95_low: 3.45, p95_high: 4.05, evidence_status: 'measured_for_markdown_anchor' },
    json: { mean: 3.65, p95_low: 3.25, p95_high: 3.9, evidence_status: 'borrowed_seed' },
    code: { mean: 3.75, p95_low: 3.35, p95_high: 4.0, evidence_status: 'borrowed_seed' },
    logs: { mean: 3.68, p95_low: 3.28, p95_high: 3.93, evidence_status: 'borrowed_seed' },
    mixed: { mean: 3.78, p95_low: 3.38, p95_high: 4.02, evidence_status: 'borrowed_seed' },
  },
  generic_modern_family: {
    english: { mean: 4.45, p95_low: 4.0, p95_high: 4.7, evidence_status: 'inferred_from_measured_cluster' },
    markdown: { mean: 3.83, p95_low: 3.45, p95_high: 4.05, evidence_status: 'borrowed_seed' },
    json: { mean: 3.68, p95_low: 3.28, p95_high: 3.92, evidence_status: 'borrowed_seed' },
    code: { mean: 3.75, p95_low: 3.35, p95_high: 4.0, evidence_status: 'borrowed_seed' },
    logs: { mean: 3.68, p95_low: 3.28, p95_high: 3.92, evidence_status: 'borrowed_seed' },
    mixed: { mean: 3.78, p95_low: 3.38, p95_high: 4.02, evidence_status: 'borrowed_seed' },
  },
  legacy_or_unknown_family: {
    english: { mean: 4.2, p95_low: 3.8, p95_high: 4.5, evidence_status: 'conservative_seed' },
    markdown: { mean: 3.6, p95_low: 3.2, p95_high: 3.9, evidence_status: 'conservative_seed' },
    json: { mean: 3.45, p95_low: 3.05, p95_high: 3.75, evidence_status: 'conservative_seed' },
    code: { mean: 3.45, p95_low: 3.0, p95_high: 3.8, evidence_status: 'conservative_seed' },
    logs: { mean: 3.45, p95_low: 3.05, p95_high: 3.75, evidence_status: 'conservative_seed' },
    mixed: { mean: 3.5, p95_low: 3.1, p95_high: 3.8, evidence_status: 'conservative_seed' },
  },
};

const estimationCache = new Map<string, TokenEstimateResult>();
const MAX_SCAN_BYTES = 1048576;
const CALIBRATION_VERSION = '2026-04-01';

export function extractFeatures(s: string): FeatureVec {
  const textToScan = s.length > MAX_SCAN_BYTES ? s.slice(0, MAX_SCAN_BYTES) : s;
  const buf = new TextEncoder().encode(textToScan);

  const f: FeatureVec = { utf8_bytes: buf.length, newlines: 0, whitespace: 0, digits: 0, braces: 0, quotes: 0, backticks: 0, nonAsciiBytes: 0 };
  for (const b of buf) {
    if (b === 0x0a) f.newlines++;
    if (b === 0x20 || b === 0x09 || b === 0x0d || b === 0x0a) f.whitespace++;
    if (b >= 0x30 && b <= 0x39) f.digits++;
    if (b === 0x7b || b === 0x7d || b === 0x5b || b === 0x5d || b === 0x28 || b === 0x29) f.braces++;
    if (b === 0x22 || b === 0x27) f.quotes++;
    if (b === 0x60) f.backticks++;
    if (b >= 0x80) f.nonAsciiBytes++;
  }

  if (s.length > MAX_SCAN_BYTES) {
    const ratio = s.length / MAX_SCAN_BYTES;
    f.utf8_bytes = Math.floor(f.utf8_bytes * ratio);
  }

  return f;
}

export function classifyContent(f: FeatureVec, s: string): ContentClass {
  const n = Math.max(1, f.utf8_bytes);
  if (f.nonAsciiBytes / n > 0.25 && f.backticks === 0) return 'emoji_like';
  if (f.braces / n > 0.01 && s.includes('":')) return 'json';
  if (s.includes('```') || f.backticks >= 6) return 'markdown';
  if (f.newlines / n > 0.005 && (s.includes('function ') || s.includes('export '))) return 'code';
  return f.nonAsciiBytes / n < 0.02 ? 'english' : 'mixed';
}

const DEFAULT_OPTIONS: EstimatorOptions = {
  preferExactTokenizer: false,
  returnLowerBound: true,
  returnSafeUpperBound: true,
  normalizeNewlines: true,
};

export function resolveModelProfile(rawModelName: string): ModelProfile {
  if (!rawModelName) return 'legacy_or_unknown_family';

  const name = rawModelName.toLowerCase();

  if (name.includes('gpt') || name.includes('o-series') || name.includes('o1') || name.includes('o3')) return 'openai_gpt_family';
  if (name.includes('generic')) return 'generic_modern_family';
  if (name.includes('llama')) return 'llama_modern_family';
  if (name.includes('qwen') || name.includes('qvq') || name.includes('qwq')) return 'qwen_family';

  return 'legacy_or_unknown_family';
}

export function getTokenCount(
  content: string,
  contentClass: ContentClass | 'unknown',
  model: ModelProfile,
  calibrationTable?: typeof CALIBRATION,
  options?: EstimatorOptions, // The options are passed in here
): TokenEstimateResult {
  // LOGIC FIX 1: Merge the user's options with the defaults
  const opts = { ...DEFAULT_OPTIONS, ...options };

  if (!content)
    return {
      requested_model: model,
      resolved_profile: model,
      content_class: 'unknown',
      method: 'calibrated',
      utf8_bytes: 0,
      estimated_tokens: 0,
      safe_upper_tokens: 0,
      lower_bound_tokens: 0,
      calibration_version: CALIBRATION_VERSION,
      notes: ['Empty string provided'],
    };

  const processedContent = opts.normalizeNewlines ? content.replace(/\r\n/g, '\n') : content;

  const cacheKey = `${model}_${processedContent.length}_${processedContent.slice(0, 20)}_${JSON.stringify(opts)}`;
  if (estimationCache.has(cacheKey)) return estimationCache.get(cacheKey)!;

  const notes: string[] = [];
  // PHASE 3: The Exact Path Gate
  if (opts.preferExactTokenizer) notes.push('Exact tokenizer requested but unavailable in client environment; falling back to calibrated math.');

  // PHASE 4: The code seamlessly continues down here to do the math
  const f = extractFeatures(processedContent);
  if (processedContent.length > MAX_SCAN_BYTES) notes.push(`Sampled first ${MAX_SCAN_BYTES} bytes to protect memory.`);

  let finalClass = contentClass;
  if (finalClass === 'unknown' || finalClass === 'mixed') finalClass = classifyContent(f, processedContent);

  const tableToUse = calibrationTable || CALIBRATION;
  const modelData = tableToUse[model] || tableToUse.legacy_or_unknown_family!;

  let cal = modelData[finalClass] || modelData.english || tableToUse.legacy_or_unknown_family!.mixed!;
  if (!cal) {
    notes.push(`Warning: Content class '${finalClass}' is unsupported for profile '${model}'.`); // If it's missing, add a LOUD warning to the notes
    cal = modelData.english || tableToUse.legacy_or_unknown_family!.mixed!; // Now perform the fallback
    notes.push(`Falling back to '${modelData.english ? 'english' : 'mixed'}' calibration row.`);
  }
  const est = Math.ceil(f.utf8_bytes / cal.mean);

  const upper = opts.returnSafeUpperBound ? Math.ceil(f.utf8_bytes / cal.p95_low) : est;
  const lower = opts.returnLowerBound ? Math.floor(f.utf8_bytes / cal.p95_high) : est;

  notes.push('Calibration-based estimate used');

  if (cal.evidence_status) notes.push(`Evidence status: ${cal.evidence_status}`);
  if (cal.notes) notes.push(`Data Note: ${cal.notes}`);

  const result: TokenEstimateResult = {
    requested_model: model,
    resolved_profile: modelData === tableToUse.legacy_or_unknown_family ? 'legacy_or_unknown_family' : model,
    content_class: finalClass,
    method: 'calibrated',
    utf8_bytes: f.utf8_bytes,
    estimated_tokens: est,
    safe_upper_tokens: opts.returnSafeUpperBound ? Math.max(est, upper) : 0,
    lower_bound_tokens: opts.returnLowerBound ? Math.min(est, lower) : 0,
    calibration_version: CALIBRATION_VERSION,
    notes: notes,
  };

  estimationCache.set(cacheKey, result);
  return result;
}

export const getFileClass = (fileName: string): ContentClass => {
  const ext = fileName.split('.').pop()?.toLowerCase();

  switch (ext) {
    case 'md':
    case 'mdx':
      return 'markdown';
    case 'js':
    case 'ts':
    case 'tsx':
    case 'py':
    case 'cpp':
      return 'code';
    case 'json':
      return 'json';
    case 'log':
      return 'logs';
    default:
      // If we don't know the extension, we tell the engine to GUESS!
      return 'unknown';
  }
};
