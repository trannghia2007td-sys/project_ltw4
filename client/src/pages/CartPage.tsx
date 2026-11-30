
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { useNotification } from '../context/NotificationContext'

type PaymentMethod = 'cod' | 'vietqr'

function CartPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showNotification } = useNotification()

  const {
    cartItems,
    total,
    increaseQuantity,
    decreaseQuantity,
    removeFromCart,
    clearCart,
  } = useCart()

  const [loading, setLoading] = useState(false)

  // Thông tin giao hàng
  const [customerName, setCustomerName] = useState(user?.username || '')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')

  // Phương thức thanh toán
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>('cod')

  // Thông tin tài khoản ngân hàng BookHaven
  const BANK_ID = 'MB'
  const ACCOUNT_NUMBER = '0362804392'
  const ACCOUNT_NAME = ''
  const SHOP_NAME = 'Cửa hàng sách trực tuyến BookHaven'
  const TRANSFER_CONTENT = 'BOOKHAVEN THANHTOAN'

  const formatPrice = (price: number) =>
    price.toLocaleString('vi-VN') + 'đ'

  // Tạo đường dẫn mã QR VietQR
  const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NUMBER}-compact2.png?amount=${total}&addInfo=${encodeURIComponent(TRANSFER_CONTENT)}${ACCOUNT_NAME ? `&accountName=${encodeURIComponent(ACCOUNT_NAME)}` : ''}`

  // Kiểm tra tồn kho
  const invalidItems = cartItems.filter((item) => {
    const stock = item.book.stock ?? 0
    return stock <= 0 || item.quantity > stock
  })

  const hasInvalidItems = invalidItems.length > 0

  // Xử lý đặt hàng
  const handleCheckout = async () => {
    if (!user) {
      showNotification('Vui lòng đăng nhập để đặt hàng!', 'warning')
      navigate('/login')
      return
    }

    // Chỉ khách hàng mới được đặt hàng
    if (user.role !== 'customer') {
      showNotification(
        'Tài khoản quản trị không thể đặt hàng!',
        'warning'
      )
      return
    }

    if (cartItems.length === 0) {
      showNotification('Giỏ hàng đang trống!', 'warning')
      return
    }

    if (hasInvalidItems) {
      showNotification(
        'Một số sản phẩm trong giỏ hàng không đủ số lượng tồn kho. Vui lòng kiểm tra lại!',
        'warning'
      )
      return
    }

    if (!customerName.trim()) {
      showNotification('Vui lòng nhập tên người nhận!', 'warning')
      return
    }

    const cleanPhone = phone.replace(/[\s.-]/g, '')

    if (!/^(0\d{9}|\+84\d{9})$/.test(cleanPhone)) {
      showNotification('Số điện thoại không hợp lệ!', 'warning')
      return
    }

    if (!address.trim()) {
      showNotification('Vui lòng nhập địa chỉ giao hàng!', 'warning')
      return
    }

    try {
      setLoading(true)

      const token = localStorage.getItem('bookhaven-token')

      if (!token) {
        showNotification(
          'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!',
          'warning'
        )
        navigate('/login')
        return
      }

      const orderItems = cartItems.map((item) => ({
        bookId: String(item.book.id),
        quantity: item.quantity,
      }))

      const response = await fetch(
        'http://localhost:5000/api/orders',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            items: orderItems,
            customerName: customerName.trim(),
            phone: cleanPhone,
            address: address.trim(),
            paymentMethod,
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Đặt hàng thất bại!')
      }

      // Chỉ xóa giỏ hàng khi đặt hàng thành công
      clearCart()

      if (paymentMethod === 'vietqr') {
        showNotification(
          'Đặt hàng thành công! Vui lòng quét mã QR để chuyển khoản. BookHaven sẽ kiểm tra giao dịch trước khi xác nhận thanh toán.',
          'success'
        )
      } else {
        showNotification(
          'Đặt hàng thành công! Bạn sẽ thanh toán khi nhận hàng. Cảm ơn bạn đã mua sắm tại BookHaven.',
          'success'
        )
      }

      navigate('/orders')
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Đã xảy ra lỗi khi đặt hàng!'

      showNotification(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  // Admin không được mua hàng
  if (user?.role === 'admin') {
    return (
      <div className="page-container">
        <h1>Không thể truy cập giỏ hàng</h1>
        <p>Tài khoản quản trị không có chức năng mua hàng.</p>
        <Link to="/admin">Quay lại trang quản trị</Link>
      </div>
    )
  }

  return (
    <div className="page-container">
      <h1>Giỏ hàng của bạn</h1>

      {cartItems.length === 0 ? (
        <>
          <p>Giỏ hàng đang trống!</p>
          <Link to="/">Tiếp tục mua sắm</Link>
        </>
      ) : (
        <>
          {/* Danh sách sản phẩm */}
          <div className="cart-list">
            {cartItems.map((item) => {
              const stock = item.book.stock ?? 0
              const isOutOfStock = stock <= 0
              const reachedStockLimit = item.quantity >= stock

              return (
                <div className="cart-item" key={item.book.id}>
                  <img
                    src={item.book.image}
                    alt={item.book.title}
                  />

                  <div className="cart-item-info">
                    <h3>{item.book.title}</h3>

                    <p>{formatPrice(item.book.price)}</p>

                    <p className="cart-stock">
                      {isOutOfStock
                        ? 'Đã hết hàng'
                        : `Tồn kho: ${stock} cuốn`}
                    </p>

                    <div className="cart-quantity">
                      <button
                        type="button"
                        onClick={() => decreaseQuantity(item.book.id)}
                        disabled={loading}
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() => increaseQuantity(item.book.id)}
                        disabled={
                          loading ||
                          isOutOfStock ||
                          reachedStockLimit
                        }
                        title={
                          reachedStockLimit
                            ? 'Đã đạt số lượng tồn kho'
                            : 'Tăng số lượng'
                        }
                      >
                        +
                      </button>
                    </div>

                    {isOutOfStock && (
                      <p className="stock-warning">
                        Sách hiện đã hết hàng. Vui lòng xóa khỏi giỏ!
                      </p>
                    )}

                    {!isOutOfStock && item.quantity > stock && (
                      <p className="stock-warning">
                        Số lượng trong giỏ vượt quá tồn kho. Vui lòng giảm số lượng!
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    className="cart-remove"
                    onClick={() => removeFromCart(item.book.id)}
                    disabled={loading}
                  >
                    Xóa
                  </button>
                </div>
              )
            })}
          </div>

          {/* Cảnh báo tồn kho */}
          {hasInvalidItems && (
            <div className="stock-warning">
              Một số sản phẩm không đủ số lượng tồn kho.
              Vui lòng điều chỉnh giỏ hàng trước khi đặt hàng.
            </div>
          )}

          {/* Tổng tiền */}
          <div className="cart-total">
            <span>Tổng tiền:</span>
            <strong>{formatPrice(total)}</strong>
          </div>

          {/* Thông tin giao hàng */}
          <div className="checkout-section">
            <h2>Thông tin nhận hàng</h2>

            <div className="checkout-form">
              <div className="checkout-form-group">
                <label htmlFor="customerName">
                  Tên người nhận
                </label>

                <input
                  id="customerName"
                  type="text"
                  placeholder="Nhập tên người nhận"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="checkout-form-group">
                <label htmlFor="phone">Số điện thoại</label>

                <input
                  id="phone"
                  type="tel"
                  placeholder="Nhập số điện thoại"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={loading}
                />
              </div>

              <div className="checkout-form-group">
                <label htmlFor="address">
                  Địa chỉ giao hàng
                </label>

                <textarea
                  id="address"
                  placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  rows={3}
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          {/* Phương thức thanh toán */}
          <div className="checkout-section">
            <h2>Phương thức thanh toán</h2>

            <div className="payment-options">
              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                  disabled={loading}
                />

                <span>
                  <strong>
                    Thanh toán khi nhận hàng (COD)
                  </strong>

                  <small>
                    Thanh toán trực tiếp khi nhân viên giao hàng.
                  </small>
                </span>
              </label>

              <label className="payment-option">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="vietqr"
                  checked={paymentMethod === 'vietqr'}
                  onChange={() => setPaymentMethod('vietqr')}
                  disabled={loading}
                />

                <span>
                  <strong>
                    Chuyển khoản bằng QR VietQR
                  </strong>

                  <small>
                    Quét mã QR bằng ứng dụng ngân hàng để thanh toán.
                  </small>
                </span>
              </label>
            </div>

            {/* Hiển thị mã QR khi chọn VietQR */}
            {paymentMethod === 'vietqr' && (
              <div className="payment-qr">
                <h3>Thanh toán qua MB Bank</h3>

                <p>
                  Quét mã QR bên dưới để chuyển khoản cho BookHaven.
                </p>

                <div className="qr-image-container">
                  <img
                    src={qrUrl}
                    alt="Mã QR thanh toán BookHaven"
                    className="vietqr-image"
                  />
                </div>

                <div className="qr-information">
                  <p>
                    <strong>Ngân hàng:</strong> MB Bank
                  </p>

                  <p>
                    <strong>Số tài khoản:</strong> {ACCOUNT_NUMBER}
                  </p>

                  <p>
                    <strong>Tên cửa hàng:</strong> {SHOP_NAME}
                  </p>

                  <p>
                    <strong>Số tiền:</strong>{' '}
                    <span className="qr-total">
                      {formatPrice(total)}
                    </span>
                  </p>

                  <p>
                    <strong>Nội dung chuyển khoản:</strong>{' '}
                    {TRANSFER_CONTENT}
                  </p>
                </div>

                <p className="qr-note">
                  Vui lòng chuyển khoản đúng số tiền và nội dung
                  hiển thị. Đơn hàng chỉ được xác nhận thanh toán
                  sau khi BookHaven kiểm tra giao dịch.
                </p>
              </div>
            )}
          </div>

          {/* Nút đặt hàng */}
          <button
            type="button"
            className="cart-checkout"
            onClick={handleCheckout}
            disabled={loading || hasInvalidItems}
          >
            {loading
              ? 'Đang xử lý...'
              : hasInvalidItems
                ? 'Kiểm tra lại tồn kho'
                : 'Xác nhận đặt hàng'}
          </button>
        </>
      )}
    </div>
  )
}

export default CartPage
