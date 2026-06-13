const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text:    { type: String, required: true, trim: true, maxlength: 1000 },
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  caption:   { type: String, default: '', maxlength: 2000 },
  mediaUrl:  { type: String, default: null },
  mediaType: { type: String, enum: ['image', 'video', 'text'], default: 'text' },
  likes:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  saves:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  shares:    { type: Number, default: 0 },
  comments:  [commentSchema],
  isRemoved: { type: Boolean, default: false },
}, { timestamps: true });

module.exports = mongoose.model('Post', postSchema);
