
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

type OrderItem = {
  bookId: string
  title: string
  image: string
  price: number
  quantity: number
}

type OrderStatus =
  | 'pending'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

type Order = {
  _id: string
  customerName: string
  phone: string
  address: string
  paymentMethod: 'cod' | 'vietqr'
  items: OrderItem[]
  totalAmount: number
  status: OrderStatus
  editCount?: number
  createdAt: string
}

type EditForm = {
  customerName: string
  phone: string
  address: string
  paymentMethod: 'cod' | 'vietqr'
}

const API_URL = 'http://localhost:5000/api/orders'

// Thông tin thanh toán VietQR của BookHaven
const BANK_ID = 'MB'
const ACCOUNT_NO = '0362804392'
const SHOP_NAME = 'Cửa hàng sách trực tuyến BookHaven'
const TRANSFER_CONTENT = 'BOOKHAVEN THANHTOAN'

const statusLabels: Record<OrderStatus, string> = {
  pending: 'Chờ xác nhận',
  processing: 'Đang xử lý',
  shipped: 'Đang giao hàng',
  delivered: 'Đã giao hàng',
  cancelled: 'Đã hủy',
}

function Orders() {
  const { user } = useAuth()

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState<'success' | 'error'>('success')

  const [editingOrderId, setEditingOrderId] = useState<string | null>(null)
  const [editingOrderTotal, setEditingOrderTotal] = useState(0)

  const [editForm, setEditForm] = useState<EditForm>({
    customerName: '',
    phone: '',
    address: '',
    paymentMethod: 'cod',
  })

  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const formatPrice = (price: number) =>
    Number(price || 0).toLocaleString('vi-VN') + 'đ'

  const formatDate = (date: string) => {
    const value = new Date(date)

    if (Number.isNaN(value.getTime())) {
      return 'Chưa có thông tin'
    }

    return value.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const showNotice = (
    message: string,
    type: 'success' | 'error' = 'success',
  ) => {
    setNotice(message)
    setNoticeType(type)
  }

  const fetchOrders = async () => {
    try {
      setLoading(true)
      setError('')

      const token = localStorage.getItem('bookhaven-token')

      if (!token) {
        setError('Vui lòng đăng nhập để xem đơn hàng.')
        return
      }

      const response = await fetch(`${API_URL}/my-orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể tải đơn hàng.')
      }

      const orderList: Order[] = Array.isArray(data.orders)
        ? data.orders
        : []

      // Đơn hàng mới nhất hiển thị ở đầu bảng.
      orderList.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() -
          new Date(a.createdAt).getTime(),
      )

      setOrders(orderList)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi khi tải đơn hàng.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void fetchOrders()
  }, [])

  // Mở form sửa đơn hàng
  const openEditForm = (order: Order) => {
    setEditingOrderId(order._id)

    // Lưu tổng tiền của đúng đơn hàng đang sửa để tạo QR
    setEditingOrderTotal(Number(order.totalAmount || 0))

    setEditForm({
      customerName: order.customerName || '',
      phone: order.phone || '',
      address: order.address || '',
      paymentMethod: order.paymentMethod || 'cod',
    })

    setNotice('')
  }

  // Đóng form sửa đơn hàng
  const closeEditForm = () => {
    if (saving) return

    setEditingOrderId(null)
    setEditingOrderTotal(0)
  }

  const handleEditOrder = async () => {
    if (!editingOrderId) return

    if (
      !editForm.customerName.trim() ||
      !editForm.phone.trim() ||
      !editForm.address.trim()
    ) {
      showNotice('Vui lòng nhập đầy đủ thông tin nhận hàng.', 'error')
      return
    }

    const cleanPhone = editForm.phone.replace(/[\s.-]/g, '')

    if (!/^(0\d{9}|\+84\d{9})$/.test(cleanPhone)) {
      showNotice(
        'Số điện thoại không hợp lệ. Vui lòng kiểm tra lại.',
        'error',
      )
      return
    }

    try {
      setSaving(true)

      const token = localStorage.getItem('bookhaven-token')

      if (!token) {
        throw new Error(
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        )
      }

      const response = await fetch(`${API_URL}/${editingOrderId}/edit`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: editForm.customerName.trim(),
          phone: cleanPhone,
          address: editForm.address.trim(),
          paymentMethod: editForm.paymentMethod,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể chỉnh sửa đơn hàng.')
      }

      setEditingOrderId(null)
      setEditingOrderTotal(0)

      showNotice('Cập nhật thông tin đơn hàng thành công!')
      await fetchOrders()
    } catch (err) {
      showNotice(
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi khi chỉnh sửa đơn hàng.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  const handleCancelOrder = async () => {
    if (!cancelOrderId) return

    try {
      setSaving(true)

      const token = localStorage.getItem('bookhaven-token')

      if (!token) {
        throw new Error(
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
        )
      }

      const response = await fetch(`${API_URL}/${cancelOrderId}/cancel`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể hủy đơn hàng.')
      }

      setCancelOrderId(null)

      showNotice(
        'Hủy đơn hàng thành công. Số lượng sách đã được hoàn lại kho!',
      )

      await fetchOrders()
    } catch (err) {
      setCancelOrderId(null)

      showNotice(
        err instanceof Error
          ? err.message
          : 'Đã xảy ra lỗi khi hủy đơn hàng.',
        'error',
      )
    } finally {
      setSaving(false)
    }
  }

  // Tạo đường dẫn mã QR theo tổng tiền của đơn hàng đang sửa
  const qrImageUrl =
    `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-compact2.png` +
    `?amount=${Math.round(editingOrderTotal)}` +
    `&addInfo=${encodeURIComponent(TRANSFER_CONTENT)}`

  if (user?.role === 'admin') {
    return (
      <main className="orders-page">
        <section className="orders-admin-notice">
          <div className="orders-empty-icon">📚</div>
          <h1>Khu vực đơn hàng khách hàng</h1>
          <p>
            Tài khoản quản trị vui lòng quản lý đơn hàng tại trang quản trị.
          </p>
          <Link className="orders-primary-link" to="/admin/orders">
            Đi đến quản lý đơn hàng
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="orders-page">
      <section className="orders-hero">
        <div className="orders-hero-copy">
          <span className="orders-eyebrow">
            BOOKHAVEN · YOUR ACCOUNT
          </span>
          <h1>Đơn hàng của tôi</h1>
          <p>
            Theo dõi trạng thái và thông tin các đơn hàng của bạn tại BookHaven.
          </p>
        </div>

        <div className="orders-hero-art" aria-hidden="true">
          <span className="orders-hero-book orders-hero-book-one">📘</span>
          <span className="orders-hero-book orders-hero-book-two">📙</span>
          <span className="orders-hero-spark">✦</span>
        </div>
      </section>

      {notice && (
        <div className={`orders-notice ${noticeType}`} role="status">
          <span>{noticeType === 'success' ? '✓' : '!'}</span>
          <p>{notice}</p>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Đóng thông báo"
          >
            ×
          </button>
        </div>
      )}

      <section className="orders-content">
        <div className="orders-section-heading">
          <div>
            <span className="orders-section-kicker">
              LỊCH SỬ MUA SẮM
            </span>
            <h2>Danh sách đơn hàng</h2>
            <p className="orders-section-description">
              Các đơn hàng được sắp xếp theo thời gian đặt mới nhất.
            </p>
          </div>

          <Link to="/" className="orders-continue-link">
            ← Tiếp tục mua sắm
          </Link>
        </div>

        {loading ? (
          <div className="orders-state-card">
            <div className="orders-loader" />
            <p>Đang tải danh sách đơn hàng...</p>
          </div>
        ) : error ? (
          <div className="orders-state-card orders-error-card">
            <div className="orders-empty-icon">⚠️</div>
            <h3>Chưa thể tải đơn hàng</h3>
            <p>{error}</p>
            <button
              type="button"
              className="orders-primary-button"
              onClick={() => void fetchOrders()}
            >
              Thử tải lại
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="orders-state-card">
            <div className="orders-empty-icon">📖</div>
            <h3>Bạn chưa có đơn hàng nào</h3>
            <p>
              Hãy chọn một cuốn sách yêu thích và bắt đầu hành trình đọc mới nhé!
            </p>
            <Link to="/" className="orders-primary-link">
              Khám phá sách ngay
            </Link>
          </div>
        ) : (
          <div className="orders-table-wrapper">
            <table className="orders-table">
              <thead>
                <tr>
                  <th className="orders-col-code">Mã đơn hàng</th>
                  <th className="orders-col-products">Sản phẩm</th>
                  <th className="orders-col-customer">Người nhận</th>
                  <th className="orders-col-payment">Thanh toán</th>
                  <th className="orders-col-total">Tổng tiền</th>
                  <th className="orders-col-status">Trạng thái</th>
                  <th className="orders-col-actions">Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {orders.map((order) => {
                  const canEdit =
                    order.status === 'pending' &&
                    (order.editCount ?? 0) === 0

                  const isPending = order.status === 'pending'

                  return (
                    <tr key={order._id}>
                      <td className="orders-code-cell">
                        <strong>
                          #{order._id.slice(-8).toUpperCase()}
                        </strong>
                        <small>{formatDate(order.createdAt)}</small>
                      </td>

                      <td className="orders-products-cell">
                        <div className="orders-product-list">
                          {order.items?.length ? (
                            order.items.map((item, index) => (
                              <div
                                className="orders-product-item"
                                key={`${order._id}-${item.bookId}-${index}`}
                              >
                                <div className="orders-product-image">
                                  {item.image ? (
                                    <img
                                      src={item.image}
                                      alt={item.title}
                                    />
                                  ) : (
                                    <span>📚</span>
                                  )}
                                </div>

                                <div className="orders-product-info">
                                  <strong title={item.title}>
                                    {item.title}
                                  </strong>
                                  <small>
                                    {item.quantity} cuốn ×{' '}
                                    {formatPrice(item.price)}
                                  </small>
                                </div>
                              </div>
                            ))
                          ) : (
                            <span className="orders-no-product">
                              Không có thông tin sản phẩm
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="orders-customer-cell">
                        <strong>{order.customerName}</strong>
                        <span>{order.phone}</span>
                        <small title={order.address}>
                          {order.address}
                        </small>
                      </td>

                      <td className="orders-payment-cell">
                        {order.paymentMethod === 'vietqr' ? (
                          <span className="orders-payment-type">
                            <span>▦</span> VietQR
                          </span>
                        ) : (
                          <span className="orders-payment-type">
                            <span>💵</span> COD
                          </span>
                        )}
                      </td>

                      <td className="orders-total-cell">
                        {formatPrice(order.totalAmount)}
                      </td>

                      <td>
                        <span
                          className={`order-status status-${order.status}`}
                        >
                          <i />
                          {statusLabels[order.status] || 'Không xác định'}
                        </span>
                      </td>

                      <td className="orders-actions-cell">
                        {isPending ? (
                          <div className="order-actions">
                            {canEdit ? (
                              <button
                                type="button"
                                className="order-edit-button"
                                onClick={() => openEditForm(order)}
                              >
                                ✎ Sửa
                              </button>
                            ) : (
                              <span className="order-edit-used">
                                Đã sửa
                              </span>
                            )}

                            <button
                              type="button"
                              className="order-cancel-button"
                              onClick={() => setCancelOrderId(order._id)}
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <span className="orders-no-action">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {!loading && !error && orders.length > 0 && (
          <p className="orders-table-hint">
            <span>💡</span> Chỉ đơn hàng đang chờ xác nhận mới có thể chỉnh sửa
            hoặc hủy.
          </p>
        )}
      </section>

      {/* Hộp thoại chỉnh sửa đơn hàng */}
      {editingOrderId && (
        <div
          className="orders-modal-overlay"
          onClick={closeEditForm}
        >
          <section
            className="orders-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-order-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="orders-modal-heading">
              <span>BOOKHAVEN</span>
              <button
                type="button"
                onClick={closeEditForm}
                disabled={saving}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>

            <h2 id="edit-order-title">
              Chỉnh sửa thông tin nhận hàng
            </h2>

            <p className="orders-modal-description">
              Mỗi đơn hàng chỉ được chỉnh sửa thông tin một lần và chỉ khi
              cửa hàng chưa xác nhận.
            </p>

            <form
              className="orders-edit-form"
              onSubmit={(event) => {
                event.preventDefault()
                void handleEditOrder()
              }}
            >
              <label>
                Tên người nhận
                <input
                  value={editForm.customerName}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      customerName: event.target.value,
                    })
                  }
                  placeholder="Nhập tên người nhận"
                  required
                />
              </label>

              <label>
                Số điện thoại
                <input
                  value={editForm.phone}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      phone: event.target.value,
                    })
                  }
                  placeholder="Ví dụ: 0912345678"
                  inputMode="tel"
                  required
                />
              </label>

              <label>
                Địa chỉ giao hàng
                <textarea
                  value={editForm.address}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      address: event.target.value,
                    })
                  }
                  placeholder="Số nhà, đường, phường/xã, quận/huyện..."
                  rows={3}
                  required
                />
              </label>

              <label>
                Phương thức thanh toán
                <select
                  value={editForm.paymentMethod}
                  onChange={(event) =>
                    setEditForm({
                      ...editForm,
                      paymentMethod: event.target.value as
                        | 'cod'
                        | 'vietqr',
                    })
                  }
                >
                  <option value="cod">
                    Thanh toán khi nhận hàng (COD)
                  </option>
                  <option value="vietqr">
                    Chuyển khoản VietQR
                  </option>
                </select>
              </label>

              {/* Chỉ hiện QR khi khách chọn chuyển khoản */}
              {editForm.paymentMethod === 'vietqr' && (
                <div className="orders-qr-payment">
                  <h3>Quét mã QR để thanh toán</h3>

                  <p className="orders-qr-shop-name">
                    {SHOP_NAME}
                  </p>

                  <div className="orders-qr-image">
                    <img
                      src={qrImageUrl}
                      alt="Mã QR thanh toán đơn hàng BookHaven"
                    />
                  </div>

                  <div className="orders-qr-details">
                    <p>
                      <span>Ngân hàng:</span>
                      <strong>MB Bank</strong>
                    </p>

                    <p>
                      <span>Số tài khoản:</span>
                      <strong>{ACCOUNT_NO}</strong>
                    </p>

                    <p>
                      <span>Số tiền:</span>
                      <strong className="orders-qr-amount">
                        {formatPrice(editingOrderTotal)}
                      </strong>
                    </p>

                    <p>
                      <span>Nội dung chuyển khoản:</span>
                      <strong>{TRANSFER_CONTENT}</strong>
                    </p>
                  </div>

                  <p className="orders-qr-note">
                    Vui lòng chuyển khoản đúng số tiền và nội dung trên.
                    BookHaven sẽ xác nhận thanh toán sau khi kiểm tra giao dịch.
                  </p>
                </div>
              )}

              <div className="orders-modal-actions">
                <button
                  type="button"
                  className="orders-modal-secondary"
                  onClick={closeEditForm}
                  disabled={saving}
                >
                  Đóng
                </button>

                <button
                  type="submit"
                  className="orders-modal-primary"
                  disabled={saving}
                >
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Hộp thoại xác nhận hủy đơn hàng */}
      {cancelOrderId && (
        <div
          className="orders-modal-overlay"
          onClick={() => !saving && setCancelOrderId(null)}
        >
          <section
            className="orders-modal orders-confirm-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-order-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="orders-confirm-icon">!</div>

            <h2 id="cancel-order-title">
              Xác nhận hủy đơn hàng?
            </h2>

            <p>
              Sau khi hủy, đơn hàng sẽ không thể khôi phục và số lượng sách
              sẽ được hoàn lại kho.
            </p>

            <div className="orders-modal-actions">
              <button
                type="button"
                className="orders-modal-secondary"
                onClick={() => setCancelOrderId(null)}
                disabled={saving}
              >
                Giữ đơn hàng
              </button>

              <button
                type="button"
                className="orders-modal-danger"
                onClick={() => void handleCancelOrder()}
                disabled={saving}
              >
                {saving ? 'Đang xử lý...' : 'Xác nhận hủy'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}

export default Orders
