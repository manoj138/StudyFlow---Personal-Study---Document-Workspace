import API from "./api";

export const uploadDocument = async (formData) => {
  const res = await API.post("/documents/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
};

export const importYouTubeDocument = async ({
  youtubeUrl,
  subjectId,
  customTitle,
  customNotes = "",
  languageMode = "english"
}) => {
  const res = await API.post("/documents/import-youtube", {
    youtubeUrl,
    subjectId,
    customTitle,
    customNotes,
    languageMode
  });
  return res.data;
};

export const getDocuments = async (params = {}) => {
  const res = await API.get("/documents", { params });
  return res.data;
};

export const getDocumentById = async (id) => {
  const res = await API.get(`/documents/${id}`);
  return res.data;
};

export const deleteDocument = async (id) => {
  const res = await API.delete(`/documents/${id}`);
  return res.data;
};

export const updateReadingProgress = async (documentId, payload) => {
  const res = await API.put(`/progress/${documentId}`, payload);
  return res.data;
};

export const getReadingProgress = async (documentId) => {
  const res = await API.get(`/progress/${documentId}`);
  return res.data;
};

export const getDocumentFormatPresets = async () => {
  const res = await API.get("/documents/format-presets");
  return res.data;
};

export const getFormatPrompts = async () => {
  const res = await API.get("/documents/format-prompts");
  return res.data;
};

export const updateFormatPrompt = async (fileType, promptText) => {
  const res = await API.put(`/documents/format-prompts/${fileType}`, { promptText });
  return res.data;
};

export const resetFormatPrompt = async (fileType) => {
  const res = await API.post(`/documents/format-prompts/${fileType}/reset`);
  return res.data;
};

export const reformatDocument = async (id, payload) => {
  const res = await API.post(`/documents/${id}/reformat`, payload);
  return res.data;
};

export const generateDocumentStudyPack = async (id) => {
  const res = await API.post(`/documents/${id}/study-pack`);
  return res.data;
};

export const toggleYouTubeChapter = async (documentId, chapterIndex) => {
  const res = await API.patch(`/documents/${documentId}/chapters/${chapterIndex}/toggle`);
  return res.data;
};

export const regenerateYouTubeNotes = async (documentId, payload) => {
  const res = await API.post(`/documents/${documentId}/youtube-regenerate`, payload);
  return res.data;
};
