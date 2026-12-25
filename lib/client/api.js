// Gọi API của web. Lỗi luôn được ném ra dưới dạng Error có câu tiếng Việt đọc được.
export async function api(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error("Không kết nối được máy chủ. Hãy kiểm tra cửa sổ dòng lệnh còn chạy không.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error ?? "Có lỗi, hãy thử lại."), { status: res.status });
  return data;
}

export const postJson = (url, body) =>
  api(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const getJob = (id) => api(`/api/jobs/${id}`);
export const cancelJob = (id) => api(`/api/jobs/${id}`, { method: "DELETE" }).catch(() => {});

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Hỏi tiến độ một việc nền cho đến khi xong. Trả về việc đã xong, ném lỗi nếu lỗi hay bị dừng.
 * onProgress(job) được gọi mỗi lần còn đang chạy; stillWanted() trả false thì thôi hỏi (trả về null).
 */
export async function waitJob(id, { onProgress, stillWanted = () => true, every = 700 } = {}) {
  for (;;) {
    const job = await getJob(id);
    if (!stillWanted()) return null;
    if (job.status === "done") return job;
    if (job.status === "cancelled") throw Object.assign(new Error("Đã dừng."), { cancelled: true });
    if (job.status !== "running") throw new Error(job.message || "Có lỗi, hãy thử lại.");
    onProgress?.(job);
    await sleep(every);
  }
}

export const audioUrl = (file, download) => `/api/audio/${file}.mp3${download ? "?tai" : ""}`;
export const partUrl = (job, n) => `/api/jobs/${job}/parts/${n}`;
