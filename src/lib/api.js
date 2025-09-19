import axios from "axios";

const API = process.env.NEXT_PUBLIC_API_ORIGIN || "";

export async function fetchHistory(sessionId) {
  return axios.get(`${API}/api/history/${sessionId}`).then((res) => res.data);
}
