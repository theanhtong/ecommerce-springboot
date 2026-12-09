import type { Metadata } from "next";
import { AddressBook } from "@/components/template/address-book";

export const metadata: Metadata = { title: "Sổ địa chỉ" };

export default function AddressesPage() {
  return <AddressBook />;
}
