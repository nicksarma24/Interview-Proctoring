import { useEffect, useRef, useState } from 'react'

export default function VideoRecorder({ streamRef, onBlob, record }) {
  const recorderRef = useRef(null)
  const chunksRef = useRef([])
  const [recording, setRecording] = useState(false)

  useEffect(() => {
    return () => {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop()
      }
    }
  }, [])

  useEffect(() => {
    if (record && !recording) {
      start()
    } else if (!record && recording) {
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record])

  const pickMimeType = () => {
    const types = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4',
    ]
    for (const t of types) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t
    }
    return ''
  }

  const start = () => {
    if (!streamRef.current) return
    const stream = streamRef.current
    const options = {}
    const mt = pickMimeType()
    if (mt) options.mimeType = mt
    const rec = new MediaRecorder(stream, options)
    chunksRef.current = []
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    rec.onstop = () => {
      const type = mt || 'video/webm'
      const blob = new Blob(chunksRef.current, { type })
      onBlob?.(blob)
    }
    rec.start(1000)
    recorderRef.current = rec
    setRecording(true)
  }

  const stop = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
      setRecording(false)
    }
  }

  return null
}


