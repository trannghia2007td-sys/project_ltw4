
const mongoose = require('mongoose')

const orderSchema = new mongoose.Schema(
  {
    
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    
    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    
    phone: {
      type: String,
      required: true,
      trim: true,
    },

    
    address: {
      type: String,
      required: true,
      trim: true,
    },

    
    paymentMethod: {
      type: String,
      enum: ['cod', 'vietqr'],
      default: 'cod',
      required: true,
    },

    
    items: [
      {
        bookId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book',
          required: true,
        },
        title: {
          type: String,
          required: true,
        },
        image: {
          type: String,
          default: '',
        },
        price: {
          type: Number,
          required: true,
          min: 0,
        },
        quantity: {
          type: Number,
          required: true,
          min: 1,
        },
      },
    ],

    
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    
    status: {
      type: String,
      enum: [
        'pending',
        'processing',
        'shipped',
        'delivered',
        'cancelled',
      ],
      default: 'pending',
    },

    
    stockRestored: {
      type: Boolean,
      default: false,
    },

    
    editCount: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
  },
  {
    timestamps: true,
  },
)

module.exports =
  mongoose.models.Order || mongoose.model('Order', orderSchema)
