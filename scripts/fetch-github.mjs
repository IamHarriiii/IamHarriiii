
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const USER = process.env.GH_USER || "IamHarriiii";
const OUTPUT = "data/github.json";

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            contributionLevel
          }
        }
      }
    }
  }
}
`;

const LEVEL_MAP = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
};

function getToken() {
    const token = process.env.GH_PAT || process.env.GITHUB_TOKEN;
    if (token) return token;

    try {
        return execFileSync("gh", ["auth", "token"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
        }).trim();
    } catch {
        throw new Error(
            "No GitHub token found. Set GITHUB_TOKEN/GH_PAT or run gh auth login."
        );
    }
}

async function main() {
    const response = await fetch("https://api.github.com/graphql", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
            "User-Agent": "github-contribution-terminal",
        },
        body: JSON.stringify({
            query: QUERY,
            variables: { login: USER },
        }),
    });

    const payload = await response.json();

    if (!response.ok || payload.errors?.length) {
        throw new Error(
            `GitHub GraphQL request failed: ${JSON.stringify(
                payload.errors || payload
            )}`
        );
    }

    const calendar =
        payload.data?.user?.contributionsCollection?.contributionCalendar;

    if (!calendar) {
        throw new Error(`No contribution calendar found for @${USER}`);
    }

    const days = calendar.weeks.flatMap((week) =>
        week.contributionDays.map((day) => ({
            date: day.date,
            count: day.contributionCount,
            level: LEVEL_MAP[day.contributionLevel] ?? 0,
        }))
    );

    const data = {
        username: USER,
        startDate: days[0]?.date ?? null,
        totalContributions: calendar.totalContributions,
        dailyCounts: days.map((day) => day.count),
        levels: days.map((day) => day.level).join(""),
        dates: days.map((day) => day.date),
        updatedAt: new Date().toISOString(),
    };

    if (
        data.dailyCounts.length !== data.levels.length ||
        data.dailyCounts.length !== data.dates.length
    ) {
        throw new Error("Contribution arrays have inconsistent lengths.");
    }

    await mkdir("data", { recursive: true });
    await writeFile(OUTPUT, JSON.stringify(data, null, 2) + "\n", "utf8");

    console.log(`Fetched ${days.length} days for @${USER}`);
    console.log(`Total contributions: ${data.totalContributions}`);
    console.log(`Saved: ${OUTPUT}`);
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
