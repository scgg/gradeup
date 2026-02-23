import { get, set, del } from 'idb-keyval';

export interface QuestionMeta {
    id: string;
    createdAt: number;
}
export interface Question extends QuestionMeta {
    blob: Blob;
}

const META_KEY = 'questions-meta';

export async function addQuestion(blob: Blob): Promise<Question> {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : Date.now().toString(36) + Math.random().toString(36).substring(2);

    const qMeta: QuestionMeta = { id, createdAt: Date.now() };

    // Store blob individually to avoid DB overwrite corruption on arrays of Blobs
    await set(`blob-${id}`, blob);

    const list = (await get<QuestionMeta[]>(META_KEY)) || [];
    await set(META_KEY, [qMeta, ...list]);

    return { ...qMeta, blob };
}

export async function getAllQuestions(): Promise<Question[]> {
    const list = (await get<QuestionMeta[]>(META_KEY)) || [];
    const questions: Question[] = [];
    for (const meta of list) {
        const blob = await get<Blob>(`blob-${meta.id}`);
        if (blob) {
            questions.push({ ...meta, blob });
        }
    }
    return questions;
}

export async function deleteQuestion(id: string): Promise<void> {
    const list = (await get<QuestionMeta[]>(META_KEY)) || [];
    await set(META_KEY, list.filter(q => q.id !== id));
    await del(`blob-${id}`);
}
