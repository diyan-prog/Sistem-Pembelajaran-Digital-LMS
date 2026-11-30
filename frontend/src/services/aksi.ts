import { supabase } from '@/lib/supabase'
import { requestGo } from '@/services/api-go'

const BASE_URL = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:8080/api/v1'

// ==================== UPLOAD ====================

export type Uploaded = { path: string; url: string; name: string; size: number; type: string }

/** Unggah berkas ke Supabase Storage lewat backend (service role key tetap di server). */
export const uploadFile = async (file: File, folder = 'umum'): Promise<Uploaded> => {
  const { data: { session } } = await supabase.auth.getSession()
  const token = session?.access_token
  if (!token) throw new Error('Sesi login tidak ditemukan. Silakan masuk ulang.')
  const form = new FormData()
  form.append('file', file)
  form.append('folder', folder)
  const res = await fetch(`${BASE_URL}/files`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = body?.error?.message || body?.error || `Gagal mengunggah berkas (${res.status})`
    throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg))
  }
  return (body?.data ?? body) as Uploaded
}

// ==================== SISWA ====================

export const kumpulTugas = async (tugasId: string, payload: { file_jawaban: string; catatan_siswa?: string }) =>
  requestGo(`/tugas/${encodeURIComponent(tugasId)}/kumpul`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const batalKumpul = async (tugasId: string) =>
  requestGo(`/tugas/${encodeURIComponent(tugasId)}/kumpul`, { method: 'DELETE' })

export type KirimKuisPayload = {
  jawaban: Record<string, string>
  waktu_mulai: string
  waktu_selesai: string
}

export const kirimKuis = async (kuisId: string, payload: KirimKuisPayload) =>
  requestGo(`/kuis/${encodeURIComponent(kuisId)}/kirim`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const presensiSaya = async () => requestGo<any[]>('/presensi/saya')

// ==================== GURU ====================

export type BuatTugasPayload = {
  id_pengampu: string[]
  judul: string
  deskripsi: string
  file_lampiran?: string
  deadline: string
}

export const buatTugas = async (payload: BuatTugasPayload) =>
  requestGo<any[]>('/guru/tugas', { method: 'POST', body: JSON.stringify(payload) })

export const ubahTugas = async (id: string, payload: { judul: string; deskripsi: string; file_lampiran?: string; deadline: string }) =>
  requestGo(`/guru/tugas/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) })

export const hapusTugas = async (id: string) =>
  requestGo(`/guru/tugas/${encodeURIComponent(id)}`, { method: 'DELETE' })

export type SoalInput = {
  pertanyaan: string
  pilihan_a: string
  pilihan_b: string
  pilihan_c: string
  pilihan_d: string
  kunci_jawaban: string
  poin?: number
}

export type BuatKuisPayload = {
  id_pengampu: string
  judul: string
  durasi_menit: number
  status?: string
  waktu_mulai: string
  waktu_selesai: string
  soal: SoalInput[]
}

export const buatKuis = async (payload: BuatKuisPayload) =>
  requestGo<any>('/guru/kuis', { method: 'POST', body: JSON.stringify(payload) })

export type BuatMateriPayload = {
  id_pengampu: string
  id_pertemuan?: string
  judul: string
  deskripsi: string
  file_materi?: string
  link_video?: string
}

export const buatMateri = async (payload: BuatMateriPayload) =>
  requestGo<any>('/guru/materi', { method: 'POST', body: JSON.stringify(payload) })

export const ubahMateri = async (id: string, payload: BuatMateriPayload) =>
  requestGo(`/guru/materi/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(payload) })

export const hapusMateri = async (id: string) =>
  requestGo(`/guru/materi/${encodeURIComponent(id)}`, { method: 'DELETE' })

export const nilaiPengumpulan = async (id: string, payload: { nilai: number; feedback_guru?: string }) =>
  requestGo(`/guru/pengumpulan/${encodeURIComponent(id)}/nilai`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })

export type PresensiEntry = { id_siswa: string; status: string }

export const simpanPresensi = async (payload: { id_pengampu: string; tanggal: string; siswa: PresensiEntry[] }) =>
  requestGo<{ tersimpan: number; tanggal: string }>('/guru/presensi', {
    method: 'POST',
    body: JSON.stringify(payload),
  })

export const presensiPengampu = async (pengampuId: string) =>
  requestGo<any[]>(`/guru/presensi/${encodeURIComponent(pengampuId)}`)

// ==================== NOTIFIKASI ====================

export const bacaNotif = async (id: string) =>
  requestGo(`/notifikasi/${encodeURIComponent(id)}/read`, { method: 'POST' })

export const bacaSemuaNotif = async () =>
  requestGo('/notifikasi/read-all', { method: 'POST' })
