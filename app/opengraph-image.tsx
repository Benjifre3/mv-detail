import { readFile } from "node:fs/promises";
import path from "node:path";
import { marka } from "@/config/marka";
import { ogSize, shareImage } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = marka.nev;
export default async function Og() {
  return shareImage(marka.motto, await readFile(path.join(process.cwd(), "content/referenciak/bmw-vilagos-bor/utana-1.jpg")), "Autókozmetika, online időpontfoglalással");
}
