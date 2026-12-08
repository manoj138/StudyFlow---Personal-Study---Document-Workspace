import API from "./api";

/**
 * Fetch all challenges for logged in user
 */
export const getChallenges = async () => {
  const response = await API.get("/challenges");
  return response.data;
};

/**
 * Fetch single challenge by ID
 */
export const getChallengeById = async (id) => {
  const response = await API.get(`/challenges/${id}`);
  return response.data;
};

/**
 * Create challenge from prompt / text
 */
export const createChallengeFromPrompt = async ({ prompt, durationDays, dailyHours, targetGoal }) => {
  const response = await API.post("/challenges/create-prompt", {
    prompt,
    durationDays,
    dailyHours,
    targetGoal
  });
  return response.data;
};

/**
 * Create challenge from uploaded file (.pdf, .md, .txt, .docx)
 */
export const createChallengeFromFile = async (formData) => {
  const response = await API.post("/challenges/create-file", formData, {
    headers: {
      "Content-Type": "multipart/form-data"
    }
  });
  return response.data;
};

export const createChallengeFromDocument = async ({ documentId, durationDays, dailyHours, targetGoal, title }) => {
  const response = await API.post("/challenges/create-document", {
    documentId,
    durationDays,
    dailyHours,
    targetGoal,
    title
  });
  return response.data;
};

export const updateDayDetails = async (challengeId, dayNumber, payload) => {
  const response = await API.patch(`/challenges/${challengeId}/days/${dayNumber}`, payload);
  return response.data;
};

export const addRoadmapDay = async (challengeId, payload) => {
  const response = await API.post(`/challenges/${challengeId}/days`, payload);
  return response.data;
};

export const carryForwardDayTasks = async (challengeId, dayNumber) => {
  const response = await API.post(`/challenges/${challengeId}/days/${dayNumber}/carry-forward`);
  return response.data;
};

export const toggleArchiveChallenge = async (challengeId) => {
  const response = await API.patch(`/challenges/${challengeId}/archive`);
  return response.data;
};

export const cloneChallenge = async (challengeId) => {
  const response = await API.post(`/challenges/${challengeId}/clone`);
  return response.data;
};

/**
 * Seed the exact 30-Day Developer Roadmap from the user's uploaded image
 */
export const seedDemoRoadmap = async () => {
  const response = await API.post("/challenges/seed-demo");
  return response.data;
};

/**
 * Toggle completion of a subtask within a day
 */
export const toggleSubTask = async ({ challengeId, dayNumber, taskId, completed }) => {
  const response = await API.patch(`/challenges/${challengeId}/task-toggle`, {
    dayNumber,
    taskId,
    completed
  });
  return response.data;
};

export const addDaySubTask = async (challengeId, dayNumber, text) => {
  const response = await API.post(`/challenges/${challengeId}/days/${dayNumber}/tasks`, { text });
  return response.data;
};

export const deleteDaySubTask = async (challengeId, dayNumber, taskId) => {
  const response = await API.delete(`/challenges/${challengeId}/days/${dayNumber}/tasks/${taskId}`);
  return response.data;
};

export const linkDayResource = async (challengeId, dayNumber, payload) => {
  const response = await API.patch(`/challenges/${challengeId}/days/${dayNumber}/link`, payload);
  return response.data;
};

/**
 * Delete a challenge
 */
export const deleteChallenge = async (id) => {
  const response = await API.delete(`/challenges/${id}`);
  return response.data;
};

/**
 * Fetch per-file-type (.md, .txt, .docx, .pdf) Roadmap format prompts
 */
export const getRoadmapFormatPrompts = async () => {
  const response = await API.get("/challenges/format-prompts");
  return response.data;
};

/**
 * Save custom Roadmap format prompt for a specific file type
 */
export const updateRoadmapFormatPrompt = async (fileType, promptText) => {
  const response = await API.put(`/challenges/format-prompts/${fileType}`, { promptText });
  return response.data;
};

/**
 * Reset a Roadmap format prompt back to StudyFlow default
 */
export const resetRoadmapFormatPrompt = async (fileType) => {
  const response = await API.post(`/challenges/format-prompts/${fileType}/reset`);
  return response.data;
};
