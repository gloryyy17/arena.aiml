const User = require('../models/User');
const generateToken = require('../utils/generateToken');
const { isDbConnected } = require('../config/db');
const mockStore = require('../config/mockStore');

const formatUserResponse = (user) => ({
  id: user._id,
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  department: user.department,
  studentId: user.studentId || '',
  employeeId: user.employeeId || '',
  phone: user.phone || '',
  avatar: user.avatar || '',
  headline: user.headline || '',
  bio: user.bio || '',
  location: user.location || '',
  semester: user.semester || '',
  graduationYear: user.graduationYear || '',
  cgpa: user.cgpa || '',
  skills: user.skills || [],
  interests: user.interests || [],
  socialLinks: user.socialLinks || { linkedin: '', github: '', portfolio: '' },
});

// @desc    Register new user
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role, department, studentId, employeeId, phone } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }

    if (role === 'admin' && !email.toLowerCase().includes('@admin')) {
      return res.status(400).json({
        success: false,
        message: 'Admin accounts require an authorized administrator email containing @admin (e.g. admin@admin.arena.aiml)',
      });
    }

    // In-Memory Fallback if MongoDB is not connected
    if (!isDbConnected()) {
      const userExists = mockStore.findUserByEmail(email);
      if (userExists) {
        return res.status(400).json({ success: false, message: 'User already exists with this email' });
      }

      const user = await mockStore.createUser({
        name,
        email,
        password,
        role: role || 'student',
        department: department || 'AI-ML',
        studentId,
        employeeId,
        phone,
      });

      const token = generateToken(user._id, user.role);

      return res.status(201).json({
        success: true,
        token,
        user: formatUserResponse(user),
      });
    }

    // Real MongoDB implementation
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || 'student',
      department,
      studentId,
      employeeId,
      phone,
    });

    const token = generateToken(user._id, user.role);

    res.status(201).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // In-Memory Fallback if MongoDB is not connected
    if (!isDbConnected()) {
      const user = mockStore.findUserByEmail(email);
      if (!user || !(await mockStore.verifyPassword(user, password))) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
      }

      if (!user.isActive) {
        return res.status(403).json({ success: false, message: 'Account is deactivated' });
      }

      const token = generateToken(user._id, user.role);

      return res.status(200).json({
        success: true,
        token,
        user: formatUserResponse(user),
      });
    }

    // Real MongoDB implementation
    const user = await User.findOne({ email }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    const token = generateToken(user._id, user.role);

    res.status(200).json({
      success: true,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res, next) => {
  try {
    res.status(200).json({ success: true, user: formatUserResponse(req.user) });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user's profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res, next) => {
  try {
    const allowedFields = [
      'name', 'department', 'studentId', 'phone', 'headline', 'bio',
      'location', 'semester', 'graduationYear', 'cgpa', 'skills', 'interests', 'socialLinks', 'avatar',
    ];
    const updates = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) {
        updates[key] = req.body[key];
      }
    }

    if (!isDbConnected()) {
      let updated = mockStore.updateUser(req.user._id, updates);
      if (!updated) {
        updated = { ...req.user, ...updates };
      }
      return res.status(200).json({ success: true, user: formatUserResponse(updated) });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.status(200).json({ success: true, user: formatUserResponse(user) });
  } catch (error) {
    next(error);
  }
};

module.exports = { registerUser, loginUser, getMe, updateProfile };
