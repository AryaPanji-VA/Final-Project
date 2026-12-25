const ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

function inline(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|\W)_(.+?)_(?=\W|$)/g, "$1<em>$2</em>")
    .replace(/(^|\W)\*(.+?)\*(?=\W|$)/g, "$1<em>$2</em>");
}

export function renderMarkdown(source) {
  if (!source) return null;

  const blocks = source.split(/\n{2,}/);
  const nodes = [];

  blocks.forEach((block, index) => {
    const text = block.trim();
    if (!text) return;

    if (/^(---|\*\*\*|—)$/.test(text)) {
      nodes.push(<hr key={`hr-${index}`} className="scene-break" />);
      return;
    }

    if (text.startsWith("> ")) {
      const quote = text
        .split("\n")
        .map((line) => line.replace(/^>\s?/, ""))
        .join(" ");

      nodes.push(
        <blockquote key={`q-${index}`}>
          <p dangerouslySetInnerHTML={{ __html: inline(escapeHtml(quote)) }} />
        </blockquote>,
      );
      return;
    }

    const joined = text
      .split("\n")
      .map((line) => line.trim())
      .join(" ");

    nodes.push(
      <p
        key={`p-${index}`}
        dangerouslySetInnerHTML={{ __html: inline(escapeHtml(joined)) }}
      />,
    );
  });

  return nodes;
}
