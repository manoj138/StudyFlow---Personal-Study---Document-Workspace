import API from "./api";

export const getProfileWithTrophies = async () => {
  const res = await API.get("/auth/profile");
  return res.data;
};

export const updateUserProfile = async (payload) => {
  const res = await API.put("/auth/profile", payload);
  return res.data;
};
