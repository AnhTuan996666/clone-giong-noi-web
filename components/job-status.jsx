import Notice from "./ui/notice";

// Tiến độ việc nền (clone giọng) và thông báo kết quả.
export default function JobStatus({ job, notice, onDismiss }) {
  return (
    <div className="status" role="status">
      {job && <Progress job={job} />}
      <Notice error={notice?.error} onClose={onDismiss}>{notice?.text}</Notice>
    </div>
  );
}

function Progress({ job }) {
  let text = job.label;
  if (job.step) text = `${job.label} ${job.step}/${job.total}`;
  else if (job.mb != null) text += ` Lần đầu cần tải model, đã tải ${job.mb} MB.`;
  return (
    <div className="card">
      <div className="row"><p>{text}</p></div>
      <progress aria-label="Tiến độ" max={job.total ?? 1} value={job.step} />
    </div>
  );
}
