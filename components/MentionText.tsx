import { splitMentions, type MentionUser } from "@/lib/mentions";

/** Renders comment text with @mentions highlighted. */
export default function MentionText({ body, users }: { body: string; users: MentionUser[] }) {
  const segments = splitMentions(body, users);
  return (
    <>
      {segments.map((s, i) =>
        s.mention ? (
          <span key={i} className="rounded bg-indigo-50 px-1 font-medium text-indigo-700">
            {s.text}
          </span>
        ) : (
          <span key={i}>{s.text}</span>
        )
      )}
    </>
  );
}
