import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { marka } from "@/config/marka";

export const ogSize = { width: 1200, height: 630 };
/** Megosztási kép: a saját fotó, vagy annak híján sötét tábla. Sosem idegen kép. */
export async function shareImage(title: string, photo: Uint8Array | null, sub: string) {
  const font = await readFile(path.join(process.cwd(), "app/fonts/gabarito-800.ttf"));
  const logo = (await readFile(path.join(process.cwd(), "public", marka.logo.src))).toString("base64");
  const pic = photo ? (await sharp(photo).resize(600, 630, { fit: "cover", position: "bottom" }).jpeg({ quality: 82 }).toBuffer()).toString("base64") : null;
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#0A0A0B", color: "#F2F3F1", fontFamily: "Gabarito" }}>
      {pic ? <img src={`data:image/jpeg;base64,${pic}`} width={600} height={630} style={{ position: "absolute", right: 0, top: 0 }} alt="" /> : null}
      <div style={{ position: "absolute", left: 56, width: pic ? 510 : 1080, bottom: 56, display: "flex", flexDirection: "column" }}>
        <div style={{ fontSize: pic ? 68 : 92, lineHeight: 1.04, letterSpacing: "-0.025em" }}>{title}</div>
        <div style={{ fontSize: 30, marginTop: 20, color: "#A3A7AB" }}>{sub}</div>
      </div>
      <img src={`data:image/svg+xml;base64,${logo}`} width={148} height={80} style={{ position: "absolute", left: 56, top: 52 }} alt="" />
    </div>,
    { ...ogSize, fonts: [{ name: "Gabarito", data: font, weight: 800 }] },
  );
}
