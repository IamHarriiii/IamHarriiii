
import { readFile, writeFile, mkdir } from "node:fs/promises";

const INPUT = "data/github.json";
const OUTPUT_DIR = "assets";

const BG = "#0d1117";
const BORDER = "#30363d";
const TEXT = "#c9d1d9";
const MUTED = "#8b949e";
const TEAL = "#64ffda";
const FOOTNOTE = "#a3abb6";

function escapeXml(value) {
    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&apos;");
}

function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
}

function cardStart(width, height, title) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
  width="${width}" height="${height}"
  viewBox="0 0 ${width} ${height}">

  <rect width="100%" height="100%" rx="12"
    fill="${BG}" stroke="${BORDER}"/>

  <style>
    text {
      font-family: -apple-system, BlinkMacSystemFont,
      'Segoe UI', sans-serif;
    }

    .title {
      fill: ${TEAL};
      font-size: 17px;
      font-weight: 600;
    }

    .label {
      fill: ${MUTED};
      font-size: 12px;
    }

    .value {
      fill: ${TEXT};
      font-size: 23px;
      font-weight: 600;
    }

    .footnote {
      fill: ${FOOTNOTE};
      font-size: 11.5px;
      font-weight: 500;
      letter-spacing: 0.12px;
    }
  </style>

  <text x="28" y="36" class="title">${escapeXml(title)}</text>`;
}

function generateStats(stats) {
    const metrics = [
        ["CALENDAR TOTAL", stats.totalContributions],
        ["COMMITS", stats.commits],
        ["PULL REQUESTS", stats.pullRequests],
        ["ISSUES", stats.issues],
        ["CODE REVIEWS", stats.reviews],
        ["PUBLIC REPOS", stats.publicRepositories],
        ["REPO STARS", stats.stars],
        ["REPO FORKS", stats.forks],
    ];

    const positions = [
        [28, 100],
        [225, 100],
        [422, 100],
        [619, 100],
        [28, 190],
        [225, 190],
        [422, 190],
        [619, 190],
    ];

    const content = metrics.map(([label, value], i) => {
        const [x, y] = positions[i];

        return `
      <text x="${x}" y="${y}" class="label">
        ${escapeXml(label)}
      </text>

      <text x="${x}" y="${y + 35}" class="value">
        ${formatNumber(value)}
      </text>`;
    }).join("");

    const processed = stats.repositoriesProcessed ?? 0;
    const available = stats.publicRepositories ?? 0;

    const footer =
        `CONTRIBUTION CALENDAR TOTAL · REPO METRICS: ${formatNumber(processed)} OF ${formatNumber(available)} PUBLIC NON-FORK REPOS`;

    return `${cardStart(820, 278, "$ git log --stat")}

    ${content}

    <text x="28" y="260" class="footnote">
      ${escapeXml(footer)}
    </text>

  </svg>`;
}

function generateLanguages(languages, stats) {
    const sorted = [...languages]
        .filter((language) => language.bytes > 0)
        .sort((a, b) => b.bytes - a.bytes);

    const total = sorted.reduce(
        (sum, language) => sum + language.bytes,
        0
    );

    // Display the top seven languages and group the remainder as OTHER.
    const top = sorted.slice(0, 7);
    const remaining = sorted.slice(7);

    const displayed = [...top];

    if (remaining.length > 0) {
        displayed.push({
            name: "Other",
            bytes: remaining.reduce(
                (sum, language) => sum + language.bytes,
                0
            ),
            color: MUTED,
        });
    }

    const barX = 28;
    const barY = 72;
    const barWidth = 764;
    const barHeight = 12;

    let offset = 0;

    const segments = displayed.map((language) => {
        const width = total
            ? (language.bytes / total) * barWidth
            : 0;

        const segment = `
      <rect
        x="${barX + offset}"
        y="${barY}"
        width="${width}"
        height="${barHeight}"
        fill="${language.color || TEAL}"
      />`;

        offset += width;

        return segment;
    }).join("");

    const rows = displayed.map((language, index) => {
        const column = index < 4 ? 0 : 1;
        const row = index % 4;

        const x = column === 0 ? 28 : 425;
        const y = 125 + row * 36;

        const percentage = total
            ? (language.bytes / total * 100).toFixed(1)
            : "0.0";

        return `
      <circle
        cx="${x + 5}"
        cy="${y - 4}"
        r="5"
        fill="${language.color || TEAL}"
      />

      <text x="${x + 20}" y="${y}" class="label">
        ${escapeXml(language.name)}
      </text>

      <text
        x="${x + 350}"
        y="${y}"
        class="label"
        text-anchor="end"
      >${percentage}%</text>`;
    }).join("");

    const processed = stats.repositoriesProcessed ?? 0;
    const available = stats.publicRepositories ?? 0;

    const footer =
        `TOP LANGUAGES + OTHER · CODE BYTES FROM ${formatNumber(processed)} OF ${formatNumber(available)} PUBLIC REPOS`;

    return `${cardStart(820, 302, "$ pip list --languages")}

    <defs>
      <clipPath id="barClip">
        <rect
          x="${barX}"
          y="${barY}"
          width="${barWidth}"
          height="${barHeight}"
          rx="6"
        />
      </clipPath>
    </defs>

    <g clip-path="url(#barClip)">
      ${segments}
    </g>

    ${rows}

    <text x="28" y="284" class="footnote">
      ${escapeXml(footer)}
    </text>

  </svg>`;
}

async function main() {
    const data = JSON.parse(
        await readFile(INPUT, "utf8")
    );

    if (!data.stats || !Array.isArray(data.stats.languages)) {
        throw new Error(
            "Missing statistics. Run fetch-github.mjs first."
        );
    }

    await mkdir(OUTPUT_DIR, { recursive: true });

    await writeFile(
        `${OUTPUT_DIR}/github-stats.svg`,
        generateStats(data.stats),
        "utf8"
    );

    await writeFile(
        `${OUTPUT_DIR}/top-languages.svg`,
        generateLanguages(data.stats.languages, data.stats),
        "utf8"
    );

    console.log("Generated GitHub statistics SVGs.");
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
