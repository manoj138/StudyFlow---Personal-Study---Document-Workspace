import API from "./api";

export const getResumes = async () => {
  const res = await API.get("/resume-builder");
  return res.data;
};

export const importResumePdf = async (file, title = "") => {
  const formData = new FormData();
  formData.append("file", file);
  if (title) formData.append("title", title);
  const res = await API.post("/resume-builder/import-pdf", formData, {
    headers: { "Content-Type": "multipart/form-data" }
  });
  return res.data;
};

export const cloneResumeVariant = async (id, payload) => {
  const res = await API.post(`/resume-builder/${id}/clone`, payload);
  return res.data;
};

export const updateResumeDoc = async (id, payload) => {
  const res = await API.put(`/resume-builder/${id}`, payload);
  return res.data;
};

export const tailorResumeToJob = async (id, payload) => {
  const res = await API.post(`/resume-builder/${id}/tailor-jd`, payload);
  return res.data;
};

export const deleteResumeVariant = async (id) => {
  const res = await API.delete(`/resume-builder/${id}`);
  return res.data;
};

export const auditResumeShortlist = async (id, resume = null) => {
  const res = await API.post(`/resume-builder/${id}/audit`, resume ? { resume } : {});
  return res.data;
};

export const rewriteResumeBullet = async (id, payload) => {
  const res = await API.post(`/resume-builder/${id}/rewrite-bullet`, payload);
  return res.data;
};

export const downloadResumeDocx = async (id, filename = "ATS_Resume.docx") => {
  const res = await API.get(`/resume-builder/${id}/export-docx`, {
    responseType: "blob"
  });
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = blobUrl;
  link.setAttribute("download", filename.endsWith(".docx") ? filename : `${filename}.docx`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
