export type EvidencePassage = {
    title: string;
    publisher: string;
    url: string;
    reviewedAt: Date;
    content: string;
};
export declare function retrieveEvidence(query: string): Promise<EvidencePassage[]>;
