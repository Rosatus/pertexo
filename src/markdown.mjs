// Keep offsets into the original text so upgrades edit link destinations
// without touching surrounding prose, code examples or line endings.
function* destinations(text) {
  let fence;
  const mask = value => ' '.repeat(value.length);
  const prose = text.split('\n').map(line => {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence) {
      if (marker?.[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = undefined;
      return mask(line);
    }
    if (marker) { fence = marker; return mask(line); }
    if (/^(?: {4}|\t)/.test(line)) return mask(line);
    return line.replace(/(`+).*?\1/g, mask);
  }).join('\n');
  const pattern = /\[[^\]\n]*\]\(\s*(?:<([^>]+)>|([^\s)]+))|^\s{0,3}\[[^\]\n]+\]:\s*(?:<([^>]+)>|(\S+))/dgm;
  for (const match of prose.matchAll(pattern)) yield match.indices.slice(1).find(Boolean);
}

export function markdownLinks(text) {
  return Array.from(destinations(text), ([start, end]) => text.slice(start, end));
}

export function mapMarkdownLinks(text, transform) {
  let result = '', cursor = 0;
  for (const [start, end] of destinations(text)) {
    result += text.slice(cursor, start) + transform(text.slice(start, end));
    cursor = end;
  }
  return result + text.slice(cursor);
}
