
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'

import type { Book } from '../data/books'

export type BookWithStock = Book & {
  stock?: number
}

export type CartItem = {
  book: BookWithStock
  quantity: number
}

type CartContextType = {
  cartItems: CartItem[]
  cartCount: number
  total: number
  addToCart: (book: BookWithStock) => void
  increaseQuantity: (id: string | number) => void
  decreaseQuantity: (id: string | number) => void
  removeFromCart: (id: string | number) => void
  clearCart: () => void
}

const CartContext = createContext<CartContextType | null>(null)

function getSavedCart(): CartItem[] {
  try {
    const savedCart = localStorage.getItem('bookhaven-cart')
    return savedCart ? JSON.parse(savedCart) as CartItem[] : []
  } catch {
    return []
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cartItems, setCartItems] = useState<CartItem[]>(getSavedCart)
  const [alertMessage, setAlertMessage] = useState('')

  useEffect(() => {
    localStorage.setItem('bookhaven-cart', JSON.stringify(cartItems))
  }, [cartItems])

  // Hiển thị thông báo BookHaven
  function showBookHavenAlert(message: string) {
    setAlertMessage(message)
  }

  // Thêm sách vào giỏ hàng
  function addToCart(book: BookWithStock) {
    const stock = book.stock ?? 0

    if (stock <= 0) {
      showBookHavenAlert('Sách này hiện đã hết hàng!')
      return
    }

    const existing = cartItems.find(
      (item) => String(item.book.id) === String(book.id),
    )

    if (existing) {
      if (existing.quantity >= stock) {
        showBookHavenAlert(
          'Bạn đã chọn tối đa số lượng sách hiện còn trong kho!',
        )
        return
      }

      setCartItems((current) =>
        current.map((item) =>
          String(item.book.id) === String(book.id)
            ? {
                ...item,
                book,
                quantity: item.quantity + 1,
              }
            : item,
        ),
      )

      return
    }

    setCartItems((current) => [
      ...current,
      { book, quantity: 1 },
    ])
  }

  // Tăng số lượng nhưng không vượt tồn kho
  function increaseQuantity(id: string | number) {
    const existing = cartItems.find(
      (item) => String(item.book.id) === String(id),
    )

    if (!existing) return

    const stock = existing.book.stock ?? 0

    if (existing.quantity >= stock) {
      showBookHavenAlert(
        'Bạn đã chọn tối đa số lượng sách hiện còn trong kho!',
      )
      return
    }

    setCartItems((current) =>
      current.map((item) =>
        String(item.book.id) === String(id)
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    )
  }

  // Giảm số lượng
  function decreaseQuantity(id: string | number) {
    setCartItems((current) =>
      current
        .map((item) =>
          String(item.book.id) === String(id)
            ? { ...item, quantity: item.quantity - 1 }
            : item,
        )
        .filter((item) => item.quantity > 0),
    )
  }

  // Xóa sách khỏi giỏ
  function removeFromCart(id: string | number) {
    setCartItems((current) =>
      current.filter(
        (item) => String(item.book.id) !== String(id),
      ),
    )
  }

  // Xóa toàn bộ giỏ hàng
  function clearCart() {
    setCartItems([])
  }

  const cartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0,
  )

  const total = cartItems.reduce(
    (sum, item) => sum + item.book.price * item.quantity,
    0,
  )

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        total,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}

      {/* Hộp thoại thông báo BookHaven */}
      {alertMessage && (
        <div className="bookhaven-alert-overlay">
          <div
            className="bookhaven-alert"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="bookhaven-alert-title"
          >
            <div className="bookhaven-alert-icon">📚</div>

            <h3 id="bookhaven-alert-title">
              BookHaven
            </h3>

            <p>{alertMessage}</p>

            <button
              type="button"
              onClick={() => setAlertMessage('')}
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)

  if (!context) {
    throw new Error('useCart phải được sử dụng bên trong CartProvider')
  }

  return context
}
