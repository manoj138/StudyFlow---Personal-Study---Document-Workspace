import API from "./api";

export const getApplyKitData = async () => {
  const res = await API.get("/apply-kit");
  return res.data;
};

export const updateApplyVault = async (vault) => {
  const res = await API.put("/apply-kit/vault", { vault });
  return res.data;
};

export const generateApplyMaterial = async (payload) => {
  const res = await API.post("/apply-kit/generate", payload);
  return res.data;
};

export const deleteSavedApplyItem = async (itemId) => {
  const res = await API.delete(`/apply-kit/saved/${itemId}`);
  return res.data;
};

export const getJobApplications = async (params = {}) => {
  const res = await API.get("/apply-kit/applications", { params });
  return res.data;
};

export const createJobApplication = async (payload) => {
  const res = await API.post("/apply-kit/applications", payload);
  return res.data;
};

export const updateJobApplication = async (appId, payload) => {
  const res = await API.patch(`/apply-kit/applications/${appId}`, payload);
  return res.data;
};

export const deleteJobApplication = async (appId) => {
  const res = await API.delete(`/apply-kit/applications/${appId}`);
  return res.data;
};
