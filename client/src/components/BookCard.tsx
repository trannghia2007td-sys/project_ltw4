
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Book } from '../data/books'
import { useAuth } from '../context/AuthContext'

type BookCardProps = {
  book: Book
  onAddToCart: () => void
}

function BookCard({ book, onAddToCart }: BookCardProps) {
  const [imageFailed, setImageFailed] = useState(false)
  const { user } = useAuth()

  // Lấy số lượng tồn kho của sách
  const stock = (book as Book & { stock?: number }).stock ?? 0

  // Kiểm tra người dùng có phải Admin không
  const isAdmin = user?.role === 'admin'

  // Kiểm tra sách còn hàng không
  const isOutOfStock = stock <= 0

  useEffect(() => {
    setImageFailed(false)
  }, [book.image])

  return (
    <article className="book-card">
      <div className="book-image">
        {book.label && (
          <span className="book-label">{book.label}</span>
        )}

        <Link to={`/books/${book.id}`} className="book-detail-link">
          {book.image && !imageFailed ? (
            <img
              src={book.image}
              alt={book.title}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="book-cover-fallback">
              <span className="fallback-logo">BOOKHAVEN</span>
              <span className="fallback-book-icon">📖</span>
              <strong>{book.title}</strong>
              <small>{book.author}</small>
            </div>
          )}
        </Link>
      </div>

      <div className="book-info">
        <h3>
          <Link to={`/books/${book.id}`} className="book-detail-link">
            {book.title}
          </Link>
        </h3>

        <p className="book-author">{book.author}</p>

        <div className="book-bottom">
          <strong>{book.price.toLocaleString('vi-VN')}đ</strong>

          {/* Admin không có chức năng thêm vào giỏ hàng */}
          {!isAdmin && (
            <button
              type="button"
              className="add-cart"
              onClick={onAddToCart}
              disabled={isOutOfStock}
              aria-label={
                isOutOfStock
                  ? `${book.title} đã hết hàng`
                  : `Thêm ${book.title} vào giỏ`
              }
              title={isOutOfStock ? 'Sách đã hết hàng' : 'Thêm vào giỏ hàng'}
            >
              {isOutOfStock ? 'Hết hàng' : '+'}
            </button>
          )}
        </div>

        {/* Hiển thị tồn kho cho khách hàng */}
        {!isAdmin && (
          <p className="book-stock">
            {isOutOfStock
              ? 'Hiện đã hết hàng'
              : `Còn ${stock} cuốn`}
          </p>
        )}
      </div>
    </article>
  )
}

export default BookCard
