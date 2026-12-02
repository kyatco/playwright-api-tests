// Public demo accounts published in the Toolshop README — not real credentials.
export const users = {
  customer: { email: 'customer@practicesoftwaretesting.com', password: 'welcome01', firstName: 'Jane', lastName: 'Doe' },
  customer2: { email: 'customer2@practicesoftwaretesting.com', password: 'welcome01', firstName: 'Jack', lastName: 'Howe' },
  admin: { email: 'admin@practicesoftwaretesting.com', password: 'welcome01', firstName: 'John', lastName: 'Doe' },
  /**
   * Spare account used ONLY for wrong-password tests. Toolshop locks an account after 3 failed logins
   * (423 "Account locked"), so failed logins must never target an account other tests sign in with.
   */
  lockoutTarget: { email: 'customer3@practicesoftwaretesting.com', password: 'pass123', firstName: 'Bob', lastName: 'Smith' },
} as const;

export type User = (typeof users)[keyof typeof users];
export type Credentials = { email: string; password: string };

export const address = {
  street: 'Ayala Avenue 6750',
  houseNumber: '12',
  city: 'Makati',
  state: 'Metro Manila',
  country: 'PH',
  postalCode: '1226',
};
