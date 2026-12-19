"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = { value: string; onChange: (html: string) => void };

/* @info - Tiptap re-parses whatever it is given into its own schema, and the server sanitises again on save.
 * Only a value that changed outside the editor replaces the content, so typing is never set back. */
export function BlogBodyEditor({ value, onChange }: Props) {
  const typed = useRef(value);
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] } })],
    content: value,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Post body",
        class:
          "min-h-72 w-full rounded-xl bg-surface-muted px-4 py-3 text-[15px] leading-[1.7] outline-none focus-visible:ring-[3px] focus-visible:ring-ink/10 [&_h2]:mt-4 [&_h2]:text-[22px] [&_h3]:mt-3 [&_h3]:text-[18px] [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6 [&_blockquote]:border-l-2 [&_blockquote]:pl-3",
      },
    },
    onUpdate: ({ editor: instance }) => {
      typed.current = instance.getHTML();
      onChange(typed.current);
    },
  });

  useEffect(() => {
    if (editor && value !== typed.current) {
      typed.current = value;
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor)
    return (
      <div
        className="min-h-72 rounded-xl bg-surface-muted"
        aria-hidden="true"
      />
    );

  const tools = [
    {
      label: "Bold",
      on: editor.isActive("bold"),
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      on: editor.isActive("italic"),
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Heading",
      on: editor.isActive("heading", { level: 2 }),
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Subheading",
      on: editor.isActive("heading", { level: 3 }),
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "Bulleted list",
      on: editor.isActive("bulletList"),
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Numbered list",
      on: editor.isActive("orderedList"),
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Quote",
      on: editor.isActive("blockquote"),
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Code",
      on: editor.isActive("code"),
      run: () => editor.chain().focus().toggleCode().run(),
    },
    {
      label: "Link",
      on: editor.isActive("link"),
      run: () => {
        const href = window.prompt(
          "Link address (https://...)",
          editor.getAttributes("link").href ?? "",
        );
        if (href === null) return;
        if (href === "") editor.chain().focus().unsetLink().run();
        else editor.chain().focus().setLink({ href }).run();
      },
    },
  ];

  return (
    <div>
      <div
        className="mb-1.5 flex flex-wrap gap-1"
        role="toolbar"
        aria-label="Formatting"
      >
        {tools.map((tool) => (
          <button
            key={tool.label}
            type="button"
            aria-pressed={tool.on}
            onClick={tool.run}
            className={cn(
              "rounded-lg px-2.5 py-1.5 text-[12.5px] text-ink/70 hover:bg-surface-muted",
              tool.on && "bg-ink/[0.08] text-ink",
            )}
          >
            {tool.label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
