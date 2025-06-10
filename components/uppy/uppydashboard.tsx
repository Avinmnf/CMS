'use client'

import React, { useEffect, useState } from 'react'
import Uppy from '@uppy/core'
import { Dashboard } from '@uppy/react'
import XHRUpload from '@uppy/xhr-upload'

import GoogleDrive from '@uppy/google-drive'
import Dropbox from '@uppy/dropbox'
import Instagram from '@uppy/instagram'
import Facebook from '@uppy/facebook'
import OneDrive from '@uppy/onedrive'
import Url from '@uppy/url'
import Webcam from '@uppy/webcam'
import Audio from '@uppy/audio'
import ScreenCapture from '@uppy/screen-capture'

import '@uppy/core/dist/style.css'
import '@uppy/dashboard/dist/style.css'

type Props = {
  onUploaded: (data: { url: string; fileName: string }) => void
  folder: string | null  // <-- new prop to pass selected folder
}

type Meta = {
  origin: string
  name?: string
  caption?: string
}

export default function FullUppyDashboard({ onUploaded, folder }: Props) {
  const [uppy, setUppy] = useState<Uppy<Meta> | null>(null)

  useEffect(() => {
    const uppyInstance = new Uppy<Meta>({
      restrictions: {
        maxNumberOfFiles: 10,
        allowedFileTypes: ['image/*', 'video/*', 'audio/*'],
      },
      autoProceed: false,
      debug: false,
      meta: { origin: 'full-dashboard', folder: folder || '' },  // initial meta includes folder
    })

    // XHRUpload config with dynamic formData including folder info
    uppyInstance.use(XHRUpload, {
      endpoint: '/api/upload-gallery',
      fieldName: 'file',
      formData: true,
      getResponseData(responseText, response) {
        try {
          return JSON.parse(responseText)
        } catch {
          return {}
        }
      },
      // Add folder info to formData for every upload
      bundle: false,
      // `onBeforeUpload` is an event to update meta before each upload
      // but Uppy core doesn't have onBeforeUpload, we use 'upload' event below
    })

    // Update meta before each upload to include current folder
    uppyInstance.on('upload', () => {
      uppyInstance.setMeta({ folder: folder || '' })
    })

    uppyInstance.use(GoogleDrive, { companionUrl: 'https://companion.uppy.io' })
    uppyInstance.use(Dropbox, { companionUrl: 'https://companion.uppy.io' })
    uppyInstance.use(Instagram, { companionUrl: 'https://companion.uppy.io' })
    uppyInstance.use(Facebook, { companionUrl: 'https://companion.uppy.io' })
    uppyInstance.use(OneDrive, { companionUrl: 'https://companion.uppy.io' })
    uppyInstance.use(Url, { companionUrl: 'https://companion.uppy.io' })

    uppyInstance.use(Webcam, {
      videoConstraints: {
        width: 1280,
        height: 720,
        facingMode: 'user',
      },
    })

    uppyInstance.use(Audio)
    uppyInstance.use(ScreenCapture)

    // Handle upload success
    const uploadSuccessHandler = (_file: unknown, response: unknown) => {
      const body = (response as any)?.body
      if (body?.url) {
        onUploaded({ url: body.url, fileName: body.fileName || 'uploaded-file' })
      }
    }
    uppyInstance.on('upload-success', uploadSuccessHandler)

    // Handle file meta change (rename file)
    ;(uppyInstance as any).on('file-meta-change', async (file: any, field: string, value: string) => {
      if (field === 'name' && value && value.trim() !== '') {
        const newName = value.trim()
        uppyInstance.setFileMeta(file.id, { name: newName })

        // Replace the actual File object with a new one with the new name
        const originalFile = file.data as File
        const renamedFile = new File([originalFile], newName, {
          type: originalFile.type,
          lastModified: originalFile.lastModified,
        })
        uppyInstance.setFileState(file.id, { data: renamedFile })
      }
    })

    setUppy(uppyInstance)

    return () => {
      uppyInstance.off('upload-success', uploadSuccessHandler)
      ;(uppyInstance as any).off('file-meta-change')
    }
  }, [onUploaded, folder])  // re-create uppy if folder changes

  if (!uppy) return null
  return (
    <div style={{ width: '100%', height: '100%'}}>
      <Dashboard
        uppy={uppy}
        width="100%"
        height="400px"
        showProgressDetails
        proudlyDisplayPoweredByUppy={false}
        note="You can upload images, videos, audio from many sources"
        metaFields={[
          { id: 'name', name: 'Name', placeholder: 'File name' },
          { id: 'caption', name: 'Caption', placeholder: 'Add a caption' },
        ]}
      />
    </div>
  )
  
}
