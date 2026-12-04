export interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  profile?: {
    currency?: string;
    monthlyIncome?: number;
    monthlyIncomePaise?: number;
  };
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    user: User;
    token: string;
  };
}

export interface CurrentUserResponse {
  success: boolean;
  data: {
    user: User;
  };
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: {
    field: string;
    message: string;
  }[];
}