export type FeedbackType = "bug" | "feature" | "general";

export type FeedbackStatus =
  | "pending"
  | "reviewed"
  | "resolved"
  | "dismissed";

export interface FeedbackUser {
  _id: string;
  name: string;
  email: string;
}

export interface FeedbackItem {
  _id: string;
  user: string | FeedbackUser;
  type: FeedbackType;
  subject: string;
  message: string;
  status: FeedbackStatus;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackPayload {
  type: FeedbackType;
  subject: string;
  message: string;
}

export interface FeedbackListResponse {
  success: boolean;
  count: number;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  data: FeedbackItem[];
}

export interface FeedbackStatusResponse {
  success: boolean;
  message: string;
  data: FeedbackItem;
}