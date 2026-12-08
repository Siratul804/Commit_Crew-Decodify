import { ask } from '@/ai/client';
import type { LevelDef } from '@/types';

/**
 * রাজ-পণ্ডিত — the royal court's clever helper.
 *
 * Pure helpers (context, prompts, validation, offline lines) plus one async
 * `getAdvice` that never throws and never blocks the game loop. Without
 * VITE_AI_BASE_URL it makes zero network requests and answers offline.
 */

export type QuestionKind = 'what' | 'how' | 'joke' | 'custom';

export const QUICK_QUESTIONS: Array<{ kind: QuestionKind; text: string }> = [
  { kind: 'what', text: 'আমি এখন কী করব?' },
  { kind: 'how', text: 'এটা কীভাবে পার হব?' },
  { kind: 'joke', text: 'একটা মজার কথা বলুন' },
];

export type Hazard = 'guard' | 'fishseller' | 'ghost' | 'spike' | 'gap' | 'spring' | 'moving';

export interface AdvisorContext {
  levelId: string;
  levelName: string;
  objective?: string;
  objectiveDone: boolean;
  coins: number;
  lives: number;
  deaths: number;
  ahead: Hazard[];
}

export interface Advice {
  text: string;
  source: 'ai' | 'offline';
}

export const MAX_REPLY = 160;
export const HINT_TIMEOUT_MS = 4000;
export const OFFLINE_COOLDOWN_MS = 60_000;
const BANGLA = /[ঀ-৿]/;

const HAZARD_BN: Record<Hazard, string> = {
  guard: 'প্রহরী',
  fishseller: 'রাগী মাছওয়ালা',
  ghost: 'ভূত',
  spike: 'কাঁটা',
  gap: 'খাদ',
  spring: 'স্প্রিং',
  moving: 'চলন্ত তক্তা',
};

const ENTITY_HAZARD: Record<string, Hazard> = {
  'enemy.walker': 'guard',
  'enemy.fishseller': 'fishseller',
  'enemy.ghost': 'ghost',
  'platform.moving': 'moving',
};

const OBJECTIVE_ITEM: Record<string, string> = {
  'item.hilsa': 'একটি বিশেষ ইলিশ মাছ',
  'item.key': 'রাজকীয় সোনার চাবি',
};

/** Hazards in the next `span` tiles to the right of the player. */
export function aheadOf(def: LevelDef, tileX: number, span = 14): Hazard[] {
  const found = new Set<Hazard>();
  const from = Math.floor(tileX) + 1;
  const to = from + span;
  for (const obj of def.objects ?? []) {
    const hazard = ENTITY_HAZARD[obj.type];
    if (hazard && obj.x >= from && obj.x <= to) found.add(hazard);
  }
  const bottom = def.map[def.map.length - 1] ?? '';
  for (let x = from; x <= to && x < bottom.length; x++) {
    if (def.legend[bottom[x] ?? '.'] !== 'solid') found.add('gap');
    for (const row of def.map) {
      const kind = def.legend[row[x] ?? '.'];
      if (kind === 'spike') found.add('spike');
      if (kind === 'spring') found.add('spring');
    }
  }
  return [...found];
}

/** True facts about one level, read from its JSON, for the system prompt. */
export function levelFacts(def: LevelDef): string {
  const counts = new Map<string, number>();
  for (const obj of def.objects ?? []) counts.set(obj.type, (counts.get(obj.type) ?? 0) + 1);
  const enemies = Object.entries(ENTITY_HAZARD)
    .filter(([type, h]) => counts.has(type) && h !== 'moving')
    .map(([type, h]) => `${HAZARD_BN[h]} ×${counts.get(type)}`);
  const tiles = new Set(def.map.join('').split('').map((c) => def.legend[c]));
  const item = Object.keys(OBJECTIVE_ITEM).find((type) => counts.has(type));
  return [
    `স্তর ${def.id} "${def.name}".`,
    enemies.length ? `শত্রু: ${enemies.join(', ')}.` : 'এই স্তরে শত্রু নেই।',
    tiles.has('spike') ? 'কাঁটা আছে — ছুঁলে প্রাণ যায়।' : '',
    tiles.has('spring') ? 'স্প্রিং আছে — উঁচুতে লাফ দেয়।' : '',
    counts.has('platform.moving') ? 'চলন্ত তক্তা আছে।' : '',
    `মুদ্রা ${counts.get('coin') ?? 0}টি, সংগ্রহ ঐচ্ছিক।`,
    item
      ? `লক্ষ্য: ${def.objective?.text ?? ''} — ${OBJECTIVE_ITEM[item]} না নিলে প্রস্থান খোলে না।`
      : `লক্ষ্য: ${def.objective?.text ?? 'শেষের পতাকায় পৌঁছানো'}।`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function buildSystemPrompt(def: LevelDef): string {
  return [
    'তুমি রাজ-পণ্ডিত, রাজা কৃষ্ণচন্দ্রের রাজসভার বুদ্ধিমান ও রসিক সহকারী। খেলোয়াড় হলেন গোপাল ভাঁড়।',
    'সবসময় স্বাভাবিক বাংলায়, ভদ্রভাবে "আপনি" সম্বোধনে, মজা করে উত্তর দেবে। সর্বোচ্চ ২টি ছোট বাক্য, ১৬০ অক্ষরের কম।',
    'শুধু নিচের সত্য তথ্য ব্যবহার করো; নতুন কোনো নিয়ম, অস্ত্র বা ক্ষমতা বানাবে না।',
    'খেলার নিয়ম: A/D বা তীর দিয়ে চলা, Space/W/↑ দিয়ে লাফ, বাতাসে আরেকবার চাপলে একবার ডাবল জাম্প। প্রহরী বা মাছওয়ালার মাথায় লাফিয়ে পড়লে তারা হারে; পাশ থেকে ছুঁলে প্রাণ কমে। খাদে পড়লে বা কাঁটা ছুঁলে প্রাণ যায়। ৩টি প্রাণ।',
    levelFacts(def),
  ].join('\n');
}

export function buildUserPrompt(ctx: AdvisorContext, question: string): string {
  const ahead = ctx.ahead.length ? ctx.ahead.map((h) => HAZARD_BN[h]).join(', ') : 'তেমন কিছু নেই';
  return [
    `অবস্থা: স্তর ${ctx.levelId} (${ctx.levelName}).`,
    ctx.objective ? `লক্ষ্য "${ctx.objective}" — ${ctx.objectiveDone ? 'সম্পূর্ণ, এখন প্রস্থানে যেতে হবে' : 'এখনও বাকি'}.` : '',
    `মুদ্রা ${ctx.coins}, প্রাণ ${ctx.lives}, এই স্তরে মৃত্যু ${ctx.deaths} বার। সামনে: ${ahead}।`,
    `গোপালের প্রশ্ন: "${question}"`,
  ]
    .filter(Boolean)
    .join('\n');
}

/** Accept only short, Bangla replies. Returns the cleaned text or null. */
export function validateReply(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const text = raw
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, '')
    .trim();
  if (!text || !BANGLA.test(text) || text.length > MAX_REPLY) return null;
  return text;
}

/* ------------------------------------------------------------- offline */

interface LevelLines {
  todo: string[];
  done: string[];
  how: string[];
}

const LINES: Record<string, LevelLines> = {
  '1-1': {
    todo: [
      'ডানদিকে এগিয়ে পতাকায় পৌঁছান! রাজসভা আপনার রসিকতার অপেক্ষায়।',
      'মুদ্রা কুড়োতে কুড়োতে শেষের পতাকা ধরুন, মহারাজ খুশি হবেন!',
      'প্রহরীদের মাথায় লাফিয়ে পড়ুন, তারপর সোজা পতাকা!',
    ],
    done: ['পতাকা তো সামনেই! আর দেরি নয়।', 'এবার পতাকা ছুঁয়ে দিন, মহারাজ অপেক্ষায়।', 'শেষ ধাপ! পতাকায় চলুন।'],
    how: [
      'খাদ দেখলে দৌড়ে এসে লাফ দিন, বাতাসে আরেকবার চাপুন!',
      'প্রহরী এলে মাথায় লাফিয়ে পড়ুন, পাশ থেকে ছোঁবেন না।',
      'স্প্রিং-এ পা দিলেই উঁচুতে উঠে যাবেন, ভয় নেই!',
    ],
  },
  '1-2': {
    todo: [
      'মন্ত্রীর প্রহরীদের পেরিয়ে পতাকায় পৌঁছান! মন্ত্রীমশাই কিন্তু নজর রাখছেন।',
      'চলন্ত তক্তায় চড়ে খাদ পার হন, তারপর সোজা পতাকা।',
      'মহারাজের সমস্যা মেটাতে শেষ পর্যন্ত যেতে হবে, এগিয়ে চলুন!',
    ],
    done: ['পতাকা ছুঁয়ে দিন, মন্ত্রীর মুখটা দেখার মতো হবে!', 'আর একটু! পতাকায় চলুন।', 'শেষ ধাপ, গোপালবাবু!'],
    how: [
      'চলন্ত তক্তা কাছে আসা পর্যন্ত অপেক্ষা করুন, তারপর লাফ।',
      'প্রহরী ঘুরে দাঁড়ালেই মাথায় লাফিয়ে পড়ুন!',
      'কাঁটার ওপর দিয়ে ডাবল জাম্প দিন, পা বাঁচান।',
    ],
  },
  '1-3': {
    todo: [
      'আগে ইলিশটা জোগাড় করুন! মহারাজের পেটের খবর কিন্তু ভালো না!',
      'ইলিশ ছাড়া প্রস্থান খুলবে না, বাজারের শেষ দিকে খুঁজুন।',
      'মাছওয়ালাদের মাথায় লাফিয়ে পড়ুন, তারপর ইলিশ নিয়ে পালান!',
    ],
    done: [
      'ইলিশ পেয়েছেন! এবার মাছওয়ালারা টের পাওয়ার আগেই প্রস্থানে চলুন।',
      'মহারাজের ভোজ তৈরি, শুধু প্রস্থানে পৌঁছান!',
      'ইলিশ হাতে, এবার দৌড়!',
    ],
    how: [
      'মাছওয়ালা কাছে এলে লাফিয়ে মাথায় পড়ুন, ঝুড়িতে নয়!',
      'খাদের আগে দৌড়ে লাফ দিন, দরকারে বাতাসে আরেকবার।',
      'বাক্সের ওপর উঠে উঁচু পথ ধরুন, মাছওয়ালারা ওখানে ওঠে না।',
    ],
  },
  '1-4': {
    todo: [
      'রাজকীয় চাবিটা খুঁজুন, ওটা ছাড়া দরজা খুলবে না!',
      'ভূতদের এড়িয়ে চাবির খোঁজ করুন, ভয় পাবেন না!',
      'চাবি না পেলে এই ভূতের বাড়িতেই থাকতে হবে, তাড়াতাড়ি খুঁজুন!',
    ],
    done: ['চাবি হাতে! এবার প্রস্থানের দরজায় চলুন।', 'দরজা আপনার অপেক্ষায়, ভূতদের বিদায় বলুন!', 'শেষ ধাপ! প্রস্থানে যান।'],
    how: [
      'ভূতটা একটু সামনে এগোলেই লাফ দিন। তবে ভূতকে বন্ধু বানাতে যাবেন না!',
      'ভূত ওপর-নিচে ভাসে, নিচে নামার সময় পাশ কাটান।',
      'কাঁটার আগে থেমে দেখে নিন, তারপর লাফ!',
    ],
  },
  '1-5': {
    todo: [
      'সিংহাসনে পৌঁছান, মন্ত্রীর ষড়যন্ত্র ফাঁস করার সময় এসেছে!',
      'প্রহরীদের পাশ কাটিয়ে সিংহাসনের দিকে এগোন!',
      'মন্ত্রী চিৎকার করলে প্রহরী আসবে, সাবধানে এগোন!',
    ],
    done: ['মন্ত্রী ধরা পড়েছে! রাজ্য বেঁচে গেল।', 'দারুণ! মহারাজ আপনাকে পুরস্কার দেবেন।', 'আপনার বুদ্ধির জয়!'],
    how: [
      'চলন্ত তক্তায় সময় মিলিয়ে লাফ দিন।',
      'প্রহরীর মাথায় পড়ুন, তারপর বাতাসে আরেক লাফ!',
      'কাঁটা দেখলে ডাবল জাম্প, তাড়াহুড়ো নয়।',
    ],
  },
};

const HOW_BY_HAZARD: Record<Hazard, string[]> = {
  guard: ['প্রহরীর মাথায় লাফিয়ে পড়ুন, পাশ থেকে ছোঁবেন না!', 'প্রহরী ঘুরলেই সুযোগ, লাফ দিন!', 'প্রহরীকে টপকে যান, বাতাসে আরেকবার লাফ দিয়ে।'],
  fishseller: ['মাছওয়ালার মাথায় লাফিয়ে পড়ুন, ঝুড়িতে নয়!', 'মাছওয়ালা কাছে আসুক, তারপর লাফ!', 'মাছওয়ালাকে টপকে যান, ইলিশ আপনার!'],
  ghost: ['ভূতটা একটু সামনে এগোলেই লাফ দিন। তবে ভূতকে বন্ধু বানাতে যাবেন না!', 'ভূত নিচে নামলে ওপর দিয়ে যান!', 'ভূতের তাল বুঝে পাশ কাটান, ভয় পাবেন না।'],
  spike: ['কাঁটার ওপর দিয়ে লাফ দিন, দরকারে ডাবল জাম্প!', 'কাঁটা ছুঁলেই প্রাণ যায়, দূর থেকে লাফ দিন।', 'কাঁটার আগে থামুন, মেপে লাফ দিন।'],
  gap: ['খাদের আগে দৌড়ে লাফ দিন, বাতাসে আরেকবার চাপুন!', 'খাদ বড় হলে ডাবল জাম্প ভুলবেন না।', 'খাদের কিনারা থেকে লাফ দিন, তাড়াহুড়ো নয়।'],
  spring: ['স্প্রিং-এ পা দিন, উঁচুতে উঠে যাবেন!', 'স্প্রিং থেকে উঠে বাতাসে আরেক লাফ দিন!', 'স্প্রিং আপনার বন্ধু, ব্যবহার করুন!'],
  moving: ['চলন্ত তক্তা কাছে আসা পর্যন্ত অপেক্ষা করুন, তারপর লাফ।', 'তক্তার মাঝখানে দাঁড়ান, কিনারায় নয়!', 'তক্তা থামলে লাফ দিন, সময় মিলিয়ে।'],
};

const JOKES = [
  'মহারাজ বলেছেন, গোপালের বুদ্ধি আর মিষ্টি দুটোই রাজভাণ্ডারে জমা থাকবে!',
  'মন্ত্রীমশাইয়ের পাগড়ি যত বড়, বুদ্ধি তত ছোট। চুপ, শুনে ফেলবেন!',
  'ভূতেরা নাকি আপনার রসিকতা শুনে নিজেরাই ভয় পায়!',
  'ইলিশ ছাড়া বাঙালির ভোজ আর গোপাল ছাড়া রাজসভা, দুটোই অচল!',
];

function pick<T>(items: T[], rnd: () => number): T {
  return items[Math.floor(rnd() * items.length) % items.length] as T;
}

/** An authored Bangla line for this level, state and question. */
export function fallbackLine(ctx: AdvisorContext, kind: QuestionKind, rnd: () => number = Math.random): string {
  if (kind === 'joke') return pick(JOKES, rnd);
  const lines = LINES[ctx.levelId] ?? LINES['1-1']!;
  if (kind === 'how') {
    const hazard = ctx.ahead.find((h) => h !== 'moving') ?? ctx.ahead[0];
    return pick(hazard ? HOW_BY_HAZARD[hazard] : lines.how, rnd);
  }
  return pick(ctx.objectiveDone ? lines.done : lines.todo, rnd);
}

/** All authored lines for a level, for tests and tooling. */
export function offlineLines(levelId: string): LevelLines | undefined {
  return LINES[levelId];
}

/* ------------------------------------------------------------- live AI */

let offlineUntil = 0;

function aiConfigured(): boolean {
  const value: unknown = import.meta.env?.VITE_AI_BASE_URL;
  return typeof value === 'string' && value.length > 0;
}

export function aiAvailable(now = Date.now()): boolean {
  return aiConfigured() && now >= offlineUntil;
}

export function resetAdvisorOffline(): void {
  offlineUntil = 0;
}

/**
 * Ask the advisor. Never throws. Falls back to an authored line when AI is
 * not configured, cooling down, slow, failing, or off-spec.
 */
export async function getAdvice(
  def: LevelDef,
  ctx: AdvisorContext,
  kind: QuestionKind,
  question: string,
): Promise<Advice> {
  const offline: Advice = { text: fallbackLine(ctx, kind), source: 'offline' };
  if (!aiAvailable()) return offline;
  try {
    const raw = await ask(buildUserPrompt(ctx, question), {
      system: buildSystemPrompt(def),
      temperature: 0.8,
      timeoutMs: HINT_TIMEOUT_MS,
    });
    const text = validateReply(raw);
    if (text) return { text, source: 'ai' };
  } catch {
    // fall through
  }
  offlineUntil = Date.now() + OFFLINE_COOLDOWN_MS;
  return offline;
}
