import { Globe } from "lucide-react";
import { GitHubMark, LinkedInMark, REPO, type ProfileLink } from "./author";

/** People whose pull requests are part of the site, shown on the About page (/about#contributors). */
export type Contribution = { pr: number; title: string; detail: string };
export type Contributor = {
  name: string;
  /** GitHub login, for the handle and the "every pull request" search. */
  github: string;
  /** GitHub avatar, addressed by account id so a username change doesn't break it. */
  avatar: string;
  role: string;
  /** One more line under the role, such as what they study or where they work. */
  detail?: string;
  /** Month of the first pull request. */
  since: string;
  bio: string;
  links: ProfileLink[];
  /** Merged pull requests worth calling out, newest first. The GitHub search lists the rest. */
  contributions: Contribution[];
};

export const pullRequestUrl = (pr: number) => `${REPO.url}/pull/${pr}`;
export const pullRequestsBy = (login: string) => `${REPO.url}/pulls?q=${encodeURIComponent(`is:pr author:${login}`)}`;

export const CONTRIBUTORS: Contributor[] = [
  {
    name: "Sophia Yeung",
    github: "y-sophiay",
    avatar: "https://avatars.githubusercontent.com/u/286682510?s=256&v=4",
    role: "Business analyst",
    detail: "Studying a Master of Computer Science (Data Science & AI) at the University of Sydney",
    since: "October 2026",
    bio: "Most of Sophia's work so far is on the Quick Sort page. She is now building the tools that let an AI model run the algorithms and read their counters.",
    links: [
      { label: "Portfolio", href: "https://sophia-portfolio-lovat.vercel.app/", display: "sophia-portfolio-lovat.vercel.app", Icon: Globe },
      { label: "LinkedIn", href: "https://www.linkedin.com/in/ysophia", display: "in/ysophia", Icon: LinkedInMark },
      { label: "GitHub", href: "https://github.com/y-sophiay", display: "y-sophiay", Icon: GitHubMark },
    ],
    contributions: [
      {
        pr: 24,
        title: "Counters table for the AI tools",
        detail: "Says what each sorting counter measures, so a model only compares counts that mean the same thing.",
      },
      {
        pr: 23,
        title: "A local AI chat",
        detail: "Ask a question in the terminal and a model running on your own computer (Ollama) answers it.",
      },
      {
        pr: 8,
        title: "Accurate swap counts in Quick Sort",
        detail: "A pivot that is already in place no longer counts as a swap.",
      },
      {
        pr: 6,
        title: "Big O growth chart",
        detail: "How Quick Sort's comparisons and swaps grow with input size, one line per kind of input.",
      },
      {
        pr: 5,
        title: "Clearer pointers and a colour legend",
        detail: "Quick Sort's pointer labels, colours and variables are easier to read.",
      },
      {
        pr: 4,
        title: "Python tab in the code panel",
        detail: "Read Quick Sort in Python, line for line with the TypeScript.",
      },
    ],
  },
];
