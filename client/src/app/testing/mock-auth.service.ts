import { of } from "rxjs";
import { Role } from "@app/models/role";
import { AuthService } from "@app/services/auth.service";

/**
 * A stand-in AuthService for unit tests of pages that show the main menu bar,
 * so the real one does not ask the server for the user's role.
 */
export function provideMockAuthService(role: Role = Role.VIEWER) {
  return {
    provide: AuthService,
    useValue: {
      currentRole: role,
      currentRole$: of(role),
      roleInitialized$: of(true),
      fetchRoleFromServer: () => of(role),
      loginAsDirector: () => of(false),
      getDirectorPassword: () => of(""),
      changeDirectorPassword: () => of(false),
      logout: () => undefined,
    },
  };
}
