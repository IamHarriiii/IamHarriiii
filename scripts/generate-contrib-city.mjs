
import { readFile, writeFile, mkdir } from "node:fs/promises";

const INPUT = "data/github.json";
const OUTPUT = "assets/contrib-city.svg";

const GLYPHS = [".", ":", "+", "#", "@"];
const COLORS = [
  "#ebedf0",
  "#9be9a8",
  "#40c463",
  "#30a14e",
  "#216e39",
];

const WIDTH = 1600;
const HEIGHT = 675;

const GRID_X = 76;
const GRID_Y = 265;
const COL_GAP = 28;
const ROW_GAP = 34;

const COMMAND_START = 0;
const COMMAND_CHAR_DELAY = 0.035;

const GRID_START = 2.0;
const DAY_STAGGER = 0.002;
const SCRAMBLE_FRAMES = 7;
const SCRAMBLE_DELAY = 0.055;
const SCRAMBLE_DURATION = 0.075;

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function parseDate(date) {
  return new Date(`${date}T00:00:00Z`);
}

function calculateStreak(dates, counts) {
  if (!dates.length) return 0;

  const today = new Date().toISOString().slice(0, 10);
  let index = dates.length - 1;

  while (index >= 0 && dates[index] > today) index--;

  if (index >= 0 && counts[index] === 0) index--;

  let streak = 0;

  while (index >= 0 && counts[index] > 0) {
    streak++;
    index--;
  }

  return streak;
}

function findBestDay(dates, counts) {
  let bestIndex = -1;

  for (let i = 0; i < counts.length; i++) {
    if (bestIndex < 0 || counts[i] > counts[bestIndex]) {
      bestIndex = i;
    }
  }

  return {
    count: bestIndex < 0 ? 0 : counts[bestIndex],
    date: bestIndex < 0 ? "" : dates[bestIndex],
  };
}

function seededRandom(seed) {
  let value = seed >>> 0;

  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function animationBegin(seconds) {
  return `${seconds.toFixed(3)}s; replay.click+${seconds.toFixed(3)}s`;
}

function renderTypedText(text, x, y, className, start, charDelay) {
  return [...text]
    .map((character, index) => {
      const begin = start + index * charDelay;

      return `
        <tspan opacity="0">
          ${escapeXml(character)}
          <set attributeName="opacity"
            to="1"
            begin="${animationBegin(begin)}"
            fill="freeze"/>
          <set attributeName="opacity"
            to="0"
            begin="replay.click"/>
        </tspan>`;
    })
    .join("");
}

function renderCommand(username) {
  const command = `${username.toLowerCase()}@github ~ $ ./contributions.sh`;

  return `
    <text x="${GRID_X}" y="105" class="command">
      ${renderTypedText(
    command,
    GRID_X,
    105,
    "command",
    COMMAND_START,
    COMMAND_CHAR_DELAY
  )}
    </text>`;
}

function renderDay(day, index, column, row, random) {
  const x = GRID_X + column * COL_GAP;
  const y = GRID_Y + row * ROW_GAP;

  const finalGlyph = GLYPHS[day.level];
  const finalColor = COLORS[day.level];

  const dayStart = GRID_START + index * DAY_STAGGER;

  const scramble = Array.from(
    { length: SCRAMBLE_FRAMES },
    (_, frame) => {
      const glyph = GLYPHS[Math.floor(random() * GLYPHS.length)];
      const color = COLORS[Math.floor(random() * COLORS.length)];

      const begin =
        dayStart + frame * SCRAMBLE_DELAY;

      return `
        <text
          x="${x}"
          y="${y}"
          class="glyph"
          fill="${color}"
          opacity="0">
          ${glyph}
          <set
            attributeName="opacity"
            to="1"
            begin="${animationBegin(begin)}"
            dur="${SCRAMBLE_DURATION}s"
            fill="remove"/>
        </text>`;
    }
  ).join("");

  const settleAt =
    dayStart +
    SCRAMBLE_FRAMES * SCRAMBLE_DELAY +
    0.04;

  const final = `
    <text
      x="${x}"
      y="${y}"
      class="glyph"
      fill="${finalColor}"
      opacity="0">
      ${finalGlyph}
      <set
        attributeName="opacity"
        to="1"
        begin="${animationBegin(settleAt)}"
        fill="freeze"/>
      <set
        attributeName="opacity"
        to="0"
        begin="replay.click"/>
    </text>`;

  return `
    <g>
      <title>${escapeXml(day.date)}: ${day.count} contributions</title>
      ${scramble}
      ${final}
    </g>`;
}

function renderMonthLabels(dates, firstWeekday) {
  const labels = [];
  let previousMonth = -1;

  dates.forEach((date, index) => {
    const parsed = parseDate(date);
    const month = parsed.getUTCMonth();

    if (parsed.getUTCDate() !== 1 || month === previousMonth) {
      return;
    }

    const column = Math.floor((firstWeekday + index) / 7);
    const x = GRID_X + column * COL_GAP;

    labels.push(`
      <text x="${x}" y="218" class="month">
        ${parsed.toLocaleDateString("en-US", {
      month: "short",
      timeZone: "UTC",
    }).toUpperCase()}
      </text>`);

    previousMonth = month;
  });

  return labels.join("\n");
}

function buildSvg(data) {
  const {
    username,
    totalContributions,
    dailyCounts,
    levels,
    dates,
  } = data;

  if (
    !Array.isArray(dailyCounts) ||
    !Array.isArray(dates) ||
    typeof levels !== "string" ||
    dailyCounts.length !== dates.length ||
    dailyCounts.length !== levels.length ||
    dailyCounts.some(
      (count) => !Number.isInteger(count) || count < 0
    ) ||
    !/^[0-4]*$/.test(levels)
  ) {
    throw new Error("Invalid contribution data in data/github.json.");
  }

  const firstWeekday = dates.length
    ? parseDate(dates[0]).getUTCDay()
    : 0;

  const random = seededRandom(20261203);

  // Pad the partial first week so Sunday is always the first row.
  const days = Array(firstWeekday).fill(null);

  dates.forEach((date, index) => {
    days.push({
      date,
      count: dailyCounts[index],
      level: Number(levels[index]),
    });
  });

  const grid = days
    .map((day, index) => {
      if (!day) return "";

      const column = Math.floor(index / 7);
      const row = index % 7;

      return renderDay(day, index, column, row, random);
    })
    .join("\n");

  const best = findBestDay(dates, dailyCounts);
  const streak = calculateStreak(dates, dailyCounts);

  const command =
    `${username.toLowerCase()}@github ~ $ ./contributions.sh`;

  const lastDayStart =
    GRID_START + Math.max(0, days.length - 1) * DAY_STAGGER;

  const gridEnd =
    lastDayStart +
    SCRAMBLE_FRAMES * SCRAMBLE_DELAY +
    0.04;

  const summary =
    `${totalContributions.toLocaleString("en-US")} contributions` +
    `   ·   ${streak} day streak` +
    `   ·   best day ${best.count}`;

  const summaryStart = gridEnd + 0.25;
  const summaryDelay = 0.035;

  const bestDate = best.date
    ? parseDate(best.date).toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })
    : "—";

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
  width="${WIDTH}"
  height="${HEIGHT}"
  viewBox="0 0 ${WIDTH} ${HEIGHT}"
  role="img"
  aria-label="Animated terminal contribution graph for @${escapeXml(username)}">

  <title>@${escapeXml(username)} — In the terminal</title>

  <desc>
    The command types itself. Daily contribution characters scramble
    and settle into five glyphs and five GitHub contribution colors.
  </desc>

  <rect width="${WIDTH}" height="${HEIGHT}" rx="16" fill="#ffffff"/>

  <style>
    text {
      font-family:
        "SFMono-Regular",
        "Cascadia Code",
        "Roboto Mono",
        Consolas,
        monospace;
    }

    .command {
      fill: #242424;
      font-size: 20px;
      font-weight: 500;
    }

    .glyph {
      font-size: 22px;
      font-weight: 650;
      text-anchor: middle;
      dominant-baseline: middle;
    }

    .month {
      fill: #929292;
      font-size: 11px;
      letter-spacing: 1px;
    }

    .summary {
      fill: #239b50;
      font-size: 19px;
      font-weight: 500;
    }

    .meta {
      fill: #888888;
      font-size: 11px;
      letter-spacing: 0.5px;
    }
    .legend {
      fill: #777777;
      font-size: 12px;
      font-weight: 500;
    }

    .replay {
      fill: #666666;
      font-size: 11px;
      cursor: pointer;
    }
  </style>

  <!-- Typed command -->
  ${renderCommand(username)}

  <!-- Month labels -->
  ${renderMonthLabels(dates, firstWeekday)}

  <!-- Animated daily contribution glyphs -->
  ${grid}

  <!-- Typed summary -->
  <text x="${GRID_X}" y="565" class="summary">
    ${renderTypedText(
    summary,
    GRID_X,
    565,
    "summary",
    summaryStart,
    summaryDelay
  )}
  </text>

  <!-- Best day and source -->
  <text x="${GRID_X}" y="610" class="meta">
    BEST DAY: ${best.count} · ${escapeXml(bestDate)}
    / DATA: GITHUB GRAPHQL
  </text>

  <!-- Contribution glyph legend -->
  <text x="${GRID_X}" y="610" class="meta">
    EACH CHARACTER = ONE DAY
  </text>

  <text x="${GRID_X}" y="635" class="legend">. NONE</text>
  <text x="${GRID_X + 150}" y="635" class="legend">: LOW</text>
  <text x="${GRID_X + 285}" y="635" class="legend">+ MODERATE</text>
  <text x="${GRID_X + 500}" y="635" class="legend"># HIGH</text>
  <text x="${GRID_X + 635}" y="635" class="legend">@ VERY HIGH</text>

  <!-- Replay restarts every SMIL animation through replay.click -->
  <g id="replay" role="button" tabindex="0">
    <rect
      x="${WIDTH - 100}"
      y="620"
      width="82"
      height="24"
      rx="6"
      fill="#ffffff"
      stroke="#e5e5e5"/>
    <text
      x="${WIDTH - 59}"
      y="636"
      text-anchor="middle"
      class="replay">↻ REPLAY</text>
  </g>

</svg>`;
}

async function main() {
  const data = JSON.parse(await readFile(INPUT, "utf8"));
  const svg = buildSvg(data);

  await mkdir("assets", { recursive: true });
  await writeFile(OUTPUT, svg, "utf8");

  console.log(`Generated: ${OUTPUT}`);
  console.log(`User: ${data.username}`);
  console.log(`Total contributions: ${data.totalContributions}`);
  console.log(`Days: ${data.dailyCounts.length}`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
