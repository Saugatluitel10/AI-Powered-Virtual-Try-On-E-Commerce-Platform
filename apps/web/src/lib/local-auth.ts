export interface LocalUser {
  id: string;
  email: string;
  name: string;
  user_metadata?: { name?: string };
  created_at?: string;
  role?: "CUSTOMER" | "ADMIN";
  phone?: string;
  address?: string;
  city?: string;
  avatarUrl?: string | null;
}
