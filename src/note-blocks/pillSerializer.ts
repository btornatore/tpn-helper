export type TemplateSegment =
  | { type: 'text'; value: string }
  | { type: 'token'; key: string };

const TOKEN_SPLIT_REGEX = /(\{\{\s*[a-zA-Z0-9_]+\s*\}\})/g;
const TOKEN_KEY_REGEX = /^\{\{\s*([a-zA-Z0-9_]+)\s*\}\}$/;

export function parseTemplateToSegments(template: string): TemplateSegment[] {
  if (!template) return [];
  const normalized = template.replace(/\r\n/g, '\n');
  const parts = normalized.split(TOKEN_SPLIT_REGEX);
  const segments: TemplateSegment[] = [];

  for (const part of parts) {
    if (!part) continue;
    const match = part.match(TOKEN_KEY_REGEX);
    if (match && match[1]) {
      segments.push({ type: 'token', key: match[1] });
    } else {
      segments.push({ type: 'text', value: part });
    }
  }

  return segments;
}

export function serializeSegmentsToTemplate(segments: TemplateSegment[]): string {
  return segments
    .map((seg) => (seg.type === 'token' ? `{{${seg.key}}}` : seg.value))
    .join('');
}
