const express = require('express')
const router = express.Router()

const {
  getBooks,
  createBook,
  updateBook,
  addBookStock,
  deleteBook,
} = require('../controllers/bookController')

const { protect, adminOnly } = require('../middleware/authMiddleware')


router.get('/', getBooks)


router.post('/', protect, adminOnly, createBook)
router.patch('/:id/stock', protect, adminOnly, addBookStock)
router.put('/:id', protect, adminOnly, updateBook)
router.delete('/:id', protect, adminOnly, deleteBook)

module.exports = router