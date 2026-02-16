# Production Hardening TODO List

## Phase 1 — SECURITY FIRST (P0)
- [ ] 1.1 Remove window.__auth debug exposure
- [ ] 1.2 Remove password storage from localStorage
- [ ] 1.3 Replace JWT localStorage storage with secure cookie strategy
- [ ] 1.4 Implement ProtectedRoute with strict role enforcement
- [ ] 1.5 Validate plugin metadata before registration
- [ ] 1.6 Prevent malicious plugin injection
- [ ] 1.7 Sanitize dynamic content rendering

## Phase 2 — ARCHITECTURE FIXES
- [ ] 2.1 Replace window.location parsing with React Router hooks
- [ ] 2.2 Implement true dynamic lazy loading of plugins
- [ ] 2.3 Refactor plugin registry to indexed Map-based system
- [ ] 2.4 Implement proper sub-plugin loading mechanism
- [ ] 2.5 Add plugin version validation
- [ ] 2.6 Add plugin route collision detection

## Phase 3 — PERFORMANCE
- [ ] 3.1 Code split plugins
- [ ] 3.2 Add Suspense boundaries
- [ ] 3.3 Fix timer memory leak
- [ ] 3.4 Optimize Zustand store slices
- [ ] 3.5 Prevent unnecessary re-renders
- [ ] 3.6 Prefetch active plugins

## Phase 4 — THEME SYSTEM REDESIGN
- [ ] 4.1 Migrate to CSS variables
- [ ] 4.2 Make themes scalable
- [ ] 4.3 Apply theme at root level properly
- [ ] 4.4 Prevent theme re-render storms

## Phase 5 — PRODUCTION HARDENING
- [ ] 5.1 Enable strict TypeScript mode
- [ ] 5.2 Remove all any types
- [ ] 5.3 Add error boundaries
- [ ] 5.4 Add production logging structure
- [ ] 5.5 Remove mock data bleed
- [ ] 5.6 Add audit log scaling mechanism
- [ ] 5.7 Improve build configuration

## Phase 6 — TESTING
- [ ] 6.1 Unit tests for RBAC guard
- [ ] 6.2 Unit tests for Plugin loader
- [ ] 6.3 Unit tests for Timer logic
- [ ] 6.4 Integration tests for Role access control
- [ ] 6.5 Integration tests for Plugin isolation
- [ ] 6.6 Security tests for privilege escalation
- [ ] 6.7 Security tests for malicious plugin registration
