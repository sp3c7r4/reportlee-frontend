/* @info - The one place a post body becomes DOM. The server sanitises it on write with an allow-list
 * (scripts, handlers, iframes and javascript: links are removed, images only from the CDN), and the page's
 * Content-Security-Policy is the second layer. Nothing else is ever put through dangerouslySetInnerHTML. */
export function PostBody({ html }: { html: string }) {
  return (
    <div
      className="post-body text-[17px] text-ink leading-[1.75] [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-4 [&_code]:rounded [&_code]:bg-surface-muted [&_code]:px-1 [&_h2]:mt-8 [&_h2]:text-[26px] [&_h3]:mt-6 [&_h3]:text-[21px] [&_img]:my-4 [&_img]:rounded-xl [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:my-4 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-6"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: sanitised by the API allow-list, see the note above.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
