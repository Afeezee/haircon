// Module augmentation to add our custom fields (id, role) to the
// next-auth Session and JWT types so consumers get autocompletion
// instead of casting to `any`.

import type { Role } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
  }
}
