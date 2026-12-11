import type { ModelReply, ModelTurn } from './assistant.types.js';

export const ASSISTANT_GATEWAY = Symbol('ASSISTANT_GATEWAY');

export interface AssistantGateway {
  complete(request: { turns: ModelTurn[] }): Promise<ModelReply>;
}
