'use client';

import { useEditor, EditorContent, BubbleMenu } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TextAlign from '@tiptap/extension-text-align';
import { TextSize } from '../extensions/TextStyle';
import { CustomBold } from '../extensions/CustomBold';

import Heading from '@tiptap/extension-heading';
import OrderedList from '@tiptap/extension-ordered-list';
import BulletList from '@tiptap/extension-bullet-list';
import ResizableImage from '../extensions/ResizableImage';

import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, Heading1,
  Heading2, Heading3, Heading4, AlignRight, AlignCenter, AlignLeft,
  Quote, Code, Image as ImageIcon, Undo, Redo, Link as LinkIcon
} from 'lucide-react';

interface TiptapEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const CustomHeading = Heading.extend({
  addAttributes() {
    return { class: { default: '', renderHTML: (attrs) => ({ class: attrs.class }) } };
  },
});

const CustomBulletList = BulletList.extend({
  addAttributes() { return { class: { default: 'tiptap-bullet-list' } }; },
});

export default function TiptapEditor({ value, onChange }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ bold: false, bulletList: false }),
      CustomBold,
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
    onUpdate: ({ editor }) => { onChange?.(editor.getHTML()); },
    editorProps: {
      attributes: {
        class: 'prose max-w-full min-h-[300px] p-4 border rounded focus:outline-none font-vazir',
        dir: 'rtl',
        style: 'text-align: right;',
      },
      handleDOMEvents: {
        mouseover: (view, event) => {
          const { target } = event;
          const node = target as HTMLElement;
          const pos = view.posAtCoords({ left: event.clientX, top: event.clientY });
          if (pos) {
            const marks = view.state.doc.nodeAt(pos.pos)?.marks || [];
            const linkMark = marks.find(m => m.type.name === 'link');
            if (linkMark) {
              editor?.commands.focus(); // فعال کردن BubbleMenu روی کرسر
            }
          }
          return false;
        }
      }
    }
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
        const res = await fetch('/api/upload', { method: 'POST', body: formData });
        const data = await res.json();
        editor?.chain().focus().setImage({ src: data.url }).run();
      } catch (err) { console.error('Upload failed:', err); }
    };
    input.click();
  };

  const addHeading = (level: 1 | 2 | 3 | 4) => editor?.chain().focus().toggleHeading({ level }).run();

  return (
    <div className="space-y-2">
      {/* Toolbar */}
      <div className="flex flex-wrap gap-1 bg-gray-100 p-2 rounded border text-gray-700">
        <ToolbarButton onClick={() => editor?.chain().focus().toggleBold().run()} icon={<Bold size={16} />} active={editor?.isActive('bold')} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleItalic().run()} icon={<Italic size={16} />} active={editor?.isActive('italic')} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleUnderline().run()} icon={<UnderlineIcon size={16} />} active={editor?.isActive('underline')} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleBulletList().run()} icon={<List size={16} />} active={editor?.isActive('bulletList')} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleOrderedList().run()} icon={<ListOrdered size={16} />} active={editor?.isActive('orderedList')} />
        <ToolbarButton onClick={() => addHeading(1)} icon={<Heading1 size={16} />} active={editor?.isActive('heading', { level: 1 })} />
        <ToolbarButton onClick={() => addHeading(2)} icon={<Heading2 size={16} />} active={editor?.isActive('heading', { level: 2 })} />
        <ToolbarButton onClick={() => addHeading(3)} icon={<Heading3 size={16} />} active={editor?.isActive('heading', { level: 3 })} />
        <ToolbarButton onClick={() => addHeading(4)} icon={<Heading4 size={16} />} active={editor?.isActive('heading', { level: 4 })} />
        <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('right').run()} icon={<AlignRight size={16} />} active={editor?.isActive({ textAlign: 'right' })} />
        <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('center').run()} icon={<AlignCenter size={16} />} active={editor?.isActive({ textAlign: 'center' })} />
        <ToolbarButton onClick={() => editor?.chain().focus().setTextAlign('left').run()} icon={<AlignLeft size={16} />} active={editor?.isActive({ textAlign: 'left' })} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleBlockquote().run()} icon={<Quote size={16} />} active={editor?.isActive('blockquote')} />
        <ToolbarButton onClick={() => editor?.chain().focus().toggleCodeBlock().run()} icon={<Code size={16} />} active={editor?.isActive('codeBlock')} />
        <ToolbarButton onClick={addImage} icon={<ImageIcon size={16} />} />
        <ToolbarButton 
          onClick={() => {
            const url = prompt('لینک را وارد کنید:');
            if (!url) return;
            editor?.chain().focus().setLink({ href: url }).run();
          }} 
          icon={<LinkIcon size={16} />} 
          active={editor?.isActive('link')} 
        />
        <ToolbarButton onClick={() => editor?.chain().focus().undo().run()} icon={<Undo size={16} />} />
        <ToolbarButton onClick={() => editor?.chain().focus().redo().run()} icon={<Redo size={16} />} />
        <select onChange={(e) => editor?.chain().focus().setTextSize(e.target.value).run()} className="text-sm p-1 border rounded" defaultValue="">
          <option value="" disabled>اندازه فونت</option>
          <option value="12px">12px</option>
          <option value="14px">14px</option>
          <option value="16px">16px</option>
          <option value="18px">18px</option>
          <option value="20px">20px</option>
          <option value="24px">24px</option>
        </select>
      </div>

      {/* BubbleMenu لینک */}
{/* BubbleMenu لینک */}
{/* BubbleMenu لینک */}
{editor && (
  <BubbleMenu editor={editor} tippyOptions={{ duration: 100, interactive: true, placement: 'top' }}>
    <div className="flex items-center gap-3 bg-white border border-gray-300 rounded-lg shadow-md px-4 py-2 text-sm max-w-[400px]">
      {editor.isActive('link') ? (
        <>
          <a 
            href={editor.getAttributes('link').href} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="text-blue-600 underline truncate max-w-[220px]"
            title={editor.getAttributes('link').href}
          >
            {editor.getAttributes('link').href}
          </a>
          <button 
            onClick={() => {
              const newUrl = prompt('ویرایش لینک:', editor.getAttributes('link').href);
              if (newUrl) editor.chain().focus().extendMarkRange('link').setLink({ href: newUrl }).run();
            }} 
            className="bg-yellow-100 text-yellow-700 px-3 py-1 rounded hover:bg-yellow-200 transition text-sm"
          >
            ویرایش
          </button>
          <button 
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


      <EditorContent editor={editor} className="prose max-w-full min-h-[300px] p-4 border rounded focus:outline-none font-vazir" />
    </div>
  );
}

function ToolbarButton({ onClick, icon, active }: { onClick: () => void; icon: React.ReactNode; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={`p-1 rounded transition ${active ? 'bg-blue-500 text-white' : 'hover:bg-gray-200'}`}>
      {icon}
    </button>
  );
}
