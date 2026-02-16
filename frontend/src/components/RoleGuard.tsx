import { ReactNode } from "react";
import { Navigate, Outlet } from "react-router-dom";

import { UserRole, useAuthStore } from "../state/authStore";

type RoleGuardProps = {
  allow: UserRole[];
  children?: ReactNode;
};

function RoleGuard({ allow, children }: RoleGuardProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  if (!allow.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  if (children) {
    return <>{children}</>;
  }

  return <Outlet />;
}

export default RoleGuard;
