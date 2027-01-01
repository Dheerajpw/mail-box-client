
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";

function TextEditor({ onChange }) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Highlight,
    ],
    content: "",
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
  });

  if (!editor) return null;

  return (
    <div className="text-editor">
      <div className="editor-toolbar">
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          B
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          I
        </button>

        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
        >
          Highlight
        </button>
      </div>

      <EditorContent editor={editor} />
    </div>
  );
}

export default TextEditor;
