import React, { useState, useRef, useEffect } from 'react'
import { NodeViewWrapper } from '@tiptap/react'

export default function ResizableImageComponent({ node, updateAttributes, selected }: any) {
const initialWidth = (() => {
  const raw = node.attrs.width
  if (!raw) return 300
  if (typeof raw === 'string') return parseInt(raw.replace('px', ''))
  return raw
})() 
const [width, setWidth] = useState(initialWidth.toString())
  const [alt, setAlt] = useState(node.attrs.alt || '')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const altUpdateTimeout = useRef<NodeJS.Timeout | null>(null)

  // به‌روزرسانی alt با تاخیر
  useEffect(() => {
    if (altUpdateTimeout.current) {
      clearTimeout(altUpdateTimeout.current)
    }
    altUpdateTimeout.current = setTimeout(() => {
      updateAttributes({ alt })
    }, 4000)
  }, [alt])

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = width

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
  useEffect(() => {
  const parsed = parseInt(width)
  if (!isNaN(parsed)) {
    updateAttributes({ width: parsed + 'px' })
  }
}, [width])


  return (
    <NodeViewWrapper
      className="resizable-image"
      style={{
        display: 'inline-block',
        position: 'relative',
        width,
        textAlign: 'center',
        marginBottom: '1rem',
      }}
      ref={containerRef}
    >
      <img
        src={node.attrs.src}
        alt={alt}
        width={width}
        style={{
          width: `${width}px`,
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
         
          <div style={{ marginTop: '6px' }}>
            <input
              type="text"
              placeholder="متن جایگزین (alt)"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                width: '50%',
                border: '1px solid #ccc',
                borderRadius: '4px',
                position: 'absolute',
                bottom: '0',
                right: '0',
                background: '#fff',
              }}
            />

          </div>
           <div style={{ fontSize: '12px', marginTop: '6px', color: '#555' }}>
            عرض: {width} px
          </div>
        <div style={{ marginTop: '6px' }}>
          <input
            type="number"
            placeholder="عرض"
            value={initialWidth}
            onChange={(e) => setWidth(e.target.value)}
            style={{
              padding: '4px 8px',
              fontSize: '12px',
              width: '50%',
              border: '1px solid #ccc',
              borderRadius: '4px',
              position: 'static',
              bottom: '30px', 
              right: '0',
              background: '#fff',
            }}
          />
        </div>

        </>
      )}
    </NodeViewWrapper>
  )
}