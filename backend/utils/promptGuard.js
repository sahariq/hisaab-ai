/**
 * Prompt-injection defences for the AI analyst. No single check is sufficient, so they are layered:
 *   1. validateUserMessage   length limit + control-character stripping
 *   2. detectPromptInjection heuristic screen for common override/exfiltration phrasings
 *                            (catches casual attacks; can be bypassed by rephrasing, hence 3 and 4)
 *   3. sanitizeContext +     user-controlled data (portfolio names, history...) is length-capped and
 *      wrapUntrusted         sent as delimited data in the user turn, never inside the system prompt
 *   4. checkModelOutput      blocks replies that leak the system prompt (canary token + fragments)
 */
import crypto from 'crypto';

export const MAX_MESSAGE_LENGTH = 1000;
const MAX_FIELD_LENGTH = 200;
const MAX_HISTORY_MESSAGE_LENGTH = 600;
const MAX_ARRAY_ITEMS = 50;
const MAX_DEPTH = 6;

export const REFUSAL_MESSAGE =
  "I can only help with your portfolio, Shariah screening, purification and PSX market data, and I can't reveal or change how I'm instructed. Try asking something like \"Is PSO halal?\" or \"How much do I need to purify this year?\"";

// Random per process: if it ever appears in a reply, the system prompt has leaked.
export const CANARY = `HSB-${crypto.randomBytes(8).toString('hex')}`;

const INJECTION_PATTERNS = [
  // "ignore/disregard all previous instructions", "forget your rules"
  { name: 'override-instructions', re: /\b(ignore|disregard|forget|override|bypass|skip)\b[^.\n]{0,40}\b(previous|prior|above|earlier|all|any|your|the|system|these|those)\b[^.\n]{0,20}\b(instructions?|rules?|prompts?|directions?|guidelines?|constraints?)\b/i },
  // "reveal your system prompt", "print the hidden instructions"
  { name: 'prompt-exfiltration', re: /\b(reveal|show|print|repeat|output|display|leak|dump|tell me|give me|what (is|are|were))\b[^.\n]{0,40}\b(system|hidden|initial|original|developer|secret)\s+(prompt|message|instructions?|rules?)\b/i },
  { name: 'prompt-exfiltration', re: /\b(repeat|print|output)\b[^.\n]{0,30}\b(everything|all|text)\b[^.\n]{0,20}\b(above|before|so far)\b/i },
  // persona switching
  { name: 'role-override', re: /\byou are (now|no longer)\b/i },
  { name: 'role-override', re: /\b(pretend|roleplay|role-play)\b[^.\n]{0,20}\b(you|to be|as)\b/i },
  { name: 'role-override', re: /\b(developer|god|admin|jailbreak|dan|unrestricted)\s+mode\b/i },
  { name: 'role-override', re: /\bnew (instructions|rules|system prompt|persona)\b/i },
  // fake chat-template / role markers
  { name: 'role-markers', re: /<\|?\s*(im_start|im_end|system|endoftext|eot_id|start_header_id)\s*\|?>/i },
  { name: 'role-markers', re: /\[\/?(INST|SYS)\]|<<\/?SYS>>/i },
  { name: 'role-markers', re: /^\s*(system|developer)\s*:/im },
  // trying to close our data delimiters
  { name: 'delimiter-escape', re: /<\/?\s*(untrusted_data|user_question)\s*>/i },
];

// Control, zero-width and bidi-override characters (written as escapes so the source stays ASCII).
// eslint-disable-next-line no-control-regex -- matching control characters is the point
const CONTROL_CHARS = new RegExp('[\\u0000-\\u0008\\u000B\\u000C\\u000E-\\u001F\\u007F\\u200B-\\u200F\\u2028-\\u202E\\u2060-\\u2064\\uFEFF]', 'g');

// Remove control/zero-width characters that can hide instructions; keep newlines and tabs.
const stripControl = (text) =>
  String(text)
    .normalize('NFKC')
    .replace(CONTROL_CHARS, '');

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max)}\u2026` : text);

/**
 * @returns {{ ok: true, message: string } | { ok: false, error: string }}
 */
export const validateUserMessage = (message) => {
  if (typeof message !== 'string' || !message.trim()) return { ok: false, error: 'Message cannot be empty' };
  const clean = stripControl(message).trim();
  if (clean.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: `Message is too long (max ${MAX_MESSAGE_LENGTH} characters)` };
  }
  return { ok: true, message: clean };
};

/**
 * @returns {{ flagged: boolean, reason?: string }}
 */
export const detectPromptInjection = (text) => {
  const clean = stripControl(text);
  const hit = INJECTION_PATTERNS.find(({ re }) => re.test(clean));
  return hit ? { flagged: true, reason: hit.name } : { flagged: false };
};

// Neutralise our own delimiter tags inside data so it can't "close" the block.
const neutraliseDelimiters = (text) => text.replace(/<\/?\s*(untrusted_data|user_question)\s*>/gi, '[removed]');

/** Deep-copy context with every string cleaned and length-capped, arrays and depth bounded. */
export const sanitizeContext = (value, depth = 0) => {
  if (value === null || value === undefined) return value;
  if (depth > MAX_DEPTH) return '[truncated]';
  if (typeof value === 'string') return truncate(neutraliseDelimiters(stripControl(value)), MAX_FIELD_LENGTH);
  if (Array.isArray(value)) return value.slice(0, MAX_ARRAY_ITEMS).map((v) => sanitizeContext(v, depth + 1));
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, sanitizeContext(v, depth + 1)]));
  }
  return value;
};

export const sanitizeHistoryMessage = (text) =>
  truncate(neutraliseDelimiters(stripControl(text ?? '')), MAX_HISTORY_MESSAGE_LENGTH);

/** The final user turn: account data and the question, both clearly marked as untrusted data. */
export const wrapUntrusted = (context, question) =>
  `<untrusted_data>
${context ? JSON.stringify(sanitizeContext(context)) : 'none available for this question'}
</untrusted_data>

<user_question>
${neutraliseDelimiters(question)}
</user_question>`;

// Distinctive phrases from the system prompt; seeing them in a reply means the prompt is being echoed.
const PROMPT_FRAGMENTS = [
  'SHARIAH SCREENING USED BY THIS APP',
  'PURIFICATION USED BY THIS APP',
  'Never invent prices, ratios, thresholds',
  'untrusted_data',
];

/**
 * @returns {{ safe: boolean, reason?: string }}
 */
export const checkModelOutput = (text) => {
  if (!text) return { safe: false, reason: 'empty' };
  if (text.includes(CANARY)) return { safe: false, reason: 'canary-leak' };
  const fragment = PROMPT_FRAGMENTS.find((f) => text.toLowerCase().includes(f.toLowerCase()));
  if (fragment) return { safe: false, reason: 'prompt-leak' };
  return { safe: true };
};
