
import {
  createContext,
  useContext,
  useState,
  useRef,
  useEffect,
} from 'react'
import type { ReactNode } from 'react'

type NotificationType = 'success' | 'error' | 'warning'

type NotificationData = {
  message: string
  type: NotificationType
}

type NotificationContextType = {
  showNotification: (
    message: string,
    type?: NotificationType
  ) => void
  notification: NotificationData | null
  closeNotification: () => void
}

const NotificationContext =
  createContext<NotificationContextType | undefined>(undefined)

export function NotificationProvider({
  children,
}: {
  children: ReactNode
}) {
  const [notification, setNotification] =
    useState<NotificationData | null>(null)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const closeNotification = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    setNotification(null)
  }

  const showNotification = (
    message: string,
    type: NotificationType = 'success'
  ) => {
    // Hủy bộ đếm của thông báo trước đó
    if (timerRef.current) {
      clearTimeout(timerRef.current)
    }

    setNotification({ message, type })

    // Tự động ẩn sau 3 giây
    timerRef.current = setTimeout(() => {
      setNotification(null)
      timerRef.current = null
    }, 3000)
  }

  // Dọn bộ đếm khi Provider bị gỡ
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
      }
    }
  }, [])

  return (
    <NotificationContext.Provider
      value={{
        notification,
        showNotification,
        closeNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotification() {
  const context = useContext(NotificationContext)

  if (!context) {
    throw new Error(
      'useNotification phải được sử dụng bên trong NotificationProvider'
    )
  }

  return context
}
