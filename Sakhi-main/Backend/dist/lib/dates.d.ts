import { z } from 'zod';
export declare const dateOnlySchema: z.ZodString;
export declare const toDateOnly: (value: string) => Date;
