import type { Metadata } from "next";
import { Day2Workspace } from "@/components/day2/Day2Workspace";

export const metadata: Metadata = {
  title: "HOMIGO CARE — Day 2 Professional & Admin Verification",
  description:
    "Doctor and Nurse PMDC/PNC onboarding, private document uploads, audited CNIC verification, and Admin review console.",
};

export default function Day2Page() {
  return <Day2Workspace />;
}
