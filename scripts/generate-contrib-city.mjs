
import { writeFileSync, mkdirSync } from "node:fs";
import { execSync } from "node:child_process";

const USER = process.env.GH_USER || "IamHarriiii";
const OUTPUT = "assets/contrib-city.svg";

const GRAPHQL_QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            weekday
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const LEVELS = {
  NONE: 0,
  FIRST_QUARTILE: 1,
  SECOND_QUARTILE: 2,
  THIRD_QUARTILE: 3,
  FOURTH_QUARTILE: 4,
};

const PALETTE = [
  "#17212b",
  "#164b4a",
  "#1c6a66",
  "#26948a",
  "#52c7b4",
];

const ACCENT = "#64ffda";
const BACKGROUND = "#0b1118";
const MUTED = "#82919f";
const GRID = "#1b2934";

const CELL_X = 17;
const CELL_Y = 8.5;

const FOOT_WIDTH = 13;
const FOOT_DEPTH = 7;

const ORIGIN_X = 140;
const ORIGIN_Y = 145;

const ROWS = 7;

// --------------------------------------------------
// Utilities
// --------------------------------------------------

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function formatDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function shortDate(date) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

function shade(hex, amount, target = 0) {
  const number = parseInt(hex.slice(1), 16);

  const channels = [
    (number >> 16) & 255,
    (number >> 8) & 255,
    number & 255,
  ];

  const mixed = channels.map((channel) =>
    Math.round(channel + (target - channel) * amount)
  );

  return (
    "#" +
    mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("")
  );
}

function polygon(points, fill, extra = "") {
  const coordinates = points
    .map((point) => `${point.x.toFixed(1)},${point.y.toFixed(1)}`)
    .join(" ");

  return `<polygon points="${coordinates}" fill="${fill}" ${extra}/>`;
}

function diamond(cx, cy) {
  return [
    { x: cx, y: cy - FOOT_DEPTH / 2 },
    { x: cx + FOOT_WIDTH / 2, y: cy },
    { x: cx, y: cy + FOOT_DEPTH / 2 },
    { x: cx - FOOT_WIDTH / 2, y: cy },
  ];
}

function contributionHeight(count, maximum) {
  if (count <= 0) return 0;

  const normalized = Math.log1p(count) / Math.log1p(maximum || 1);

  return 6 + normalized * 38;
}

function levelForCount(count) {
  if (count === 0) return 0;
  if (count < 3) return 1;
  if (count < 7) return 2;
  if (count < 14) return 3;
  return 4;
}

// --------------------------------------------------
// Mock data
// --------------------------------------------------

function seededRandom(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;

    let value = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;

    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function loadMockData() {
  const random = seededRandom(2026);

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - 370);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());

  const weeks = [];

  for (let col = 0; col < 53; col++) {
    const week = [];

    for (let row = 0; row < ROWS; row++) {
      const date = new Date(start);
      date.setUTCDate(start.getUTCDate() + col * 7 + row);

      const active = random() > 0.31;
      const count = active
        ? Math.floor(Math.pow(random(), 1.65) * 28) + 1
        : 0;

      week.push({
        date: date.toISOString().slice(0, 10),
        weekday: row,
        count,
        level: levelForCount(count),
      });
    }

    weeks.push(week);
  }

  const days = weeks.flat();

  return {
    weeks,
    days,
    total: days.reduce((sum, day) => sum + day.count, 0),
  };
}

// --------------------------------------------------
// GitHub contribution data
// --------------------------------------------------

async function loadGitHubData() {
  let token = process.env.GH_PAT || process.env.GITHUB_TOKEN;

  if (!token) {
    try {
      token = execSync("gh auth token", {
        stdio: ["ignore", "pipe", "ignore"],
      })
        .toString()
        .trim();
    } catch {
      // Continue to the error below.
    }
  }

  if (!token) {
    throw new Error(
      "No GitHub token found. Set GH_PAT, GITHUB_TOKEN, or authenticate using gh CLI."
    );
  }

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: GRAPHQL_QUERY,
      variables: { login: USER },
    }),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(
      `GitHub API error (${response.status}): ${JSON.stringify(payload)}`
    );
  }

  if (payload.errors?.length) {
    throw new Error(
      `GitHub GraphQL error: ${JSON.stringify(payload.errors)}`
    );
  }

  const calendar =
    payload.data?.user?.contributionsCollection?.contributionCalendar;

  if (!calendar) {
    throw new Error(`Could not find contribution calendar for ${USER}`);
  }

  const weeks = calendar.weeks.map((week) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      weekday: day.weekday,
      count: day.contributionCount,
      level: LEVELS[day.contributionLevel] ?? 0,
    }))
  );

  return {
    weeks,
    days: weeks.flat(),
    total: calendar.totalContributions,
  };
}

// --------------------------------------------------
// Contribution metrics
// --------------------------------------------------

function calculateStreak(days) {
  const today = new Date().toISOString().slice(0, 10);

  let index = days.length - 1;

  while (index >= 0 && days[index].date > today) {
    index--;
  }

  if (index >= 0 && days[index].count === 0) {
    index--;
  }

  let streak = 0;

  while (index >= 0 && days[index].count > 0) {
    streak++;
    index--;
  }

  return streak;
}

function getBestDay(days) {
  return days.reduce(
    (best, day) => (day.count > best.count ? day : best),
    { count: 0, date: "" }
  );
}

// --------------------------------------------------
// Isometric building renderer
// --------------------------------------------------

function renderWindows(topA, topB, height, color) {
  if (height < 15) return "";

  const windowRows = height > 31 ? [0.2, 0.52, 0.78] : [0.3, 0.68];

  function point(u, v) {
    return {
      x: topA.x + (topB.x - topA.x) * u,
      y: topA.y + (topB.y - topA.y) * u + height * v,
    };
  }

  return windowRows
    .map((v) => {
      const windowPoints = [
        point(0.25, v),
        point(0.66, v),
        point(0.66, v + 0.1),
        point(0.25, v + 0.1),
      ];

      return polygon(
        windowPoints,
        color,
        'opacity="0.78"'
      );
    })
    .join("");
}

function renderBuilding(day, col, row, maximum) {
  const cx = ORIGIN_X + col * CELL_X - row * CELL_X;
  const cy = ORIGIN_Y + col * CELL_Y + row * CELL_Y;

  const base = diamond(cx, cy);

  const title = `${day.date}: ${day.count} contributions`;

  let result = `<g><title>${escapeXml(title)}</title>`;

  // Ground tile
  result += polygon(
    base,
    "#111c26",
    `stroke="${GRID}" stroke-width="0.55"`
  );

  if (day.count === 0) {
    result += "</g>";
    return result;
  }

  const height = contributionHeight(day.count, maximum);
  const color = PALETTE[Math.max(1, Math.min(4, day.level))];

  // Top face
  const top = base.map((point) => ({
    x: point.x,
    y: point.y - height,
  }));

  const [topA, topB, topC, topD] = top;
  const [baseA, baseB, baseC, baseD] = base;

  // Left-facing wall
  result += polygon(
    [topA, topD, baseD, baseA],
    shade(color, 0.52)
  );

  // Right-facing wall
  result += polygon(
    [topA, topB, baseB, baseA],
    shade(color, 0.34)
  );

  // Roof
  result += polygon(
    top,
    shade(color, 0.18),
    `stroke="${shade(color, 0.35, 255)}" stroke-width="0.35"`
  );

  // Illuminated windows
  result += renderWindows(
    topA,
    topB,
    height,
    ACCENT
  );

  // Roof accent for stronger contribution days
  if (day.level >= 3) {
    result += `<circle cx="${topA.x}" cy="${topA.y}" r="1.3" fill="${ACCENT}" opacity="0.9"/>`;
  }

  result += "</g>";

  return result;
}

// --------------------------------------------------
// Month labels
// --------------------------------------------------

function renderMonthLabels(days, width) {
  const labels = [];
  const seen = new Set();

  for (let col = 0; col < days.length; col++) {
    const firstDay = days[col].find((day) => {
      const date = new Date(`${day.date}T00:00:00Z`);
      return date.getUTCDate() === 1;
    });

    if (!firstDay) continue;

    const month = new Date(`${firstDay.date}T00:00:00Z`)
      .toLocaleDateString("en-US", {
        month: "short",
        timeZone: "UTC",
      })
      .toUpperCase();

    if (seen.has(month)) continue;
    seen.add(month);

    const x =
      42 + (col / Math.max(1, days.length - 1)) * (width - 84);

    labels.push(
      `<text x="${x.toFixed(1)}" y="91" class="month">${month}</text>`
    );
  }

  return labels.join("");
}

// --------------------------------------------------
// Main SVG generation
// --------------------------------------------------

function generateSvg(data) {
  const { weeks, days, total } = data;

  const columns = weeks.length;
  const maximum = Math.max(1, ...days.map((day) => day.count));

  const streak = calculateStreak(days);
  const best = getBestDay(days);

  const width =
    ORIGIN_X +
    (columns - 1) * CELL_X +
    ROWS * CELL_X +
    90;

  const bottom =
    ORIGIN_Y +
    (columns + ROWS - 2) * CELL_Y +
    FOOT_DEPTH +
    20;

  const height = bottom + 85;

  // Painter's order: farthest cells first, nearest cells last.
  const ordered = [];

  for (let col = 0; col < columns; col++) {
    for (let row = 0; row < ROWS; row++) {
      const day = weeks[col].find((item) => item.weekday === row);

      if (day) {
        ordered.push({ day, col, row });
      }
    }
  }

  ordered.sort((a, b) => {
    const depthA = a.col + a.row;
    const depthB = b.col + b.row;

    return depthA - depthB || a.col - b.col;
  });

  const buildings = ordered
    .map(({ day, col, row }) =>
      renderBuilding(day, col, row, maximum)
    )
    .join("\n");

  const monthLabels = renderMonthLabels(weeks, width);

  const legendY = height - 36;
  const legendX = width - 245;

  const legend = PALETTE.map(
    (color, index) =>
      `<rect x="${legendX + index * 25}" y="${legendY - 9}" width="15" height="9" rx="1.5" fill="${color}"/>`
  ).join("");

  const bestLabel = best.date
    ? `${best.count} · ${shortDate(best.date)}`
    : "No contributions yet";

  const generated = new Date().toISOString().slice(0, 10);

  return `
<svg xmlns="http://www.w3.org/2000/svg"
     width="${width}"
     height="${height}"
     viewBox="0 0 ${width} ${height}"
     role="img"
     aria-label="Isometric GitHub contribution city for ${escapeXml(USER)}">

  <title>${escapeXml(USER)} — GitHub Contribution City</title>

  <defs>
    <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0b1118"/>
      <stop offset="100%" stop-color="#101b25"/>
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" rx="12" fill="url(#background)"/>

  <style>
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
    }

    .heading {
      fill: ${ACCENT};
      font-size: 15px;
      font-weight: 700;
      letter-spacing: 1.1px;
    }

    .subheading {
      fill: ${MUTED};
      font-size: 10px;
      letter-spacing: 0.7px;
    }

    .metric {
      fill: #e6edf3;
      font-size: 12px;
      font-weight: 600;
    }

    .metric-label {
      fill: ${MUTED};
      font-size: 9px;
      letter-spacing: 0.6px;
    }

    .month {
      fill: #718494;
      font-size: 8px;
      letter-spacing: 0.8px;
    }

    .footer {
      fill: #657786;
      font-size: 8px;
      letter-spacing: 0.6px;
    }
  </style>

  <!-- Header -->
  <text x="38" y="37" class="heading">
    CONTRIBUTION DISTRICT
  </text>

  <text x="38" y="57" class="subheading">
    ${escapeXml(USER.toUpperCase())} / LAST 12 MONTHS
  </text>

  <text x="${width - 38}" y="35" text-anchor="end" class="metric">
    ${total.toLocaleString("en-US")}
  </text>

  <text x="${width - 38}" y="51" text-anchor="end" class="metric-label">
    TOTAL CONTRIBUTIONS
  </text>

  <text x="${width - 38}" y="73" text-anchor="end" class="subheading">
    ${streak} DAY STREAK
  </text>

  <text x="38" y="78" class="subheading">
    PEAK ACTIVITY: ${escapeXml(bestLabel)}
  </text>

  <!-- Month markers -->
  ${monthLabels}

  <!-- Isometric city -->
  ${buildings}

  <!-- Legend -->
  <text x="${legendX - 38}" y="${legendY - 1}" class="footer">
    LESS
  </text>

  ${legend}

  <text x="${legendX + 140}" y="${legendY - 1}" class="footer">
    MORE
  </text>

  <!-- Footer -->
  <text x="38" y="${height - 15}" class="footer">
    GENERATED ${generated} · SOURCE: GITHUB CONTRIBUTION GRAPHQL API
  </text>

</svg>
`;
}

// --------------------------------------------------
// Execute
// --------------------------------------------------

const data = process.argv.includes("--mock")
  ? loadMockData()
  : await loadGitHubData();

const svg = generateSvg(data);

mkdirSync("assets", { recursive: true });

writeFileSync(OUTPUT, svg, "utf8");

const best = getBestDay(data.days);

console.log(`Generated: ${OUTPUT}`);
console.log(`User: ${USER}`);
console.log(`Total contributions: ${data.total}`);
console.log(`Current streak: ${calculateStreak(data.days)} days`);
console.log(`Best day: ${best.count} on ${best.date}`);
