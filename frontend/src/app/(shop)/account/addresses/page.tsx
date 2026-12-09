import type { Metadata } from "next";
import { AddressBook } from "@/components/account/address-book";

export const instant = false;

export const metadata: Metadata = { title: "Sổ địa chỉ" };

export default function AddressesPage() {
  return <AddressBook />;
}
