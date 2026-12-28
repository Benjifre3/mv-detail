import { readFile } from "node:fs/promises";
import path from "node:path";
import { marka } from "@/config/marka";
import info from "@/config/nyitokep.json";
import { ogSize, shareImage } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = marka.nev;
export default async function Og() {
  const w = info.kepek["utana-fekvo"].widths.at(-1);
  return shareImage(marka.motto, await readFile(path.join(process.cwd(), `public/nyitokep/utana-fekvo-${w}.webp`)), "Autókozmetika, online időpontfoglalással");
}
