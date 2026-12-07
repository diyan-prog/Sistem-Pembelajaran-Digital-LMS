// Alamat backend Go. Nilai VITE_API_URL bisa ternoda saat ditempel ke dasbor
// hosting (mis. diikuti "(https://...)" hasil tautan otomatis), sehingga ambil
// URL pertama yang valid dan buang garis miring di akhir.
const raw = ((import.meta as any).env?.VITE_API_URL as string | undefined)?.trim()

const firstUrl = raw?.match(/https?:\/\/[^\s()]+/)?.[0]

export const BASE_URL = (firstUrl || 'http://localhost:8080/api/v1').replace(/\/+$/, '')
