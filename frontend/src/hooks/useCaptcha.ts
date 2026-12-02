import { useCallback, useEffect, useState } from 'react'
import { api } from '../lib/api'

export interface Captcha {
  captchaId: string
  imagen: string
}

export function useCaptcha() {
  const [captcha, setCaptcha] = useState<Captcha | null>(null)
  const [cargando, setCargando] = useState(false)

  const recargar = useCallback(async () => {
    setCargando(true)
    try {
      setCaptcha(await api<Captcha>('/auth/captcha'))
    } catch {
      setCaptcha(null)
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    void recargar()
  }, [recargar])

  return { captcha, cargando, recargar }
}