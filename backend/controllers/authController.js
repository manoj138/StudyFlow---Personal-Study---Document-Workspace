import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { computeUserAchievements } from "../services/achievementService.js";

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "studyflow_secret", {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d"
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    const cleanName = typeof name === "string" ? name.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPassword = typeof password === "string" ? password : "";
    if (!cleanName || !cleanEmail || cleanPassword.length < 6) {
      return res.status(400).json({
        success: false,
        error: "Please provide valid name, email, and a password of at least 6 characters"
      });
    }

    const userExists = await User.findOne({ email: cleanEmail });
    if (userExists) {
      return res.status(400).json({ success: false, error: "User already exists with this email" });
    }

    const user = await User.create({
      name: cleanName,
      email: cleanEmail,
      password: cleanPassword
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          preferences: user.preferences,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(400).json({ success: false, error: "Invalid user data" });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!cleanEmail || typeof password !== "string" || !password) {
      return res.status(400).json({ success: false, error: "Please provide email and password" });
    }

    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          avatar: user.avatar,
          preferences: user.preferences,
          readingStats: user.readingStats,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(401).json({ success: false, error: "Invalid email or password" });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get full user profile + Bronze/Silver/Gold/Platinum achievements
// @route   GET /api/auth/profile
// @access  Private
export const getProfileWithTrophies = async (req, res, next) => {
  try {
    const [user, achievements] = await Promise.all([
      User.findById(req.user._id).lean(),
      computeUserAchievements(req.user._id)
    ]);

    if (!user) {
      return res.status(404).json({ success: false, error: "User not found." });
    }

    res.json({
      success: true,
      user,
      achievements
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile details & preferences
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const {
      name,
      targetRole,
      bio,
      githubUrl,
      linkedinUrl,
      portfolioUrl,
      preferences
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found." });
    }

    if (name !== undefined && String(name).trim()) user.name = String(name).trim();
    if (targetRole !== undefined) user.targetRole = String(targetRole || "").trim() || "Full Stack MERN Developer";
    if (bio !== undefined) user.bio = String(bio || "").trim();
    if (githubUrl !== undefined) user.githubUrl = String(githubUrl || "").trim();
    if (linkedinUrl !== undefined) user.linkedinUrl = String(linkedinUrl || "").trim();
    if (portfolioUrl !== undefined) user.portfolioUrl = String(portfolioUrl || "").trim();

    if (preferences && typeof preferences === "object") {
      if (["dark", "light", "sepia"].includes(preferences.theme)) {
        user.preferences.theme = preferences.theme;
      }
      if (preferences.readerFontSize) {
        user.preferences.readerFontSize = Math.min(28, Math.max(12, Number(preferences.readerFontSize) || 16));
      }
      if (preferences.readerLineHeight) {
        user.preferences.readerLineHeight = Math.min(2.4, Math.max(1.2, Number(preferences.readerLineHeight) || 1.6));
      }
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated!",
      user
    });
  } catch (error) {
    next(error);
  }
};
