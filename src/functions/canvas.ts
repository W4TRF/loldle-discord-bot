import path from "path";
import {
  createCanvas,
  loadImage,
  CanvasRenderingContext2D as NodeCanvasRenderingContext2D,
} from "canvas";

export type CellStatus = "correct" | "partial" | "wrong";

export type ClassicGuess = {
  name: string;
  results: CellStatus[];
  values: string[];
  file_name: string;
};

const ICON_SIZE = 60;
const COL_WIDTH = 110;
const ROW_HEIGHT = 80;
const NAME_COL_WIDTH = ICON_SIZE + 8;
const HEADER_HEIGHT = 50;
const PADDING = 12;
const CELL_RADIUS = 4;

const COLOR_CORRECT_BACKGROUND = "#28a745";
const COLOR_PARTIAL_BACKGROUND = "#db870e";
const COLOR_WRONG_BACKGROUND = "#dc3545";
const COLOR_HEADER_BACKGROUND = "#131416";
const COLOR_ROW_BACKGROUND = "#131416";
const COLOR_BORDER = "#2b2d31";
const COLOR_TEXT = "#ffffff";

const HEADERS = [
  "Gender",
  "Position(s)",
  "Species",
  "Resource",
  "Range type",
  "Region(s)",
  "Release year",
];

function wrapText(
  ctx: NodeCanvasRenderingContext2D,
  text: string,
  max_text_width: number,
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > max_text_width && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundRect(
  ctx: NodeCanvasRenderingContext2D,
  origin_x: number,
  origin_y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(origin_x + radius, origin_y);
  ctx.lineTo(origin_x + width - radius, origin_y);
  ctx.quadraticCurveTo(
    origin_x + width,
    origin_y,
    origin_x + width,
    origin_y + radius,
  );
  ctx.lineTo(origin_x + width, origin_y + height - radius);
  ctx.quadraticCurveTo(
    origin_x + width,
    origin_y + height,
    origin_x + width - radius,
    origin_y + height,
  );
  ctx.lineTo(origin_x + radius, origin_y + height);
  ctx.quadraticCurveTo(
    origin_x,
    origin_y + height,
    origin_x,
    origin_y + height - radius,
  );
  ctx.lineTo(origin_x, origin_y + radius);
  ctx.quadraticCurveTo(origin_x, origin_y, origin_x + radius, origin_y);
  ctx.closePath();
}

export async function buildClassicImage(
  guesses: ClassicGuess[],
): Promise<Buffer> {
  const width = PADDING * 2 + NAME_COL_WIDTH + HEADERS.length * COL_WIDTH;
  const height = PADDING * 2 + HEADER_HEIGHT + guesses.length * ROW_HEIGHT;

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext(
    "2d",
  ) as unknown as NodeCanvasRenderingContext2D;

  ctx.fillStyle = "#131416";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = COLOR_HEADER_BACKGROUND;
  ctx.fillRect(PADDING, PADDING, width - PADDING * 2, HEADER_HEIGHT);

  ctx.fillStyle = COLOR_TEXT;
  ctx.font = "bold 15px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillText(
    "Champion",
    PADDING + NAME_COL_WIDTH / 2,
    PADDING + HEADER_HEIGHT / 2,
  );
  HEADERS.forEach((header, header_index) => {
    ctx.fillText(
      header,
      PADDING + NAME_COL_WIDTH + header_index * COL_WIDTH + COL_WIDTH / 2,
      PADDING + HEADER_HEIGHT / 2,
    );
  });

  for (
    let current_row_index = 0;
    current_row_index < guesses.length;
    current_row_index++
  ) {
    const guess_row = guesses[current_row_index];
    const y = PADDING + HEADER_HEIGHT + current_row_index * ROW_HEIGHT;

    ctx.fillStyle = COLOR_ROW_BACKGROUND;
    ctx.fillRect(PADDING, y, width - PADDING * 2, ROW_HEIGHT);

    try {
      const icon = await loadImage(
        path.join(
          __dirname,
          `../data/champion_icon/${guess_row.file_name}.png`,
        ),
      );
      const champion_icon_x = PADDING + (NAME_COL_WIDTH - ICON_SIZE) / 2;
      const champion_icon_y = y + (ROW_HEIGHT - ICON_SIZE) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(
        champion_icon_x + ICON_SIZE / 2,
        champion_icon_y + ICON_SIZE / 2,
        ICON_SIZE / 2,
        0,
        Math.PI * 2,
      );
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(
        icon,
        champion_icon_x,
        champion_icon_y,
        ICON_SIZE,
        ICON_SIZE,
      );
      ctx.restore();
    } catch {
      ctx.fillStyle = "#444";
      ctx.beginPath();
      ctx.arc(
        PADDING + NAME_COL_WIDTH / 2,
        y + ROW_HEIGHT / 2,
        ICON_SIZE / 2,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }

    guess_row.results.forEach((status, current_col_index) => {
      const cell_position_x =
        PADDING + NAME_COL_WIDTH + current_col_index * COL_WIDTH + 6;
      const cell_position_y = y + 8;
      const cell_width = COL_WIDTH - 12;
      const cell_height = ROW_HEIGHT - 16;

      ctx.fillStyle =
        status === "correct"
          ? COLOR_CORRECT_BACKGROUND
          : status === "partial"
            ? COLOR_PARTIAL_BACKGROUND
            : COLOR_WRONG_BACKGROUND;
      drawRoundRect(
        ctx,
        cell_position_x,
        cell_position_y,
        cell_width,
        cell_height,
        CELL_RADIUS,
      );
      ctx.fill();

      ctx.fillStyle = COLOR_TEXT;
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const lines = wrapText(
        ctx,
        guess_row.values[current_col_index],
        cell_width - 8,
      );
      const line_height = 17;
      const total_text_height = lines.length * line_height;
      const text_start_y =
        cell_position_y +
        cell_height / 2 -
        total_text_height / 2 +
        line_height / 2;
      lines.forEach((line, line_index) => {
        ctx.fillText(
          line,
          cell_position_x + cell_width / 2,
          text_start_y + line_index * line_height,
        );
      });
    });

    ctx.strokeStyle = COLOR_BORDER;
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(PADDING, y + ROW_HEIGHT);
    ctx.lineTo(width - PADDING, y + ROW_HEIGHT);
    ctx.stroke();
  }

  return canvas.toBuffer("image/png");
}
