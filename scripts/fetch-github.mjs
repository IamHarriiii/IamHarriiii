
import { mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";

const USER = process.env.GH_USER || "IamHarriiii";
const OUTPUT = "data/github.json";

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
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

    repositories(
      first: 100
      ownerAffiliations: OWNER
      privacy: PUBLIC
      isFork: false
    ) {
      totalCount
      nodes {
        stargazerCount
        forkCount
        languages(first: 20) {
          edges {
            size
            node {
              name
              color
            }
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

    const user = payload.data?.user;

    if (!user) {
        throw new Error(`GitHub user @${USER} was not found.`);
    }

    const contributions = user.contributionsCollection;
    const calendar = contributions?.contributionCalendar;
    const repositoryConnection = user.repositories;
    const repositories = repositoryConnection?.nodes;

    if (!calendar) {
        throw new Error(`No contribution calendar found for @${USER}`);
    }

    if (!Array.isArray(repositories)) {
        throw new Error("GitHub did not return repository data.");
    }

    // Process contribution calendar.
    const days = calendar.weeks.flatMap((week) =>
        week.contributionDays.map((day) => ({
            date: day.date,
            count: day.contributionCount,
            level: LEVEL_MAP[day.contributionLevel] ?? 0,
        }))
    );

    // Aggregate repository statistics and language usage.
    const languageMap = {};

    let totalStars = 0;
    let totalForks = 0;

    for (const repo of repositories) {
        totalStars += repo.stargazerCount ?? 0;
        totalForks += repo.forkCount ?? 0;

        for (const edge of repo.languages?.edges ?? []) {
            const name = edge.node.name;

            if (!languageMap[name]) {
                languageMap[name] = {
                    bytes: 0,
                    color: edge.node.color,
                };
            }

            languageMap[name].bytes += edge.size;
        }
    }

    const languageStats = Object.entries(languageMap)
        .map(([name, details]) => ({
            name,
            bytes: details.bytes,
            color: details.color,
        }))
        .sort((a, b) => b.bytes - a.bytes);

    const totalLanguageBytes = languageStats.reduce(
        (sum, language) => sum + language.bytes,
        0
    );

    // Build final JSON data.
    const data = {
        username: USER,

        // Existing contribution-city data.
        startDate: days[0]?.date ?? null,
        totalContributions: calendar.totalContributions,
        dailyCounts: days.map((day) => day.count),
        levels: days.map((day) => day.level).join(""),
        dates: days.map((day) => day.date),

        // Additional GitHub statistics.
        stats: {
            contributionPeriod: "GitHub contribution calendar period",

            repositoryScope:
                "First 100 public, non-fork owned repositories",

            languageBasis: "GitHub-reported language bytes",

            totalContributions: calendar.totalContributions,
            commits: contributions.totalCommitContributions,
            pullRequests: contributions.totalPullRequestContributions,
            issues: contributions.totalIssueContributions,
            reviews: contributions.totalPullRequestReviewContributions,

            publicRepositories: repositoryConnection.totalCount,
            repositoriesProcessed: repositories.length,

            stars: totalStars,
            forks: totalForks,

            totalLanguageBytes,
            languages: languageStats,
        },

        updatedAt: new Date().toISOString(),
    };

    // Validate contribution arrays.
    if (
        data.dailyCounts.length !== data.levels.length ||
        data.dailyCounts.length !== data.dates.length
    ) {
        throw new Error("Contribution arrays have inconsistent lengths.");
    }

    // Save generated data.
    await mkdir("data", { recursive: true });

    await writeFile(
        OUTPUT,
        JSON.stringify(data, null, 2) + "\n",
        "utf8"
    );

    console.log(`Fetched ${days.length} days for @${USER}`);
    console.log(`Calendar contributions: ${data.stats.totalContributions}`);
    console.log(`Commits: ${data.stats.commits}`);
    console.log(`Pull requests: ${data.stats.pullRequests}`);
    console.log(`Issues: ${data.stats.issues}`);
    console.log(`Reviews: ${data.stats.reviews}`);
    console.log(`Public repositories: ${data.stats.publicRepositories}`);
    console.log(`Repositories processed: ${data.stats.repositoriesProcessed}`);
    console.log(`Repository stars: ${data.stats.stars}`);
    console.log(`Repository forks: ${data.stats.forks}`);
    console.log(`Language bytes: ${data.stats.totalLanguageBytes}`);
    console.log(`Languages detected: ${data.stats.languages.length}`);
    console.log(`Saved: ${OUTPUT}`);
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
