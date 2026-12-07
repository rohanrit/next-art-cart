import { redirect } from "next/navigation";

type LegacyEnquiryPageProps = {
  searchParams: Promise<{ source?: string; ref?: string }>;
};

export const instant = false;

export default async function LegacyEnquiryPage({ searchParams }: LegacyEnquiryPageProps) {
  const { source, ref } = await searchParams;
  const query = new URLSearchParams();
  if (source) query.set("source", source);
  if (ref) query.set("ref", ref);
  const suffix = query.size ? `?${query.toString()}` : "";
  redirect(`/enquiry${suffix}`);
}
