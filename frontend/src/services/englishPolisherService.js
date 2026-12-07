import API from "./api";

export const getDailyPolisherContext = async (offset = 0) => {
  const res = await API.get(`/english-polisher/daily?offset=${offset}`);
  return res.data;
};

export const polishEnglishText = async (payload) => {
  const res = await API.post("/english-polisher/polish", payload);
  return res.data;
};

export const markSentencePracticed = async (id) => {
  const res = await API.post(`/english-polisher/${id}/practice`);
  return res.data;
};

export const deletePolishedSentence = async (id) => {
  const res = await API.delete(`/english-polisher/${id}`);
  return res.data;
};
