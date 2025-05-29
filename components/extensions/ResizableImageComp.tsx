import React, { useState, useRef, useEffect } from 'react'
import { NodeViewWrapper } from '@tiptap/react'

export default function ResizableImageComponent({ node, updateAttributes, selected }: any) {
  const initialWidth = node.attrs.width ? parseInt(node.attrs.width) : ''
  const [width, setWidth] = useState<number | ''>(initialWidth)
  const [alt, setAlt] = useState(node.attrs.alt || '')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const altUpdateTimeout = useRef<NodeJS.Timeout | null>(null)
  

  // به‌روزرسانی alt با تاخیر
  useEffect(() => {
    if (altUpdateTimeout.current) {
      clearTimeout(altUpdateTimeout.current)
    }
    altUpdateTimeout.current = setTimeout(() => {
      updateAttributes({ width})
    }, 4000)
  }, [width])

  

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = typeof width === 'number' ? width : 300

    const doDrag = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(100, startWidth + moveEvent.clientX - startX)
      setWidth(newWidth)
      updateAttributes({ width: newWidth + 'px' })
    }

    const stopDrag = () => {
      document.removeEventListener('mousemove', doDrag)
      document.removeEventListener('mouseup', stopDrag)
    }

    document.addEventListener('mousemove', doDrag)
    document.addEventListener('mouseup', stopDrag)
  }

  return (
    <NodeViewWrapper
      className="resizable-image"
      style={{
        display: 'inline-block',
        position: 'relative',
        width: width === '' ? 'auto' : width,
        textAlign: 'center',
        marginBottom: '1rem',
      }}
      ref={containerRef}
    >
      <img
        src={node.attrs.src}
        alt={alt}
        style={{
          width: '100%',
          border: selected ? '2px solid #3b82f6' : 'none',
          borderRadius: '4px',
          display: 'block',
        }}
      />

      {selected && (
        <>
          <div
            onMouseDown={startResize}
            style={{
              position: 'absolute',
              bottom: '0',
              left: '0',
              width: '12px',
              height: '12px',
              background: '#3b82f6',
              borderRadius: '2px',
              cursor: 'nwse-resize',
              zIndex: 10,
            }}
          ></div>

          {/* Alt text input */}
          <div style={{ marginTop: '6px', position: 'relative' }}>
            <input
              type="text"
              placeholder="متن جایگزین (alt)"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                width: '70%',
                border: '1px solid #ccc',
                borderRadius: '4px',
                background: '#fff',
              }}
            />
          </div>

          {/* Width input */}
          <div style={{ marginTop: '6px', position: 'relative' }}>
            <input
              type="number"
              placeholder="عرض تصویر"
              value={width === '' ? '' : width}
              onChange={(e) => {
                const value = e.target.value
                const numeric = value === '' ? '' : Number(value)
                setWidth(numeric)
                updateAttributes({ width: numeric === '' ? null : numeric + 'px' })
              }}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                width: '70%',
                border: '1px solid #ccc',
                borderRadius: '4px',
                background: '#fff',
              }}
            />
          </div>
        </>
      )}
    </NodeViewWrapper>
  )
}
