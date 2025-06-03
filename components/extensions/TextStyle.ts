// extensions/TextSize.ts
import { Mark, mergeAttributes, CommandProps } from '@tiptap/core'

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    textSize: {
      setTextSize: (size: string) => ReturnType
      unsetTextSize: () => ReturnType
    }
  }
}

export const TextSize = Mark.create({
  name: 'textSize',

  inclusive: true,
  excludes: '',
  // در صورت نیاز به اطمینان بیشتر برای ادامه دار بودن، گزینه زیر اضافه می‌شه:
  // spanning: true, // (غیررسمی)

  addAttributes() {
    return {
      size: {
        default: null,
        parseHTML: element => element.style.fontSize || null,
        renderHTML: attributes => {
          if (!attributes.size) return {}
          return {
            style: `font-size: ${attributes.size}`,
          }
        },
      },
    }
  },

  parseHTML() {
    return [
      {
        style: 'font-size',
      },
    ]
  },

  renderHTML({ HTMLAttributes }) {
    return ['span', mergeAttributes(HTMLAttributes), 0]
  },

  addCommands() {
    return {
      setTextSize:
        (size: string) =>
        ({ chain }: CommandProps) => {
          return chain()
            .setMark(this.name, { size })
            .run()
        },

      unsetTextSize:
        () =>
        ({ chain }: CommandProps) => {
          return chain().unsetMark(this.name).run()
        },
    }
  },
})
