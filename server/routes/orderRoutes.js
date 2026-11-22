
const express = require('express')
const router = express.Router()

const {
  createOrder,
  getMyOrders,
  getAllOrders,
  editMyOrder,
  cancelMyOrder,
  updateOrderStatus,
} = require('../controllers/orderController')

const { protect, adminOnly } = require('../middleware/authMiddleware')

// Khách hàng
router.post('/', protect, createOrder)
router.get('/my-orders', protect, getMyOrders)

// Khách hàng chỉnh sửa và hủy đơn
router.put('/:id/edit', protect, editMyOrder)
router.put('/:id/cancel', protect, cancelMyOrder)

// Admin
router.get('/', protect, adminOnly, getAllOrders)
router.put('/:id/status', protect, adminOnly, updateOrderStatus)

module.exports = router
