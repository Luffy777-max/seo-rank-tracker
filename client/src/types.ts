export interface Usage {
    used: number;
    // null means the plan has no daily limit
    limit: number | null;
    remaining: number | null;
    resetsAt: string;
}

export interface User {
    _id: string;
    name: string;
    email: string;
    plan: string;
    usage?: Usage;
}

export type AnalysisStatus = "pending" | "processing" | "completed" | "failed";

export interface CategoryScores {
    seo: number;
    performance: number;
    accessibility: number;
    bestPractices: number;
}

export interface AnalysisSummary {
    _id: string;
    url: string;
    overallScore: number;
    status: AnalysisStatus;
    error?: string;
    createdAt: string;
    categories?: CategoryScores;
}

export interface AnalysisStats {
    total: number;
    completed: number;
    averageScore: number | null;
}

export interface MetaTags {
    title: string;
    description: string;
    canonical: string;
    robots: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    twitterCard: string;
    viewport: string;
    charset: string;
}

export interface Issue {
    severity: string;
    category: string;
    message: string;
    recommendation: string;
}

export interface Headings {
    h1: number;
    h2: number;
    h3: number;
    h4: number;
    h5: number;
    h6: number;
    h1Texts: string[];
}

export interface AnalysisData extends AnalysisSummary {
    loadTime: number;
    pageSize: number;
    wordCount: number;
    metadata?: Partial<MetaTags>;
    metaData?: Partial<MetaTags>;
    headings?: Headings;
    links?: { internal: number; external: number; total: number };
    images?: { total: number; missingAlt: number; withAlt: number };
    keywords?: { word: string; count: number; density: number }[];
    issues?: Issue[];
}

export type TrackingStatus = "pending" | "checking" | "completed" | "failed";

export interface Competitor {
    position: number;
    url: string;
    domain: string;
    title: string;
    snippet: string;
}

export interface RankHistoryEntry {
    date: string;
    position: number | null;
    page: number | null;
    title: string;
    snippet: string;
}

export interface KeywordItem {
    _id: string;
    keyword: string;
    url: string;
    domain: string;
    currentPosition: number | null;
    currentPage: number | null;
    bestPosition: number | null;
    positionChange: number;
    active: boolean;
    lastChecked: string | null;
    status: TrackingStatus;
    error?: string;
    createdAt: string;
    competitors: Competitor[];
}

export interface TrackingData extends KeywordItem {
    rankHistory: RankHistoryEntry[];
}
