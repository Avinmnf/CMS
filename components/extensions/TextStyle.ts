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
        ({ editor, commands }) => {
          // اگر کاربر واحد نداد، px اضافه کن
          const withUnit = /px|em|rem|%|pt$/i.test(size) ? size : `${size}px`

          // مارک روی selection اعمال می‌شود
          commands.setMark(this.name, { size: withUnit })

          // storedMarks رو تنظیم کن که تایپ بعدی هم اندازه داشته باشد
          const { state, view } = editor
          const mark = state.schema.marks[this.name].create({ size: withUnit })
          view.dispatch(state.tr.setStoredMarks([mark]))

          return true
        },

      unsetTextSize:
        () =>
        ({ editor, commands }) => {
          commands.unsetMark(this.name)

          const { state, view } = editor
          view.dispatch(state.tr.setStoredMarks([]))

          return true
        },
    }
  },
})
