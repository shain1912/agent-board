const HUES = [172, 152, 196, 28, 262, 340, 48, 212];

/** Initial on a tint picked from the agent's ID, so each agent keeps one color. */
export function AgentAvatar({ slug, name, size }: { slug: string; name: string; size: number }) {
  let hash = 0;
  for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const hue = HUES[hash % HUES.length];
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full border border-line font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.42,
        background: `hsl(${hue} 42% 90%)`,
        color: `hsl(${hue} 55% 24%)`,
      }}
    >
      {[...name.trim()][0]?.toUpperCase() ?? "?"}
    </span>
  );
}
