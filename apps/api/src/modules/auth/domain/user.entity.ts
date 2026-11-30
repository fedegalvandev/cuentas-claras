export interface User {
  id: string;
  email: string;
  displayName: string;
}

export interface UserWithHash extends User {
  passwordHash: string;
}
