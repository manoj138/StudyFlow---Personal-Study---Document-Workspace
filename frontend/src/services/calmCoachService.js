import API from "./api";

export const getCalmDrillPack = async () => {
  const res = await API.get("/calm-coach/drill-pack");
  return res.data;
};

export const submitCalmCoachSession = async (payload) => {
  const res = await API.post("/calm-coach/session", payload);
  return res.data;
};
