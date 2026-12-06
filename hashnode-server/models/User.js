const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, 'Email is too long'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false, // never loaded unless explicitly requested
    },
    bio: {
      type: String,
      maxlength: [200, 'Bio must be at most 200 characters'],
      default: '',
      trim: true,
    },
    avatarUrl: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

// Hash the password on create and whenever it changes. bcryptjs salts inline.
userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

/** Compares a plaintext candidate against the stored hash. */
userSchema.methods.matchPassword = function matchPassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

/** Shape returned to the owner of the account. */
userSchema.methods.toSelf = function toSelf() {
  return {
    _id: this._id,
    name: this.name,
    email: this.email,
    bio: this.bio,
    avatarUrl: this.avatarUrl,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

/** Shape returned on public profiles - no email, no password. */
userSchema.methods.toPublic = function toPublic() {
  return {
    _id: this._id,
    name: this.name,
    bio: this.bio,
    avatarUrl: this.avatarUrl,
    joinedAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
