/**
 * @mention parsing for style comments (V6). Pure: given comment text and
 * the org's users, return the ids of users mentioned via @FirstName or
 * @Full Name (case-insensitive). A first name only matches when it is
 * unambiguous within the user list.
 */

export interface MentionUser {
  id: number;
  name: string;
}

function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? "";
}

/** All mentionable forms for a user: full name always, first name when unique. */
function mentionForms(users: MentionUser[]): { form: string; userId: number }[] {
  const firstCounts = new Map<string, number>();
  for (const u of users) {
    const f = firstName(u.name).toLowerCase();
    if (f) firstCounts.set(f, (firstCounts.get(f) ?? 0) + 1);
  }
  const forms: { form: string; userId: number }[] = [];
  for (const u of users) {
    const full = u.name.trim();
    if (full) forms.push({ form: full.toLowerCase(), userId: u.id });
    const f = firstName(u.name);
    if (f && (firstCounts.get(f.toLowerCase()) ?? 0) === 1) {
      forms.push({ form: f.toLowerCase(), userId: u.id });
    }
  }
  // longest forms first so "@Lena Vogt" wins over "@Lena"
  return forms.sort((a, b) => b.form.length - a.form.length);
}

export function extractMentions(text: string, users: MentionUser[]): number[] {
  if (!text || !text.includes("@")) return [];
  const forms = mentionForms(users);
  if (forms.length === 0) return [];
  const found = new Set<number>();
  const lower = text.toLowerCase();
  const re = /@([a-z0-9][a-z0-9 .'-]*)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(lower)) !== null) {
    const candidate = m[1].trim();
    for (const f of forms) {
      if (candidate === f.form || candidate.startsWith(f.form + " ") || candidate.startsWith(f.form + ",") || candidate.startsWith(f.form + ".")) {
        found.add(f.userId);
        break;
      }
    }
  }
  return [...found];
}

/** Split comment text into plain / mention segments for highlighted rendering. */
export function splitMentions(text: string, users: MentionUser[]): { text: string; mention: boolean }[] {
  const forms = mentionForms(users).map((f) => f.form);
  if (forms.length === 0 || !text.includes("@")) return [{ text, mention: false }];
  const segments: { text: string; mention: boolean }[] = [];
  const lower = text.toLowerCase();
  let i = 0;
  while (i < text.length) {
    const at = lower.indexOf("@", i);
    if (at === -1) {
      segments.push({ text: text.slice(i), mention: false });
      break;
    }
    if (at > i) segments.push({ text: text.slice(i, at), mention: false });
    const rest = lower.slice(at + 1);
    const hit = forms.find((f) => rest === f || rest.startsWith(f + " ") || rest.startsWith(f + ",") || rest.startsWith(f + ".") || rest.startsWith(f + "\n"));
    if (hit) {
      segments.push({ text: text.slice(at, at + 1 + hit.length), mention: true });
      i = at + 1 + hit.length;
    } else {
      segments.push({ text: "@", mention: false });
      i = at + 1;
    }
  }
  return segments.filter((s) => s.text.length > 0);
}
