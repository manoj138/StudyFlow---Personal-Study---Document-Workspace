import { PolishedSentence } from "../models/PolishedSentence.js";
import {
  DAILY_SPEAKING_TOPICS,
  getDailySpeakingTopic,
  polishEnglishSentence
} from "../services/englishPolisherService.js";

/**
 * Compute consecutive daily practice streak from saved sentence dates
 */
const calculateDailyStreak = (docs) => {
  if (!docs || docs.length === 0) return 0;

  const uniqueDayKeys = new Set(
    docs.map((d) => {
      const dt = new Date(d.createdAt);
      return `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
    })
  );

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = `${cursor.getFullYear()}-${cursor.getMonth() + 1}-${cursor.getDate()}`;
    if (uniqueDayKeys.has(key)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      // Allow streak to continue if user hasn't practiced today yet, as long as yesterday is present
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
};

/**
 * Get today's speaking topic, user's phrasebook history, and practice streak
 */
export const getDailyContext = async (req, res, next) => {
  try {
    const offset = parseInt(req.query.offset, 10) || 0;
    const dailyTopic = getDailySpeakingTopic(offset);

    const history = await PolishedSentence.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100);

    const streakDays = calculateDailyStreak(history);

    res.json({
      success: true,
      dailyTopic,
      topics: DAILY_SPEAKING_TOPICS,
      streakDays,
      savedCount: history.length,
      history
    });
  } catch (error) {
    console.error("[English Polisher Controller - getDailyContext]:", error);
    next(error);
  }
};

/**
 * Polish a broken/informal English sentence into Easy & Correct Spoken English
 */
export const polishSentence = async (req, res, next) => {
  try {
    const { originalText, topic = "General Speaking", autoSave = true } = req.body;

    if (!originalText || !String(originalText).trim()) {
      return res.status(400).json({
        success: false,
        error: "Please type or speak a sentence to polish."
      });
    }

    const polished = await polishEnglishSentence({
      originalText: String(originalText).trim(),
      topic: String(topic || "General Speaking").trim()
    });

    let savedEntry = null;
    if (autoSave) {
      savedEntry = await PolishedSentence.create({
        userId: req.user._id,
        ...polished
      });
    }

    res.json({
      success: true,
      message: "Sentence polished into easy professional English!",
      result: savedEntry || polished
    });
  } catch (error) {
    console.error("[English Polisher Controller - polishSentence]:", error);
    next(error);
  }
};

/**
 * Increment practice count when user speaks the polished sentence aloud
 */
export const markPracticed = async (req, res, next) => {
  try {
    const doc = await PolishedSentence.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $inc: { practiceCount: 1 } },
      { new: true }
    );

    if (!doc) {
      return res.status(404).json({ success: false, error: "Saved sentence not found." });
    }

    res.json({ success: true, entry: doc });
  } catch (error) {
    console.error("[English Polisher Controller - markPracticed]:", error);
    next(error);
  }
};

/**
 * Delete a saved sentence from user's Phrasebook
 */
export const deletePolishedSentence = async (req, res, next) => {
  try {
    const deleted = await PolishedSentence.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({ success: false, error: "Saved sentence not found." });
    }

    res.json({ success: true, message: "Removed from your phrasebook." });
  } catch (error) {
    console.error("[English Polisher Controller - deletePolishedSentence]:", error);
    next(error);
  }
};
