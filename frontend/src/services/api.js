import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:8000",
  timeout: 90000, // a 500-comment YouTube analysis can take a while
});

export const health = () => client.get("/api/health").then((r) => r.data);
export const predictComment = (values) => client.post("/api/predict", values).then((r) => r.data);
export const analyzeVideo = (values) => client.post("/api/youtube/analyze", values).then((r) => r.data);
export const modelInfo = () => client.get("/api/model/info").then((r) => r.data);
export const modelMetrics = () => client.get("/api/model/metrics").then((r) => r.data);

export function errorMessage(error) {
  if (!error.response) {
    if (error.code === "ECONNABORTED") return "The analysis took too long. Try fewer comments.";
    return "Cannot reach the backend. Start FastAPI on port 8000 and try again.";
  }
  const detail = error.response.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg.replace(/^Value error, /, "");
  return "The request could not be completed. Check your input and try again.";
}
