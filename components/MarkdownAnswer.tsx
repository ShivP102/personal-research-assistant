import ReactMarkdown from "react-markdown";

export function MarkdownAnswer({ content }: { content: string }) {
  return (
    <div className="space-y-3 text-sm leading-relaxed [&_a]:text-accent [&_a]:underline [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:text-foreground/90 [&_ul]:list-disc [&_ul]:pl-5">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  );
}