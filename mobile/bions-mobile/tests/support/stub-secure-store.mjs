/** Pengganti expo-secure-store di tes: penyimpanan di memori. */
export const store = new Map();
export const getItemAsync = async (key) => store.get(key) ?? null;
export const setItemAsync = async (key, value) => {
  store.set(key, value);
};
export const deleteItemAsync = async (key) => {
  store.delete(key);
};
