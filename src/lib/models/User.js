const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  // Incremented to revoke every existing session (logout, password reset).
  tokenVersion: {
    type: Number,
    default: 0,
  },
});

// Cost 12 (about 4x slower to crack than 10). Older hashes are upgraded at the next successful login.
const BCRYPT_COST = 12;

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(BCRYPT_COST);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
module.exports.BCRYPT_COST = BCRYPT_COST;
