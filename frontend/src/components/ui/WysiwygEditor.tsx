import React, { useRef, useEffect, useState } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  List,
  ListOrdered,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Image as ImageIcon,
  Quote,
  Trash2,
  Code,
  FileText
} from 'lucide-react';

interface WysiwygEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function WysiwygEditor({
  value,
  onChange,
  placeholder = 'Nhập nội dung bài viết...',
  className = ''
}: WysiwygEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isSourceView, setIsSourceView] = useState(false);
  const [sourceCode, setSourceCode] = useState(value);

  // Sync internal state with external value only when content is different
  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value || '';
    }
    setSourceCode(value || '');
  }, [value]);

  const handleInput = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      onChange(html === '<br>' ? '' : html);
      setSourceCode(html);
    }
  };

  const executeCommand = (command: string, arg: string = '') => {
    document.execCommand(command, false, arg);
    handleInput();
    if (editorRef.current) {
      editorRef.current.focus();
    }
  };

  const insertLink = () => {
    const url = prompt('Nhập URL liên kết (ví dụ: https://example.com):');
    if (url) {
      executeCommand('createLink', url);
    }
  };

  const insertImage = () => {
    const url = prompt('Nhập URL hình ảnh (hoặc tải lên ảnh bìa trước để có URL):');
    if (url) {
      executeCommand('insertImage', url);
    }
  };

  const handleSourceChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setSourceCode(val);
    onChange(val);
    if (editorRef.current) {
      editorRef.current.innerHTML = val;
    }
  };

  const clearFormatting = () => {
    executeCommand('removeFormat');
  };

  return (
    <div className={`flex flex-col border border-neutral-300 rounded-xl overflow-hidden bg-surface ${className}`}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1 bg-neutral-50 border-b border-neutral-200 p-2 select-none">
        <button
          type="button"
          onClick={() => executeCommand('bold')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="In đậm (Bold)"
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('italic')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="In nghiêng (Italic)"
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('underline')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Gạch chân (Underline)"
        >
          <Underline size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('strikeThrough')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Gạch đè (Strikethrough)"
        >
          <Strikethrough size={16} />
        </button>

        <span className="w-px h-5 bg-neutral-300 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand('formatBlock', '<h1>')}
          className="px-2 py-1 text-xs hover:bg-neutral-200 rounded text-neutral-600 font-bold transition-colors"
          title="Tiêu đề 1"
        >
          H1
        </button>
        <button
          type="button"
          onClick={() => executeCommand('formatBlock', '<h2>')}
          className="px-2 py-1 text-xs hover:bg-neutral-200 rounded text-neutral-600 font-bold transition-colors"
          title="Tiêu đề 2"
        >
          H2
        </button>
        <button
          type="button"
          onClick={() => executeCommand('formatBlock', '<p>')}
          className="px-2 py-1 text-xs hover:bg-neutral-200 rounded text-neutral-600 font-bold transition-colors"
          title="Đoạn văn"
        >
          P
        </button>

        <span className="w-px h-5 bg-neutral-300 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand('insertUnorderedList')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Danh sách không thứ tự"
        >
          <List size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('insertOrderedList')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Danh sách có thứ tự"
        >
          <ListOrdered size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('formatBlock', '<blockquote>')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Trích dẫn (Blockquote)"
        >
          <Quote size={16} />
        </button>

        <span className="w-px h-5 bg-neutral-300 mx-1" />

        <button
          type="button"
          onClick={() => executeCommand('justifyLeft')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Canh trái"
        >
          <AlignLeft size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('justifyCenter')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Canh giữa"
        >
          <AlignCenter size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('justifyRight')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Canh phải"
        >
          <AlignRight size={16} />
        </button>
        <button
          type="button"
          onClick={() => executeCommand('justifyFull')}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Canh đều"
        >
          <AlignJustify size={16} />
        </button>

        <span className="w-px h-5 bg-neutral-300 mx-1" />

        <button
          type="button"
          onClick={insertLink}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Chèn liên kết"
        >
          <LinkIcon size={16} />
        </button>
        <button
          type="button"
          onClick={insertImage}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Chèn ảnh"
        >
          <ImageIcon size={16} />
        </button>
        <button
          type="button"
          onClick={clearFormatting}
          className="p-1.5 hover:bg-neutral-200 rounded text-neutral-600 transition-colors"
          title="Xóa định dạng"
        >
          <Trash2 size={16} />
        </button>

        <span className="ml-auto w-px h-5 bg-neutral-300 mx-1" />

        <button
          type="button"
          onClick={() => setIsSourceView(!isSourceView)}
          className={`p-1.5 rounded transition-colors flex items-center gap-1 text-xs font-semibold ${
            isSourceView
              ? 'bg-blue-100 text-blue-700'
              : 'hover:bg-neutral-200 text-neutral-600'
          }`}
          title="Xem mã HTML"
        >
          <Code size={16} />
          <span>Mã HTML</span>
        </button>
      </div>

      {/* Editor Content Area */}
      <div className="relative flex-1 min-h-[300px] flex">
        {isSourceView ? (
          <textarea
            value={sourceCode}
            onChange={handleSourceChange}
            className="w-full h-full min-h-[300px] p-4 font-mono text-sm border-0 focus:outline-none focus:ring-0 bg-neutral-900 text-neutral-100 resize-none"
            placeholder="Mã nguồn HTML..."
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={handleInput}
            className="w-full h-full min-h-[300px] p-4 focus:outline-none overflow-y-auto prose max-w-none text-neutral-900"
            style={{ outline: 'none' }}
          />
        )}
        {!isSourceView && !value && (
          <div className="absolute top-4 left-4 text-neutral-400 pointer-events-none select-none">
            {placeholder}
          </div>
        )}
      </div>
    </div>
  );
}
