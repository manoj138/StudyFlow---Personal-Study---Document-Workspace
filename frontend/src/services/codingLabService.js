import API from "./api";

export const getCodingLabOverview = async (params = {}) => {
  const res = await API.get("/coding-lab/overview", { params });
  return res.data;
};

export const getCodingLabFormatPrompt = async () => {
  const res = await API.get("/coding-lab/format-prompt");
  return res.data;
};

export const createCodingStack = async (payload) => {
  const res = await API.post("/coding-lab/stacks", payload);
  return res.data;
};

export const deleteCodingStack = async (stackId) => {
  const res = await API.delete(`/coding-lab/stacks/${stackId}`);
  return res.data;
};

export const importCodingLabMarkdown = async (formDataOrPayload) => {
  const isFormData = typeof FormData !== "undefined" && formDataOrPayload instanceof FormData;
  const res = await API.post("/coding-lab/import-markdown", formDataOrPayload, {
    headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined
  });
  return res.data;
};

export const getCodingDrillById = async (drillId) => {
  const res = await API.get(`/coding-lab/drills/${drillId}`);
  return res.data;
};

export const revealCodingDrillSolution = async (drillId) => {
  const res = await API.post(`/coding-lab/drills/${drillId}/reveal`);
  return res.data;
};

export const submitCodingDrill = async (drillId, payload) => {
  const res = await API.post(`/coding-lab/drills/${drillId}/submit`, payload);
  return res.data;
};

export const convertVibeCodeToDrill = async (payload) => {
  const res = await API.post("/coding-lab/vibe-convert", payload);
  return res.data;
};

export const deleteCustomCodingDrill = async (drillId) => {
  const res = await API.delete(`/coding-lab/custom/${drillId}`);
  return res.data;
};

export const seedStarterCodingPack = async () => {
  const res = await API.post("/coding-lab/seed-starter");
  return res.data;
};
