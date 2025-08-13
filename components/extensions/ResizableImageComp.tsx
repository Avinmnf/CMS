import React, { useState, useRef, useEffect } from 'react'
import { NodeViewWrapper } from '@tiptap/react'
import Image from 'next/image'

export default function ResizableImageComponent({ node, updateAttributes, selected }: any) {
  const initialWidth = node.attrs.width ? parseInt(node.attrs.width) : ''
  const [width, setWidth] = useState<number | ''>(initialWidth)
  const [tempWidth, setTempWidth] = useState<number | ''>(initialWidth)
  const [alt, setAlt] = useState(node.attrs.alt || '')
  const [editingMode, setEditingMode] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const debounceTimer = useRef<NodeJS.Timeout | null>(null)

  const isActive = selected || editingMode

  // فعال‌سازی ادیت مود هنگام انتخاب یا دابل‌کلیک
  useEffect(() => {
    if (selected) {
      const timer = setTimeout(() => {
        setEditingMode(true)
      }, 50)
      return () => clearTimeout(timer)
    }
  }, [selected])

  // خاموش کردن حالت ویرایش با کلیک بیرون از گره
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        // نهایی‌سازی مقدار tempWidth قبل از بستن
        setWidth(tempWidth)
        updateAttributes({ width: tempWidth === '' ? null : tempWidth + 'px' })
  
        setEditingMode(false)
      }
    }
  
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [tempWidth])

  // ذخیره width و alt با تاخیر
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      updateAttributes({
        width: width === '' ? null : width + 'px',
        alt,
      })
    }, 1000)
  }, [width, alt])

  // مقدار اولیه alt اگر وجود نداشت
  useEffect(() => {
    if (!node.attrs.alt && alt) {
      updateAttributes({ alt })
    }
  }, [])

  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    const startX = e.clientX
    const startWidth = typeof width === 'number' ? width : 300

    const doDrag = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(100, startWidth + moveEvent.clientX - startX)
      setTempWidth(newWidth)
    }

    const stopDrag = () => {
      setWidth(tempWidth)
      updateAttributes({ width: tempWidth === '' ? null : tempWidth + 'px' })
      document.removeEventListener('mousemove', doDrag)
      document.removeEventListener('mouseup', stopDrag)
    }

    document.addEventListener('mousemove', doDrag)
    document.addEventListener('mouseup', stopDrag)
  }

  return (
    <NodeViewWrapper
      className="resizable-image"
      ref={containerRef}
      style={{
        display: 'inline-block',
        position: 'relative',
        textAlign: 'center',
        marginBottom: '1rem',
        width: 'auto',
      }}
      onDoubleClick={(e :any) => {
        e.stopPropagation()
        setEditingMode(true)
      }}
    >
      {isActive && tempWidth && (
        <div style={{
          position: 'absolute',
          top: '-20px',
          left: '0',
          background: '#3b82f6',
          color: '#fff',
          padding: '2px 6px',
          borderRadius: '4px',
          fontSize: '12px',
        }}>
          {tempWidth}px
        </div>
      )}

      <Image
        src={node.attrs.src}
        alt={alt}
        width={360}
        height={380}
        onDoubleClick={(e) => {
          e.stopPropagation()
          setEditingMode(true)
        }}
        style={{
          width: tempWidth === '' ? 'auto' : tempWidth,
          border: selected ? '2px solid #3b82f6' : 'none',
          borderRadius: '4px',
          display: 'block',
        }}
      />

      {isActive && (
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

          {/* Alt input */}
          <div style={{ marginTop: '6px', position: 'relative' }}>
            <input
              type="text"
              placeholder="متن جایگزین (alt)"
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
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
              value={tempWidth === '' ? '' : tempWidth}
              onChange={(e) => {
                const val = e.target.value
                const numeric = val === '' ? '' : Number(val)
                setTempWidth(numeric)
              }}
              onBlur={() => {
                setWidth(tempWidth)
                updateAttributes({ width: tempWidth === '' ? null : tempWidth + 'px' })
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setWidth(tempWidth)
                  updateAttributes({ width: tempWidth === '' ? null : tempWidth + 'px' })
                }
              }}
              onMouseDown={(e) => e.stopPropagation()}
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
