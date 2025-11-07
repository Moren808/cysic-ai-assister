
export enum Role {
  User = 'user',
  Model = 'model',
}

export interface ConversationTurn {
  role: Role;
  text: string;
  isFreak: boolean;
}