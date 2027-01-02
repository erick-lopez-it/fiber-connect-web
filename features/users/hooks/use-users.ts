"use client";

import { useSession } from "@/shared/auth/session-context";
import { API_CONFIG } from "@/shared/config/api.config";
import { useResource } from "@/shared/hooks/use-resource";
import type { User, UserCreateInput, UserUpdateInput } from "../users.types";

export interface UseUsersOptions {
  enabled?: boolean;
}

export const useUsers = (options?: UseUsersOptions) => {
  const session = useSession();
  const enabled = options?.enabled ?? true;
  const {
    data: users,
    loading,
    error,
    refetch,
    create,
    update,
    delete: deleteUser,
  } = useResource<User>({
    endpoint: API_CONFIG.ENDPOINTS.USERS,
    fetchQuery: "limit=100",
    defaultFetchError: "Error al cargar usuarios",
    defaultCreateError: "Error al crear usuario",
    defaultUpdateError: "Error al actualizar usuario",
    defaultDeleteError: "Error al eliminar usuario",
    onCreateStrategy: "refetch",
    onDeleteStrategy: "remove",
    autoFetch: enabled,
    requiresAuth: true,
    session,
  });

  const createUser = (input: UserCreateInput): Promise<User> => {
    return create(input as Partial<User>);
  };

  const updateUser = (id: string, input: UserUpdateInput): Promise<User> => {
    return update(id, input as Partial<User>);
  };

  return {
    users,
    loading,
    error,
    refetch,
    createUser,
    updateUser,
    deleteUser,
  };
};
