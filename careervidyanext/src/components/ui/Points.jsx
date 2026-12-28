// Text typed as "• one • two • three" in the admin shows up as one run-on line.
// These turn it into a real list; text without bullets is shown as before.

const BULLET = /\s*[•●▪]\s*/;

/** Split "intro • a • b" into { intro, items }; items is empty when there are < 2 bullets. */
export function splitPoints(text) {
  const s = String(text ?? "");
  const parts = s.split(BULLET);
  if (parts.length < 3) return { intro: s, items: [] }; // fewer than 2 bullets
  const [intro, ...items] = parts;
  return { intro: intro.trim(), items: items.map((x) => x.trim()).filter(Boolean) };
}

/** Same for HTML from the editor: only plain bullet text is changed, real lists stay. */
export function bulletsToHtml(html) {
  const s = String(html ?? "");
  if (/<(ul|ol|li)\b/i.test(s)) return s;
  const plain = s.replace(/^\s*<p>([\s\S]*)<\/p>\s*$/i, "$1"); // a single <p> wrapper
  if (/<\/?p\b/i.test(plain)) return s; // several paragraphs: leave as written
  const { intro, items } = splitPoints(plain);
  if (!items.length) return s;
  return `${intro ? `<p>${intro}</p>` : ""}<ul>${items.map((i) => `<li>${i}</li>`).join("")}</ul>`;
}

export default function Points({ text, className = "", listClassName = "" }) {
  const { intro, items } = splitPoints(text);
  if (!items.length) return <p className={className}>{text}</p>;
  return (
    <div className={className}>
      {intro && <p>{intro}</p>}
      <ul className={`mt-1 list-disc space-y-1 pl-4 ${listClassName}`}>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
