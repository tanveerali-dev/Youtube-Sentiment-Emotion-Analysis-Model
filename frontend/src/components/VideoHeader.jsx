import { fmtInt } from "../lib/sentiment";

export default function VideoHeader({ video, summary }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <img src={video.thumbnail} alt="" width="320" height="180" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} className="aspect-video w-full rounded-2xl bg-mist object-cover sm:w-52" />
      <div className="min-w-0">
        <h2 className="display text-2xl font-extrabold leading-tight sm:text-3xl">{video.title}</h2>
        <p className="mt-1 text-slate">
          {video.channel}
          {video.total_comments != null && ` has ${fmtInt(video.total_comments)} comments on this video.`}
        </p>
        <p className="text-slate">SentiMind read {fmtInt(summary.fetched)} of them.</p>
      </div>
    </div>
  );
}
