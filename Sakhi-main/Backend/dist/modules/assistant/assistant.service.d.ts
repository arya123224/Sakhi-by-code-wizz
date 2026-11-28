export type ChatTurn = {
    role: 'user' | 'assistant';
    content: string;
};
export declare function generateSiaReply(userId: string, message: string, history: ChatTurn[], options: {
    mode: 'companion' | 'emotional-support';
    contextChoice?: 'continue' | 'fresh';
}): Promise<string>;
