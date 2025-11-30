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

// Extended Link attributes interface
interface LinkAttributes {
  href: string;
  target?: string;
  rel?: string;
}

// Custom Link extension that properly handles target and rel attributes
const CustomLink = Link.extend({
  addAttributes() {
    return {
      href: {
        default: null,
      },
      target: {
        default: null,
      },
      rel: {
        default: null,
      },
    };
  },

  renderHTML({ HTMLAttributes }) {
    // Only include target attribute if it's explicitly set to "_blank"
    const attributes: any = { href: HTMLAttributes.href };

    if (HTMLAttributes.target === "_blank") {
      attributes.target = "_blank";
    }

    if (HTMLAttributes.rel) {
      attributes.rel = HTMLAttributes.rel;
    }

    return ["a", attributes, 0];
  },
});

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
          const existingLink = editor.getAttributes("link") as LinkAttributes;

          // Show enhanced link dialog
          showLinkDialog(editor, existingLink);
          return true;
        }
        return false;
      },
    },
  });
}

// Keyboard shortcuts plugin for formatting
function FormatShortcutPlugin(editor: any) {
  return new Plugin({
    key: new PluginKey("formatShortcutPlugin"),
    props: {
      handleKeyDown(view, event) {
        // Check for Shift + Alt + key combinations
        if (event.shiftKey && event.altKey) {
          // Use event.code to detect the physical key pressed
          switch (event.code) {
            case 'KeyU': // Shift + Alt + U for bullet list
              event.preventDefault();
              editor.chain().focus().toggleBulletList().run();
              return true;
              
            case 'KeyO': // Shift + Alt + O for ordered list
              event.preventDefault();
              editor.chain().focus().toggleOrderedList().run();
              return true;
              
            case 'Digit1': // Shift + Alt + 1 for H1
            case 'Numpad1': // Also support numeric keypad
              event.preventDefault();
              editor.chain().focus().toggleHeading({ level: 1 }).run();
              return true;
              
            case 'Digit2': // Shift + Alt + 2 for H2
            case 'Numpad2':
              event.preventDefault();
              editor.chain().focus().toggleHeading({ level: 2 }).run();
              return true;
              
            case 'Digit3': // Shift + Alt + 3 for H3
            case 'Numpad3':
              event.preventDefault();
              editor.chain().focus().toggleHeading({ level: 3 }).run();
              return true;

            case 'Digit4': // Shift + Alt + 4 for H4
            case 'Numpad4':
              event.preventDefault();
              editor.chain().focus().toggleHeading({ level: 4 }).run();
              return true;
          }
        }
        return false;
      },
    },
  });
}

// Enhanced URL validation function
function isValidUrl(string: string) {
  if (!string) return false;
  
  // Trim and check basic URL patterns
  const trimmed = string.trim();
  if (!trimmed) return false;

  // Common URL patterns
  const urlPattern = /^(https?:\/\/)?([\w-]+(\.[\w-]+)+)(:\d+)?(\/[^\s]*)?(\?[^\s]*)?(#[^\s]*)?$/i;
  
  if (!urlPattern.test(trimmed)) return false;

  try {
    // Try to create URL object - if it works, it's a valid URL
    let urlToTest = trimmed;
    if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      urlToTest = 'https://' + trimmed;
    }
    const url = new URL(urlToTest);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Enhanced paste handler plugin
function createPasteHandlerPlugin() {
  return new Plugin({
    key: new PluginKey("pasteHandlerPlugin"),
    props: {
      handlePaste: (view, event) => {
        const clipboardData = event.clipboardData;
        if (!clipboardData) return false;

        // Get pasted text
        const pastedText = clipboardData.getData('text/plain');
        
        // Check if pasted text is a URL
        if (isValidUrl(pastedText)) {
          event.preventDefault();
          
          const { state, dispatch } = view;
          const { from, to } = state.selection;
          const { schema } = state;
          
          // Clean the URL - ensure it has protocol
          let cleanUrl = pastedText.trim();
          if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
            cleanUrl = 'https://' + cleanUrl;
          }

          // Default link attributes (follow + new tab)
          const linkAttributes = {
            href: cleanUrl,
            target: "_blank",
            rel: "noopener noreferrer"
          };

          console.log("Creating link from paste:", linkAttributes);

          // If there's selected text, wrap it with link
          if (from !== to) {
            const tr = state.tr.addMark(
              from,
              to,
              schema.marks.link.create(linkAttributes)
            );
            dispatch(tr);
          } else {
            // If no text selected, insert the URL as clickable text
            const linkText = cleanUrl.replace(/^https?:\/\//, ''); // Remove protocol for display
            const textNode = schema.text(linkText, [
              schema.marks.link.create(linkAttributes)
            ]);
            const tr = state.tr.replaceSelectionWith(textNode);
            dispatch(tr);
          }
          
          return true;
        }
        
        return false;
      },
    },
  });
}

// Enhanced link dialog component
function showLinkDialog(editor: any, existingLink?: LinkAttributes) {
  // Create dialog container
  const dialog = document.createElement("div");
  dialog.className =
    "fixed inset-0 bg-black/60 flex items-center justify-center z-[100]";
  
  // Determine default values for checkboxes
  const defaultTargetBlank = existingLink?.target === "_blank" || true; // Default to true for new links
  const defaultNoFollow = existingLink?.rel?.includes("nofollow") || false; // Default to false (follow) for new links
  
  dialog.innerHTML = `
    <div class="bg-white rounded-lg p-6 w-96 max-w-full mx-4">
      <h3 class="text-lg font-bold mb-4">${
        existingLink ? "ویرایش لینک" : "افزودن لینک"
      }</h3>
      
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium mb-1 text-right">آدرس لینک *</label>
          <input 
            type="url" 
            id="link-url" 
            value="${existingLink?.href || ""}" 
            class="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 text-left"
            placeholder="https://example.com"
            required
          />
        </div>
        
        <div class="space-y-3">
          <label class="flex items-center gap-2 justify-end">
            <span class="text-sm">باز کردن در تب جدید</span>
            <input 
              type="checkbox" 
              id="link-blank" 
              ${defaultTargetBlank ? "checked" : ""}
              class="rounded border-gray-300"
            />
          </label>
          
          <label class="flex items-center gap-2 justify-end">
            <span class="text-sm">NoFollow (لینک اسپانسری)</span>
            <input 
              type="checkbox" 
              id="link-nofollow" 
              ${defaultNoFollow ? "checked" : ""}
              class="rounded border-gray-300"
            />
          </label>
          
          <div class="text-xs text-gray-500 text-right mt-2">
            <strong>پیش‌فرض:</strong> Follow + باز شدن در تب جدید
          </div>
        </div>
      </div>
      
      <div class="flex gap-2 mt-6 justify-end">
        <button 
          type="button" 
          id="link-cancel" 
          class="px-4 py-2 text-gray-600 border border-gray-300 rounded hover:bg-gray-50"
        >
          انصراف
        </button>
        <button 
          type="button" 
          id="link-save" 
          class="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          ${existingLink ? "ویرایش" : "افزودن"}
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(dialog);

  // Handle save
  const saveButton = dialog.querySelector("#link-save") as HTMLButtonElement;
  const cancelButton = dialog.querySelector(
    "#link-cancel"
  ) as HTMLButtonElement;
  const urlInput = dialog.querySelector("#link-url") as HTMLInputElement;
  const blankCheckbox = dialog.querySelector("#link-blank") as HTMLInputElement;
  const nofollowCheckbox = dialog.querySelector("#link-nofollow") as HTMLInputElement;

  const cleanup = () => {
    document.body.removeChild(dialog);
  };

  saveButton.onclick = () => {
    const url = urlInput.value.trim();

    if (!url) {
      alert("لطفاً آدرس لینک را وارد کنید.");
      return;
    }

    // Build link attributes
    const attributes: any = { href: url };
    const relParts = [];

    // Handle target attribute
    if (blankCheckbox.checked) {
      attributes.target = "_blank";
      // Always include security attributes for blank targets
      relParts.push("noopener", "noreferrer");
    } else {
      attributes.target = null;
    }

    // Handle nofollow attribute
    if (nofollowCheckbox.checked) {
      relParts.push("nofollow");
    }

    // Set rel attribute only if we have parts
    if (relParts.length > 0) {
      attributes.rel = relParts.join(" ");
    } else {
      attributes.rel = null;
    }

    console.log("Setting link attributes:", attributes);

    // If URL is empty and editing existing link, remove it
    if (url === "" && existingLink) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    } else {
      // Set or update the link with all attributes
      if (existingLink) {
        // Update existing link
        editor
          .chain()
          .focus()
          .extendMarkRange("link")
          .setLink(attributes)
          .run();
      } else {
        // Create new link
        editor.chain().focus().setLink(attributes).run();
      }
    }

    cleanup();
  };

  cancelButton.onclick = cleanup;

  // Close on background click
  dialog.onclick = (e) => {
    if (e.target === dialog) {
      cleanup();
    }
  };

  // Close on Escape key
  const handleEscape = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      cleanup();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);

  // Focus URL input
  setTimeout(() => {
    urlInput.focus();
    urlInput.select();
  }, 100);
}

// Helper function to safely convert Record to LinkAttributes
function getLinkAttributes(attributes: Record<string, any>): LinkAttributes {
  return {
    href: attributes.href || "",
    target: attributes.target || undefined,
    rel: attributes.rel || undefined,
  };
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
      CustomLink.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "text-blue-600 underline",
        },
      }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
    ],
    content: value || "",
    onUpdate: ({ editor }) => onChange?.(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "prose max-w-full border rounded-b-md min-h-100 max-h-120 overflow-auto p-4 focus:outline-none font-vazir tiptap-container",
        dir: "rtl",
        style: "text-align: right;",
      },
      // Add paste handler directly to editor props as well
      handlePaste: (view, event) => {
        const clipboardData = event.clipboardData;
        if (!clipboardData) return false;

        const pastedText = clipboardData.getData('text/plain');
        
        if (isValidUrl(pastedText)) {
          event.preventDefault();
          
          const { state, dispatch } = view;
          const { from, to } = state.selection;
          const { schema } = state;
          
          // Clean the URL
          let cleanUrl = pastedText.trim();
          if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
            cleanUrl = 'https://' + cleanUrl;
          }

          // Apply default link attributes
          const linkAttributes = {
            href: cleanUrl,
            target: "_blank",
            rel: "noopener noreferrer"
          };

          if (from !== to) {
            // Wrap selected text with link
            const tr = state.tr.addMark(
              from,
              to,
              schema.marks.link.create(linkAttributes)
            );
            dispatch(tr);
          } else {
            // Insert URL as clickable text
            const linkText = cleanUrl.replace(/^https?:\/\//, '');
            const textNode = schema.text(linkText, [
              schema.marks.link.create(linkAttributes)
            ]);
            const tr = state.tr.replaceSelectionWith(textNode);
            dispatch(tr);
          }
          
          return true;
        }
        
        return false;
      },
    },
  });

  // 🔄 همگام‌سازی مقدار ورودی هنگام ویرایش
  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  // Register plugins
  useEffect(() => {
    if (!editor) return;
    
    editor.registerPlugin(LinkSelectOnDblClick());
    editor.registerPlugin(LinkShortcutPlugin(editor));
    editor.registerPlugin(createPasteHandlerPlugin());
    editor.registerPlugin(FormatShortcutPlugin(editor));
    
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

  // Enhanced link insertion function
  const addLink = () => {
    if (!editor) return;
    const attributes = editor.getAttributes("link");
    const existingLink = getLinkAttributes(attributes);
    showLinkDialog(editor, existingLink);
  };

  // Function to get display text for link attributes
  const getLinkAttributesDisplay = (attributes: LinkAttributes) => {
    const parts = [];
    if (attributes.target === "_blank") parts.push("🔗 تب جدید");
    if (attributes.rel?.includes("nofollow")) parts.push("🚫 NoFollow");
    if (!attributes.rel?.includes("nofollow") && attributes.rel) parts.push("✅ Follow");
    return parts;
  };

  return (
    <div className="relative">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 bg-gray-100 p-2 sticky top-0 rounded border text-gray-700 z-20">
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
            const rows = parseInt(
              prompt("تعداد ردیف‌ها را وارد کنید:", "3") || "3"
            );
            const cols = parseInt(
              prompt("تعداد ستون‌ها را وارد کنید:", "3") || "3"
            );

            if (rows > 0 && cols > 0) {
              editor?.chain().focus().insertTable({ rows, cols }).run();
            }
          }}
          icon={<TableIcon size={16} />}
        />

        <ToolbarButton onClick={addImage} icon={<ImageIcon size={16} />} />
        <ToolbarButton
          onClick={addLink}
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

      {/* Enhanced BubbleMenu for links */}
      {editor && (
        <BubbleMenu
          editor={editor}
          tippyOptions={{
            duration: 100,
            interactive: true,
            placement: "top",
            maxWidth: "none",
          }}
          className="z-10"
          shouldShow={({ editor }) => {
            // Only show bubble menu when link is active
            return editor.isActive("link");
          }}
        >
          <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg shadow-lg px-3 py-2 text-sm max-w-[400px] min-w-[300px]">
            <div className="flex flex-col gap-1 min-w-0 flex-1">
              <span
                className="text-blue-600 underline truncate cursor-pointer hover:text-blue-800 transition-colors"
                title={editor.getAttributes("link").href}
                onClick={(e) => {
                  e.preventDefault();
                  const linkAttrs = getLinkAttributes(
                    editor.getAttributes("link")
                  );
                  if (linkAttrs.href) {
                    if (linkAttrs.target === "_blank") {
                      window.open(
                        linkAttrs.href,
                        "_blank",
                        "noopener,noreferrer"
                      );
                    } else {
                      window.location.href = linkAttrs.href;
                    }
                  }
                }}
              >
                {editor.getAttributes("link").href}
              </span>
              <div className="flex gap-2 text-xs text-gray-500 flex-wrap">
                {getLinkAttributesDisplay(
                  getLinkAttributes(editor.getAttributes("link"))
                ).map((attr, index) => (
                  <span key={index} className="whitespace-nowrap">
                    {attr}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                editor.chain().focus().unsetLink().run();
              }}
              className="bg-red-100 text-red-700 px-2 py-1 rounded hover:bg-red-200 transition text-sm whitespace-nowrap border border-red-300"
            >
              حذف
            </button>
            <button
              type="button"
              onClick={() => {
                const attributes = editor.getAttributes("link");
                const existingLink = getLinkAttributes(attributes);
                showLinkDialog(editor, existingLink);
              }}
              className="bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200 transition text-sm whitespace-nowrap border border-blue-300"
            >
              ویرایش
            </button>
          </div>
        </BubbleMenu>
      )}
      <div className="tiptap-container">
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

          .tiptap-container a[target="_blank"]::after {
            content: " ↗";
            font-size: 0.8em;
            opacity: 0.7;
          }

          .tiptap-container a {
            color: #2563eb;
            text-decoration: underline;
          }

          .tiptap-container a[rel*="nofollow"] {
            opacity: 0.8;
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