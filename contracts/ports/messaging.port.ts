import type { PortResult } from '../sdk/primitive-types';

export interface CanonicalMessageRequest {
  userId: string;
  connectionId: string;
  channel: 'SMS' | 'EMAIL' | 'WHATSAPP';
  recipient: string;
  subject?: string;
  body: string;
  metadata?: Record<string, unknown>;
}

export interface MessagingPort {
  sendMessage(
    input: CanonicalMessageRequest
  ): Promise<PortResult<{ externalMessageId: string }>>;
}
