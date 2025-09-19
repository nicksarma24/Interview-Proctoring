import { useMemo } from 'react'
import { useProctorStore } from '../store'
import { formatDuration, intervalToDuration } from 'date-fns'

export default function Report() {
  const { candidateName, startTimeMs, endTimeMs, events } = useProctorStore()

  const durationLabel = useMemo(() => {
    if (!startTimeMs) return 'N/A'
    const end = endTimeMs ?? Date.now()
    const dur = intervalToDuration({ start: startTimeMs, end })
    return formatDuration(dur)
  }, [startTimeMs, endTimeMs])

  const stats = useMemo(() => {
    const counts = events.reduce((acc, e) => {
      acc[e.type] = (acc[e.type] || 0) + 1
      return acc
    }, {})
    const focusLost = (counts['looking_away_5s'] || 0) + (counts['no_face_10s'] || 0)
    // Simple scoring: start at 100, subtract 5 per focus loss, 10 per suspicious
    const suspicious = (counts['multiple_faces'] || 0) + (counts['phone_detected'] || 0) + (counts['notes_detected'] || 0) + (counts['device_detected'] || 0)
    const score = Math.max(0, 100 - focusLost * 5 - suspicious * 10)
    return { counts, focusLost, suspicious, score }
  }, [events])

  const downloadJson = () => {
    const data = { candidateName, startTimeMs, endTimeMs, events, stats }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'proctoring-report.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>Proctoring Report</h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, maxWidth: 800 }}>
        <div>
          <p><strong>Candidate:</strong> {candidateName || 'N/A'}</p>
          <p><strong>Interview Duration:</strong> {durationLabel}</p>
          <p><strong>Focus Lost:</strong> {stats.focusLost}</p>
          <p><strong>Suspicious Events:</strong> {stats.suspicious}</p>
          <p><strong>Integrity Score:</strong> {stats.score}</p>
          <button onClick={downloadJson}>Download JSON</button>
        </div>
        <div>
          <h3>Events</h3>
          {events.length === 0 ? <p>No events logged.</p> : (
            <ul>
              {events.map((e, idx) => (
                <li key={idx}>{new Date(e.ts).toLocaleString()} - {e.type}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}


