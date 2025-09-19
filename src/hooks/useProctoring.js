import { useEffect, useRef, useState } from 'react'
import * as tf from '@tensorflow/tfjs'
import '@tensorflow/tfjs-backend-webgl'
import * as blazeface from '@tensorflow-models/blazeface'
import * as cocoSsd from '@tensorflow-models/coco-ssd'

const LOOK_AWAY_MS = 5000
const NO_FACE_MS = 10000
const MULTI_FACE_MS = 2000

export function useProctoring({ enabled }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [status, setStatus] = useState('idle')
  const [models, setModels] = useState({ face: null, objects: null })
  const [error, setError] = useState(null)
  const timersRef = useRef({ lookAwayStart: null, noFaceStart: null, multiFaceStart: null })
  const detectionsRef = useRef({ facesCount: 0, objects: [], lookingAwayNow: false })

  useEffect(() => {
    let stream
    async function init() {
      try {
        setStatus('initializing')
        // Start camera ASAP
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: false,
        })
        if (videoRef.current) {
          const v = videoRef.current
          v.setAttribute('playsinline', 'true')
          v.muted = true
          v.srcObject = stream
          try { await v.play() } catch (e) { /* autoplay might wait for user */ }
        }

        // Load models in parallel
        await tf.setBackend('webgl')
        await tf.ready()
        const [faceModel, objectModel] = await Promise.all([
          blazeface.load(),
          cocoSsd.load(),
        ])
        setModels({ face: faceModel, objects: objectModel })
        setReady(true)
        setStatus('ready')
      } catch (e) {
        console.error('Proctor init error', e)
        setError(e?.message || 'Camera initialization failed')
        setStatus('error')
      }
    }
    init()
    return () => {
      if (stream) stream.getTracks().forEach(t => t.stop())
    }
  }, [])

  useEffect(() => {
    if (!enabled || !ready || !models.face || !models.objects) return
    let rafId
    const ctx = canvasRef.current?.getContext('2d')

    const loop = async () => {
      if (!videoRef.current) return
      const video = videoRef.current
      const width = video.videoWidth
      const height = video.videoHeight
      if (canvasRef.current && width && height) {
        canvasRef.current.width = width
        canvasRef.current.height = height
      }
      const faces = await models.face.estimateFaces(video, false)
      const objects = await models.objects.detect(video)
      // Looking away heuristic for instant status
      let lookingAwayNow = false
      if (faces.length === 1) {
        const f = faces[0]
        const tl = f.topLeft || f.boxTopLeft
        const br = f.bottomRight || f.boxBottomRight
        if (tl && br) {
          const [x, y] = tl
          const [rx, ry] = br
          const cx = (x + rx) / 2
          const cy = (y + ry) / 2
          const marginX = width * 0.2
          const marginY = height * 0.25
          lookingAwayNow = cx < marginX || cx > width - marginX || cy < marginY || cy > height - marginY
        }
      }
      detectionsRef.current = { facesCount: faces.length, objects, lookingAwayNow }

      // Drawing
      if (ctx && width && height) {
        ctx.clearRect(0, 0, width, height)
        ctx.font = '12px sans-serif'
        ctx.textBaseline = 'top'
        ctx.strokeStyle = '#00FF88'
        ctx.lineWidth = 2
        faces.forEach(f => {
          const tl = f.topLeft || f.boxTopLeft
          const br = f.bottomRight || f.boxBottomRight
          if (!tl || !br) return
          const [x, y] = tl
          const [rx, ry] = br
          ctx.strokeRect(x, y, rx - x, ry - y)
        })
        ctx.strokeStyle = '#FF3355'
        objects.forEach(o => {
          const [x, y, w, h] = o.bbox
          ctx.strokeRect(x, y, w, h)
          const label = `${o.class} ${(o.score*100).toFixed(0)}%`
          const labelWidth = ctx.measureText(label).width
          ctx.fillStyle = 'rgba(0,0,0,0.6)'
          ctx.fillRect(x, Math.max(0, y - 16), labelWidth + 8, 16)
          ctx.fillStyle = '#fff'
          ctx.fillText(label, x + 4, Math.max(0, y - 16) + 2)
        })
      }

      // Focus logic
      const now = Date.now()
      if (faces.length === 0) {
        if (!timersRef.current.noFaceStart) timersRef.current.noFaceStart = now
      } else {
        timersRef.current.noFaceStart = null
      }
      if (faces.length > 1) {
        if (!timersRef.current.multiFaceStart) timersRef.current.multiFaceStart = now
      } else {
        timersRef.current.multiFaceStart = null
      }
      // Looking away heuristic: face present but gaze not facing camera -> use bounding box center near frame edges
      if (faces.length === 1) {
        const f = faces[0]
        const tl = f.topLeft || f.boxTopLeft
        const br = f.bottomRight || f.boxBottomRight
        if (tl && br) {
          const [x, y] = tl
          const [rx, ry] = br
          const cx = (x + rx) / 2
          const cy = (y + ry) / 2
          const marginX = width * 0.2
          const marginY = height * 0.25
          const lookingAway = cx < marginX || cx > width - marginX || cy < marginY || cy > height - marginY
          if (lookingAway) {
            if (!timersRef.current.lookAwayStart) timersRef.current.lookAwayStart = now
          } else {
            timersRef.current.lookAwayStart = null
          }
        }
      } else {
        timersRef.current.lookAwayStart = null
      }

      rafId = requestAnimationFrame(loop)
    }
    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [enabled, ready, models])

  return { videoRef, canvasRef, ready, status, timersRef, detectionsRef, error }
}


