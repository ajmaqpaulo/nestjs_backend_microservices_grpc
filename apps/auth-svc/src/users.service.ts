import { Injectable } from '@nestjs/common';

export interface User {
  id: string;
  email: string;
  password: string; // plain for the demo; real systems hash
  roles: string[];
}

/**
 * In-memory user store. Production would hit a real DB; for the
 * showcase the focus is gRPC + microservices wiring, not data access
 * (which other apps in the portfolio cover thoroughly).
 */
@Injectable()
export class UsersService {
  private readonly users: User[] = [
    {
      id: 'u-admin',
      email: 'admin@portfolio.test',
      password: 'Admin!Passw0rd',
      roles: ['admin', 'warehouse'],
    },
    {
      id: 'u-warehouse',
      email: 'warehouse@portfolio.test',
      password: 'Warehouse!1',
      roles: ['warehouse'],
    },
    {
      id: 'u-viewer',
      email: 'viewer@portfolio.test',
      password: 'Viewer!1',
      roles: ['viewer'],
    },
  ];

  findByEmail(email: string): User | null {
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  findById(id: string): User | null {
    return this.users.find((u) => u.id === id) ?? null;
  }
}
