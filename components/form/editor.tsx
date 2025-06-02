'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextSize } from '../extensions/TextStyle';


import Heading from '@tiptap/extension-heading';
import OrderedList from '@tiptap/extension-ordered-list';
import BulletList from '@tiptap/extension-bullet-list';
import { Save } from 'lucide-react'
import ResizableImage from '../extensions/ResizableImage'

import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Heading1,
  Heading2, Heading3, Heading4, AlignRight, AlignCenter, AlignLeft,
  Quote, Code, Image as ImageIcon, Undo, Redo, Link as LinkIcon
} from 'lucide-react';

interface TiptapEditorProps {
  value: string;
  onChange: (value: string) => void;
}

// ✅ کاستوم‌سازی heading و bullet list
const CustomHeading = Heading.extend({
  addAttributes() {
    return {
      class: {
        default: 'tipeditor',
      },
    };
  },
});
const CustomBulletList = BulletList.extend({
  addAttributes() {
    return {
      class: {
        default: 'tiptap-bullet-list',
      },
    };
  },
});
export default function TiptapEditor({ value, onChange }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({  bulletList: false }),
      CustomHeading.configure({ levels: [1, 2, 3, 4] }),
      CustomBulletList,
      OrderedList,
      ResizableImage,
      Underline,
      TextSize,
      
      Link.configure({ openOnClick: false }),
   
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      if (typeof onChange === 'function') {
        onChange(html);
      } else {
        console.warn("onChange prop is not a function");
      }
    },
    editorProps: {
      attributes: {
        class: 'prose max-w-full min-h-[300px] p-4 border rounded focus:outline-none font-vazir',
        dir: 'rtl',
        style: 'text-align: right;',
      },
    },
  });
  const addImage = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
  
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
  
      const formData = new FormData();
      formData.append('image', file);
  
      try {
        const res = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
  
        const data = await res.json();
        editor?.chain().focus().setImage({ src: data.url }).run();
      } catch (err) {
        console.error('Upload failed:', err);
      }
    };
  
    input.click();
  };
  const addHeading = (level: 1 | 2 | 3 | 4) => {
    editor?.chain().focus().toggleHeading({ level }).run();
  };

  // دکمه ثبت
  const handleSave = () => {
    const htmlContent = editor?.getHTML();
    // اینجا می‌توانید داده را به سرور ارسال کنید
    console.log("Content saved: ", htmlContent);
    // به عنوان مثال می‌توانید آن را در localStorage ذخیره کنید
    // localStorage.setItem("editorContent", htmlContent);
  };
  return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1 bg-gray-100 p-2 rounded border text-gray-700">
          <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} icon={<Bold size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} icon={<Italic size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleUnderline().run()} icon={<UnderlineIcon size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} icon={<List size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} icon={<ListOrdered size={16} />} />
          <ToolbarButton onClick={() => addHeading(1)} icon={<Heading1 size={18} />} />
          <ToolbarButton onClick={() => addHeading(2)} icon={<Heading2 size={16} />} />
          <ToolbarButton onClick={() => addHeading(3)} icon={<Heading3 size={14} />} />
          <ToolbarButton onClick={() => addHeading(4)} icon={<Heading4 size={12} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('right').run()} icon={<AlignRight size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('center').run()} icon={<AlignCenter size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('left').run()} icon={<AlignLeft size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleBlockquote().run()} icon={<Quote size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().toggleCodeBlock().run()} icon={<Code size={16} />} />
          <ToolbarButton onClick={addImage} icon={<ImageIcon size={16} />} />
          <ToolbarButton
            onClick={() => {
              const url = prompt('لینک را وارد کنید:');
              if (!url) return;
              setTimeout(() => {
                editor?.chain().focus().setLink({ href: url }).run();
              }, 0);
            }}
            icon={<LinkIcon size={16} />}
          />
          <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} icon={<Undo size={16} />} />
          <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} icon={<Redo size={16} />} />
          <select
            onChange={(e) => editor?.chain().focus().setTextSize(e.target.value).run()}
            className="text-sm p-1 border rounded"
            defaultValue=""
            >
            <option value="" disabled>اندازه فونت</option>
            <option value="12px">12px</option>
            <option value="14px">14px</option>
            <option value="16px">16px</option>
            <option value="18px">18px</option>
            <option value="20px">20px</option>
            <option value="24px">24px</option>
          </select>
        </div>
        <EditorContent editor={editor} />
      </div>
  );
}
function ToolbarButton({ onClick, icon }: { onClick: () => void; icon: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-1 hover:bg-gray-200 rounded transition"
    >
      {icon}
    </button>
  );
}
