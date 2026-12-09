import API from "./api";

export const generateWarRoomBriefing = async (payload) => {
  const res = await API.post("/war-room/generate", payload);
  return res.data;
};

export const getWarRoomBriefings = async () => {
  const res = await API.get("/war-room");
  return res.data;
};

export const getWarRoomBriefingById = async (id) => {
  const res = await API.get(`/war-room/${id}`);
  return res.data;
};

export const toggleWarRoomItem = async (briefingId, { section, itemId }) => {
  const res = await API.patch(`/war-room/${briefingId}/toggle`, { section, itemId });
  return res.data;
};

export const deleteWarRoomBriefing = async (id) => {
  const res = await API.delete(`/war-room/${id}`);
  return res.data;
};
