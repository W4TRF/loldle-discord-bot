import sharp from "sharp";
import { splash_path, spell_path, type Champion } from "./champions";
import type { PuzzleDetails } from "../database/database";

const MAXIMUM_ATTEMPTS = 25;
const FIRST_CROP = 0.25;

type Splash = NonNullable<PuzzleDetails["splash"]>;
type Spell = NonNullable<PuzzleDetails["spell"]>;

export async function build_splash(
  splash: Splash,
  wrong_guesses: number | "full",
): Promise<Buffer> {
  const image = sharp(splash_path(splash.file));
  const { width, height } = await image.metadata();
  const progress =
    wrong_guesses === "full"
      ? 1
      : Math.min(wrong_guesses / MAXIMUM_ATTEMPTS, 1);
  const zoom = FIRST_CROP + progress * (1 - FIRST_CROP);

  const center_x = width * (FIRST_CROP / 2 + splash.x * (1 - FIRST_CROP));
  const center_y = height * (FIRST_CROP / 2 + splash.y * (1 - FIRST_CROP));
  const crop_width = Math.round(width * zoom);
  const crop_height = Math.round(height * zoom);
  const clamp = (value: number, max: number) =>
    Math.round(Math.max(0, Math.min(value, max)));

  return image
    .extract({
      left: clamp(center_x - crop_width / 2, width - crop_width),
      top: clamp(center_y - crop_height / 2, height - crop_height),
      width: crop_width,
      height: crop_height,
    })
    .resize({ width: 600 })
    .jpeg()
    .toBuffer();
}

export async function build_spell(
  champion: Champion,
  spell: Spell,
  options: { gray: boolean; rotate: boolean },
): Promise<Buffer> {
  let image = sharp(spell_path(champion, spell.slot)).resize(128, 128);
  if (options.gray) image = image.grayscale();
  if (options.rotate) image = image.rotate(spell.rotation);
  return image.png().toBuffer();
}
