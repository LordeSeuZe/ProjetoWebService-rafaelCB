const DEFAULT_TIMEOUT = Number(process.env.HTTP_TIMEOUT_MS) || 2000;

//fetch reutilizável com timeout via AbortController
export async function fetchComTimeout(
    url: string,
    options: RequestInit,
    timeoutMs = DEFAULT_TIMEOUT
) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        return await fetch(url, {
            ...options,
            signal: controller.signal
        });
    } finally {
        clearTimeout(timer);
    }
}