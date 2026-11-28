// 桩件：dsh-llm 的 retry policy 解析。
export function resolveRetryPolicy() {
  return {
    mode: 'normal',
    maxRetries: 5,
    retryableCodes: [],
    initialDelayMs: 500,
    maxDelayMs: 8000,
    jitterRatio: 0.2,
  };
}

export function resolveImageAttachmentAccess(attachments, mapHostPath, ref) {
  if (!attachments || !ref) return undefined;
  const hostPath = typeof ref.hostPath === 'string' ? ref.hostPath : undefined;
  const mapped = hostPath && typeof mapHostPath === 'function' ? mapHostPath(hostPath) : hostPath;
  return { attachments, mapped, ref };
}
