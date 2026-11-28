/** Tiny "AI review check": flags insults and personal attacks before a review is posted. */
const INSULTS = [
  'idiot', 'idiots', 'stupid', 'dumb', 'moron', 'loser', 'losers', 'pathetic', 'clown', 'clowns', 'incompetent', 'fool',
  'shut up', 'hate you', 'worst person', 'retard', 'jerk', 'jerks', 'غبي', 'حمار', 'تافه', 'فاشل',
];
const ATTACK = /\b(he|she|they|you|the (speaker|organi[sz]er|presenter|host|president|officer|coordinator)|dr\.?\s*\w+|mr\.?\s*\w+|ms\.?\s*\w+)\b[^.!?]{0,40}\b(is|are|was|were|'s|'re)\b[^.!?]{0,20}\b(a |an )?(idiot|stupid|dumb|moron|loser|useless|pathetic|clown|incompetent|lazy|liar|fool|jerk)/i;

export interface ModerationResult {
  ok: boolean;
  reason?: string;
}
export function checkReview(text: string): ModerationResult {
  const t = text.toLowerCase();
  if (!t.trim()) return { ok: true };
  if (ATTACK.test(text)) return { ok: false, reason: 'personal insults' };
  for (const w of INSULTS) {
    const re = new RegExp(`(^|[^\\p{L}])${w.replace(/\s+/g, '\\s+')}($|[^\\p{L}])`, 'iu');
    if (re.test(t)) return { ok: false, reason: 'personal insults' };
  }
  return { ok: true };
}
