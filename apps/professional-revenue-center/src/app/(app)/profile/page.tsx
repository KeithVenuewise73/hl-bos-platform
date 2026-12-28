import { requireViewer } from "@/lib/session.ts";
import { getProfile } from "@/lib/queries.ts";
import { saveProfileAction } from "@/lib/actions.ts";
import { resumeData } from "@/lib/resume-store.ts";
import { ResumePanel } from "@/components/ResumePanel.tsx";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ resume?: string }>;
}) {
  const v = await requireViewer(),
    p = await getProfile(v),
    documents = await resumeData(v),
    { resume } = await searchParams;
  return (
    <>
      <h1>Professional profile</h1>
      <p className="muted">
        Only what you write here is used. Nothing is assumed about your degrees,
        certifications, dates or experience: confirm and expand it yourself.
      </p>
      <ResumePanel data={documents} result={resume} />
      <form action={saveProfileAction} className="card form">
        <label>
          Name
          <input value={v.name} readOnly />
        </label>
        <label>
          Email
          <input value={v.email} readOnly />
        </label>
        <label>
          Headline
          <input name="headline" defaultValue={p?.headline ?? ""} maxLength={200} />
        </label>
        <label>
          Summary of experience (confirmed by me)
          <textarea name="summary" rows={8} defaultValue={p?.summary ?? ""} />
        </label>
        <label>
          Annual revenue target ($)
          <input
            name="target"
            type="number"
            min="0"
            step="1000"
            defaultValue={
              p?.revenue_target_cents ? Number(p.revenue_target_cents) / 100 : ""
            }
          />
        </label>
        <button className="btn">Save profile</button>
      </form>
    </>
  );
}
