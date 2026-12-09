/* eslint-disable react-refresh/only-export-components -- data module: exports copy and icons, not components */
import type { ReactNode } from "react";
import {
    BarChart3Icon,
    EyeIcon,
    FileSearchIcon,
    GlobeIcon,
    ShieldIcon,
    TargetIcon,
    TrendingUpIcon,
    ZapIcon,
} from "lucide-react";

const REPO_URL = "https://github.com/Luffy777-max/seo-rank-tracker";

export interface HomeFeature {
    icon: ReactNode;
    title: string;
    desc: string;
    /** Short label shown above the title */
    tag: string;
}

export const homeFeaturesData: HomeFeature[] = [
    {
        icon: <BarChart3Icon size={26} />,
        tag: "On-page",
        title: "SEO score",
        desc: "Titles, meta descriptions, headings, links and images are scored from the page we actually loaded.",
    },
    {
        icon: <ZapIcon size={26} />,
        tag: "Speed",
        title: "Load time & weight",
        desc: "See how long the page took to render and how much HTML, CSS and media it pulled in.",
    },
    {
        icon: <ShieldIcon size={26} />,
        tag: "Technical",
        title: "Best practices",
        desc: "Missing canonicals, broken meta tags and thin content are called out with a fix for each one.",
    },
    {
        icon: <EyeIcon size={26} />,
        tag: "Accessibility",
        title: "Accessible markup",
        desc: "Images without alt text, heading structure and other readability signals are checked page by page.",
    },
    {
        icon: <TargetIcon size={26} />,
        tag: "Content",
        title: "Keyword density",
        desc: "The words the page leans on, how often they appear and whether the density looks natural.",
    },
    {
        icon: <TrendingUpIcon size={26} />,
        tag: "Tracking",
        title: "Google positions",
        desc: "Track where your domain ranks for a keyword, with daily history and the pages outranking you.",
    },
];

export interface HomeStep {
    num: string;
    icon: ReactNode;
    title: string;
    desc: string;
}

export const homeHowItWorksData: HomeStep[] = [
    {
        num: "01",
        icon: <GlobeIcon size={24} />,
        title: "Drop in a URL",
        desc: "Any public page. We validate it first so private addresses never reach the browser.",
    },
    {
        num: "02",
        icon: <FileSearchIcon size={24} />,
        title: "We load the page",
        desc: "A cloud browser renders it like a visitor would, then extracts the markup and content.",
    },
    {
        num: "03",
        icon: <BarChart3Icon size={24} />,
        title: "Read the report",
        desc: "Scores, prioritised issues and a concrete recommendation for every problem found.",
    },
];

export interface FooterLink {
    label: string;
    href: string;
}

export interface FooterSection {
    title: string;
    links: FooterLink[];
}

export const homefooterLinks: FooterSection[] = [
    {
        title: "Product",
        links: [
            { label: "Features", href: "#features" },
            { label: "How it works", href: "#how-it-works" },
            { label: "Pricing", href: "#pricing" },
        ],
    },
    {
        title: "Resources",
        links: [
            { label: "Documentation", href: `${REPO_URL}#readme` },
            { label: "API reference", href: `${REPO_URL}#api` },
            { label: "Report an issue", href: `${REPO_URL}/issues` },
        ],
    },
    {
        title: "Project",
        links: [
            { label: "Source code", href: REPO_URL },
            { label: "Releases", href: `${REPO_URL}/releases` },
            { label: "License", href: `${REPO_URL}/blob/main/client/LICENSE.md` },
        ],
    },
];

export const REPOSITORY_URL = REPO_URL;
