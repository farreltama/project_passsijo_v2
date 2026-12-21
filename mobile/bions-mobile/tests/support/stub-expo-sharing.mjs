/** Pengganti expo-sharing di tes: mencatat berkas yang dibagikan. */
export const shared = [];
export let available = true;
export const setAvailable = (value) => {
  available = value;
};
export const isAvailableAsync = async () => available;
export const shareAsync = async (uri, options) => {
  shared.push({ uri, options });
};
