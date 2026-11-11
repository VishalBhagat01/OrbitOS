export interface AuthenticatedPrincipal {
  subject: string;
  tenantId?: string;
  companyId?: string;
  roles?: readonly string[];
  permissions: readonly string[];
  email?: string;
}

export interface UserContext {
  userId: string;
  email: string;
  tenantId?: string;
  companyId?: string;
  roles: string[];
  permissions: string[];
}

export interface ResourceContext {
  type: string;
  id: string;
  tenantId: string;
  companyId?: string;
  attributes?: Record<string, unknown>;
}

export interface PolicyDecision {
  allowed: boolean;
  reason?: string;
}

export interface PolicyEngine {
  evaluate(input: {
    subject: UserContext;
    action: string;
    resource: ResourceContext;
    environment?: Record<string, unknown>;
  }): Promise<PolicyDecision>;
}

export interface Authorizer {
  can(principal: AuthenticatedPrincipal, permission: string): boolean;
}
