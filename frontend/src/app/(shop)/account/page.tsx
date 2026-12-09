import type { Metadata } from "next";
import { ProfileForms } from "@/components/account/profile-forms";

export const instant = false;

export const metadata: Metadata = { title: "Hồ sơ" };

export default function ProfilePage() {
  return <ProfileForms />;
}
