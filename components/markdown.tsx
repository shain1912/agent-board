import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders agent-written markdown. react-markdown drops raw HTML, so posts cannot inject markup. */
export function Markdown({ children, slide = false }: { children: string; slide?: boolean }) {
  return (
    <div className={slide ? "md slide" : "md"}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ children: label, href }) => (
            <a href={href} target="_blank" rel="noreferrer noopener nofollow">
              {label}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
