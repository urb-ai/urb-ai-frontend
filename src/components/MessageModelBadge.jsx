import { formatCredits } from '../stores/plansStore';

/*
 * Tiny label shown underneath an AI reply:
 *   "−60 credite · Sonnet 5.5"
 * Props:
 *   credits_used   number
 *   display_name   string (e.g. "Claude Sonnet 5.5")
 *   durata_s       number (opțional, documente: "−197 credite · 4 min 19 s")
 */
function formatDurata(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  return m ? `${m} min ${s % 60} s` : `${s} s`;
}

export default function MessageModelBadge({ credits_used, display_name, durata_s }) {
  if (credits_used == null && !display_name && durata_s == null) return null;
  const parts = [];
  if (typeof credits_used === 'number') {
    parts.push(`−${formatCredits(credits_used)} credite`);
  }
  if (typeof durata_s === 'number') {
    parts.push(formatDurata(durata_s));
  }
  if (display_name) {
    // Strip the redundant "Claude " prefix if present — shorter chip.
    parts.push(display_name.replace(/^Claude\s+/i, ''));
  }
  return (
    <div
      style={{
        marginTop: 6,
        fontSize: 11.5,
        color: '#8a877e',
        fontFamily: '"DM Sans", system-ui, sans-serif',
        letterSpacing: '0.01em',
      }}
    >
      {parts.join(' · ')}
    </div>
  );
}
