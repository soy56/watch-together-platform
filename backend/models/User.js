const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 50 },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6, select: false },
  accountType: { type: String, enum: ['normal', 'premium'], default: 'normal' },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  avatar: { type: String, default: function () { return this.name.charAt(0).toUpperCase(); } },
  stats: {
    roomsJoined: { type: Number, default: 0 },
    messagesSent: { type: Number, default: 0 },
    roomsCreated: { type: Number, default: 0 }
  },
  createdAt: { type: Date, default: Date.now }
});

UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

UserSchema.methods.comparePassword = async function (pwd) {
  return await bcrypt.compare(pwd, this.password);
};

UserSchema.methods.isPremiumActive = function () {
  return this.accountType === 'premium';
};

UserSchema.methods.isAdmin = function () {
  return this.role === 'admin';
};

module.exports = mongoose.model('User', UserSchema);