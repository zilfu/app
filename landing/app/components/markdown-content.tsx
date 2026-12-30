/** Rendered Markdown. Its look is the `reading` utility in `styles/index.css`. */
export function MarkdownContent({ html }: { html: string }) {
  return <div className="reading" dangerouslySetInnerHTML={{ __html: html }} />;
}
