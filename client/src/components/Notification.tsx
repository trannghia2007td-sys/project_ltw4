
import { useNotification } from '../context/NotificationContext'

function Notification() {
  const { notification, closeNotification } = useNotification()

  if (!notification) return null

  const icon =
    notification.type === 'success'
      ? '✓'
      : notification.type === 'error'
        ? '!'
        : '⚠'

  const title =
    notification.type === 'success'
      ? 'Thành công'
      : notification.type === 'error'
        ? 'Đã xảy ra lỗi'
        : 'Lưu ý'

  return (
    <div
      className={`notification notification-${notification.type}`}
      role="status"
      aria-live="polite"
    >
      <div className="notification-icon">
        {icon}
      </div>

      <div className="notification-content">
        <strong className="notification-title">
          {title}
        </strong>

        <span className="notification-message">
          {notification.message}
        </span>
      </div>

      <button
        type="button"
        className="notification-close"
        onClick={closeNotification}
        aria-label="Đóng thông báo"
      >
        ×
      </button>
    </div>
  )
}

export default Notification
