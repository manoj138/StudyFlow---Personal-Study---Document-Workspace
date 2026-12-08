import API from "./api";

export const generateSelfIntroFromResume = async (formData) => {
  const res = await API.post("/resume-intro/generate", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
};

export const generateSelfIntroFromResumeDoc = async ({ resumeId, targetRole, experienceLevel }) => {
  const res = await API.post("/resume-intro/generate-from-resume-doc", {
    resumeId,
    targetRole,
    experienceLevel
  });
  return res.data;
};

export const logSelfIntroPractice = async (id, payload) => {
  const res = await API.post(`/resume-intro/${id}/practice`, payload);
  return res.data;
};

export const getSavedSelfIntros = async () => {
  const res = await API.get("/resume-intro");
  return res.data;
};

export const getSelfIntroById = async (id) => {
  const res = await API.get(`/resume-intro/${id}`);
  return res.data;
};

export const updateSelfIntro = async (id, payload) => {
  const res = await API.put(`/resume-intro/${id}`, payload);
  return res.data;
};

export const matchResumeJobDescription = async (id, payload) => {
  const res = await API.post(`/resume-intro/${id}/jd-match`, payload);
  return res.data;
};

export const exportResumeQuestionsToHub = async (id) => {
  const res = await API.post(`/resume-intro/${id}/export-interview`);
  return res.data;
};

export const deleteSelfIntro = async (id) => {
  const res = await API.delete(`/resume-intro/${id}`);
  return res.data;
};
