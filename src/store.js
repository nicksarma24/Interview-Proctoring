import { create } from 'zustand'

export const useProctorStore = create((set, get) => ({
  candidateName: '',
  setCandidateName: (name) => set({ candidateName: name }),

  isRecording: false,
  startTimeMs: null,
  endTimeMs: null,
  startRecording: () => set({ isRecording: true, startTimeMs: Date.now(), endTimeMs: null }),
  stopRecording: () => set({ isRecording: false, endTimeMs: Date.now() }),

  events: [],
  addEvent: (event) => set({ events: [...get().events, { ...event, ts: Date.now() }] }),
  clearEvents: () => set({ events: [] }),
}))


