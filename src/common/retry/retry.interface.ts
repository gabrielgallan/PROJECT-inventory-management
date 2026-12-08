export interface RetryOptions {
	maxRetries: number
	baseDelay: number
	maxDelay: number
	backoffMultiplier: number
	jitter: boolean
	shouldRetry?: (error: unknown) => boolean
}
