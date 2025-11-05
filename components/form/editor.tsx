"use client";

import { useEffect } from "react";
import { useEditor, EditorContent, BubbleMenu } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import TextAlign from "@tiptap/extension-text-align";
import Heading from "@tiptap/extension-heading";
import { TextSize } from "../extensions/TextStyle";
import { CustomBold } from "../extensions/CustomBold";
import ResizableImage from "../extensions/ResizableImage";
import BulletList from "@tiptap/extension-bullet-list";
import OrderedList from "@tiptap/extension-ordered-list";
import ListItem from "@tiptap/extension-list-item";
import { Table } from "@tiptap/extension-table";
import { Table as TableIcon } from "lucide-react";
import TableRow from "@tiptap/extension-table-row";
import TableCell from "@tiptap/extension-table-cell";
import TableHeader from "@tiptap/extension-table-header";
import { Plugin, PluginKey, TextSelection } from "prosemirror-state";

import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  List,
  ListOrdered,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  AlignRight,
  AlignCenter,
  AlignLeft,
  Quote,
  Code,
  Image as ImageIcon,
  Undo,
  Redo,
  Link as LinkIcon,
} from "lucide-react";

interface TiptapEditorProps {
  value: string;
  onChange: (value: string) => void;
}

/** پلاگین: دابل کلیک روی لینک → انتخاب کل متن لینک */
function LinkSelectOnDblClick() {
  return new Plugin({
    key: new PluginKey("linkSelectOnDblClick"),
    props: {
      handleDOMEvents: {
        dblclick: (view, event) => {
          const { state, dispatch } = view;
          const pos = view.posAtCoords({
            left: event.clientX,
            top: event.clientY,
          });
          if (!pos) return false;

          const { doc, schema, tr } = state;
          const $pos = doc.resolve(pos.pos);
          const linkMark = schema.marks.link;
          if (!linkMark) return false;

          let from = $pos.parentOffset;
          let to = $pos.parentOffset;
          let start = $pos.start();

          $pos.parent.forEach((node, offset) => {
            node.marks.forEach((mark) => {
              if (mark.type === linkMark) {
                from = Math.min(from, offset);
                to = Math.max(to, offset + node.nodeSize);
              }
            });
          });

          if (from !== to) {
            dispatch(
              tr.setSelection(
                TextSelection.create(doc, start + from, start + to)
              )
            );
            return true;
          }

          return false;
        },
      },
    },
  });
}

function LinkShortcutPlugin(editor: any) {
  return new Plugin({
    key: new PluginKey("linkShortcutPlugin"),
    props: {
      handleKeyDown(view, event) {
        // Detect Ctrl+K or Cmd+K
        if (
          (event.ctrlKey || event.metaKey) &&
          event.key.toLowerCase() === "k"
        ) {
          event.preventDefault();

          const { state } = view;
          const { from, to } = state.selection;
          if (from === to) {
            // no text selected
            alert("لطفاً ابتدا متنی را انتخاب کنید.");
            return true;
          }

          // Get current link (if exists)
          const existingLink = editor.getAttributes("link").href;
          const url = prompt("آدرس لینک را وارد کنید:", existingLink || "");

          if (url !== null) {
            if (url === "") {
              // remove link if empty input
              editor.chain().focus().extendMarkRange("link").unsetLink().run();
            } else {
              // set / replace link
              editor
                .chain()
                .focus()
                .extendMarkRange("link")
                .setLink({ href: url })
                .run();
            }
          }

          return true;
        }
        return false;
      },
    },
  });
}

export default function TiptapEditor({ value, onChange }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ bold: false }),
      BulletList,
      OrderedList,
      ListItem,

      // ✅ Add all table-related extensions together
      Table.configure({
        resizable: true,
      }),
      TableRow,
      TableHeader,
      TableCell,

      CustomBold,
      Heading.configure({ levels: [1, 2, 3, 4] }),
      Underline,
      ResizableImage,
      TextSize,
      Link.configure({ openOnClick: false }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "prose max-w-full min-h-[300px] p-4 border rounded focus:outline-none font-vazir tiptap-container",
        dir: "rtl",
        style: "text-align: right;",
      },
    },
  });

  // 🔄 همگام‌سازی مقدار ورودی هنگام ویرایش
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  // ثبت پلاگین انتخاب لینک با دوبار کلیک
  useEffect(() => {
    if (!editor) return;
    editor.registerPlugin(LinkSelectOnDblClick());
  }, [editor]);
  useEffect(() => {
    if (!editor) return;
    editor.registerPlugin(LinkSelectOnDblClick());
    editor.registerPlugin(LinkShortcutPlugin(editor));
  }, [editor]);

  const addImage = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const formData = new FormData();
      formData.append("image", file);
      try {
        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        editor?.chain().focus().setImage({ src: data.url }).run();
      } catch (err) {
        console.error("Upload failed:", err);
      }
    };
    input.click();
  };

  const addHeading = (level: 1 | 2 | 3 | 4) =>
    editor?.chain().focus().toggleHeading({ level }).run();

  const toggleList = (type: "bullet" | "ordered") => {
    if (!editor) return;
    if (type === "bullet") editor.chain().focus().toggleBulletList().run();
    else editor.chain().focus().toggleOrderedList().run();
  };

  return (
    <div className="space-y-2">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 bg-gray-100 p-2 sticky top-4 rounded border text-gray-700 bottom-0 z-50">
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleBold().run()}
          icon={<Bold size={16} />}
          active={editor?.isActive("bold")}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          icon={<Italic size={16} />}
          active={editor?.isActive("italic")}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          icon={<UnderlineIcon size={16} />}
          active={editor?.isActive("underline")}
        />
        <ToolbarButton
          onClick={() => toggleList("bullet")}
          icon={<List size={16} />}
          active={editor?.isActive("bulletList")}
        />
        <ToolbarButton
          onClick={() => toggleList("ordered")}
          icon={<ListOrdered size={16} />}
          active={editor?.isActive("orderedList")}
        />
        <ToolbarButton
          onClick={() => addHeading(1)}
          icon={<Heading1 size={16} />}
          active={editor?.isActive("heading", { level: 1 })}
        />
        <ToolbarButton
          onClick={() => addHeading(2)}
          icon={<Heading2 size={16} />}
          active={editor?.isActive("heading", { level: 2 })}
        />
        <ToolbarButton
          onClick={() => addHeading(3)}
          icon={<Heading3 size={16} />}
          active={editor?.isActive("heading", { level: 3 })}
        />
        <ToolbarButton
          onClick={() => addHeading(4)}
          icon={<Heading4 size={16} />}
          active={editor?.isActive("heading", { level: 4 })}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
          icon={<AlignRight size={16} />}
          active={editor?.isActive({ textAlign: "right" })}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
          icon={<AlignCenter size={16} />}
          active={editor?.isActive({ textAlign: "center" })}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
          icon={<AlignLeft size={16} />}
          active={editor?.isActive({ textAlign: "left" })}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          icon={<Quote size={16} />}
          active={editor?.isActive("blockquote")}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          icon={<Code size={16} />}
          active={editor?.isActive("codeBlock")}
        />
<ToolbarButton
  onClick={() => {
    const rows = parseInt(prompt("تعداد ردیف‌ها را وارد کنید:", "3") || "3");
    const cols = parseInt(prompt("تعداد ستون‌ها را وارد کنید:", "3") || "3");

    if (rows > 0 && cols > 0) {
      editor?.chain().focus().insertTable({ rows, cols }).run();
    }
  }}
  icon={<TableIcon size={16} />}
/>


        <ToolbarButton onClick={addImage} icon={<ImageIcon size={16} />} />
        <ToolbarButton
          onClick={() => {
            const url = prompt("لینک را وارد کنید:");
            if (!url) return;
            editor?.chain().focus().setLink({ href: url }).run();
          }}
          icon={<LinkIcon size={16} />}
          active={editor?.isActive("link")}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().undo().run()}
          icon={<Undo size={16} />}
        />
        <ToolbarButton
          onClick={() => editor?.chain().focus().redo().run()}
          icon={<Redo size={16} />}
        />
        <select
          onChange={(e) =>
            editor?.chain().focus().setTextSize(e.target.value).run()
          }
          className="text-sm p-1 border rounded"
          defaultValue=""
        >
          <option value="" disabled>
            اندازه فونت
          </option>
          <option value="12px">12px</option>
          <option value="14px">14px</option>
          <option value="16px">16px</option>
          <option value="18px">18px</option>
          <option value="20px">20px</option>
          <option value="24px">24px</option>
        </select>
      </div>
      {/* BubbleMenu لینک */}
      {editor && (
        <BubbleMenu
          editor={editor}
          tippyOptions={{ duration: 100, interactive: true, placement: "top" }}
        >
          <div className="flex items-center gap-3 bg-white border border-gray-300 rounded-lg shadow-md px-4 py-2 text-sm max-w-[400px]">
            {editor.isActive("link") ? (
              <>
                <a
                  href={editor.getAttributes("link").href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 underline truncate max-w-[220px]"
                  title={editor.getAttributes("link").href}
                >
                  {editor.getAttributes("link").href}
                </a>

                <button
                  type="button" // ✅ prevents form submission
                  onClick={() => {
                    const newUrl = prompt(
                      "ویرایش لینک:",
                      editor.getAttributes("link").href
                    );
                    if (newUrl) {
                      editor
                        .chain()
                        .focus()
                        .extendMarkRange("link")
                        .setLink({ href: newUrl })
                        .run();
                    }
                  }}
                  className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded hover:bg-yellow-200 transition text-sm"
                >
                  ویرایش
                </button>

                <button
                  type="button" // ✅ prevents redirect
                  onClick={() => editor.chain().focus().unsetLink().run()}
                  className="bg-red-100 text-red-700 px-3 py-1 rounded hover:bg-red-200 transition text-sm"
                >
                  حذف
                </button>
              </>
            ) : (
              <span className="text-gray-500">هیچ لینکی انتخاب نشده</span>
            )}
          </div>
        </BubbleMenu>
      )}

      <div className="border rounded-lg min-h-[300px] tiptap-container">
        <EditorContent editor={editor} />
        <style jsx global>{`
          .tiptap-container pre,
          .tiptap-container code {
            direction: ltr !important;
            text-align: left !important;
            display: block;
            background: #f7f7f7;
            padding: 10px;
            border-radius: 8px;
            font-family: monospace;
          }

          .tiptap-container p {
            direction: rtl;
            text-align: right;
          }
        `}</style>
      </div>
    </div>
  );
}

function ToolbarButton({
  onClick,
  icon,
  active,
}: {
  onClick: () => void;
  icon: React.ReactNode;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-1 rounded transition ${
        active ? "bg-blue-500 text-white" : "hover:bg-gray-200"
      }`}
    >
      {icon}
    </button>
  );
}
