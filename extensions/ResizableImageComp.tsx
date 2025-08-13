import React, { useState, useRef, useEffect } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import Image from 'next/image'

export default function ResizableImageComponent({ node, updateAttributes, selected }: any) {
  const initialWidth = (() => {
    const raw = node.attrs.width
    if (!raw) return 300
    if (typeof raw === 'string') return parseInt(raw.replace('px', ''))
    return raw
  })()

  const [width, setWidth] = useState(initialWidth.toString())
  const [displayWidth, setDisplayWidth] = useState(initialWidth.toString())
  const [alt, setAlt] = useState(node.attrs.alt || '')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const altUpdateTimeout = useRef<NodeJS.Timeout | null>(null)

  // به‌روزرسانی alt با تاخیر
  useEffect(() => {
    if (altUpdateTimeout.current) clearTimeout(altUpdateTimeout.current)
    altUpdateTimeout.current = setTimeout(() => {
      updateAttributes({ alt })
    }, 1000)
  }, [alt])

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = parseInt(displayWidth)

    const doDrag = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(100, startWidth + moveEvent.clientX - startX)
      setWidth(newWidth.toString())
    }

    const stopDrag = () => {
      setDisplayWidth(width)
      updateAttributes({ width: width + 'px' })
      document.removeEventListener('mousemove', doDrag)
      document.removeEventListener('mouseup', stopDrag)
    }

    document.addEventListener('mousemove', doDrag)
    document.addEventListener('mouseup', stopDrag)
  }

  // وقتی selection از روی عکس رفت
  useEffect(() => {
    if (!selected) {
      setDisplayWidth(width)
      updateAttributes({ width: width + 'px' })
    }
  }, [selected])

  const handleWidthBlur = () => {
    setDisplayWidth(width)
    updateAttributes({ width: width + 'px' })
  }

  const handleWidthKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleWidthBlur()
    }
  }

  return (
    <NodeViewWrapper
      className="resizable-image"
      style={{
        display: 'inline-block',
        position: 'relative',
        width: displayWidth + 'px',
        textAlign: 'center',
        marginBottom: '1rem',
      }}
      ref={containerRef}
    >
      <Image
        src={node.attrs.src}
        alt={alt}
        width={displayWidth}
        style={{
          width: `${displayWidth}px`,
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
            عرض: {displayWidth} px
          </div>

          <div style={{ marginTop: '6px' }}>
            <input
              type="number"
              placeholder="عرض"
              value={width}
              onChange={(e) => setWidth(e.target.value)}
              onBlur={handleWidthBlur}
              onKeyDown={handleWidthKeyDown}
              style={{
                padding: '4px 8px',
                fontSize: '12px',
                width: '50%',
                border: '1px solid #ccc',
                borderRadius: '4px',
                position: 'static',
                background: '#fff',
              }}
            />
          </div>
        </>
      )}
    </NodeViewWrapper>
  )
}