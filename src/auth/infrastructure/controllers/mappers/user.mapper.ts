import { User } from '@MR_CHANGO/shared/auth/domain/model/User';
import { UserEntity } from '../../adapters/entities/UserEntity';

export class UserMapper {
  static toDomain(user: any): User {
    return new User(
      user.id,
      user.email,
      user.username,
      user.password,
      user.branchOfficeId,
      user.allowedBranchOffices,
      user.status,
      user.roles,
      user.isActive,
      user.created_at,
      user.updated_at,
    );
  }

  static entityToDomain(user: UserEntity): User {
    return new User(
      user.id,
      user.email,
      user.username,
      user.password,
      user.branch_office_id,
      user.allowed_branches,
      user.status,
      user.roles,
      user.is_active,
      user.created_at,
      user.updated_at,
    );
  }

  static toPersistence(user: User): UserEntity {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      password: user.password,
      branch_office_id: user.branch_office_id,
      allowed_branches: user.allowed_branches?.map((branch) => branch),
      status: user.status,
      roles: user.roles?.map((role) => role),
      is_active: user.is_active,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }
}
