
const mongoose = require('mongoose')
const Order = require('../models/Order')
const Book = require('../models/Book')

// Khách hàng tạo đơn hàng
const createOrder = async (req, res) => {
  const deductedItems = []

  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        message: 'Chỉ khách hàng mới được phép đặt hàng.',
      })
    }

    const {
      items,
      customerName,
      phone,
      address,
      paymentMethod,
    } = req.body

    if (!customerName || !customerName.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập tên người nhận.',
      })
    }

    const cleanPhone = String(phone || '').replace(/[\s.-]/g, '')

    if (!/^(0\d{9}|\+84\d{9})$/.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Số điện thoại không hợp lệ.',
      })
    }

    if (!address || !address.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập địa chỉ giao hàng.',
      })
    }

    if (!['cod', 'vietqr'].includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Phương thức thanh toán không hợp lệ.',
      })
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: 'Giỏ hàng đang trống.',
      })
    }

    for (const item of items) {
      if (
        !mongoose.Types.ObjectId.isValid(item.bookId) ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1
      ) {
        return res.status(400).json({
          message: 'Thông tin sản phẩm không hợp lệ.',
        })
      }
    }

    // Gộp các sản phẩm trùng mã sách
    const quantityMap = new Map()

    for (const item of items) {
      const bookId = String(item.bookId)
      const quantity = Number(item.quantity)

      quantityMap.set(
        bookId,
        (quantityMap.get(bookId) || 0) + quantity,
      )
    }

    const bookIds = [...quantityMap.keys()]

    const books = await Book.find({
      _id: { $in: bookIds },
    })

    if (books.length !== bookIds.length) {
      return res.status(400).json({
        message: 'Một hoặc nhiều sản phẩm không còn tồn tại.',
      })
    }

    const orderItems = []

    // Kiểm tra và trừ kho từng sản phẩm
    for (const book of books) {
      const quantity = quantityMap.get(String(book._id))

      const updatedBook = await Book.findOneAndUpdate(
        {
          _id: book._id,
          stock: { $gte: quantity },
        },
        {
          $inc: { stock: -quantity },
        },
        {
          new: true,
        },
      )

      if (!updatedBook) {
        const latestBook = await Book.findById(book._id)
        const available = latestBook?.stock ?? 0

        const error = new Error(
          `Sách "${book.title}" không đủ hàng. Hiện chỉ còn ${available} cuốn.`,
        )

        error.statusCode = 400
        throw error
      }

      deductedItems.push({
        bookId: book._id,
        quantity,
      })

      orderItems.push({
        bookId: book._id,
        title: book.title,
        image: book.image,
        price: book.price,
        quantity,
      })
    }

    const totalAmount = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0,
    )

    const order = await Order.create({
      customerId: req.user._id,
      customerName: customerName.trim(),
      phone: cleanPhone,
      address: address.trim(),
      paymentMethod,
      items: orderItems,
      totalAmount,
    })

    return res.status(201).json({
      success: true,
      message: 'Đặt hàng thành công.',
      order,
    })
  } catch (error) {
    // Hoàn lại kho nếu tạo đơn thất bại
    for (const item of deductedItems) {
      try {
        await Book.findByIdAndUpdate(item.bookId, {
          $inc: { stock: item.quantity },
        })
      } catch (restoreError) {
        console.error('Lỗi hoàn lại tồn kho:', restoreError)
      }
    }

    console.error('Lỗi tạo đơn hàng:', error)

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.statusCode === 400
          ? error.message
          : 'Không thể tạo đơn hàng. Vui lòng thử lại.',
    })
  }
}

// Khách hàng xem đơn hàng của mình
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      customerId: req.user._id,
    }).sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })
  } catch (error) {
    console.error('Lỗi lấy đơn hàng:', error)

    return res.status(500).json({
      message: 'Không thể lấy danh sách đơn hàng.',
    })
  }
}

// Admin xem tất cả đơn hàng
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('customerId', 'username email')
      .sort({ createdAt: -1 })

    return res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    })
  } catch (error) {
    console.error('Lỗi lấy danh sách đơn hàng:', error)

    return res.status(500).json({
      message: 'Không thể lấy danh sách đơn hàng.',
    })
  }
}

// Khách hàng chỉnh sửa thông tin đơn hàng đúng một lần
const editMyOrder = async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        message: 'Chỉ khách hàng mới được sửa đơn hàng.',
      })
    }

    const { customerName, phone, address, paymentMethod } = req.body

    if (!customerName || !customerName.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập tên người nhận.',
      })
    }

    const cleanPhone = String(phone || '').replace(/[\s.-]/g, '')

    if (!/^(0\d{9}|\+84\d{9})$/.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Số điện thoại không hợp lệ.',
      })
    }

    if (!address || !address.trim()) {
      return res.status(400).json({
        message: 'Vui lòng nhập địa chỉ giao hàng.',
      })
    }

    if (!['cod', 'vietqr'].includes(paymentMethod)) {
      return res.status(400).json({
        message: 'Phương thức thanh toán không hợp lệ.',
      })
    }

    // Chỉ cập nhật nếu đơn vẫn chờ duyệt và chưa từng sửa
    const updatedOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId: req.user._id,
        status: 'pending',
        editCount: 0,
      },
      {
        $set: {
          customerName: customerName.trim(),
          phone: cleanPhone,
          address: address.trim(),
          paymentMethod,
        },
        $inc: {
          editCount: 1,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    )

    if (!updatedOrder) {
      const order = await Order.findOne({
        _id: req.params.id,
        customerId: req.user._id,
      })

      if (!order) {
        return res.status(404).json({
          message: 'Không tìm thấy đơn hàng.',
        })
      }

      if (order.status !== 'pending') {
        return res.status(400).json({
          message: 'Chỉ được sửa đơn hàng đang chờ duyệt.',
        })
      }

      return res.status(400).json({
        message: 'Bạn đã sử dụng quyền chỉnh sửa đơn hàng.',
      })
    }

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin đơn hàng thành công.',
      order: updatedOrder,
    })
  } catch (error) {
    console.error('Lỗi chỉnh sửa đơn hàng:', error)

    return res.status(500).json({
      success: false,
      message: 'Không thể chỉnh sửa đơn hàng.',
    })
  }
}

// Khách hàng hủy đơn hàng đang chờ duyệt
const cancelMyOrder = async (req, res) => {
  try {
    if (req.user.role !== 'customer') {
      return res.status(403).json({
        message: 'Chỉ khách hàng mới được hủy đơn hàng.',
      })
    }

    // Khóa thao tác hủy trùng lặp và đảm bảo chỉ hủy đơn pending
    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: req.params.id,
        customerId: req.user._id,
        status: 'pending',
        stockRestored: { $ne: true },
      },
      {
        $set: {
          status: 'cancelled',
          stockRestored: true,
        },
      },
      {
        new: true,
      },
    )

    if (!claimedOrder) {
      const order = await Order.findOne({
        _id: req.params.id,
        customerId: req.user._id,
      })

      if (!order) {
        return res.status(404).json({
          message: 'Không tìm thấy đơn hàng.',
        })
      }

      return res.status(400).json({
        message:
          order.status === 'cancelled'
            ? 'Đơn hàng đã được hủy.'
            : 'Chỉ được hủy đơn hàng đang chờ duyệt.',
      })
    }

    const restoredItems = []

    try {
      // Hoàn lại số lượng sách vào kho
      for (const item of claimedOrder.items) {
        const restoredBook = await Book.findByIdAndUpdate(
          item.bookId,
          {
            $inc: { stock: item.quantity },
          },
          {
            new: true,
          },
        )

        if (!restoredBook) {
          throw new Error(
            `Không tìm thấy sách "${item.title}" để hoàn kho.`,
          )
        }

        restoredItems.push({
          bookId: item.bookId,
          quantity: item.quantity,
        })
      }
    } catch (restoreError) {
      // Thu hồi số lượng đã cộng nếu hoàn kho lỗi giữa chừng
      for (const item of restoredItems) {
        try {
          await Book.findByIdAndUpdate(item.bookId, {
            $inc: { stock: -item.quantity },
          })
        } catch (rollbackError) {
          console.error('Lỗi khôi phục tồn kho:', rollbackError)
        }
      }

      await Order.findByIdAndUpdate(claimedOrder._id, {
        $set: {
          status: 'pending',
          stockRestored: false,
        },
      })

      throw restoreError
    }

    return res.status(200).json({
      success: true,
      message: 'Hủy đơn hàng thành công. Tồn kho đã được hoàn lại.',
      order: claimedOrder,
    })
  } catch (error) {
    console.error('Lỗi khách hàng hủy đơn:', error)

    return res.status(500).json({
      success: false,
      message: error.message || 'Không thể hủy đơn hàng.',
    })
  }
}

// Admin cập nhật trạng thái đơn hàng
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body

    const allowedStatuses = [
      'pending',
      'processing',
      'shipped',
      'delivered',
      'cancelled',
    ]

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Trạng thái đơn hàng không hợp lệ.',
      })
    }

    const order = await Order.findById(req.params.id)

    if (!order) {
      return res.status(404).json({
        message: 'Không tìm thấy đơn hàng.',
      })
    }

    if (order.status === 'cancelled') {
      if (status === 'cancelled') {
        return res.status(200).json({
          success: true,
          message: 'Đơn hàng đã được hủy trước đó.',
          order,
        })
      }

      return res.status(400).json({
        message: 'Không thể thay đổi trạng thái đơn hàng đã hủy.',
      })
    }

    if (status !== 'cancelled') {
      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: order._id,
          status: order.status,
        },
        {
          $set: { status },
        },
        {
          new: true,
          runValidators: true,
        },
      )

      if (!updatedOrder) {
        return res.status(409).json({
          message: 'Đơn hàng vừa được thay đổi. Vui lòng tải lại.',
        })
      }

      return res.status(200).json({
        success: true,
        message:
          status === 'processing'
            ? 'Duyệt đơn hàng thành công.'
            : 'Cập nhật trạng thái thành công.',
        order: updatedOrder,
      })
    }

    // Admin hủy đơn và hoàn kho
    const claimedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: order.status,
        stockRestored: { $ne: true },
      },
      {
        $set: {
          status: 'cancelled',
          stockRestored: true,
        },
      },
      {
        new: true,
      },
    )

    if (!claimedOrder) {
      return res.status(409).json({
        message: 'Đơn hàng vừa được xử lý. Vui lòng tải lại.',
      })
    }

    const restoredItems = []

    try {
      for (const item of claimedOrder.items) {
        const restoredBook = await Book.findByIdAndUpdate(
          item.bookId,
          {
            $inc: { stock: item.quantity },
          },
          {
            new: true,
          },
        )

        if (!restoredBook) {
          throw new Error(
            `Không tìm thấy sách "${item.title}" để hoàn kho.`,
          )
        }

        restoredItems.push({
          bookId: item.bookId,
          quantity: item.quantity,
        })
      }
    } catch (restoreError) {
      for (const item of restoredItems) {
        try {
          await Book.findByIdAndUpdate(item.bookId, {
            $inc: { stock: -item.quantity },
          })
        } catch (rollbackError) {
          console.error('Lỗi khôi phục tồn kho:', rollbackError)
        }
      }

      await Order.findByIdAndUpdate(order._id, {
        $set: {
          status: order.status,
          stockRestored: false,
        },
      })

      throw restoreError
    }

    return res.status(200).json({
      success: true,
      message: 'Hủy đơn hàng thành công. Tồn kho đã được hoàn lại.',
      order: claimedOrder,
    })
  } catch (error) {
    console.error('Lỗi cập nhật trạng thái đơn hàng:', error)

    return res.status(500).json({
      success: false,
      message: error.message || 'Không thể cập nhật đơn hàng.',
    })
  }
}

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  editMyOrder,
  cancelMyOrder,
  updateOrderStatus,
}
