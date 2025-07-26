// extensions/CustomBold.ts
import { Mark } from '@tiptap/core'

export const CustomBold = Mark.create({
  name: 'bold',

  parseHTML() {
    return [
      { tag: 'strong' },
      { tag: 'b' },
      { style: 'font-weight=bold' },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['strong', HTMLAttributes, 0]
  },

  addCommands() {
    return {
      toggleBold:
        () =>
        ({ commands }) => {
          return commands.toggleMark(this.name)
        },
    }
  },

  addKeyboardShortcuts() {
    return {
      'Mod-b': () => this.editor.commands.toggleBold(),
    }
  },

  // ❌ حذف input rules که باعث bold شدن با دوبار کلیک می‌شه
  addInputRules() {
    return [];
  }
})
