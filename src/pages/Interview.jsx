import { useEffect, useRef, useState } from 'react'
import { useProctoring } from '../hooks/useProctoring'
import { useProctorStore } from '../store'
import VideoRecorder from '../components/VideoRecorder'

export default function Interview() {
  const [detectionOn, setDetectionOn] = useState(false)
  const { videoRef, canvasRef, ready, timersRef, detectionsRef, error } = useProctoring({ enabled: detectionOn })
  const { setCandidateName, startRecording, stopRecording, addEvent } = useProctorStore()
  const [interviewOn, setInterviewOn] = useState(false)

  // expose video stream to recorder
  const streamRef = useRef(null)
  useEffect(() => {
    if (videoRef.current?.srcObject) {
      streamRef.current = videoRef.current.srcObject
    }
  }, [ready])

  useEffect(() => {
    const cooldowns = { phone: 0, book: 0, laptop: 0, tv: 0 }
    const interval = setInterval(() => {
      const now = Date.now()
      const { lookAwayStart, noFaceStart, multiFaceStart } = timersRef.current
      if (interviewOn && noFaceStart && now - noFaceStart > 10000) {
        addEvent({ type: 'no_face_10s' })
        timersRef.current.noFaceStart = null
      }
      if (interviewOn && lookAwayStart && now - lookAwayStart > 5000) {
        addEvent({ type: 'looking_away_5s' })
        timersRef.current.lookAwayStart = null
      }
      if (interviewOn && multiFaceStart && now - multiFaceStart > 2000) {
        addEvent({ type: 'multiple_faces' })
        timersRef.current.multiFaceStart = null
      }

      // Object detection mapping
      const detections = detectionsRef.current
      const objects = detections.objects || []
      const MIN_SCORE = 0.6
      const labelMap = {
        'cell phone': 'phone_detected', cell_phone: 'phone_detected', phone: 'phone_detected', mobile: 'phone_detected', smartphone: 'phone_detected',
        book: 'notes_detected', notebook: 'notes_detected', paper: 'notes_detected', folder: 'notes_detected',
        laptop: 'device_detected', tv: 'device_detected', television: 'device_detected', monitor: 'device_detected', keyboard: 'device_detected', mouse: 'device_detected', tablet: 'device_detected'
      }
      for (const obj of objects) {
        const cls = (obj.class || '').toLowerCase()
        if (typeof obj.score === 'number' && obj.score < MIN_SCORE) continue
        const type = labelMap[cls]
        if (!type || !interviewOn) continue
        // 10s cooldown per class to avoid spamming
        const key = cls
        if (!cooldowns[key] || now - cooldowns[key] > 10000) {
          cooldowns[key] = now
          addEvent({ type })
        }
      }
    }, 500)
    return () => clearInterval(interval)
  }, [interviewOn])

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16 }}>
      <div>
        <div className="card" style={{ marginBottom: 8 }}>
          <div className="row">
            <input className="input" placeholder="Candidate Name" onChange={(e) => setCandidateName(e.target.value)} />
            <button className="btn primary" onClick={() => {
              if (!interviewOn) { setDetectionOn(true); setInterviewOn(true); startRecording() }
            }} disabled={!ready || interviewOn}>Start Interview</button>
            <button className="btn" onClick={() => {
              if (interviewOn) { setDetectionOn(false); setInterviewOn(false); stopRecording() }
            }} disabled={!interviewOn}>End Interview</button>
            <VideoRecorder streamRef={streamRef} onBlob={(blob) => console.log('recorded blob', blob)} record={interviewOn} />
            <span style={{ color: error ? '#c00' : '#666', fontSize: 12 }}>
              {error ? `Camera error: ${error}` : (ready ? 'Camera ready' : 'Initializing camera...')}
            </span>
          </div>
        </div>
        <div style={{ position: 'relative', width: '100%', maxWidth: 960 }}>
          <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', borderRadius: 8, background: '#000' }} />
          <canvas ref={canvasRef} style={{ position: 'absolute', left: 0, top: 0 }} />
        </div>
      </div>
      <div style={{ display: 'grid', gap: 12 }}>
        <StatusPanel detectionsRef={detectionsRef} timersRef={timersRef} />
        <EventPanel />
      </div>
    </div>
  )
}

function EventPanel() {
  const events = useProctorStore(s => s.events)
  return (
    <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12, height: '100%', overflow: 'auto' }}>
      <h3>Events</h3>
      {events.length === 0 ? <p>No events yet.</p> : (
        <ul>
          {events.map((e, idx) => (
            <li key={idx}>{new Date(e.ts).toLocaleTimeString()} - {e.type}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function StatusPanel({ detectionsRef, timersRef }) {
  const [state, setState] = useState({ faces: 0, lookingAway: false, noFace: false, multiFace: false, suspicious: [] })
  useEffect(() => {
    const id = setInterval(() => {
      const d = detectionsRef.current || { facesCount: 0, objects: [], lookingAwayNow: false }
      const now = Date.now()
      const noFace = timersRef.current.noFaceStart && now - timersRef.current.noFaceStart > 10000
      const multiFace = timersRef.current.multiFaceStart && now - timersRef.current.multiFaceStart > 2000
      const suspicious = (d.objects || []).map(o => o.class).slice(0, 3)
      setState({ faces: d.facesCount || 0, lookingAway: !!d.lookingAwayNow, noFace: !!noFace, multiFace: !!multiFace, suspicious })
    }, 300)
    return () => clearInterval(id)
  }, [])
  return (
    <div style={{ border: '1px solid #ddd', borderRadius: 8, padding: 12 }}>
      <h3>Status</h3>
      <p><strong>Faces:</strong> {state.faces}</p>
      <p><strong>Looking away:</strong> {state.lookingAway ? 'Yes' : 'No'}</p>
      <p><strong>Face lost 10s:</strong> {state.noFace ? 'Yes' : 'No'}</p>
      <p><strong>Multiple faces:</strong> {state.multiFace ? 'Yes' : 'No'}</p>
      <p><strong>Suspicious:</strong> {state.suspicious.length ? state.suspicious.join(', ') : 'None'}</p>
    </div>
  )
}


