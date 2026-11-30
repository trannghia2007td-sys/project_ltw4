
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Book } from '../data/books'
import './BookDetail.css'

type BookWithStock = Book & {
  stock?: number
  description?: string
}

type ApiBook = Omit<Book, 'id'> & {
  _id: string
  stock?: number
  description?: string
}

function BookDetail() {
  const { id } = useParams()

  const [book, setBook] = useState<BookWithStock | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchBook = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await fetch('http://localhost:5000/api/books')

        if (!response.ok) {
          throw new Error('Không thể tải thông tin sách')
        }

        const data = await response.json()

        const foundBook = (data.books as ApiBook[]).find(
          (item) => item._id === id,
        )

        if (!foundBook) {
          setError('Không tìm thấy cuốn sách này.')
          return
        }

        setBook({
          ...foundBook,
          id: foundBook._id,
          description: foundBook.description || '',
        })
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Đã xảy ra lỗi khi tải sách.',
        )
      } finally {
        setLoading(false)
      }
    }

    fetchBook()
  }, [id])

  if (loading) {
    return (
      <div className="detail-message">
        Đang tải thông tin sách...
      </div>
    )
  }

  if (error || !book) {
    return (
      <div className="detail-message">
        <h2>{error || 'Không tìm thấy sách'}</h2>
        <Link to="/">Quay lại trang chủ</Link>
      </div>
    )
  }

  const stock = book.stock ?? 0
  const isOutOfStock = stock <= 0

  return (
    <main className="book-detail-page">
      <Link to="/" className="detail-back">
        ← Quay lại cửa hàng
      </Link>

      <div className="book-detail-container">
        <div className="detail-image">
          {book.image ? (
            <img src={book.image} alt={book.title} />
          ) : (
            <div className="book-cover-fallback">
              <span className="fallback-logo">BOOKHAVEN</span>
              <span className="fallback-book-icon">📖</span>
              <strong>{book.title}</strong>
              <small>{book.author}</small>
            </div>
          )}
        </div>

        <div className="detail-info">
          <span className="detail-category">
            {book.category}
          </span>

          <h1>{book.title}</h1>

          <p className="detail-author">
            Tác giả: {book.author}
          </p>

          <p className="detail-price">
            {book.price.toLocaleString('vi-VN')}đ
          </p>

          <div className="detail-stock">
            <strong>Số lượng tồn kho:</strong>

            <span className={isOutOfStock ? 'out-of-stock' : 'in-stock'}>
              {isOutOfStock ? 'Hết hàng' : `${stock} cuốn`}
            </span>
          </div>

          <p className="detail-note">
            Cảm ơn bạn đã lựa chọn BookHaven!
          </p>
        </div>
      </div>

      {/* GIỚI THIỆU SÁCH */}
      <section
        className="detail-description"
        style={{
          marginTop: '40px',
          padding: '28px',
          borderRadius: '12px',
          background: 'var(--card-bg, #fff)',
          color: 'var(--text-color, #1f2937)',
          lineHeight: 1.8,
        }}
      >
        <h2
          style={{
            marginBottom: '16px',
            fontSize: '22px',
          }}
        >
          Giới thiệu sách
        </h2>

        <p
          style={{
            whiteSpace: 'pre-line',
            margin: 0,
          }}
        >
          {book.description?.trim()
            ? book.description
            : 'Thông tin giới thiệu của cuốn sách đang được cập nhật.'}
        </p>
      </section>
    </main>
  )
}

export default BookDetail
