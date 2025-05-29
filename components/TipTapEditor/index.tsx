'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useEffect } from 'react';
import Image from '@tiptap/extension-image'
import { ResizableImage } from 'tiptap-extension-resizable-image';
import './styles.scss';

interface TiptapEditorProps {
  content: string;
  onChange: (value: string) => void;
}

export default function TiptapEditor({ content, onChange }: TiptapEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      ResizableImage,
    ],
    content,
    editorProps: {
      attributes: {
        class: 'prose max-w-none focus:outline-none',
      },
    },
    onUpdate({ editor }) {
      const html = editor.getHTML();
      onChange?.(html);
    },
  });
  

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  if (!editor) return <div>در حال بارگذاری...</div>;

  return (
    <div className="border p-2 rounded min-h-[200px]">
      <EditorContent editor={editor} />
    </div>
  );
}
