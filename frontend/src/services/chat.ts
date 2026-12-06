import { requestGo } from '@/services/api-go'

export type ChatTurn = { peran: 'user' | 'bot'; teks: string }

export type ChatReply = { balasan: string; ditolak: boolean }

/**
 * Tanya EduBot. Topik, panjang jawaban, dan kuota dibatasi di backend
 * (services/chat_service.go) sehingga klien tidak bisa memaksa jawaban bebas.
 */
export const tanyaEduBot = async (pesan: string, riwayat: ChatTurn[]): Promise<ChatReply> => {
  const res = await requestGo<ChatReply>('/chat', {
    method: 'POST',
    body: JSON.stringify({ pesan, riwayat: riwayat.slice(-6) }),
  })
  return {
    balasan: typeof res?.balasan === 'string' ? res.balasan : '',
    ditolak: Boolean(res?.ditolak),
  }
}
