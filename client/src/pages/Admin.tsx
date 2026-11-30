
import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ChangeEvent,
} from 'react'

import { useAuth } from '../context/AuthContext'

const API_URL = 'http://localhost:5000/api/books'
const CATEGORY_API_URL = 'http://localhost:5000/api/categories'

const initialForm = {
  title: '',
  author: '',
  price: '',
  category: 'van-hoc',
  image: '',
  label: '',
  description: '',
  stock: '0',
}

type AdminBook = {
  _id: string
  title: string
  author: string
  price: number
  category: string
  image: string
  label: string
  description?: string
  stock?: number
}

type Category = {
  _id: string
  name: string
  slug: string
}

function Admin() {
  const { user } = useAuth()

  const [form, setForm] = useState(initialForm)
  const [books, setBooks] = useState<AdminBook[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const [stockInputs, setStockInputs] = useState<Record<string, string>>({})
  const [stockLoadingId, setStockLoadingId] = useState<string | null>(null)

  const token = localStorage.getItem('bookhaven-token')

  // Tải danh sách sách
  const loadBooks = useCallback(async () => {
    try {
      const response = await fetch(API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể tải danh sách sách.')
      }

      setBooks(data.books || [])
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Lỗi khi tải danh sách sách.',
      )
    }
  }, [])

  // Tải danh sách danh mục
  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch(CATEGORY_API_URL)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể tải danh mục.')
      }

      const categoryList: Category[] = data.categories || []

      setCategories(categoryList)

      setForm((current) => {
        const categoryExists = categoryList.some(
          (item) => item.slug === current.category,
        )

        if (categoryExists || categoryList.length === 0) {
          return current
        }

        return {
          ...current,
          category: categoryList[0].slug,
        }
      })
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Lỗi khi tải danh mục.',
      )
    }
  }, [])

  useEffect(() => {
    loadBooks()
    loadCategories()
  }, [loadBooks, loadCategories])

  // Thay đổi thông tin form
  function handleChange(
    e: ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) {
    const { name, value } = e.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  // Thêm hoặc cập nhật sách
  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')

    if (!form.title.trim() || !form.author.trim() || !form.price) {
      setMessage('Vui lòng nhập đầy đủ thông tin sách.')
      return
    }

    if (!form.category) {
      setMessage('Vui lòng chọn danh mục sách.')
      return
    }

    const price = Number(form.price)
    const stock = Number(form.stock)

    if (!Number.isFinite(price) || price <= 0) {
      setMessage('Giá sách phải là số lớn hơn 0.')
      return
    }

    if (!Number.isInteger(stock) || stock < 0) {
      setMessage('Số lượng tồn kho phải là số nguyên không âm.')
      return
    }

    if (!token) {
      setMessage('Vui lòng đăng nhập lại bằng tài khoản Admin.')
      return
    }

    try {
      setIsLoading(true)

      const bookData = {
        title: form.title.trim(),
        author: form.author.trim(),
        price,
        category: form.category,
        image: form.image,
        label: form.label,
        description: form.description.trim(),
        stock,
      }

      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(bookData),
        },
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể lưu sách.')
      }

      setMessage(
        editingId
          ? 'Cập nhật thông tin sách và tồn kho thành công!'
          : 'Thêm sách thành công!',
      )

      setForm(initialForm)
      setEditingId(null)

      await loadBooks()
      await loadCategories()
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Đã xảy ra lỗi khi lưu sách.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Đưa thông tin sách lên form để sửa
  function handleEdit(book: AdminBook) {
    setEditingId(book._id)

    setForm({
      title: book.title,
      author: book.author,
      price: String(book.price),
      category: book.category,
      image: book.image || '',
      label: book.label || '',
      description: book.description || '',
      stock: String(book.stock ?? 0),
    })

    setMessage('Đang chỉnh sửa sách: ' + book.title)

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  // Hủy chỉnh sửa
  function handleCancelEdit() {
    setEditingId(null)
    setForm(initialForm)
    setMessage('')
  }

  // Nhập thêm hàng
  async function handleAddStock(book: AdminBook) {
    const quantity = Number(stockInputs[book._id])

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setMessage('Số lượng nhập thêm phải là số nguyên lớn hơn 0.')
      return
    }

    if (!token) {
      setMessage('Vui lòng đăng nhập lại bằng tài khoản Admin.')
      return
    }

    try {
      setStockLoadingId(book._id)
      setMessage('')

      const response = await fetch(`${API_URL}/${book._id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ quantity }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể nhập thêm hàng.')
      }

      setMessage(
        `Nhập thêm ${quantity} cuốn "${book.title}" thành công!`,
      )

      setStockInputs((current) => ({
        ...current,
        [book._id]: '',
      }))

      await loadBooks()
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Đã xảy ra lỗi khi nhập thêm hàng.',
      )
    } finally {
      setStockLoadingId(null)
    }
  }

  // Xóa sách
  async function handleDelete(book: AdminBook) {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa sách "${book.title}" không?`,
    )

    if (!confirmed) return

    if (!token) {
      setMessage('Vui lòng đăng nhập lại bằng tài khoản Admin.')
      return
    }

    try {
      setMessage('')

      const response = await fetch(`${API_URL}/${book._id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Không thể xóa sách.')
      }

      if (editingId === book._id) {
        setEditingId(null)
        setForm(initialForm)
      }

      setMessage('Đã xóa sách thành công!')
      await loadBooks()
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Đã xảy ra lỗi khi xóa sách.',
      )
    }
  }

  // Kiểm tra quyền Admin
  if (!user || user.role !== 'admin') {
    return (
      <div className="page-container">
        <h1>Không có quyền truy cập</h1>
        <p>Chỉ tài khoản Admin mới được sử dụng trang này.</p>
      </div>
    )
  }

  return (
    <main className="admin-page">
      <div className="admin-heading">
        <span>BOOKHAVEN MANAGEMENT</span>
        <h1>Quản lý sách</h1>
        <p>
          Xin chào {user.username}, hãy quản lý sách và kho hàng của cửa hàng.
        </p>
      </div>

      {/* FORM THÊM VÀ SỬA SÁCH */}
      <section className="admin-panel">
        <div className="admin-panel-heading">
          <div>
            <h2>{editingId ? 'Chỉnh sửa sách' : 'Thêm sách mới'}</h2>
            <p>
              {editingId
                ? 'Cập nhật thông tin sách và số lượng tồn kho hiện tại.'
                : 'Điền thông tin sách và số lượng ban đầu trong kho.'}
            </p>
          </div>
          <span className="admin-icon">📚</span>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="admin-form-group">
            <label htmlFor="title">Tên sách *</label>
            <input
              id="title"
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Nhập tên sách"
              required
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="author">Tác giả *</label>
            <input
              id="author"
              name="author"
              value={form.author}
              onChange={handleChange}
              placeholder="Nhập tên tác giả"
              required
            />
          </div>

          <div className="admin-form-row">
            <div className="admin-form-group">
              <label htmlFor="price">Giá bán (VNĐ) *</label>
              <input
                id="price"
                name="price"
                type="number"
                min="1"
                value={form.price}
                onChange={handleChange}
                placeholder="Ví dụ: 85000"
                required
              />
            </div>

            <div className="admin-form-group">
              <label htmlFor="category">Thể loại *</label>
              <select
                id="category"
                name="category"
                value={form.category}
                onChange={handleChange}
                required
                disabled={categories.length === 0}
              >
                {categories.length === 0 ? (
                  <option value="">Chưa có danh mục</option>
                ) : (
                  categories.map((item) => (
                    <option key={item._id} value={item.slug}>
                      {item.name}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="admin-form-group">
            <label htmlFor="stock">
              {editingId
                ? 'Số lượng tồn kho hiện tại *'
                : 'Số lượng ban đầu trong kho *'}
            </label>

            <input
              id="stock"
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={handleChange}
              placeholder="Ví dụ: 25"
              required
            />

            <small>
              {editingId
                ? 'Nhập chính xác số lượng sách hiện đang còn trong cửa hàng. Có thể giảm hoặc tăng số lượng.'
                : 'Nhập số lượng sách hiện có trong cửa hàng.'}
            </small>
          </div>

          <div className="admin-form-group">
            <label htmlFor="image">Đường dẫn ảnh bìa</label>
            <input
              id="image"
              name="image"
              type="url"
              value={form.image}
              onChange={handleChange}
              placeholder="https://..."
            />
            <small>
              Có thể để trống, hệ thống sẽ hiển thị bìa dự phòng.
            </small>
          </div>

          <div className="admin-form-group">
            <label htmlFor="label">Nhãn sách</label>
            <input
              id="label"
              name="label"
              value={form.label}
              onChange={handleChange}
              placeholder="Ví dụ: Bán chạy, Sách mới..."
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="description">Giới thiệu sách</label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Nhập nội dung giới thiệu, tóm tắt nội dung hoặc điểm nổi bật của cuốn sách..."
              rows={5}
            />
            <small>
              Nội dung này sẽ được hiển thị tại trang chi tiết sách để khách hàng tìm hiểu.
            </small>
          </div>

          {message && (
            <p className="admin-message" role="status">
              {message}
            </p>
          )}

          <div className="admin-form-actions">
            <button
              className="admin-submit"
              type="submit"
              disabled={isLoading || categories.length === 0}
            >
              {isLoading
                ? 'Đang lưu sách...'
                : editingId
                  ? 'Lưu thay đổi'
                  : '+ Thêm sách vào cửa hàng'}
            </button>

            {editingId && (
              <button
                className="admin-cancel"
                type="button"
                onClick={handleCancelEdit}
              >
                Hủy chỉnh sửa
              </button>
            )}
          </div>
        </form>
      </section>

      {/* DANH SÁCH SÁCH */}
      <section className="admin-panel admin-book-list">
        <div className="admin-panel-heading">
          <div>
            <h2>Danh sách sách</h2>
            <p>
              Hiện có {books.length} đầu sách trong cửa hàng.
            </p>
          </div>
          <span className="admin-icon">📖</span>
        </div>

        {books.length === 0 ? (
          <p className="admin-empty">
            Chưa có sách trong cửa hàng.
          </p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Tên sách</th>
                  <th>Tác giả</th>
                  <th>Giá bán</th>
                  <th>Thể loại</th>
                  <th>Tồn kho</th>
                  <th>Nhập thêm hàng</th>
                  <th>Thao tác</th>
                </tr>
              </thead>

              <tbody>
                {books.map((book, index) => {
                  const categoryName =
                    categories.find(
                      (item) => item.slug === book.category,
                    )?.name || book.category

                  const stock = book.stock ?? 0

                  return (
                    <tr key={book._id}>
                      <td>{index + 1}</td>
                      <td>{book.title}</td>
                      <td>{book.author}</td>
                      <td>
                        {book.price.toLocaleString('vi-VN')}đ
                      </td>
                      <td>{categoryName}</td>

                      <td>
                        <strong
                          style={{
                            color: stock > 0 ? '#16803c' : '#dc2626',
                          }}
                        >
                          {stock}
                        </strong>
                        {' cuốn'}

                        {stock === 0 && (
                          <small
                            style={{
                              display: 'block',
                              color: '#dc2626',
                            }}
                          >
                            Hết hàng
                          </small>
                        )}
                      </td>

                      <td>
                        <div
                          style={{
                            display: 'flex',
                            gap: '6px',
                            minWidth: '150px',
                          }}
                        >
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder="Số lượng"
                            aria-label={`Số lượng nhập thêm cho ${book.title}`}
                            value={stockInputs[book._id] ?? ''}
                            onChange={(e) =>
                              setStockInputs((current) => ({
                                ...current,
                                [book._id]: e.target.value,
                              }))
                            }
                            style={{
                              width: '90px',
                              minWidth: 0,
                            }}
                          />

                          <button
                            type="button"
                            className="admin-edit"
                            disabled={stockLoadingId === book._id}
                            onClick={() => handleAddStock(book)}
                          >
                            {stockLoadingId === book._id
                              ? 'Đang nhập...'
                              : 'Nhập thêm'}
                          </button>
                        </div>
                      </td>

                      <td>
                        <div className="admin-book-actions">
                          <button
                            type="button"
                            className="admin-edit"
                            onClick={() => handleEdit(book)}
                          >
                            Sửa
                          </button>

                          <button
                            type="button"
                            className="admin-delete"
                            onClick={() => handleDelete(book)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  )
}

export default Admin
