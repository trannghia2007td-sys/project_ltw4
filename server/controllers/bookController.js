
const Book = require('../models/Book')
const Category = require('../models/Category')

// Kiểm tra dữ liệu sách
const validateBookData = async (body, isUpdate = false) => {
  const {
    title,
    author,
    price,
    category,
    image,
    label,
    description,
    stock,
  } = body

  if (!isUpdate || title !== undefined) {
    if (!title || !title.trim()) {
      return { error: 'Tên sách không được để trống.' }
    }
  }

  if (!isUpdate || author !== undefined) {
    if (!author || !author.trim()) {
      return { error: 'Tên tác giả không được để trống.' }
    }
  }

  if (!isUpdate || price !== undefined) {
    const numericPrice = Number(price)

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      return { error: 'Giá sách phải là số lớn hơn 0.' }
    }
  }

  if (!isUpdate || category !== undefined) {
    if (!category) {
      return { error: 'Vui lòng chọn danh mục sách.' }
    }

    const categoryExists = await Category.findOne({
      slug: category,
    })

    if (!categoryExists) {
      return { error: 'Danh mục sách không tồn tại.' }
    }
  }

  if (stock !== undefined) {
    const numericStock = Number(stock)

    if (!Number.isInteger(numericStock) || numericStock < 0) {
      return {
        error: 'Số lượng tồn kho phải là số nguyên không âm.',
      }
    }
  }

  const data = {}

  if (title !== undefined) data.title = title.trim()
  if (author !== undefined) data.author = author.trim()
  if (price !== undefined) data.price = Number(price)
  if (category !== undefined) data.category = category
  if (image !== undefined) data.image = image.trim()
  if (label !== undefined) data.label = label.trim()

  if (description !== undefined) {
    data.description = description.trim()
  }

  if (stock !== undefined) data.stock = Number(stock)

  return { data }
}

// Lấy danh sách sách
const getBooks = async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 })

    res.status(200).json({
      success: true,
      count: books.length,
      books,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Không thể lấy danh sách sách.',
      error: error.message,
    })
  }
}

// Thêm sách
const createBook = async (req, res) => {
  try {
    const validation = await validateBookData(req.body)

    if (validation.error) {
      return res.status(400).json({
        message: validation.error,
      })
    }

    const book = await Book.create({
      ...validation.data,
      image: validation.data.image || '',
      label: validation.data.label || '',
      description: validation.data.description || '',
      stock: validation.data.stock ?? 0,
    })

    res.status(201).json({
      success: true,
      message: 'Thêm sách thành công.',
      book,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Không thể thêm sách.',
      error: error.message,
    })
  }
}

// Cập nhật thông tin sách
const updateBook = async (req, res) => {
  try {
    const validation = await validateBookData(req.body, true)

    if (validation.error) {
      return res.status(400).json({
        message: validation.error,
      })
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      { $set: validation.data },
      {
        new: true,
        runValidators: true,
      },
    )

    if (!book) {
      return res.status(404).json({
        message: 'Không tìm thấy sách.',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Cập nhật sách thành công.',
      book,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Không thể cập nhật sách.',
      error: error.message,
    })
  }
}

// Nhập thêm hàng vào kho
const addBookStock = async (req, res) => {
  try {
    const quantity = Number(req.body.quantity)

    if (!Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        message: 'Số lượng nhập thêm phải là số nguyên lớn hơn 0.',
      })
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      {
        $inc: { stock: quantity },
      },
      {
        new: true,
        runValidators: true,
      },
    )

    if (!book) {
      return res.status(404).json({
        message: 'Không tìm thấy sách.',
      })
    }

    res.status(200).json({
      success: true,
      message: `Đã nhập thêm ${quantity} cuốn sách.`,
      book,
    })
  } catch (error) {
    res.status(500).json({
      message: 'Không thể nhập thêm hàng.',
      error: error.message,
    })
  }
}

// Xóa sách
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findByIdAndDelete(req.params.id)

    if (!book) {
      return res.status(404).json({
        message: 'Không tìm thấy sách.',
      })
    }

    res.status(200).json({
      success: true,
      message: 'Xóa sách thành công.',
    })
  } catch (error) {
    res.status(500).json({
      message: 'Không thể xóa sách.',
      error: error.message,
    })
  }
}

module.exports = {
  getBooks,
  createBook,
  updateBook,
  addBookStock,
  deleteBook,
}
